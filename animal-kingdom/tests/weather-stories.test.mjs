import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createOrchard} from '../src/orchard-state.js';
import {createOrchardRabbits} from '../src/orchard-rabbits.js';
import {createSavanna} from '../src/savanna-state.js';
import {createRiver} from '../src/river-state.js';
import {riverPoints} from '../src/river-state.js';
import {createCroc} from '../src/croc.js';
import {createAsia} from '../src/asia-state.js';
import {createRainforest} from '../src/rainforest-state.js';
import {createCoast} from '../src/coast-state.js';
import {createOcean} from '../src/ocean-state.js';
import {createIce} from '../src/ice.js';
import {createEucalyptus} from '../src/eucalyptus-state.js';
import {createBamboo} from '../src/bamboo-state.js';
import {createRanch} from '../src/ranch-state.js';
import * as storiesModule from '../src/weather-stories.js';

const makers={orchard:createOrchard,family:createOrchardRabbits,savanna:createSavanna,river:createRiver,croc:createCroc,asia:createAsia,rainforest:createRainforest,coast:createCoast,ocean:createOcean,ice:createIce,gum:createEucalyptus,bamboo:createBamboo,ranch:createRanch};
const names=['orchard','savanna','river','asia','rainforest','coast','ocean','ice','eucalyptus','bamboo','ranch'];
function setup(){
 const events=[],contacts=[];
 const models=Object.fromEntries(Object.entries(makers).map(([k,f])=>[k,f(e=>events.push(e))]));
 const s=storiesModule.createWeatherStories({scene:new Scene(),models,onContact:(p,w)=>contacts.push([p,w])});
 const advance=(n,night=false)=>{for(let i=0;i<n*30;i++){
  for(const [k,m] of Object.entries(models)){
   if(k==='croc')m.step(1/30,true,[]);
   else m.step(1/30,true,night);
  }
  models.river.poseBird(1/30,true,{branch:{...riverPoints.birdPerch,yaw:0},
   hippo:{...models.river.hippo,y:1.27},rhino:{...models.river.rhino,y:1.67}});
  s.step(1/30);
 }};
 return {s,models,advance,events,contacts};
}
test('every habitat offers a local replay point, sunny scenes retire all weather targets',()=>{
 const {s}=setup();
 for(const name of names)for(const weather of ['rain','snow']){
  s.sync(name,weather,false);
  const f=s.focus();assert.ok(f?.kind,name+' '+weather);
  assert.ok(Number.isFinite(f.point.x+f.point.y+f.point.z));
 }
 s.sync('river','clear',false);assert.deepEqual(s.targets(),[]);assert.equal(s.focus(),null);
});
test('warm habitats preserve active nocturnal animals while sleeping neighbours stay quiet',()=>{
 const {s,events,advance,models}=setup();
 models.savanna.setNight(true);s.sync('savanna','snow',true);s.tap(s.focus());advance(8,true);
 assert.ok(events.some(e=>e.type==='lion-returns-pod'));assert.equal(models.savanna.zebra.notice,0);
 models.gum.setNight(true);s.sync('eucalyptus','rain',true);s.tap(s.focus());advance(3,true);
 assert.ok(events.some(e=>e.type==='koala-feed'));assert.ok(!events.some(e=>e.type==='silvereye-flight'));
});
test('physical rain invitations replay three times without duplicating ownership',()=>{
 const {s,events,advance,models}=setup();
 for(const [site,type,seconds] of [['savanna','water-hit',8],['river','river-bird-land',8],
  ['eucalyptus','koala-feed',8],['bamboo','panda-taste',8],['ranch','ranch-grain-eaten',14]]){
  s.sync(site,'rain',false);
  for(let i=0;i<3;i++){
   const before=events.length;s.tap(s.focus());advance(seconds);
   assert.ok(events.slice(before).some(e=>e.type===type&&(site!=='river'||e.site==='rhino')),site+' '+i);
  }
 }
 assert.ok(models.ranch.props[1].seeds.every(seed=>seed.amount>=0&&seed.amount<=1));
});
test('rain on the fern hits once before the peacock eats, a second tap cannot issue a second meal',()=>{
 const {s,advance,events,contacts}=setup();s.sync('asia','rain',false);
 assert.equal(s.tap(s.focus()),true);s.tap(s.focus());advance(.3);
 assert.equal(contacts.length,0);advance(6);
 assert.equal(contacts.length,1);assert.ok(events.some(e=>e.type==='peacock-peck'));
});
test('weather switching cancels delayed invitation and snowy branch never wakes sleeping animals',()=>{
 const {s,advance,events,models}=setup();s.sync('asia','rain',false);s.tap(s.focus());
 models.rainforest.setNight(true);s.sync('rainforest','snow',true);s.tap(s.focus());advance(5,true);
 assert.equal(models.rainforest.berry.phase,'branch');
 assert.ok(!events.some(e=>['peacock-peck','berry-drop','sleep'].includes(e.type)));
});
test('orchard insects land under cover, stay there through repeated taps and leave on a clear day',()=>{
 const {s,advance,models}=setup();s.sync('orchard','rain',false);advance(4);
 assert.equal(models.orchard.butterfly.sheltered,true);
 assert.ok(models.orchard.bees.every(b=>!b.visible));models.orchard.tapHive();models.orchard.tapButterfly();
 advance(5);assert.equal(models.orchard.butterfly.sheltered,true);
 s.sync('orchard','clear',false);advance(9);assert.equal(models.orchard.butterfly.sheltered,false);
 assert.ok(models.orchard.bees.some(b=>b.visible));
});
test('sloth pulls the umbrella while the other claws remain on the bough; the ground monkey looks after the drop',()=>{
 const {s,advance,models,contacts}=setup();s.sync('rainforest','rain',false);s.tap(s.focus());
 advance(.98);assert.ok(models.rainforest.sloth.reach>.6);assert.ok(Math.abs(models.rainforest.sloth.gripY-.46)<1e-6);
 assert.equal(contacts.length,0);assert.equal(models.rainforest.groundMonkey.alert,0);
 advance(1.12);assert.equal(contacts.length,1);assert.ok(models.rainforest.groundMonkey.alert>.5);
});
test('daytime rain story in the orchard reaches the actual hanging drop before it falls',()=>{
 const {s,advance,models,contacts}=setup();s.sync('orchard','rain',false);s.tap(s.focus());
 advance(1.05);
 assert.equal(contacts.length,0);assert.ok(models.orchard.cat.toyReach>.84);
 assert.equal(models.orchard.dog.listenRain,0);advance(1.10);assert.equal(contacts.length,1);
 assert.ok(models.orchard.dog.listenRain>.4);assert.equal(models.orchard.basketCount,0);
});
test('雪垫和雪地脚印仍接住一片雪，白天小羊、夜里柯基只回应睡意',()=>{
 const {s,models,advance,events}=setup();
 models.ranch.setWeather('snow');s.sync('ranch','snow',false);
 s.tap(s.focus());advance(20);
 assert.ok(models.ranch.sheltered);
 assert.equal(models.ranch.insideCount,12);
 assert.equal(s.inspect().contacts,1);
 assert.equal(events.find(e=>e.type==='ranch-sleep')?.kind,'lamb');
 s.sync('ranch','snow',true);s.tap(s.focus());advance(3,true);
 assert.equal(s.inspect().contacts,2);
 assert.equal(events.filter(e=>e.type==='ranch-sleep').at(-1)?.kind,'dog');
 assert.ok(!events.some(e=>['ranch-follow-hop','ranch-call','ranch-dog-watch'].includes(e.type)));
});
test('carried rain makes a quiet landing without inviting a second meal, reduced motion shows the landing immediately',()=>{
 const {s,advance,events}=setup();
 s.sync('savanna','rain',false);s.sync('travel','rain',false);s.sync('asia','rain',false,true);
 advance(1/30);
 assert.equal(s.inspect().contacts,1);assert.ok(!events.some(e=>e.type==='peacock-peck'));
 advance(5);assert.equal(s.inspect().contacts,1);
});
test('the resting cat stays within paw reach for all three wet-leaf invitations',()=>{
 const {s,advance,models}=setup();s.sync('orchard','rain',false);
 for(let i=0;i<3;i++){
  s.tap(s.focus());advance(1.05);assert.ok(models.orchard.cat.toyReach>.84,'reach '+i);advance(4);
 }
});

