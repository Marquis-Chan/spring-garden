import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeMoonBear} from '../src/asia-bear-owl.js';
import {createAsia,asiaPoints} from '../src/asia-state.js';
import {makeAsiaDiorama} from '../src/asia-diorama.js';
import {makeRhino} from '../src/river-rhino.js';
import {createRiver} from '../src/river-state.js';
import {createCroc,makeCrocView} from '../src/croc.js';
import {groundMonkeyFoot,createRainforest} from '../src/rainforest-state.js';
import {createCoast} from '../src/coast-state.js';
import {createGumGround} from '../src/gum-ground-state.js';
import {makeGumGround} from '../src/gum-ground.js';

test('四足动物两侧都在抬脚时前送、支撑时后推，正负步相一致',()=>{
 const bear=makeMoonBear(T,()=>0),rhino=makeRhino(T,()=>0);
 const croc=createCroc(),view=makeCrocView(new T.Scene());
 function feet(actor,names){
  return names.flatMap(n=>actor.root.getObjectsByProperty('name',n)).map(f=>f.position.clone());
 }
 const samples={
  月牙熊(stride){bear.pose({stride,gait:1});return feet(bear,['前掌 掌','后足 掌']);},
  犀牛(stride){rhino.pose({stride,gait:1});return feet(rhino,['前脚','后脚']);},
  小鳄鱼(stride){
   croc.croc.time+=.01;Object.assign(croc.croc,{stride,motion:1});view.tick(croc);
   return feet(view,['脚掌']);
  },
  小猴(stride){
   return [-1,1].flatMap(side=>[true,false].map(front=>{
    const {lift,z}=groundMonkeyFoot(1,stride,side,front);return {y:lift,z};
   }));
  }
 };
 for(const [name,sample] of Object.entries(samples))for(const start of [-2,-1,0,1]){
  const a=sample((start+.25)*Math.PI),b=sample((start+.75)*Math.PI);
  assert.equal(a.length,4);
  const raised=a.map((p,i)=>p.y+b[i].y>.04);
  assert.equal(raised.filter(Boolean).length,2,name);
  for(const [i,p] of a.entries())assert.ok((b[i].z-p.z)*(raised[i]?1:-1)>.035,name+' 脚 '+i);
 }
});

// 只检查主动向前的路线，抢果退让、躲猫猫和原地摇摆有意保留倒步。
function follow(model,actor,seconds,label){
 let path=0,reverse=0;
 for(let i=0;i<seconds*60;i++){
  const {x,z}=actor;model.step(1/60,true);
  const dx=actor.x-x,dz=actor.z-z;
  path+=Math.hypot(dx,dz);
  reverse+=Math.max(0,-dx*Math.sin(actor.yaw)-dz*Math.cos(actor.yaw));
 }
 assert.ok(path>.05,label+' 没走动');
 assert.ok(reverse<.005,label+' 倒行距离 '+reverse);
}
test('孔雀啄食往返、犀牛挪步、地猴捡香蕉和企鹅游泳都沿面朝方向前进',()=>{
 const asia=createAsia(),river=createRiver(),jungle=createRainforest();
 asia.tapPeacockSeeds();follow(asia,asia.peacock,3,'孔雀');
 assert.equal(asia.peacock.z,asiaPoints.peacock.z);
 river.tapGrass(0);follow(river,river.rhino,5,'犀牛');
 // 在小猴刚开始闲逛的途中落果，覆盖来不及停脚就回头的时机。
 for(let i=0;i<90;i++)jungle.step(1/60,true);
 jungle.tapDropBanana();follow(jungle,jungle.groundMonkey,9,'地猴');
 for(const i of [0,1]){
  const coast=createCoast(),penguin=coast.penguins[i];
  coast.tapRamp(i);follow(coast,penguin,10,'企鹅入水绕圈');
  coast.tapStone(i);follow(coast,penguin,2,'企鹅回岸');
  assert.equal(penguin.phase,'land');
 }
});

test('刺猬探出洞口、出洞和回窝时对角迈步，脚掌不跟随背部悬浮',()=>{
 const model=createGumGround(()=>{}),view=makeGumGround(new T.Group());
 const paws=view.hints.hedgehog.getObjectsByProperty('name','踩着落叶的小脚');
 const seen=new Set(),point=new T.Vector3();
 for(let i=0;i<610;i++){
  if(i===164)model.tap('hedgehog');
  model.step(1/60,i>330);view.tick(model);
  const b=model.hedgehog;
  if(b.gait<.2||!b.visible)continue;
  const heights=paws.map(p=>p.getWorldPosition(point).y);
  assert.equal(heights.length,4);
  assert.ok(Math.abs(Math.min(...heights)-.019)<.001);
  if(Math.max(...heights)>.026)seen.add(b.action);
 }
 for(const step of ['peek','out','home-turn','home'])assert.ok(seen.has(step),step);
});

test('月牙熊吃叶、吃落果和抢果都从前掌平顺送嘴，食物逐口变小',()=>{
 const view=makeAsiaDiorama(new T.Scene(),asiaPoints,()=>.38),bear=makeMoonBear(T,()=>.38);
 for(const kind of ['leaf','fruits','sharedFruit']){
  const model=createAsia(),s=model.bear;
  const food=kind==='fruits'?model.fruits[0]:model[kind];
  const mesh=kind==='fruits'?view.hintNodes.fruits[0]:view.hintNodes[kind];
  if(kind==='leaf')model.tapBear();
  else if(kind==='fruits')model.tapFruit(0);
  else model.tapSharedFruit();
  let size=1,bites=0;
  for(let i=0;i<210;i++){
   const before=mesh.position.clone(),phase=food.phase;
   model.step(1/60,true);
   bear.root.position.set(s.x,s.y,s.z);bear.root.rotation.y=s.yaw;
   bear.pose(s);view.tick(model,bear);
   if(food.phase==='held')assert.ok(mesh.position.distanceTo(bear.paw.getWorldPosition(new T.Vector3()))<.001);
   if(food.phase!=='mouth')continue;
   if(phase==='held')assert.ok(mesh.position.distanceTo(before)<.012,kind+' 交接跳动');
   assert.ok(mesh.scale.x<=size,kind+' 吃下去又长回来了');
   size=mesh.scale.x;bites++;
   assert.ok(mesh.position.distanceTo(bear.mouth.getWorldPosition(new T.Vector3()))<.08*size);
  }
  assert.ok(bites>18&&size<.13);assert.equal(mesh.visible,false);
 }
});
