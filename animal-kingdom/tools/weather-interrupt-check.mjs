import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';

// 在离线成品上用真实输入打断动作。检查声源真正开始的时刻，及换图后仍拥有的实物。
const {chromium}=createRequire(import.meta.url)(process.env.POND_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({executablePath:process.env.POND_CHROME,chromiumSandbox:true});
const out=path.resolve(process.argv[2]||'qa/weather-interrupt');
await fs.mkdir(out,{recursive:true});
const context=await browser.newContext({viewport:{width:960,height:720},hasTouch:true,offline:true});
const page=await context.newPage(),log=[],errors=[];
const cdp=await context.newCDPSession(page);
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
const read=()=>page.evaluate(()=>pondInspect());
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:30000});
const press=sel=>page.locator(sel).click();
const tap=p=>page.mouse.click(p.x,p.y);
const select=async k=>{await press('[data-kind='+k+']');await wait(k=>pondInspect().weather.kind===k,k);};
async function go(name){
 await press('#enter-'+name);
 await wait(n=>{const q=pondInspect();return q.view.mode===n&&!q.view.moving;},name);
}
async function checkActions(){
 await go('savanna');await select('rain');
 await wait(()=>pondInspect().audio.rain?.looping);
 const first=await read();
 await tap(first.savanna.elephant.screen);
 await wait(()=>pondInspect().savanna.elephant.scoop>.12);
 assert.equal((await read()).audio.sprays,first.audio.sprays);
 await select('snow');
 await wait(base=>{
  const s=pondInspect();return s.audio.sprays===base+1&&s.audio.spraying&&s.savanna.elephant.spray>.4;
 },first.audio.sprays);
 await wait(()=>pondInspect().savanna.events.some(e=>e.type==='water-hit'));
 log.push('大象吸水时换雪，喷水音与喷射同帧段出现，水抵达花朵');
 await page.screenshot({path:path.join(out,'water-on-flower.png')});
 await press('#weather-shelf');
 await wait(()=>pondInspect().weather.world.windowLight>.55);

 await go('pond');await select('clear');
 await wait(()=>!pondInspect().frog.away&&!pondInspect().busy);
 let q=await read();
 await tap(q.sites[1-q.frog.site]);await wait(()=>pondInspect().frog.air>.1);
 await select('snow');await wait(()=>pondInspect().weather.local.sheltered);
 q=await read();const calls=q.audio.starts.frog;
 const shelter=q.weather.targets.find(t=>t.kind==='frog-refuge');
 assert.equal(shelter.hit,shelter.kind);await tap(shelter.screen);
 await page.waitForTimeout(360);
 await page.screenshot({path:path.join(out,'frog-leaf.png')});
 await tap(q.sites[0]);await tap(q.weather.focus.screen);
 await wait(n=>pondInspect().weather.local.contacts>n,q.weather.local.contacts);
 assert.equal((await read()).audio.starts.frog,calls);
 await select('clear');await wait(()=>!pondInspect().frog.away&&!pondInspect().busy);
 await tap((await read()).frog.screen);await wait(n=>pondInspect().audio.starts.frog>n,calls);
 log.push('蛙在半空换雪，躲进叶下仍能拨叶和点水，回岸后恢复蛙鸣');

 await select('rain');await wait(()=>pondInspect().audio.rain?.looping);
 const starts=(await read()).audio.rain.starts;await go('grove');
 assert.equal((await read()).audio.rain.starts,starts);
 await press('#sound');await wait(()=>pondInspect().audio.rain.level===0&&pondInspect().audio.muted);
 await press('#sound');await wait(()=>pondInspect().audio.rain.level>0&&!pondInspect().audio.muted);
 await select('clear');await wait(()=>!pondInspect().audio.rain.looping);
 log.push('换陆地接续同一条雨声，静音、恢复和放晴均能收音');

 await go('orchard');q=await read();await tap(q.orchard.apples[0].screen);
 await wait(()=>pondInspect().orchard.apples[0].phase==='drop');
 await select('rain');
 await wait(()=>pondInspect().orchard.events.some(e=>e.type==='dog-chase'&&e.id===0));
 await select('snow');
 await wait(()=>pondInspect().orchard.basketCount===1);
 q=await read();
 assert.equal(q.orchard.events.filter(e=>e.type==='apple-basket'&&e.id===0).length,1);
 assert.equal(q.orchard.apples.filter(a=>a.phase==='branch').length,2);
 log.push('苹果掉落和柯基追果时连续换天，同一颗只入篮一次');

 await go('river');q=await read();await tap(q.river.toothbrush.screen);
 await wait(()=>pondInspect().river.toothbrush.phase==='active');
 await select('rain');assert.equal((await read()).river.toothbrush.phase,'active');
 await select('snow');q=await read();const [left,right]=q.river.toothbrush.rail;
 for(let i=0;i<4;i++){await page.mouse.move(left.x,left.y,{steps:6});await page.mouse.move(right.x,right.y,{steps:6});}
 await wait(()=>pondInspect().river.toothbrush.bubbles>0);
 await go('grove');
 await go('river');await wait(()=>pondInspect().river.toothbrush.phase==='rest');
 log.push('河马刷牙时转雨再转雪，刷毛碰牙仍有泡泡，离场后牙刷回架');

 await page.setViewportSize({width:320,height:700});await select('clear');
 const button=page.locator('[data-kind=rain]'),b=await button.boundingBox(),s=await page.locator('[data-kind=snow]').boundingBox();
 const y=b.y+b.height/2,send=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y}]});
 const gesture=async(end)=>{await send('touchStart',b.x+2);await send('touchMove',end);await send('touchEnd');};
 await gesture(b.x-3);await wait(()=>pondInspect().weather.kind==='rain');
 await select('clear');await gesture(s.x+s.width/2);
 assert.equal((await read()).weather.kind,'clear');
 const day=await page.locator('#sun').getAttribute('aria-label');
 await button.focus();await page.keyboard.press('Space');await wait(()=>pondInspect().weather.kind==='rain');
 assert.equal(await page.locator('#sun').getAttribute('aria-label'),day);
 await button.blur();await page.keyboard.press('Space');
 await wait(v=>document.querySelector('#sun').getAttribute('aria-label')!==v,day);
 assert.equal((await read()).weather.kind,'rain');
 log.push('320 像素真触摸：滑出三像素仍选原键，跨邻键取消；键盘独立控制天气与昼夜');
}
async function checkSceneHandoff(){
 await page.setViewportSize({width:320,height:700});
 await go('pond');const pondState=await read();
 const held={id:1,...pondState.water[0]};
 const nav=await page.locator('#enter-river').boundingBox(),finger={id:2,x:nav.x+nav.width/2,y:nav.y+nav.height/2};
 const touches=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 await page.evaluate(()=>{
  window.touchTrail=[];
  for(const type of ['pointerdown','pointerup','pointercancel'])document.addEventListener(type,e=>{
   window.touchTrail.push([type,e.target.closest('button')?.id??e.target.id,e.pointerId]);
  },true);
 });
 await touches('touchStart',[held]);await touches('touchStart',[held,finger]);await touches('touchEnd',[finger]);
 await page.waitForTimeout(350);
 const chosen=(await read()).view.mode;
 await touches('touchEnd',[]);
 assert.equal(chosen,'river','双指切图 '+JSON.stringify(await page.evaluate(()=>touchTrail)));
 log.push('一指按水、一指点场景栏，放开原手指不会在新场景误点');
}
try{
 const gameURL=process.env.POND_TEST_HTML?pathToFileURL(path.resolve(process.env.POND_TEST_HTML)):new URL('../动物王国.html',import.meta.url);
 await page.goto(gameURL.href);
 await wait(()=>window.pondInspect?.().ready);
 if(!process.argv.includes('--hands-only'))await checkActions();
 await checkSceneHandoff();
 assert.deepEqual(errors,[]);
}finally{
 await fs.writeFile(path.join(out,'report.json'),JSON.stringify({log,errors},null,2));
 await browser.close();
}
console.log(log.join('\n'));
