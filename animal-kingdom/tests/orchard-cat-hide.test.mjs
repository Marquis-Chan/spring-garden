import assert from 'node:assert/strict';
import test from 'node:test';
import {createOrchard,orchardPoints} from '../src/orchard-state.js';
import {groundHeight} from '../src/diorama.js';
import * as T from 'three';
import {makeCat} from '../src/orchard-actors.js';
import {makeOrchardDiorama} from '../src/orchard-diorama.js';
import {viewFor,placeCamera} from '../src/map-view.js';

test('小猫走到池岸边的叶丛后，脚下随缓坡抬高，回到平地再落下',()=>{
 const game=createOrchard(()=>{},{groundAt:groundHeight});
 game.tapCatHide();
 let rise=0;
 for(let frame=0;frame<900;frame++){
  game.step(1/60,true);
  const {x,y,z}=game.cat;
  assert.ok(Math.abs(y-groundHeight(x,z))<.002);
  rise=Math.max(rise,y-orchardPoints.floor);
  if(game.catHide.phase==='hidden')game.tapCat();
  if(game.catHide.phase==='idle')break;
 }
 assert.ok(rise>.014);
 assert.equal(game.catHide.phase,'idle');
 assert.equal(game.cat.y,orchardPoints.floor);
});

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function setup(){
 const events=[],game=createOrchard(e=>events.push(e),{groundAt:groundHeight}),cat=game.cat;
 const frames=(n,inspect=()=>{})=>{
  for(let i=0;i<n;i++){
   const before={...cat};
   game.step(1/60,true);
   assert.ok(gap(cat,before)<.025,'小猫每帧连续走动');
   inspect();
  }
 };
 function until(phase,inspect){
  for(let i=0;i<720 && game.catHide.phase!==phase;i++)frames(1,inspect);
  assert.equal(game.catHide.phase,phase);
 }
 return {game,events,frames,until,cat};
}

test('猫绕至叶丛后蹲下，反复点按不跳步，久候仍可从另一侧探头再玩',()=>{
 const {game,events,frames,until,cat}=setup(),bush=orchardPoints.catHideBush;
 const sides=[];
 for(let round=0;round<2;round++){
  const start={...cat};
  game.tapCatHide();game.tapCatHide();game.tapCat();
  assert.equal(game.catHide.phase,'approach');
  let walk=0,turningPoint=false;
  const clear=()=>{
   const dx=cat.x-bush.x,dz=cat.z-bush.z;
   assert.ok((dx/.85)**2+(dz/.62)**2>1,'走在草丛外侧');
   assert.ok(gap(cat,game.dog)>1 && gap(cat,orchardPoints.catToy)>.64);
   turningPoint ||= dx>.89 && Math.abs(dz)<.38;
   walk=Math.max(walk,cat.gait);
  };
  until('hidden',clear);
  assert.ok(walk>.7 && turningPoint && cat.z<bush.z-.64);
  const here={...cat};let maxPeek=0,minPeek=1,maxRustle=0;
  frames(1150,()=>{
   maxPeek=Math.max(maxPeek,cat.hidePeek);minPeek=Math.min(minPeek,cat.hidePeek);
   maxRustle=Math.max(maxRustle,Math.abs(game.catHide.rustle));
  });
  sides.push(game.catHide.side);
  assert.equal(game.catHide.phase,'hidden');assert.ok(gap(here,cat)<.001);
  assert.ok(cat.hideCrouch>.94 && maxPeek>.9 && minPeek<.05 && maxRustle>.3);
  if(round===0)game.tapCat();else game.tapCatHide();
  game.tapCat();game.tapCatHide();game.tapToy();
  assert.equal(game.toy.phase,'rest');
  let stretch=0;
  until('idle',()=>{clear();stretch=Math.max(stretch,cat.stretch);});
  assert.ok(stretch>.85 && gap(cat,start)<.025);
 }
 assert.equal(sides[0],-sides[1]);
 assert.deepEqual(events.map(e=>e.type),Array.from({length:2},()=>['cat-hide-start','cat-hide-ready','cat-call']).flat());
});

