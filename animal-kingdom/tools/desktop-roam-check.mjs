import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.POND_PLAYWRIGHT||'playwright');
const [out='qa/roam',html='动物王国.html',prefix='wide',w=1440,h=900,...only]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.POND_CHROME,chromiumSandbox:true,args:['--disable-background-networking']});
try{
 const p=await browser.newPage({offline:true,viewport:{width:+w,height:+h}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,100));});
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network');});
 const read=()=>p.evaluate(()=>window.pondInspect());
 const wait=async dt=>p.waitForFunction(t=>window.pondInspect().time>=t,(await read()).time+dt);
 await p.goto(pathToFileURL(path.resolve(html)).href);
 await p.waitForFunction(()=>window.pondInspect?.().ready);
 const scenes=only.length?only:'pond grove orchard savanna river asia rainforest eucalyptus bamboo ranch coast ice ocean'.split(' ');
 for(const id of scenes){
  const scene=await read();
  if(scene.view.mode!==id)await p.locator('#enter-'+id).click();
  await p.waitForFunction(name=>{const s=window.pondInspect();return s.view.mode===name&&!s.view.moving;},id);
  await wait(.36);
  const a=await read();
  // 抽查主要角色和可点击物件。背景来客入场前和海洋游出画面的阶段不作落点。
  const actors={
   pond:[a.frog,a.fish,...a.pondYoung.ducks,...a.pondYoung.tadpoles,...a.pondNeighbors,a.bubble],
   grove:[a.grove.rabbit,a.grove.bird,a.woodland.squirrel,a.woodland.fox],
   orchard:[a.orchard.cat,a.orchard.dog,...a.orchard.rabbits,a.orchard.carrot],
   savanna:[a.savanna.elephant,a.savanna.zebra,a.savanna.lion,a.savanna.giraffe,a.savanna.seedPod],
   asia:[a.asia.bear,a.asia.tiger,a.asia.peacock,a.asia.owl],
   rainforest:[a.rainforest.monkey,a.rainforest.groundMonkey,a.rainforest.sloth,a.rainforest.toucan,a.rainforest.macaw],
   river:[a.river.croc,a.river.hippo,a.river.rhino,a.river.turtle],
   ranch:a.ranch.targets,
   bamboo:['panda-left','panda-right','panda-mother'].map(k=>a.bamboo[k]),
   eucalyptus:['koala','silvereye','wallaby','hedgehog-den'].map(k=>a.eucalyptus[k]),
   coast:[...a.coast.penguins,a.coast.crab],ice:[a.ice.bear],ocean:Object.values(a.ocean.animals)
  }[id];
  if(a.friend)actors.push(a.friend);
  const margin=Math.min(...actors.map(b=>{
   const {x,y}=b.screen;
   return Math.min(x,a.width-x,y-a.playTop,a.playTop+a.playHeight-y);
  }));
  console.log(id,actors.length,Math.round(margin));
  await p.screenshot({path:path.join(out,prefix+'-'+id+'.png')});
  if(!(margin>20))errors.push(id+' margin='+margin);
  if(id==='rainforest'){
   const {x,y}=a.rainforest.toucan.screen;
   if(a.rainforest.toucan.site!==1)await p.mouse.click(x,y);
   await p.waitForFunction(()=>window.pondInspect().rainforest.toucan.site===1);
   await wait(.65);
   await p.screenshot({path:path.join(out,prefix+'-toucan.png')});
  }
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
