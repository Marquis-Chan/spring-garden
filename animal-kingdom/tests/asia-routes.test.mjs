import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {asiaPoints,createAsia} from '../src/asia-state.js';
import {makeTiger} from '../src/asia-actors.js';
import {makeMoonBear} from '../src/asia-bear-owl.js';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const advance=(forest,seconds)=>{
  for(let i=0;i<seconds*60;i++)forest.step(1/60,true);
};

test('林道两头实走一米以上，虎、熊与合屏孔雀各留转身距离，走远不加速',()=>{
  const forest=createAsia();
  const paths=[forest.bear,forest.tiger,forest.peacock].map(actor=>({actor,x:actor.x,z:actor.z,stops:[]}));
  for(let i=0;i<36*60;i++){
    forest.step(1/60,true);
    assert.ok(gap(forest.bear,forest.tiger)>2.15);
    assert.ok(gap(forest.tiger,forest.peacock)>2.52);
    for(const path of paths){
      const {actor,x,z}=path;
      const speed=gap(actor,path)*60;
      assert.ok(speed<.82);
      const forward=(actor.x-x)*Math.sin(actor.yaw)+(actor.z-z)*Math.cos(actor.yaw);
      assert.ok(forward>=-.0001);
      if(speed<.001&&(!path.stops.length||gap(actor,path.stops.at(-1))>.05))path.stops.push({x,z});
      path.x=actor.x;path.z=actor.z;
    }
  }
  for(const [i,path] of paths.entries()){
    assert.ok(path.stops.length>=3);
    assert.ok(gap(path.stops[1],path.stops[2])>[1.32,1.92,1.22][i]);
  }
});

test('从远端抢果还要等虎掌和熊掌实际碰到，果子只吃一次',()=>{
  for(const delay of [7,15,28,32]){
    const events=[];
    const forest=createAsia(e=>events.push(e));
    const tiger=makeTiger(T),bear=makeMoonBear(T,()=>asiaPoints.floor);
    advance(forest,delay);
    forest.tapSharedFruit();
    let checked=0;
    for(let frame=0;frame<300;frame++){
      events.length=0;
      const prev=[{...forest.tiger},{...forest.bear}];
      forest.step(1/60,true);
      assert.ok(gap(prev[0],forest.tiger)*60<2.18);
      assert.ok(gap(prev[1],forest.bear)*60<1.98);
      for(const event of events){
        const actor=event.type==='shared-fruit-tiger-touch'?[tiger,forest.tiger,tiger.fruitPaw]:
          event.type==='shared-fruit-bear-pick'?[bear,forest.bear,bear.paw]:null;
        if(!actor)continue;
        const [rig,state,contact]=actor;
        rig.root.position.copy(state);
        rig.root.rotation.y=state.yaw;
        rig.pose(state);
        assert.ok(contact.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3().copy(event))<.012);
        checked++;
      }
    }
    assert.equal(checked,2);
    assert.equal(forest.sharedFruit.phase,'spent');
  }
});

test('孔雀从林道远端往返啄食，天黑途中取消未啄的种子，角鸮飞到拉开的另一枝',()=>{
  for(const interrupt of [false,true]){
    const events=[], forest=createAsia(e=>events.push(e));
    advance(forest,23);
    assert.ok(gap(forest.peacock,asiaPoints.peacockFeedStop)>1);
    forest.tapPeacockSeeds();
    advance(forest,.36);
    if(!interrupt)advance(forest,4);
    forest.setNight(true);
    advance(forest,12);
    assert.equal(events.filter(e=>e.type==='peacock-peck').length,interrupt?0:2);
    assert.equal(forest.peacock.sleep,1);
    assert.equal(gap(forest.peacock,asiaPoints.peacockPerch),0);
    assert.ok(gap(forest.owl,asiaPoints.owlPerches[0])>2.58);
  }
});