test('主动选雨时，附近的小狗在落水后侧耳；带着原来的雨进站只演示落点',()=>{
 const {s,advance,models}=setup();s.sync('orchard','rain',false);s.demo(true);
 advance(.60);assert.equal(models.orchard.dog.listenRain,0);
 advance(.83);assert.ok(models.orchard.dog.listenRain>.3);assert.equal(models.orchard.basketCount,0);
 s.sync('travel','rain',false);s.sync('orchard','rain',false);
 advance(1.43);assert.equal(models.orchard.dog.listenRain,0);
});

test('雨滴飞行中换花，第一滴落到原花，象鼻收回后再浇最后指的花',()=>{
 const {s,models,events,contacts,advance}=setup();
 s.sync('savanna','rain',false);
 const pick=index=>{if(!s.tap({kind:'savanna-flower',index}))models.savanna.tapFlower(index);};
 pick(0);advance(.33);
 pick(1);pick(0);pick(1);
 assert.equal(contacts.length,0);
 advance(6);
 assert.equal(contacts.length,1);
 assert.equal(contacts[0][0].x,models.savanna.flowers[0].x);
 assert.deepEqual(events.filter(e=>e.type==='water-hit').map(e=>e.index),[0,1]);
});

test('雨滴落地、种荚回位后立即能再玩，天气余韵只播放一次',()=>{
 for(const weather of ['rain','snow']){
  const {s,models,events,contacts,advance}=setup();
  s.sync('savanna',weather,false);
  assert.equal(s.tap(s.focus()),true);
  advance(weather==='rain'?1.48:4.65);
  const intent=s.focus();
  assert.equal(s.inspect().active,intent.kind);
  assert.equal(s.tap(intent),false,'物件由原入口接管');
  if(weather==='rain')models.savanna.tapFlower(intent.index);
  else{
   assert.equal(models.savanna.seedPod.phase,'ready');
   models.savanna.tapSeedPod();
  }
  advance(6);
  assert.equal(contacts.length,1);
  assert.equal(events.filter(e=>e.type===(weather==='rain'?'water-hit':'seed-pod-ready')).length,2);
 }
});

test('实物只在交给动物后放行再次点击，专属天气道具和夜里的安静演示不放行',()=>{
 for(const [site,weather,night,shared] of [
  ['orchard','snow',false,true],['river','snow',false,true],['asia','snow',false,true],
  ['rainforest','snow',false,true],['coast','snow',false,true],['ocean','snow',false,true],
  ['eucalyptus','rain',false,true],['eucalyptus','snow',false,true],
  ['bamboo','rain',false,true],['bamboo','snow',false,true],['ranch','rain',false,true],
  ['asia','rain',false,false],['ocean','rain',false,false],['ice','snow',false,false],
  ['orchard','snow',true,false],['rainforest','snow',true,false],['bamboo','snow',true,false],
  ['ranch','rain',true,false]
 ]){
  const {s,advance}=setup();
  s.sync(site,weather,night);
  assert.equal(s.tap(s.focus()),true);
  advance(1.72,night);
  assert.equal(s.tap(s.focus()),!shared,site+' '+weather+' '+night);
 }
});
