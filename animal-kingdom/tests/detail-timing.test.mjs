import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createOrchard} from '../src/orchard-state.js';
import {makeCorgi,makeCat} from '../src/orchard-actors.js';
import {createBamboo} from '../src/bamboo-state.js';
import {createIce} from '../src/ice.js';

const dt=1/60;
function advance(state,seconds,...args){
 for(let frame=0;frame<Math.ceil(seconds/dt);frame++)state.step(dt,...args);
}
function place(model,state){
 model.root.position.set(state.x,state.y,state.z);
 model.root.rotation.y=state.yaw;model.pose(state);
}

test('柯基背对果子时先转身走近，鼻尖碰到同一个果子才滚',()=>{
 const corgi=makeCorgi(T),contacts=[];
 const orchard=createOrchard(event=>{
  if(event.type!=='dog-nudge')return;
  place(corgi,orchard.dog);
  const nose=corgi.root.getObjectByName('Rounded nose').getWorldPosition(new T.Vector3());
  contacts.push(event.id);
  assert.ok(nose.distanceTo(new T.Vector3(event.x,event.y,event.z))<.20);
 });
 orchard.dog.yaw=1.8;
 orchard.tapApple(1);advance(orchard,1,true);
 const apple=orchard.apples[1],landed=[apple.x,apple.y,apple.z];
 assert.equal(apple.phase,'waiting');assert.deepEqual(contacts,[]);
 advance(orchard,1,true);assert.deepEqual([apple.x,apple.y,apple.z],landed);
 advance(orchard,12,true);assert.deepEqual(contacts,[1]);assert.equal(apple.phase,'basket');
});

test('猫在前爪够到穗尖时才拨草，入夜松手回到原位',()=>{
 const touches=[],catModel=makeCat(T);
 const orchard=createOrchard(e=>{
  if(e.type!=='cat-toy-touch')return;
  // 事件在同一帧满幅处发生，穗尖在前掌附近。
  place(catModel,orchard.cat);
  const tip=new T.Vector3(e.x,e.y,e.z);
  const paws=['Left','Right'].map(side=>catModel.root.getObjectByName(side+' front cat paw'));
  assert.ok(paws.some(p=>p?.getWorldPosition(new T.Vector3()).distanceTo(tip)<.12));
  touches.push(e);
 });
 orchard.tapToy();orchard.guideToy(.96,.90);advance(orchard,2,true);
 assert.deepEqual(touches.map(e=>e.move),['stand']);
 orchard.guideToy(-.42,.46);advance(orchard,1.5,true);
 assert.deepEqual(touches.map(e=>e.move),['stand','bat']);
 orchard.setNight(true);advance(orchard,3,true);
 assert.equal(orchard.toy.phase,'rest');assert.equal(orchard.cat.sleep,1);
 assert.equal(touches.length,2);
});

test('夜色在别处也会推进熊猫入睡与北极熊回洞，夜点没有叫声',()=>{
 const events=[],ice=createIce(e=>events.push(e)),bamboo=createBamboo();
 ice.tapCave();advance(ice,5,true);
 assert.equal(ice.bear.phase,'outside');
 ice.tapFish(1);ice.setNight(true);
 advance(ice,10,false);advance(bamboo,5,false,true);
 assert.equal(ice.bear.phase,'den');assert.equal(ice.bear.sleep,1);
 assert.ok(ice.fish.every(f=>f.mode==='swim'&&!ice.canFish(f.index)));
 assert.ok(bamboo.bears.every(b=>b.sleep===1));
 const before=events.length;ice.tapBear();ice.tapCave();
 assert.ok(events.slice(before).every(e=>e.type==='polar-bear-sleep'));
 ice.setNight(false);ice.tapCave();advance(ice,1.85,true);
 assert.ok(ice.bear.sleep<.20);assert.notEqual(ice.bear.phase,'den');
});
