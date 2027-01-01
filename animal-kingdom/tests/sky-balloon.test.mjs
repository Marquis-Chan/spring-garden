import test from 'node:test';
import assert from 'node:assert/strict';
import {createBalloonFlight} from '../src/sky-balloon.js';

const clear={kind:'clear',rain:0,snow:0};
const sky={
 width:1440,height:827,sun:{left:452,right:556},weatherLeft:()=>1260,cloud:716,
 skyAt:()=>true,night:0,mode:'pond',weather:clear
};

test('热气球按随机间隔从山后升空，穿过天空留白，不与日月和天气按钮相交',()=>{
 for(const options of [
  sky,{...sky,width:1920,height:800,sun:{left:716,right:820},weatherLeft:()=>1730},
  {...sky,width:390,height:760,sun:{left:79,right:147},weatherLeft:()=>222,cloud:191},
  {...sky,width:390,height:910,sun:{left:79,right:147},weatherLeft:()=>222,cloud:191}
 ]){
  for(const draw of [0,.48,.999]){
   const flight=createBalloonFlight(()=>draw);
   const frames=[],times=[];
   let last=false;
   for(let tick=0;tick<1200;tick++){
    const f=flight.step(.1,options);
    if(f&&!last)times.push(tick*.1);
    last=!!f;
    if(!f)continue;
    const r=f.size*.42;
    assert.ok(f.x-r>0&&f.x+r<options.weatherLeft());
    assert.ok(f.x-r>options.sun.right||f.x+r<options.sun.left);
    if(times.length===1)frames.push(f);
   }
   assert.ok(times.length>=2&&times[0]>=3.9&&times[0]<=9);
   assert.ok(times[1]-times[0]>44&&times[1]-times[0]<87);
   assert.equal(frames[0].color,Math.floor(draw*3));
   assert.ok(frames.at(-1).y<-frames[0].size*.5);
   assert.ok(Math.abs(frames.at(-1).x-frames[0].x)>8);
   assert.ok(frames.some(f=>f.opacity>.99&&f.y>f.size*.5&&f.y<options.height*.08));
  }
 }
});

test('遮满树冠、换景或没有可见天空时不强行起飞，昼夜和降水过渡会淡出',()=>{
 for(const end of [{night:1},{reduced:true},{mode:'ocean',sun:undefined},
  {weather:{...clear,kind:'rain',rain:1}},{weather:{...clear,kind:'snow',snow:1}}]){
  const flight=createBalloonFlight(()=>.5);
  assert.equal(flight.step(15,{...sky,travel:true}),null);
  assert.equal(flight.step(12,{...sky,skyAt:()=>false}),null);
  const start=flight.step(7,sky);
  assert.ok(start.opacity>.99);
  assert.ok(flight.step(.1,{...sky,night:.5}).opacity<.5);
  assert.equal(flight.step(.1,{...sky,...end}),null);
  assert.equal(flight.step(45,{...sky,...end}),null);
  assert.equal(flight.step(1,sky),null);
  assert.ok(flight.step(10,sky));
  assert.equal(flight.step(.04,{...sky,width:1024}),null);
 }
});
