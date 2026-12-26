import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {bounds,sites} from '../src/state.js';
import {savannaPoints} from '../src/savanna-state.js';
import {weatherAtlas} from '../src/weather-cover.js';
import {createWeatherWorld} from '../src/weather-world.js';
import {makeWeatherTracks} from '../src/weather-tracks.js';
import {makeBambooDiorama,createBamboo,bambooOrigin} from '../src/bamboo.js';
import {seesawSpec} from '../src/bamboo-seesaw.js';
import {createRanch} from '../src/ranch-state.js';
import {makeRanchDiorama} from '../src/ranch.js';
import {createIce,makeIceDiorama} from '../src/ice.js';
import {viewFor} from '../src/map-view.js';

const atlas=weatherAtlas();
const elephantPool=[savannaPoints.water.x,savannaPoints.water.z];
test('高度图能分清荷叶、开放水面、谷仓屋顶，暖地也接雪',()=>{
 assert.ok(atlas.sample(3.75,-15.95).y>2.7);
 assert.ok(atlas.sample(sites[0].x,sites[0].z).y>.23);
 for(const [x,z] of [[-1.2,.95],[36.72,13.47],[27.2,7.85],elephantPool,[44,26.9],[54.6,16.1]]){
  assert.ok(atlas.sample(x,z).water,`水面 ${x} ${z}`);
 }
 for(const [x,z] of [[37,.2],elephantPool])assert.equal(atlas.sample(x,z).zone,1);
 for(const [x,z] of [[29,-1],[36.72,13.47]])assert.equal(atlas.sample(x,z).zone,1);
 assert.equal(atlas.sample(19,-12).zone,1);assert.equal(atlas.sample(6.5,-12).zone,1);
});
test('桌面扩景后天气落在新水域，岸石和荷叶挡雨，象池外仍是草地',()=>{
 for(const {x,y,z} of sites){
  const surface=atlas.sample(x,z);
  assert.equal(surface.water,false);
  assert.ok(Math.abs(surface.y-y)<.04);
 }
 for(const side of [-1,1]){
  assert.equal(atlas.sample(bounds.cx+side*bounds.x*.89,bounds.cz).water,true);
  assert.equal(atlas.sample(bounds.cx,bounds.cz+side*bounds.z*.89).water,true);
  assert.equal(atlas.sample(savannaPoints.water.x+side*1.4,savannaPoints.water.z).water,false);
 }
});
function setup(){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,3.5,-3.5,.1,55);
 const world=createWeatherWorld({scene,camera}),weather={kind:'snow',rain:0,snow:1,revision:1};
 function run(view,frames,overrides={}){
  const rig=viewFor(view,1.6);
  for(let i=0;i<frames;i++)world.update({view,rig,dt:1/30,weather,...overrides});
  return world.inspect();
 }
 return {run,weather};
}
test('全部十二个地面场景切入后持续飘雪，海底和减弱动态模式不发粒子',()=>{
 const {run,weather}=setup();
 for(const view of ['pond','grove','orchard','savanna','river','asia','rainforest','coast','ice','eucalyptus','bamboo','ranch']){
  assert.ok(run(view,145).snow>0,view);
 }
 assert.equal(run('ocean',100).snow,0);
 assert.equal(run('bamboo',100,{reduced:true}).snow,0);
 assert.equal(run('bamboo',1,{reduced:true}).frost,1);
 weather.kind='rain';weather.rain=1;weather.snow=0;weather.revision++;
 assert.equal(run('ocean',160).rain,0);assert.ok(run('pond',210).rain>0);
});
test('带雪换景时第一帧就能看到错落的雪片，切换途中和减弱动态下不播',()=>{
 const {run}=setup();
 for(const view of ['river','ice','rainforest','coast','eucalyptus','savanna']){
  assert.equal(run(view,5,{travel:true}).snow,0);
  assert.ok(run(view,1).snow>=4,view);
  assert.equal(run(view,1,{reduced:true}).snow,0);
 }
});
test('转晴停发粒子，保留残留雪边后渐消；低帧率连续两秒才降密度',()=>{
 const {run,weather}=setup();
 assert.equal(run('pond',1,{frameSeconds:.1}).lowDetail,false);
 assert.equal(run('pond',21,{frameSeconds:.1}).lowDetail,true);
 assert.equal(run('pond',380,{frameSeconds:1/60}).lowDetail,false);
 weather.kind='clear';weather.snow=0;weather.revision++;
 const soon=run('pond',16);
 assert.equal(soon.snow,0);assert.ok(soon.frost>.75);
 assert.equal(run('pond',250).frost,0);
});
test('背景粒子让开可操作部位的当前投影',()=>{
 const {run}=setup();
 assert.ok(run('grove',200).snow>0);
 const targets=[{screen:{x:300,y:240},w:99999,h:99999}];
 assert.equal(run('grove',120,{targets,width:600,playTop:0,playHeight:480}).snow,0);
});
test('暖地观雪窗照向当前实物，云遮住日月时柔光变弱，过场不会串光',()=>{
 const {run}=setup(),options={focus:{x:27,y:.5,z:8},windowAge:.5};
 assert.ok(run('river',1,options).windowLight>.9);
 const shaded=run('river',1,{...options,shade:1}).windowLight;
 assert.ok(shaded>.1&&shaded<.35);
 assert.equal(run('river',1,{...options,travel:true}).windowLight,0);
 assert.equal(run('pond',1,options).windowLight,0);
});
test('大地图减少动态时，第一处反馈仍发生在镜头中心附近的实际地块',()=>{
 const {run,weather}=setup();
 weather.kind='rain';weather.rain=1;weather.snow=0;
 const rig={...viewFor('overview',1.6),x:27.2,z:7.85};
 const state=run('overview',1,{rig,reduced:true});
 assert.equal(state.rain,0);assert.equal(state.lastImpact.site,'river');assert.ok(atlas.sample(state.lastImpact.x,state.lastImpact.z).water);
});
test('幼崽踏到跷跷板前留下真实掌印，坐稳后不会在席位下自动刷印',()=>{
 const scene=new T.Scene(),view=makeBambooDiorama(scene),model=createBamboo(),tracks=makeWeatherTracks({bambooView:view},new T.Group(),atlas);
 model.tap('panda-seesaw');
 for(let i=0;i<216;i++){model.step(1/30,true);view.tick(model);tracks.update('bamboo',i/30,1,true);}
 const before=tracks.inspect();
 assert.ok(before.length>=2);
 for(const m of before){
  assert.equal(m.kind,'panda');
  assert.ok(Math.abs(m.z-bambooOrigin.z-seesawSpec.z)>seesawSpec.halfWidth||Math.abs(m.x-bambooOrigin.x)>seesawSpec.halfLength);
 }
 for(let i=216;i<286;i++){model.step(1/30,true);view.tick(model);tracks.update('bamboo',i/30,1,true);}
 assert.deepEqual(tracks.inspect(),before);
});
test('牧场羊在空中没有印，落稳后两只各自留下蹄印，巡逻犬用爪印',()=>{
 const scene=new T.Scene(),model=createRanch(),view=makeRanchDiorama(scene,model);
 const tracks=makeWeatherTracks({ranchView:view},new T.Group(),atlas);
 model.tap('lamb',0);
 const previous=new Map();
 for(let i=0;i<190;i++){
  model.step(1/30,true);view.tick();tracks.update('ranch',i/30,1,true);
  const seen=tracks.inspect().filter(m=>m.kind==='lamb'&&m.at===i/30);
  for(const m of seen){
   const lambs=model.animals.filter(a=>a.kind==='lamb');
   const d=a=>Math.hypot(a.x+6.5-m.x,a.z-12-m.z);
   const nearest=lambs.reduce((a,b)=>d(a)<d(b)?a:b);
   assert.ok(nearest.y<.09);previous.set(nearest.index,m);
  }
 }
 assert.equal(previous.size,2);
 assert.ok(tracks.inspect().some(m=>m.kind==='dog'));
});
test('北极熊归洞后留住最近的实际足迹，等下一次转晴才消去',()=>{
 const model=createIce(),view=makeIceDiorama(new T.Scene()),tracks=makeWeatherTracks({iceView:view},new T.Group(),atlas);
 model.tapCave();
 for(let i=0;i<420;i++){
  if(i===180)model.setNight(true);
  model.step(1/30,true);view.tick(model);tracks.update('ice',i/30,1,true);
 }
 const saved=tracks.inspect();
 assert.equal(saved.length,16);assert.ok(saved.every(m=>m.kind==='polar'));
 tracks.update('ice',610,1,true);assert.deepEqual(tracks.inspect(),saved);
 tracks.update('ice',619,0,false);assert.deepEqual(tracks.inspect(),[]);
});
