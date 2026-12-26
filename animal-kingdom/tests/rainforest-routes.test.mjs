import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createRainforest,rainPoints} from '../src/rainforest-state.js';
import {groundHeight} from '../src/diorama.js';
import {makeSloth,makeMonkey} from '../src/rainforest-actors.js';
import {slideSurface} from '../src/rainforest-slide.js';
import {macawPerches} from '../src/macaw.js';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

test('雨林沿枝扩展，两猴和巨嘴鸟走到远端，树懒换握时始终至少两爪扣住树枝',()=>{
  const rain=createRainforest(),rig=makeSloth(T),probe=new T.Vector3();
  const spans={monkey:0,groundMonkey:0,toucan:0};
  let left=Infinity,right=-Infinity;
  for(let i=0;i<35*60;i++){
    rain.step(1/60,true);
    for(const id of Object.keys(spans)){
      const from=id==='groundMonkey'?rainPoints[id]:rainPoints[id+'Branches'][0];
      spans[id]=Math.max(spans[id],gap(rain[id],from));
    }
    const actor=rain.sloth;
    left=Math.min(left,actor.x);right=Math.max(right,actor.x);
    if(actor.crawl<0)continue;
    rig.root.position.copy(actor);rig.root.rotation.y=actor.yaw;rig.pose(actor);
    let locked=0;
    for(const claw of rig.fixedGrip){
      claw.getWorldPosition(probe);
      assert.ok(Math.abs(probe.x-rainPoints.sloth.x)<=rainPoints.slothSupport.halfWidth);
      if(Math.abs(probe.z-rainPoints.slothSupport.z)<.001)locked++;
    }
    assert.ok(locked>=2);
  }
  assert.ok(spans.monkey>1.58 && spans.groundMonkey>1.21 && spans.toucan>1.60);
  assert.ok(right-left>.57 && gap(...macawPerches)>3.30);
  rain.setNight(true);
  for(let i=0;i<5*60;i++)rain.step(1/60,true);
  for(const name of [...Object.keys(spans),'sloth'])assert.equal(rain[name].sleep,1);
});

test('地猴沿左侧散步往返，手指不擦进滑梯上坡面',()=>{
  const rain=createRainforest(()=>{},{groundAt:groundHeight});
  const rig=makeMonkey(T,{ground:true,scale:.87}),point=new T.Vector3();
  for(let i=0;i<15*60;i++){
    rain.step(1/60,true);
    if(i%3)continue;
    const actor=rain.groundMonkey;
    rig.root.position.copy(actor);rig.root.rotation.y=actor.yaw;rig.pose(actor);
    rig.root.updateMatrixWorld(true);
    for(const finger of rig.root.getObjectsByProperty('name','Curved monkey finger')){
      const positions=finger.geometry.attributes.position;
      for(let k=0;k<positions.count;k+=3){
        point.fromBufferAttribute(positions,k).applyMatrix4(finger.matrixWorld);
        const {x,y,z}=point,wood=slideSurface(x,z,groundHeight);
        if(wood>groundHeight(x,z))assert.ok(y>=wood-.002);
      }
    }
  }
});
