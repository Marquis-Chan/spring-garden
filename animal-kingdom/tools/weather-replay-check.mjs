import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.POND_PLAYWRIGHT||'playwright');
const [destination='qa/weather-replay',html,selection]=process.argv.slice(2);
const out=path.resolve(destination);
const url=html?pathToFileURL(path.resolve(html)).href:new URL('../动物王国.html',import.meta.url).href;
const scenes=['pond','grove','orchard','savanna','river','asia','rainforest','coast','ocean','ice','eucalyptus','bamboo','ranch'];
const cases=new Map();
for(const request of selection?selection.split(','):scenes){
 const [site,weather]=request.split(':');assert.ok(scenes.includes(site),'unknown habitat '+site);
 assert.ok(!weather||['rain','snow'].includes(weather),'unknown weather '+weather);
 const selected=cases.get(site)??new Set();
 for(const w of weather?[weather]:['rain','snow'])selected.add(w);
 cases.set(site,selected);
}
const sha256=createHash('sha256').update(await fs.readFile(fileURLToPath(url))).digest('hex');
const report={browser:'',url,sha256,viewport:{width:900,height:580},rounds:[],issues:[],external:[],errors:[],transitions:[],browserMessages:[]};
const write=()=>fs.writeFile(path.join(out,'replays.json'),JSON.stringify(report,null,2));
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.POND_CHROME||undefined,chromiumSandbox:true});
report.browser=browser.version();
const page=await browser.newPage({offline:true,viewport:report.viewport,deviceScaleFactor:1});
const screencast=process.env.POND_SCREENCAST_DIAGNOSTIC==='1'?await page.context().newCDPSession(page):null;
if(screencast){
 report.screencastFrames=0;
 screencast.on('Page.screencastFrame',e=>{
  report.screencastFrames++;
  screencast.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});
 });
 await screencast.send('Page.startScreencast',{format:'jpeg',quality:72,everyNthFrame:2});
}
page.on('pageerror',e=>report.errors.push(e.message));
page.on('crash',()=>report.errors.push('page crashed'));
page.on('console',m=>{if(['warning','error'].includes(m.type())&&report.browserMessages.length<40)report.browserMessages.push(m.text());});
page.on('request',r=>{if(/^https?:/.test(r.url()))report.external.push(r.url());});
await page.addInitScript(()=>{
 const rows=[],captureIds=new Set();
 function record(data){rows.push({ms:Math.round(performance.now()),...data});if(rows.length>36)rows.shift();}
 const tag=el=>el?.closest?.('button')?.id||el?.id||el?.nodeName||null;
 for(const type of ['pointerdown','pointerup','pointercancel','click','gotpointercapture','lostpointercapture']){
  document.addEventListener(type,e=>{
   if(type==='gotpointercapture')captureIds.add(e.pointerId);
   if(type==='lostpointercapture'||type==='pointercancel')captureIds.delete(e.pointerId);
   record({type,target:tag(e.target),hit:tag(document.elementFromPoint(e.clientX,e.clientY)),
    pointer:e.pointerId,buttons:e.buttons,x:e.clientX,y:e.clientY,trusted:e.isTrusted});
  },true);
 }
 for(const type of ['visibilitychange','webglcontextlost','webglcontextrestored']){
  document.addEventListener(type,e=>record({type,hidden:document.hidden,status:e.statusMessage}),true);
 }
 window.replayNavigationSnapshot=()=>{
  const q=window.pondInspect?.(),canvas=document.querySelector('canvas');
  const gl=canvas?.getContext('webgl2');
  return {ms:Math.round(performance.now()),mode:q?.view.mode,moving:q?.view.moving,frames:q?.frames,time:q?.time,
   weather:q?.weather.kind,icePhase:q?.ice.bear.phase,visibility:document.visibilityState,focused:document.hasFocus(),
   glLost:gl?.isContextLost(),activeElement:tag(document.activeElement),captures:[...captureIds].map(id=>[id,canvas?.hasPointerCapture(id)]),
   events:rows.slice(-15)};
 };
});
async function go(site){
 const get=()=>page.evaluate(()=>window.replayNavigationSnapshot());
 const rec={site,before:await get(),samples:[]};report.transitions.push(rec);
 await page.locator('#enter-'+site).click();
 const start=Date.now();
 // 同时保留原先随动画帧轮询的断言；即使帧回调停了，下方独立取样仍会留下现场。
 const frameWait=page.waitForFunction(n=>{const q=pondInspect();return q.view.mode===n&&!q.view.moving;},site,{timeout:30000})
  .then(handle=>handle.dispose().then(()=>{rec.frameWaitMs=Date.now()-start;}))
  .catch(e=>{rec.frameWaitError=e.message;});
 while(Date.now()-start<30000){
  const snap=await get();const {events,...brief}=snap;
  if(!rec.samples.length||Date.now()-start>rec.samples.length*900)rec.samples.push(brief);
  if(snap.mode===site&&!snap.moving){
   rec.after=snap;rec.waitMs=Date.now()-start;await frameWait;await write();
   if(rec.frameWaitError)throw new Error('RAF wait failed after completed scene transition: '+rec.frameWaitError);
   return;
  }
  await page.waitForTimeout(180);
 }
 rec.after=await get();rec.waitMs=Date.now()-start;await frameWait;await write();
 throw new Error('scene navigation timed out: '+site+' from '+rec.before.mode+'; observed '+rec.after.mode+' moving='+rec.after.moving+' glLost='+rec.after.glLost);
}

