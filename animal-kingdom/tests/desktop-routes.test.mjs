import assert from 'node:assert/strict';
import test from 'node:test';
import {Group} from 'three';
import {bounds,createPond,frogBank,sites} from '../src/state.js';
import {groundHeight} from '../src/diorama.js';
import {createPondYoung} from '../src/pond-young-state.js';
import {makePondNeighbors} from '../src/pond-neighbors.js';
import {createSavanna} from '../src/savanna-state.js';
import {createOrchard} from '../src/orchard-state.js';
import {createRiver} from '../src/river-state.js';
import {createGrove,grovePoints} from '../src/grove-state.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

test('池塘三条鱼的日常航线都能游开，深水和两侧浅湾互不挤占',()=>{
 const pond=createPond(),young=createPondYoung();
 const others=makePondNeighbors({Group},()=>({root:new Group(),pose(){}}));
 const fish=[pond.fish,...others.map(a=>a.resident)];
 const swimmers=[...fish,...young.ducks,pond.frog,young.tadpoles[0]];
 const bands=swimmers.map(()=>[Infinity,-Infinity]);
 for(let n=0;n<120*30;n++){
  pond.step(1/30,true);
  for(const actor of others)actor.place(pond.time);
  young.step(1/30,true,pond.frog,pond.busy);
  for(const [i,a] of swimmers.entries()){
   assert.ok(Math.hypot(a.x/bounds.x,(a.z-bounds.cz)/bounds.z)<.91);
   bands[i][0]=Math.min(bands[i][0],a.x);
   bands[i][1]=Math.max(bands[i][1],a.x);
  }
  for(const small of others)assert.ok(dist(small.resident,pond.fish)>.72);
 }
 for(const [i,min] of [5.52,1.46,1.62,3.52,3.52,3.4,4.5].entries()){
  assert.ok(bands[i][1]-bands[i][0]>min,'日常游动或跳跃横跨水道 '+i);
 }
 const den=frogBank[2];
 assert.ok(Math.abs(den.y-groundHeight(den.x,den.z))<.02,'避雪叶口接在新岸线上');
});

test('两只鸭子从环线各段出发，雨雪中划向前岸再回来也各留一条水道',()=>{
 for(const weather of ['snow','rain']){
  const pond=createPondYoung();
  pond.setWeather(weather);
  for(let start=0;start<75;start++){
   for(let i=0;i<15;i++)pond.step(1/30,true);
   pond.weatherPaddle();
   for(let i=0;i<144;i++){
    pond.step(1/30,true);
    assert.ok(dist(...pond.ducks)>.60,'结伴划水和回程时不可对穿 '+weather+' '+start);
   }
  }
 }
});

test('草原、河岸和果园按实际走出的路程验收，镜头的缩放不参与计数',()=>{
 const grass=createSavanna(),orchard=createOrchard(),river=createRiver(undefined,{groundAt:groundHeight});
 const rows=[[grass.elephant,1.40],[grass.lion,.80],[orchard.cat,1.37],
  [orchard.dog,2.38],[river.rhino,.90],[river.hippo,.90],[river.turtle,.56]];
 const spans=rows.map(()=>[Infinity,-Infinity,Infinity,-Infinity]);
 for(let n=0;n<48*30;n++){
  grass.step(1/30,true);orchard.step(1/30,true);river.step(1/30,true);
  for(const [i,[a]] of rows.entries()){
   const b=spans[i];
   spans[i]=[Math.min(a.x,b[0]),Math.max(a.x,b[1]),Math.min(a.z,b[2]),Math.max(a.z,b[3])];
  }
 }
 for(const [i,[,min]] of rows.entries()){
  const [x0,x1,z0,z1]=spans[i];
  assert.ok(Math.hypot(x1-x0,z1-z0)>min,'实际活动范围 '+i);
 }
});

test('林缘小鸟能在两根加长的枝头之间往返，蛙石与荷叶也保留起跳空间',()=>{
 const g=createGrove(),[a,b]=grovePoints.branches;
 assert.ok(dist(a,b)>2.5);
 g.tapGrass(0);
 for(let i=0;i<130;i++)g.step(1/60,true);
 assert.equal(g.bird.perch,1);
 assert.ok(dist(g.bird,b)<.01);
 assert.ok(dist(...sites)>3.15);
});
