import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createOrchard} from '../src/orchard-state.js';
import {makeCat,makeCorgi} from '../src/orchard-actors.js';
import {catToyRest} from '../src/cat-toy.js';

const dt=1/60;
function advance(game,seconds){
 for(let i=0;i<Math.ceil(seconds/dt);i++)game.step(dt,true);
}

for(const [move,x,y] of [['pounce',0,.04],['bat',-.48,.52],['stand',.23,.98]]){
 test('逗猫草势位 '+move+'，猫爪碰到当前草尖才抖落草芒',()=>{
  const model=makeCat(T),touches=[];
  const orchard=createOrchard(e=>{
   if(e.type!=='cat-toy-touch')return;
   touches.push(e.move);
   model.root.position.set(orchard.cat.x,orchard.cat.y,orchard.cat.z);
   model.root.rotation.y=orchard.cat.yaw;model.pose(orchard.cat);
   const positions=['Left','Right'].map(side=>model.root.getObjectByName(side+' front cat paw').getWorldPosition(new T.Vector3()));
   const tip=new T.Vector3(e.x,e.y,e.z);
   assert.ok(positions.some(p=>p.distanceTo(tip)<.12));
   const head=model.root.getObjectByName('Cat head');
   const towardTip=tip.clone().sub(head.getWorldPosition(new T.Vector3())).normalize();
   assert.ok(head.getWorldDirection(new T.Vector3()).dot(towardTip)>.85);
   for(const side of ['Left','Right']){
    const paw=model.root.getObjectByName(side+' rear cat paw').getWorldPosition(new T.Vector3());
    assert.ok(Math.abs(paw.y-orchard.cat.y-.041)<.012);
   }
  });
  orchard.tapToy(.31);orchard.guideToy(x,y);advance(orchard,1.8);
  assert.deepEqual(touches,[move]);
 });
}

test('快速移开不会隔空抓草，切到夜晚停止玩耍',()=>{
 const events=[],orchard=createOrchard(e=>events.push(e));
 orchard.tapToy();orchard.guideToy(-.76,.5);
 for(let i=0;i<120 && orchard.cat.toyReach<.3;i++)orchard.step(dt,true);
 assert.ok(orchard.cat.toyReach>=.3);
 orchard.guideToy(.86,.96);advance(orchard,.46);
 assert.ok(!events.some(e=>e.type==='cat-toy-touch'));
 orchard.setNight(true);advance(orchard,3);
 assert.equal(orchard.toy.phase,'rest');
 assert.equal(orchard.cat.toyReach,0);
 assert.equal(orchard.cat.toyRear,0);
});

test('放下的穗尖和木柄给柯基追最左苹果的完整转身留出空间',()=>{
 const {x,y,z}=catToyRest,dog=makeCorgi(T),orchard=createOrchard();
 const stem=new T.Line3(new T.Vector3(x,y,z),new T.Vector3(x+.39,y-.45,z+.067));
 const vertex=new T.Vector3(),closest=new T.Vector3();
 orchard.tapApple(0);
 for(let i=0;i<600;i++){
  orchard.step(dt,true);
  if(i%5)continue;
  const pose=orchard.dog;
  dog.root.position.set(pose.x,pose.y,pose.z);dog.root.rotation.y=pose.yaw;dog.pose(pose);
  dog.root.updateMatrixWorld(true);
  dog.root.traverse(part=>{
   if(!part.visible||!part.isMesh)return;
   const points=part.geometry.attributes.position;
   for(let j=0;j<points.count;j+=11){
    vertex.fromBufferAttribute(points,j).applyMatrix4(part.matrixWorld);
    stem.closestPointToPoint(vertex,true,closest);
    assert.ok(closest.distanceTo(vertex)>.15);
   }
  });
 }
});