// 只读取成品已有的观察接口。测试动作均由浏览器派发至真实按钮或画布局部热区。
function sample({site,weather}){
 const q=pondInspect(),w=q.weather,local=w.local,s=q[site],snow=weather==='snow';
 const es=site==='pond'?q.events:site==='grove'?[...q.grove.events,...q.woodland.events]:s.events;
 const events=es.map(e=>({key:[e.time,e.type,e.phase,e.index,e.reason].join('/'),type:e.type,phase:e.phase,site:e.site,index:e.index}));
 const f=w.focus;
 let available=site==='pond'?!local.story:site==='grove'?!local.cachePhase&&!s.rabbit.weatherTrail:!w.stories.active;
 if(snow&&site==='orchard')available&&=s.carrot.phase==='ready';
 if(snow&&site==='savanna')available&&=s.seedPod.phase==='ready';
 if(snow&&site==='river')available&&=s.croc.phase==='bask';
 if(snow&&site==='asia')available&&=s.sharedFruit.phase==='branch';
 if(!snow&&site==='asia')available&&=s.seeds.every(seed=>seed.phase==='ground')&&s.peacock.peck<.01;
 if(snow&&site==='rainforest')available&&=s.berry.phase==='branch';
 if(!snow&&site==='rainforest')available&&=s.sloth.sleep<.12&&s.sloth.crawl<0;
 if(snow&&site==='bamboo')available&&=s.seesaw.phase==='rest';
 if(!snow&&site==='bamboo')available&&=s.play.phase==='idle';
 if(snow&&site==='coast')available&&=['ledge','den'].includes(s.crab.phase);
 const signal=(()=>{
  if(site==='pond')return {fish:local.fishResponse,contacts:local.contacts};
  if(site==='grove')return {print:local.lastPrint,contacts:local.contacts,trail:s.rabbit.weatherTrail,
   runs:local.trailRuns??0,pending:local.trailPending??false,cache:local.cachePhase};
  if(site==='orchard')return {paw:s.cat.toyReach??0,ear:s.dog.listenRain??0,round:s.carrot.round,winner:s.carrot.winner};
  if(site==='savanna')return {water:s.elephant.spray,turns:s.seedPod.turns,ear:s.zebra.notice};
  if(site==='river')return {perch:s.bird.site,croc:s.croc.phase};
  if(site==='asia')return {peck:s.peacock.peck,fruit:s.sharedFruit.phase};
  if(site==='rainforest')return {reach:s.sloth.reach,alert:s.groundMonkey.alert,owner:s.berry.owner,berry:s.berry.phase};
  if(site==='coast')return {look:Math.max(...s.penguins.map(a=>Math.abs(a.look))),crab:s.crab.phase};
  if(site==='ocean')return {roll:s.animals.dolphin.roll,horse:s.animals.horse.touch};
  if(site==='ice')return {sniff:s.bear.sniff,bear:s.bear.phase};
  if(site==='bamboo')return {phase:s.play.phase,board:s.seesaw.phase,cycles:s.seesaw.cycles};
  if(site==='ranch')return {hop:Math.max(...s.targets.filter(a=>a.kind==='ranch-lamb').map(a=>a.hop)),
   landing:w.stories.landing};
  return {grass:s.grass.bend,wallaby:s.mother.action};
 })();
 return {time:q.time,available,signal,events,focus:f,contacts:['pond','grove'].includes(site)?local.contacts:w.stories.contacts,
  active:site==='pond'?local.story:site==='grove'?null:w.stories.active};
}
const rules={
 pond:{rain:'impact',snow:'impact'},grove:{rain:'squirrel-rustle',snow:'print'},
 orchard:{rain:'paw',snow:'carrot-race-complete'},savanna:{rain:'water-hit',snow:'seed-pod-ready'},
 river:{rain:'rhino-perch',snow:'croc-splash'},asia:{rain:'peacock-peck',snow:'shared-fruit-mouth'},
 rainforest:{rain:'leaf-and-monkey',snow:'berry-pick'},coast:{rain:'penguin-look',snow:'crab-settle'},
 ocean:{rain:'ocean-dolphin',snow:'ocean-kelp-touch'},ice:{rain:'bear-sniff',snow:'fishing-finished'},
 eucalyptus:{rain:'koala-feed',snow:'wallaby-graze'},bamboo:{rain:'panda-taste',snow:'seesaw-rise'},
 ranch:{rain:'ranch-grain-eaten',snow:'ranch-follow-hop'}
};
function observed(rule,round){
 const event=name=>round.events.some(e=>e.type===name);
 if(rule==='impact')return round.contacts>0;
 if(rule==='print')return round.values.trail?.includes(true)&&round.lastPrint&&round.freshPrint;
 if(rule==='paw')return round.contacts>0&&round.maxima.paw>.8;
 if(rule==='rhino-perch')return round.contacts>0&&round.events.some(e=>e.type==='river-bird-land'&&e.site==='rhino');
 if(rule==='leaf-and-monkey')return round.contacts>0&&round.maxima.reach>.55&&round.maxima.alert>.4;
 if(rule==='penguin-look')return round.contacts>0&&round.maxima.look>.3;
 if(rule==='bear-sniff')return round.contacts>0&&round.maxima.sniff>.38;
 if(rule==='ranch-follow-hop')return event(rule)&&round.maxima.hop>.5;
 return event(rule);
}
async function replay(site,weather,number){
 const input={site,weather},read=()=>page.evaluate(sample,input),oceanWindow=site==='ocean'&&weather==='rain';
 let start=await read(),deadline=Date.now()+70000;
 while((!start.available||!start.focus||!oceanWindow&&start.focus.hit!==start.focus.kind)&&Date.now()<deadline){
  await page.waitForTimeout(180);start=await read();
 }
 assert.ok(start.available,site+' '+weather+' did not become available');
 assert.ok(oceanWindow||start.focus?.hit===start.focus?.kind,site+' '+weather+' physical target covered');
 const {screen,kind}=start.focus;
 if(oceanWindow)await page.locator('#weather-shelf').click();
 else await page.mouse.click(screen.x,screen.y);
 const previous=new Set(start.events.map(e=>e.key));
 const row={site,weather,number,target:kind,screen,rule:rules[site][weather],contacts:0,events:[],maxima:{},values:{},lastPrint:null,freshPrint:false};
 const known=new Set();
 deadline=Date.now()+45000;
 let q,matched=false;
 do{
  await page.waitForTimeout(130);q=await read();row.contacts=q.contacts-start.contacts;
  for(const e of q.events)if(!previous.has(e.key)&&!known.has(e.key)){known.add(e.key);row.events.push(e);}
  for(const [k,v] of Object.entries(q.signal)){
   if(typeof v==='number')row.maxima[k]=Math.max(row.maxima[k]??-Infinity,v);
   else if(k==='print'&&v){row.lastPrint=v;row.freshPrint||=v.x!==start.signal.print?.x||v.z!==start.signal.print?.z;}
   else if(k==='landing'&&v)row.lastImpact=v;
   else if(v!==null&&typeof v!=='object'&&v!==undefined){
    row.values[k]??=[];if(!row.values[k].includes(v))row.values[k].push(v);
   }
  }
  matched=Boolean(observed(row.rule,row));
  const settlingTime=site==='eucalyptus'&&weather==='rain'?4.35:.7;
  if(matched&&!q.active&&q.time-start.time>settlingTime)break;
 }while(Date.now()<deadline&&q.time-start.time<23);
 row.elapsed=Number((q.time-start.time).toFixed(2));row.passed=matched;
 report.rounds.push(row);
 if(!matched)report.issues.push({site,weather,number,expected:row.rule});
 await write();
 console.log(site,weather,number,matched?'PASS':'FAIL',row.elapsed);
}
try{
 await page.goto(url);await page.waitForFunction(()=>window.pondInspect?.().ready);
 await page.locator('#sound').click();
 for(const [site,weathers] of cases){
  await go(site);
  for(const weather of weathers){
   await page.locator('#weather-choices [data-kind='+weather+']').click();
   await page.waitForFunction(k=>pondInspect().weather.kind===k,weather);
   await page.waitForTimeout(200);
   for(let i=1;i<=3;i++){
    try{await replay(site,weather,i);}catch(e){report.issues.push({site,weather,number:i,error:e.message});await write();break;}
   }
  }
 }
}finally{await write();await browser.close();}
assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);assert.deepEqual(report.issues,[]);
assert.equal(report.rounds.length,[...cases.values()].reduce((n,weathers)=>n+weathers.size*3,0));