test('草穗、天黑和离开果园不会留下躲藏动作或重复叫声',()=>{
 const {game,cat,events,until,frames}=setup();
 game.tapToy();game.tapCatHide();
 assert.equal(game.catHide.phase,'idle');
 game.putToyDown();frames(35);
 game.tapCatHide();frames(74);
 const before={...cat};
 game.setNight(true);game.tapCatHide();game.tapCat();
 assert.equal(events.some(e=>e.type==='sleep'),false);
 assert.ok(gap(cat,before)<.001);
 until('idle');frames(200);
 assert.equal(cat.sleep,1);assert.ok(gap(orchardPoints.cat,cat)<.025);
 game.tapCat();assert.equal(events.at(-1)?.type,'sleep');
 game.setNight(false);frames(112);game.tapCatHide();until('hidden');
 game.leaveCatHide();game.leaveCatHide();until('idle');
 assert.equal(cat.hideCrouch,0);assert.equal(cat.hidePeek,0);
 assert.equal(events.filter(e=>e.reason==='found').length,0);
 game.tapToy();assert.equal(game.toy.phase,'carry');
});

test('伸懒腰途中点叶丛，肩膀和猫掌逐渐收回；藏好时点中会马上探头再叫一声',()=>{
 const {game,cat,events,until,frames}=setup();
 game.tapCat();frames(28);
 const before={stretch:cat.stretch,paw:cat.paw};
 game.tapCatHide();frames(1);
 assert.ok(Math.abs(cat.stretch-before.stretch)<.19&&Math.abs(cat.paw-before.paw)<.19);
 until('hidden');game.tapCatHide();frames(7);
 assert.ok(cat.hidePeek>.25);assert.equal(events.filter(e=>e.reason==='found').length,0);
 frames(16);assert.equal(events.filter(e=>e.reason==='found').length,1);
});

test('横竖屏从果园相机看，脸颊先由真叶片遮挡，接着从当轮那侧露出',()=>{
 const scene=new T.Scene(),garden=makeOrchardDiorama(scene,orchardPoints),actor=makeCat(T);
 scene.add(actor.root);
 const bush=garden.hintNodes.catHideBush;
 assert.ok(bush?.isGroup && actor.head?.isGroup);
 const {game,cat,until,frames}=setup();
 function visible(local,ratio,node=actor.head){
  const camera=new T.OrthographicCamera(),caster=new T.Raycaster();
  placeCamera(camera,viewFor('orchard',ratio),ratio);
  const face=node.localToWorld(local),ndc=face.clone().project(camera);
  if(Math.abs(ndc.x)>.97||Math.abs(ndc.y)>.98)return false;
  caster.setFromCamera(ndc,camera);
  const leaf=caster.intersectObject(bush,true)[0];
  return !leaf||leaf.distance>caster.ray.origin.distanceTo(face);
 }
 function pose(){
  actor.root.position.set(cat.x,cat.y,cat.z);actor.root.rotation.y=cat.yaw;
  actor.pose(cat);garden.tick(game);scene.updateMatrixWorld(true);
 }
 for(let round=0;round<2;round++){
  game.tapCatHide();until('hidden');frames(3);pose();
  const side=game.catHide.side;
  for(const ratio of [1.8,.52]){
   assert.equal(visible(new T.Vector3(0,.02,.15),ratio),false,'低头时脸在叶后 '+ratio);
  }
  while(cat.hidePeek<.78)frames(1);
  pose();
  for(const ratio of [1.8,.52]){
   for(const name of ['Left cat eye socket','Right cat eye socket','Cat nose']){
    const part=actor.root.getObjectByName(name);
    assert.equal(visible(new T.Vector3(),ratio,part),true,'伸头时眼睛口鼻清晰可见 '+[side,ratio,name]);
   }
  }
  game.tapCat();until('idle');
 }
});
