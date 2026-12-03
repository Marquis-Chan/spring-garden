import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.POND_PLAYWRIGHT||'playwright');
const out=path.resolve(process.argv[2]||'qa/weather'),url=new URL('../动物王国.html',import.meta.url).href;
const touch=process.argv.includes('--touch'),soak=process.argv.includes('--soak'),soakOnly=process.argv.includes('--soak-only');
const dims=touch?{width:320,height:700}:soakOnly?{width:960,height:640}:{width:1120,height:720};
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.POND_CHROME||undefined,chromiumSandbox:true});
const context=await browser.newContext({viewport:dims,hasTouch:touch,offline:true,deviceScaleFactor:1,reducedMotion:touch?'reduce':'no-preference'});
const page=await context.newPage(),errors=[],external=[],issues=[],report=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
const read=()=>page.evaluate(()=>{
 const q=window.pondInspect();
 return {w:q.weather,muted:q.audio.muted,audio:q.audio.rain,mode:q.view.mode,travel:q.view.moving,night:q.night,frames:q.frames,
  cloud:q.cloud,cover:q.cover,sky:document.querySelector('#sun').getAttribute('aria-label')};
});
async function monitorFrames(){
 await page.evaluate(()=>{
  let previous=0,slowStart=0,longest=0,active=true;
  function frame(now){
   if(!active)return;
   if(previous&&now-previous>1000/30+.5){slowStart||=previous;longest=Math.max(longest,now-slowStart);}
   else slowStart=0;
   previous=now;requestAnimationFrame(frame);
  }
  window.finishWeatherFrameSample=()=>{active=false;return Math.round(longest);};
  requestAnimationFrame(frame);
 });
}
const press=async sel=>{const b=page.locator(sel);if(touch)await b.tap();else await b.click();};
const point=async({x,y})=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
const wait=async(predicate,arg)=>page.waitForFunction(predicate,arg,{timeout:20000});
async function go(name){
 await press(name==='overview'?'#overview':'#enter-'+name);
 await wait(n=>{const q=pondInspect();return q.view.mode===n&&!q.view.moving;},name);
}
async function select(kind){
 await press('#weather-choices [data-kind='+kind+']');
 await wait(k=>pondInspect().weather.kind===k&&document.querySelector('[data-kind='+k+']').getAttribute('aria-pressed')==='true',kind);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
async function checkScreen(){
 const ui=await page.evaluate(()=>{
  const elems=[...document.querySelectorAll('#weather-choices button,#sound,#surface-light,#weather-shelf')].filter(e=>!e.hidden);
  return elems.map(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button');
   return {id:e.id||e.dataset.kind,size:[r.width,r.height],hit:hit===e,inside:r.x>=0&&r.right<=innerWidth+.1};});
 });
 for(const u of ui)if(!u.hit||!u.inside||Math.min(...u.size)<47.99)issues.push({type:'ui',u});
}
try{
 await page.goto(url);await wait(()=>window.pondInspect?.().ready);
 assert.equal((await read()).w.kind,'clear');
 const screens=new Set(['grove:snow','pond:rain','pond:snow','bamboo:snow','ice:snow','rainforest:snow','ocean:rain','orchard:rain','ranch:snow']);
 const scenes=['overview','pond','grove','orchard','savanna','river','asia','rainforest','coast','ocean','ice','eucalyptus','bamboo','ranch'];
 for(const name of soakOnly?[]:scenes){
  if(name!=='overview')await go(name);
  for(const night of [false,true]){
   const dark=(await read()).sky.includes('白天');
   if(night!==dark){await page.keyboard.press('Escape');await page.locator('button:focus').evaluateAll(bs=>bs.forEach(b=>b.blur()));await page.keyboard.press('Space');}
   await wait(d=>document.querySelector('#sun').getAttribute('aria-label').includes(d?'白天':'夜晚'),night);
   for(const kind of ['clear','rain','snow']){
    await select(kind);await checkScreen();let q=await read();
    const f=q.w.focus,entry={name,night,kind,focus:f,clicked:false};
    if(f&&name!=='overview'){
     let {x,y}=f.screen;
     const within=x>=0&&x<dims.width&&y>=0&&y<dims.height;
     const blocked=within&&await page.evaluate(([a,b])=>document.elementFromPoint(a,b)?.closest('button')?.id||'', [x,y]);
     if(!within||blocked||f.hit!==f.kind){
      if(!(name==='ocean'&&kind==='rain'))issues.push({type:'focus',name,night,kind,within,blocked,f});
     }else{await point(f.screen);entry.clicked=true;}
     if(name==='ocean'&&kind==='rain')await press('#weather-shelf');
    }
    report.push(entry);
    if(!night&&screens.has(name+':'+kind)){
     await page.waitForTimeout(touch?200:650);
     await page.screenshot({path:path.join(out,name+'-'+kind+'.png')});
    }
   }
  }
  console.log('checked',name,report.length,'issues',issues.length);
 }
 // 小雪一直停留，时间流逝和切换昼夜都不能变成冬季。
 if(soak||soakOnly){
  await go('bamboo');await select('snow');
  const initial=await read(),samples=[];
  const tour=['bamboo','grove','pond','asia','ice','ranch','river','ocean','orchard','bamboo'];
  for(let i=0;i<10;i++){
   if(i)await go(tour[i]);
   const focus=(await read()).w.focus;
   if(focus?.hit===focus?.kind&&focus)await point(focus.screen);
   await monitorFrames();
   const start=performance.now(),f=(await read()).frames;
   await page.waitForTimeout(60000);const q=await read();
   const slowMs=await page.evaluate(()=>window.finishWeatherFrameSample());
   samples.push({name:tour[i],fps:(q.frames-f)*1000/(performance.now()-start),slowMs,world:q.w.world});
   assert.equal(q.w.revision,initial.w.revision);assert.equal(q.w.kind,'snow');
   await fs.writeFile(path.join(out,'soak.json'),JSON.stringify(samples,null,2));
   console.log('continuous play',i+1,'min',tour[i],samples.at(-1).fps.toFixed(1),'fps');
  }
  for(const s of samples){
   assert.ok(s.slowMs<2000,s.name+' 连续低于 30 帧超过两秒');
   assert.ok(s.world.snow<=60&&s.world.rings<=8,s.name+' 超出近景天气预算');
  }
 }
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
}finally{
 await fs.writeFile(path.join(out,'report.json'),JSON.stringify({browser:browser.version(),platform:process.platform,dims,report,issues,errors,external},null,2));
 await browser.close();
}
assert.deepEqual(issues,[]);
if(report.length)console.log('PASS',report.length,'weather / day-night / scene combinations');
if(soak||soakOnly)console.log('PASS 10 continuous minutes of snow across 10 scene visits');
