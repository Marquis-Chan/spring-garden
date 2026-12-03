import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createPond,frogBank,sites} from '../src/state.js';
import {createPondYoung} from '../src/pond-young-state.js';
import {createGrove} from '../src/grove-state.js';
import {createWoodland} from '../src/woodland-state.js';
import {createPondGroveWeather} from '../src/weather-pond-grove.js';
import {makeDiorama,groundHeight} from '../src/diorama.js';
import {makeWoodlandDiorama} from '../src/woodland-diorama.js';
import {woodlandPoints} from '../src/woodland-state.js';
import {makeSquirrel} from '../src/woodland-actors.js';
import {makeFrog} from '../src/animals.js';

function world(){
 const events=[],contacts=[],prints=[],responses=[];
 const pond=createPond(e=>events.push(e)),pondYoung=createPondYoung(e=>events.push(e));
 const grove=createGrove(e=>events.push(e));
 const woodland=createWoodland(e=>{events.push(e);if(e.type==='squirrel-rustle')grove.listenNear(e);});
 const pondNeighbors=[{x:-1.84,z:1.52},{x:1.77,z:1.03}].map((resident,i)=>({
  resident,touch(){responses.push(i);return true;}
 }));
 const diorama={hintNodes:{sites:[{},{}]},weatherPose(){},ripple(...p){events.push({type:'ripple',p});}};
 const timber={hintNodes:{},weatherPose(){},footprint(p){prints.push(p);}};
 const weather=createPondGroveWeather({pond,pondYoung,grove,woodland,diorama,timber,pondNeighbors,onContact:(p,kind)=>contacts.push(kind)});
 const settings={mode:'pond',weather:'clear',night:false,reduced:false};
 function advance(seconds,onFrame){
  for(let i=0;i<Math.ceil(seconds*60);i++){
   weather.update(1/60,settings);
   pond.step(1/60,settings.mode==='pond');
   pondYoung.step(1/60,settings.mode==='pond',pond.frog,pond.busy);
   grove.step(1/60,settings.mode==='grove');woodland.step(1/60,settings.mode==='grove');
   onFrame?.();
  }
 }
 function night(isNight){settings.night=isNight;woodland.setNight(isNight);grove.setNight(isNight);pondYoung.setNight(isNight);}
 return {pond,pondYoung,grove,woodland,weather,settings,advance,night,events,contacts,prints,responses};
}

test('雨珠先触荷叶再落水，波抵达时只惊动最近一尾，重复点按只提交一次',()=>{
 const w=world();w.advance(.1);w.settings.weather='rain';w.weather.demo('pond');w.advance(.5);
 assert.deepEqual(w.contacts,[]);assert.deepEqual(w.responses,[]);
 for(let round=0;round<3;round++){
  w.weather.tap('pond','weather-lily');w.weather.tap('pond','site',1);
  w.advance(2.30);
  assert.equal(w.contacts.length,round+1);assert.deepEqual(w.responses,Array(round+1).fill(1));
 }
 w.weather.tap('pond','weather-lily');w.advance(.27);w.settings.weather='snow';w.advance(2);
 assert.equal(w.contacts.length,3);
});

test('已有跳跃落定后才上岸，叶下没有蛙热区、声音或空石问候；晴后同路回石',()=>{
 const w=world();w.advance(.1);w.pond.playSite(1);w.advance(.38);
 const before={...w.pond.frog};w.settings.weather='snow';w.advance(.016);
 assert.ok(Math.hypot(w.pond.frog.x-before.x,w.pond.frog.y-before.y)<.20);
 w.advance(6.8);assert.equal(w.pond.sheltered,true);assert.equal(w.pond.frogTouchable,false);
 assert.equal(w.pond.frog.x,frogBank[2].x);assert.equal(w.events.filter(e=>e.type==='bank-land').length,3);
 const calls=w.events.filter(e=>e.type==='call').length;
 w.pond.tapFrog();assert.ok(w.weather.tap('pond','frog-refuge'));w.weather.tap('pond','site',0);
 w.weather.tap('pond','tadpole-cove');w.weather.tap('pond','weather-reed');w.advance(2.2);
 assert.equal(w.events.filter(e=>e.type==='call').length,calls);assert.equal(w.events.some(e=>e.type==='tadpoles-met'),false);
 assert.equal(w.weather.inspect().fishResponse,0);
 w.settings.weather='clear';w.advance(5);assert.equal(w.pond.frogTouchable,true);assert.equal(w.pond.frog.x,sites[0].x);
 w.pond.tapFrog();assert.equal(w.events.filter(e=>e.type==='call').length,calls+1);
});

test('松鼠夜间到枝窝，藏果、拾取、啃食和放回共用一颗实物',()=>{
 const w=world();w.settings.mode='grove';w.settings.weather='snow';w.advance(6);
 const {woodland}=w;
 assert.equal(woodland.coneStored,true);assert.equal(woodland.squirrel.site,2);
 const owners=new Set();
 for(let round=0;round<3;round++){
  w.weather.tap('grove','cone-cache');w.weather.tap('grove','cone-cache');
  let chewed=false;
  w.advance(9,()=>{owners.add(woodland.squirrel.coneOwner);chewed||=woodland.squirrel.chew>.5;});
  assert.equal(chewed,true);assert.equal(woodland.coneStored,true);assert.equal(woodland.squirrel.site,2);
 }
 w.weather.tap('grove','cone-cache');w.advance(1.1);w.night(true);w.settings.weather='clear';w.advance(6);
 assert.equal(woodland.squirrel.site,2);assert.equal(woodland.squirrel.sleep,1);
 w.night(false);w.advance(8);assert.equal(woodland.coneStored,false);assert.ok(owners.has('paws')&&owners.has('cache'));
});

