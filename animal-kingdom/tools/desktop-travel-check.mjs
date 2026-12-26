import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=createRequire(import.meta.url)(process.env.POND_PLAYWRIGHT||'playwright');
const [out='qa/travel',html='动物王国.html',prefix='travel',width=1440,height=900]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.POND_CHROME,chromiumSandbox:true,args:['--disable-background-networking']});
try{
 const page=await browser.newPage({offline:true,viewport:{width:+width,height:+height}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:90000});
 const read=()=>page.evaluate(()=>window.pondInspect());
 const hit=({x,y})=>page.mouse.click(x,y);
 const shot=name=>page.screenshot({path:path.join(out,prefix+'-'+name+'.png')});
 const enter=async id=>{
  await page.locator('#enter-'+id).click();
  await wait(id=>{const v=window.pondInspect().view;return v.mode===id&&!v.moving;},id);
 };
 await page.goto(pathToFileURL(path.resolve(html)).href);
 await wait(()=>window.pondInspect?.().ready);
 await enter('savanna');
 await shot('start');
 // 取两端真实落点，再从最远一侧点对面嫩叶，验证整段行程没有中途传送。
 await wait(()=>window.pondInspect().savanna.giraffe.x<16.5);
 const left=(await read()).savanna.giraffe;
 await shot('west');
 await wait(()=>window.pondInspect().savanna.giraffe.z<3.36&&window.pondInspect().savanna.giraffe.x>18.25);
 await shot('straight');
 await wait(()=>window.pondInspect().savanna.giraffe.x>21.22);
 const right=(await read()).savanna.giraffe;
 await shot('east');
 assert.ok(right.x-left.x>4.7);
 await hit((await read()).savanna.leaves[0].screen);
 await wait(()=>window.pondInspect().savanna.events.some(e=>e.type==='leaf-bite'&&e.index===0));
 const s=(await read()).savanna;
 assert.equal(s.leaves[0].remaining,2);
 await shot('feed');
 console.log(prefix,'giraffe span',right.x-left.x,'feeding',s.giraffe.x,s.giraffe.z);
 await enter('ocean');
 await shot('ocean-start');
 await wait(()=>window.pondInspect().ocean.animals.shark.x>59.13);
 const far=(await read()).ocean.animals.shark;
 await shot('reef-end');
 await wait(()=>window.pondInspect().ocean.animals.shark.x<56.1);
 await hit((await read()).ocean.animals.shark.screen);
 await wait(()=>window.pondInspect().ocean.events.some(e=>e.type==='ocean-shark'&&e.reason==='tap'));
 await shot('reef-action');
 await wait(()=>window.pondInspect().ocean.animals.shark.x<52.38);
 const near=(await read()).ocean.animals.shark;
 assert.ok(far.x-near.x>6.7);
 await shot('reef-return');
 console.log(prefix,'shark span',far.x-near.x,'click OK');
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
