import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createPond,sites} from '../src/state.js';
import {makeFrog} from '../src/animals.js';
import {createPlayKeys} from '../src/play-keys.js';
import {makePlaySound,playSounds} from '../src/play-sounds.js';

function setup(dt=1/60){
 const events=[],pond=createPond(e=>events.push(e)),keys=createPlayKeys({pond});
 const advance=seconds=>{
  for(let i=0;i<Math.ceil(seconds/dt);i++)pond.step(dt,true);
 };
 return {pond,events,keys,advance};
}

test('两边起跳都在鼻尖碰到泡泡时破开，落地时才奖励第三跳',()=>{
 const {pond,events,advance}=setup(1/120);
 const model=makeFrog(T),point=new T.Vector3();
 for(let i=0;i<3;i++){
  pond.tapBubble();
  for(let frame=0;frame<125&&pond.bubble.phase!=='burst';frame++)advance(1/120);
  assert.equal(pond.bubble.phase,'burst');assert.equal(pond.bubble.count,i+1);
  const f=pond.frog,b=pond.bubble;
  assert.ok(f.air>.9);assert.equal(f.site,i%2);
  model.root.position.set(f.x,f.y,f.z);model.root.rotation.y=f.yaw;model.pose(f);
  const nose=model.root.getObjectByName('Continuous muzzle'),v=nose.geometry.attributes.position;
  model.root.updateMatrixWorld(true);
  let distance=Infinity;
  for(let j=0;j<v.count;j++)distance=Math.min(distance,point.fromBufferAttribute(v,j).applyMatrix4(nose.matrixWorld).distanceTo(b));
  assert.ok(Math.abs(distance-.37)<.032,'鼻尖碰到泡膜 '+distance);
  assert.ok(!events.some(e=>e.type==='call'));
  advance(.61);
  assert.equal(f.site,1-i%2);assert.equal(f.y,sites[f.site].y);
 }
 assert.equal(events.filter(e=>e.type==='call').length,1);
 assert.equal(events.filter(e=>e.type==='bubble-pop').length,3);
 assert.ok(pond.bubble.celebrate>0&&pond.frog.throat>0);
});

test('提前连按只多一跳，空格在小游戏结束后交回昼夜',()=>{
 for(const dt of [1/60,1/20]){
  const {pond,keys,advance}=setup(dt);
  assert.equal(keys.press('pond'),false);
  pond.tapBubble();advance(.61);
  for(let i=0;i<10;i++)assert.ok(keys.press('pond'));
  advance(4);
  assert.equal(pond.frog.site,0);assert.equal(pond.bubble.count,2);
  assert.ok(keys.active('pond'));advance(11);
  assert.equal(keys.press('pond'),false);
 }
});

test('普通跳跃中点泡泡会等青蛙落稳，切雪、离场、退出都能取消后续跳跃',()=>{
 for(const exit of ['snow','leave','escape','site']){
  const {pond,events,advance,keys}=setup();
  pond.playSite(1);advance(.4);pond.tapBubble();advance(1.16);
  assert.equal(pond.frog.site,1);assert.ok(pond.busy);keys.press('pond');
  if(exit==='snow')pond.setWeather('snow');
  if(exit==='leave')pond.foreground(false);
  if(exit==='escape')keys.leave('pond');
  if(exit==='site')pond.playSite(0);
  advance(5);
  assert.ok(!keys.active('pond'));assert.ok(!events.some(e=>e.type==='bubble-pop'));
  if(exit==='snow')assert.ok(pond.sheltered&&!pond.bubble.visible);
  else assert.equal(pond.frog.site,0);
 }
});

test('木板、泡泡、果荚、草叶和水花都有短包络，振幅和持续时间受控',()=>{
 const context={sampleRate:44100,createBuffer(channels,n){const samples=new Float32Array(n);return {getChannelData:()=>samples};}};
 const signals=playSounds.map(kind=>makePlaySound(context,kind).getChannelData(0));
 for(const samples of signals){
  assert.ok(samples.length<=context.sampleRate*.40);
  const peak=Math.max(...samples.map(Math.abs));
  assert.ok(peak>.15&&peak<.7);
  assert.equal(samples[0],0);assert.ok(Math.abs(samples.at(-1))<.003);
 }
 assert.notDeepEqual(signals[0],signals[1]);
});

test('慢慢点也能凑齐三跳，改玩引鱼就交还空格和青蛙问候',()=>{
 const {pond,events,keys,advance}=setup();
 for(let i=0;i<3;i++){
  pond.tapBubble();advance(13);
  assert.equal(keys.active('pond'),false);
 }
 assert.equal(events.filter(e=>e.type==='bubble-celebrate').length,1);
 pond.tapBubble();advance(1.6);
 pond.guide({x:pond.frog.x+.33,z:pond.frog.z+.55});advance(4);
 assert.equal(keys.active('pond'),false);assert.equal(pond.greetingCount,1);
});