test('两条雪路各在落地时留印，离开干草后方可闻印，夜间点击只拨雪',()=>{
 const w=world();w.settings.mode='grove';w.settings.weather='snow';w.advance(.1);
 const first=[];
 for(let round=0;round<3;round++){
  w.weather.tap('grove','rabbit-snow');w.advance(.5);assert.equal(w.prints.length,round*2);
  let sniff=false;
  w.advance(7.6,()=>{
   assert.ok(Math.hypot(w.woodland.fox.x-w.grove.rabbit.x,w.woodland.fox.z-w.grove.rabbit.z)>1.02);
   if(w.woodland.fox.sniff>.65)sniff=true;
  });
  assert.equal(w.prints.length,2*(round+1));assert.equal(sniff,true);first.push(w.prints[round*2].x);
 }
 assert.notEqual(first[0],first[1]);assert.equal(first[0],first[2]);
 w.night(true);w.weather.tap('grove','rabbit-snow');w.advance(2);assert.equal(w.prints.length,6);
});

test('松果碰地才有雨天邻居回应，进站和入夜不会补发旧接触',()=>{
 const w=world();w.advance(.1);w.settings.mode='grove';w.settings.weather='rain';w.advance(.1);
 w.weather.tap('grove','cone-cache');w.advance(.64);assert.deepEqual(w.contacts,[]);
 w.advance(2);assert.deepEqual(w.contacts,['rain']);assert.ok(w.events.some(e=>e.type==='squirrel-rustle'));
 w.weather.tap('grove','cone-cache');w.advance(.5);w.settings.mode='pond';w.advance(.5);
 w.night(true);w.settings.mode='grove';w.advance(3);
 assert.deepEqual(w.contacts,['rain']);
});

test('狐狸原先在右侧停点，两条雪路也能依次预留并重玩',()=>{
 const w=world();w.settings.mode='grove';w.woodland.tapFox();w.advance(1.3);
 assert.equal(w.woodland.fox.site,1);
 w.settings.weather='snow';w.advance(.1);
 for(let i=0;i<3;i++){
  w.weather.tap('grove','rabbit-snow');w.advance(8.2);
  assert.equal(w.prints.length,(i+1)*2);
 }
});

test('第一轮兔子刚落末印就再点，等狐让开才接一次新路线；切夜撤销待演',()=>{
 const w=world();w.settings.mode='grove';w.settings.weather='snow';w.advance(.1);
 w.weather.tap('grove','rabbit-snow');w.advance(2.15);
 assert.equal(w.prints.length,2);
 for(let i=0;i<5;i++)w.weather.tap('grove','rabbit-snow');
 assert.equal(w.weather.inspect().trailPending,true);
 w.advance(10);assert.equal(w.weather.inspect().trailRuns,2);assert.equal(w.prints.length,4);
 w.weather.tap('grove','rabbit-snow');w.advance(.02);
 w.night(true);w.advance(.05);assert.equal(w.weather.inspect().trailPending,false);
});

test('天气物件是真实场景模型，入藏后同一枚松果固定在地面',()=>{
 const scene=new T.Scene(),diorama=makeDiorama(scene),timber=makeWoodlandDiorama(scene,woodlandPoints,groundHeight);
 const model=makeSquirrel(T),woodland=createWoodland();
 for(const key of ['refuge','reed','cove'])assert.ok(diorama.hintNodes[key].isObject3D);
 for(const key of ['cache','softSnow'])assert.ok(timber.hintNodes[key].isObject3D);
 woodland.setWeather('snow');
 for(let i=0;i<450;i++)woodland.step(1/60,true);
 timber.placeCone(woodland,model);
 const p=woodland.cachePoint;
 assert.deepEqual(timber.cone.position.toArray(),[p.x,p.y,p.z]);
});

test('避雪路线离场暂停，叶下青蛙的眼睛在横屏和竖屏都能从拨开的口子看到',()=>{
 const w=world(),model=makeFrog(T),scene=new T.Scene(),d=makeDiorama(scene),ray=new T.Raycaster();
 scene.add(model.root);w.settings.weather='snow';w.advance(1.56);
 const paused={x:w.pond.frog.x,y:w.pond.frog.y,z:w.pond.frog.z};
 w.settings.mode='overview';w.advance(3.4);
 for(const axis of ['x','y','z'])assert.ok(Math.abs(w.pond.frog[axis]-paused[axis])<1e-7);
 w.settings.mode='pond';w.advance(4.6);
 const f=w.pond.frog;assert.equal(w.pond.sheltered,true);
 model.root.position.copy(f);model.root.rotation.y=f.yaw;model.pose({...f,time:w.pond.time});
 const eyes=[];model.root.traverse(m=>{if(m.name.includes('eye catchlight'))eyes.push(m);});assert.equal(eyes.length,2);
 const eyePosition=new T.Vector3();
 for(const elevation of [.53,.73]){
  const towardCamera=new T.Vector3(0,Math.sin(elevation),Math.cos(elevation));
  function visibleEyes(opening){
   d.weatherPose({snow:1,leaf:0,reedBend:0,opening,pass:0,load:1,drop:null});
   scene.updateMatrixWorld(true);
   return eyes.filter(eye=>{
    eye.getWorldPosition(eyePosition);ray.set(eyePosition,towardCamera);
    return ray.intersectObject(d.hintNodes.refuge).length===0;
   }).length;
  }
  assert.ok(visibleEyes(0)<=1);assert.equal(visibleEyes(1),1);
 }
});
