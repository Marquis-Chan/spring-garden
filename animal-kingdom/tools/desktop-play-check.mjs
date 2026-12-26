import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.POND_PLAYWRIGHT||'playwright');
const [out='qa/desktop',file='动物王国.html',prefix='desktop',w='1440',h='900',part='all']=process.argv.slice(2);
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.POND_CHROME||undefined,chromiumSandbox:true,
 args:['--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:+w,height:+h},offline:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('offline '+r.url());});
 const get=()=>page.evaluate(()=>window.pondInspect());
 const wait=async seconds=>{
  const time=(await get()).time+seconds;
  await page.waitForFunction(t=>window.pondInspect().time>=t,time,{timeout:60000});
 };
 const hit=({x,y})=>page.mouse.click(x,y);
 const snap=id=>page.screenshot({path:path.join(out,prefix+'-'+id+'.png')});
 const view=async id=>{
  if((await get()).view.mode===id)return;
  await page.locator('#enter-'+id).click();
  await page.waitForFunction(id=>{const a=window.pondInspect();return a.view.mode===id&&!a.view.moving;},id);
 };
 const weather=async kind=>{
  await page.locator('#weather-choices [data-kind="'+kind+'"]').click();
  await page.waitForFunction(k=>window.pondInspect().weather.kind===k,kind);
 };
 const untilEvent=async (scene,type,count=1)=>{
  try{
   await page.waitForFunction(([s,t,n])=>window.pondInspect()[s].events.filter(e=>e.type===t).length>=n,[scene,type,count],{timeout:50000});
  }catch(error){
   console.error(scene,type,(await get())[scene].events.slice(-8),errors);
   throw error;
  }
 };
 await page.goto(pathToFileURL(path.resolve(file)).href);
 await page.waitForFunction(()=>window.pondInspect?.().ready);
 if(part==='all'||part==='walk'){
  await view('orchard');await wait(.27);
  await snap('orchard');
  const {orchard}=await get();
  assert.ok(orchard.rabbits[1].screen.x-orchard.rabbits[0].screen.x>+h*.40);
  await hit(orchard.apples[0].screen);
  await page.waitForFunction(()=>window.pondInspect().orchard.basketCount===1,undefined,{timeout:50000});
  console.log('apple', (await get()).orchard.events.map(e=>e.type).slice(-7));
  await view('savanna');await wait(.24);await snap('savanna');
  const start=(await get()).savanna;
  for(const key of ['elephant','zebra']){
   await hit(start[key].screen);await wait(.1);
   await hit((await get()).savanna[key].screen);
  }
  await untilEvent('savanna','spray');await wait(.50);await snap('spray');
  await untilEvent('savanna','zebra-call',2);
  await untilEvent('savanna','water-hit',2);
  const after=(await get()).savanna;
  assert.ok(Math.hypot(after.zebra.x-start.zebra.x,after.zebra.z-start.zebra.z)<.1);
  console.log('savanna',after.events.filter(e=>['water-hit','spray','zebra-call'].includes(e.type)).map(e=>e.type));
 }
 if(part==='all'||part==='banana'){
  await view('rainforest');await wait(.23);
  for(const [name,key] of [['banana','tree'],['ground-monkey','ground']]){
   const a=(await get()).rainforest;
   await hit(key==='tree'?a.bananas[0].screen:a.dropBanana.screen);
   await untilEvent('rainforest',name+'-peel');await wait(.56);await snap(key+'-peel');
   await untilEvent('rainforest',name+'-mouth');await wait(.08);await snap(key+'-meal');
   const events=(await get()).rainforest.events;
   const at=s=>events.find(e=>e.type===name+'-'+s)?.time;
   assert.ok(at('pick')<at('peel')&&at('peel')+.72<at('mouth'));
   console.log(name,at('pick'),at('peel'),at('mouth'));
   await wait(1.5);
  }
 }
 if(part==='all'||part==='snow'){
  await view('orchard');await weather('snow');
  assert.equal((await get()).snowGuest.visible,false);
  let visits=0,skipped=0;
  for(const id of ['savanna','orchard','rainforest','ranch','grove','ice','pond','river']){
   await view(id);await wait(.65);
   const guest=(await get()).snowGuest;
   if(!guest.visible){skipped++;assert.ok(skipped<=(visits?2:1));continue;}
   assert.equal(guest.location,id);
   assert.ok(skipped||!visits);visits++;skipped=0;
   await hit(guest.screen);await wait(.4);
   assert.equal((await get()).snowGuest.waves,1);
   await snap('snow-'+id);
   await page.locator('#enter-'+id).click();
   assert.equal((await get()).snowGuest.waves,1);
   if(visits===2)break;
  }
  assert.equal(visits,2);
  await weather('rain');assert.equal((await get()).snowGuest.visible,false);
  await view('ranch');await wait(.45);assert.equal((await get()).snowGuest.visible,false);
  await weather('clear');await view('orchard');
  assert.equal((await get()).snowGuest.visible,false);
  console.log('snow visits',visits);
 }
 assert.deepEqual(errors,[]);
 console.log('desktop OK',prefix,w,h,part);
}finally{await browser.close();}
