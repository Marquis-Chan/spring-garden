import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {groundHeight} from '../src/diorama.js';
import {createPlayKeys} from '../src/play-keys.js';
import {makeMonkey} from '../src/rainforest-actors.js';
import {createRainforest,rainPoints} from '../src/rainforest-state.js';
import {slidePoint,slideSurface} from '../src/rainforest-slide.js';
import {makeRainforestSlide} from '../src/rainforest-slide-view.js';

function setup(){
  const events=[],rain=createRainforest(e=>events.push(e),{groundAt:groundHeight});
  const keys=createPlayKeys({rainforest:rain});
  function until(predicate,active=true){
    for(let i=0;i<1500;i++){
      if(predicate())return;
      rain.step(1/60,active);
    }
    assert.fail('Timed out in '+rain.slide.phase);
  }
  return {events,rain,keys,until};
}

test('一次轻点能完整滑下来，落地才发声，树上的伙伴接着低头看',()=>{
  const {rain,events,until}=setup(),sampler=[];
  rain.tapSlide();
  until(()=>{
    sampler.push(rain.slide.phase);
    if(rain.slide.phase!=='landed')assert.ok(!events.some(e=>e.type==='monkey-call'));
    return rain.slide.phase==='landed';
  });
  assert.deepEqual([...new Set(sampler)],['approach','climb','ready','slide','landed']);
  assert.equal(events.filter(e=>e.type==='monkey-call').length,1);
  assert.equal(events.filter(e=>e.reason==='slide-land').length,1);
  until(()=>rain.slide.leafKick>.5);
  until(()=>events.some(e=>e.type==='monkey-look-down'));
  until(()=>rain.slide.phase==='idle');
  const g=rain.groundMonkey,home=rainPoints.groundMonkey;
  assert.ok(Math.hypot(g.x-home.x,g.z-home.z)<.006);
});

test('提前按空格可以出发，滑行中连按只重玩一次，绕行时不抄近路穿木头',()=>{
  const {rain,keys,until,events}=setup();
  assert.equal(keys.press('rainforest'),false);
  rain.tapSlide();assert.ok(keys.press('rainforest'));
  until(()=>rain.slide.phase==='slide');
  for(let i=0;i<12;i++)assert.ok(keys.press('rainforest'));
  until(()=>{
    if(rain.slide.phase==='return'){
      const {x,y,z}=rain.groundMonkey;
      assert.ok(slideSurface(x,z,groundHeight)-y<.015);
    }
    return rain.slide.phase==='idle';
  });
  assert.equal(events.filter(e=>e.type==='monkey-call').length,2);
  assert.equal(keys.press('rainforest'),false);
});

test('香蕉和滑梯共享同一只地猴，两种触发顺序都能完成',()=>{
  for(const first of ['banana','slide']){
    const {rain,events,until}=setup();
    if(first==='banana'){
      rain.tapDropBanana();until(()=>rain.dropBanana.phase==='held');
      rain.tapSlide();assert.equal(rain.slide.phase,'idle');assert.ok(rain.slideRequested);
      until(()=>rain.slide.phase==='approach');assert.equal(rain.dropBanana.phase,'spent');
    }else{
      rain.tapSlide();until(()=>rain.slide.phase==='ready');rain.tapDropBanana();
      until(()=>rain.dropBanana.phase==='ground');
      until(()=>rain.slide.phase==='idle');assert.equal(rain.dropBanana.phase,'ground');
    }
    until(()=>events.some(e=>e.type==='ground-monkey-mouth')&&events.some(e=>e.type==='monkey-call'&&e.animal==='groundMonkey'));
  }
});

test('每个阶段都可以离场或入夜，取消重玩后安静落地并回到原位',()=>{
  for(const phase of ['approach','climb','ready','slide','landed','return']){
    for(const night of [false,true]){
      const {rain,events,keys,until}=setup();
      rain.tapSlide();until(()=>rain.slide.phase===phase);keys.press('rainforest');
      const before=events.length;
      if(night)rain.setNight(true);else assert.ok(keys.leave('rainforest'));
      assert.equal(keys.active('rainforest'),false);
      until(()=>rain.slide.phase==='idle',night);
      assert.ok(!events.slice(before).some(e=>e.type==='monkey-call'));
      if(night){
        until(()=>rain.groundMonkey.sleep>.95);rain.tapSlide();
        assert.equal(events.at(-1).type,'sleep');assert.equal(rain.slide.phase,'idle');
      }
    }
  }
});

test('按实际模型抽查爬坡和下滑时的四肢、臀部和尾巴，木面与着陆地形连续',()=>{
  const {rain,until}=setup();
  const surface=(x,z)=>slideSurface(x,z,groundHeight);
  const model=makeMonkey(T,{ground:true,scale:.87,surfaceAt:surface});
  const view=makeRainforestSlide(new T.Group(),groundHeight);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(let u=-1.46;u<1.95;u+=.031){
    const p=slidePoint(u,0,groundHeight);ray.ray.origin.set(p.x,p.y+1,p.z);
    assert.ok(Math.abs(ray.intersectObject(view.trunk)[0].point.y-p.y)<.013);
  }
  rain.tapSlide();
  const point=new T.Vector3();let frames=0;
  until(()=>{
    if(rain.groundMonkey.followSurface&&frames++%4===0){
      const g=rain.groundMonkey;model.root.position.set(g.x,g.y,g.z);model.root.rotation.y=g.yaw;
      model.pose(g);model.root.updateMatrixWorld(true);
      model.root.traverse(part=>{
        if(!part.isMesh)return;
        const pos=part.geometry.attributes.position;
        for(let i=0;i<pos.count;i+=5){
          point.fromBufferAttribute(pos,i).applyMatrix4(part.matrixWorld);
          assert.ok(point.y-surface(point.x,point.z)>-.004,part.name+' '+rain.slide.phase);
        }
      });
    }
    return rain.slide.phase==='idle';
  });
  assert.ok(frames>150);
});
