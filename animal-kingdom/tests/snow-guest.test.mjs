import assert from 'node:assert/strict';
import test from 'node:test';
import {Scene,OrthographicCamera,Vector3} from 'three';
import {snowVisits,makeSnowGuest} from '../src/snow-guest.js';
import {viewFor,placeCamera,habitats} from '../src/map-view.js';

test('雪人只按新地点计数，点天空、点原地、回总图都不重抽',()=>{
 for(const [draw,first,gap] of [[.1,1,2],[.99,2,3]]){
  const v=snowVisits(()=>draw);
  assert.equal(v.enter('pond','grove','rain'),null);
  assert.equal(v.enter('grove','grove','snow'),null);
  let last=0;
  for(let i=1;i<=18;i++){
   const from=i%2?'grove':'pond',to=i%2?'pond':'grove';
   assert.equal(v.enter(from,'overview','snow'),null);
   const actual=v.enter('overview',to,'snow');
   assert.equal(v.enter(to,to,'snow'),actual);
   if(actual){
    assert.equal(actual,to);
    assert.equal(i-last,last?gap:first);
    last=i;
   }
  }
  assert.ok(last>=16);
  v.reset();
  assert.equal(v.enter('pond','grove','snow'),first===1?'grove':null);
 }
});

test('小雪人挑空处露面，触摸可重播，点按反馈不挤占新的地点',()=>{
 const model=makeSnowGuest(new Scene(),()=>.2);
 const cam=new OrthographicCamera();
 placeCamera(cam,viewFor('pond',1.6),1.6);
 const left=[{screen:{x:98,y:720},w:62,h:84}];
 const step=dt=>model.tick(dt,cam,()=>left,1280,0,800,false);
 assert.equal(model.greet(),false);
 model.enter('orchard','pond','snow');
 const first=step(.54);
 assert.ok(first.screen.x>1120);
 assert.equal(first.kind,'snow-guest');
 assert.equal(model.greet(),true);
 assert.equal(model.greet(),false);
 step(.42);assert.equal(model.greet(),true);
 assert.equal(model.inspect().waves,2);
 assert.equal(step(1.4).screen.x,first.screen.x);
 model.enter('pond','river','snow');
 assert.equal(step(1),undefined);
 assert.equal(model.root.visible,false);
 model.enter('river','ranch','snow');
 step(1);assert.ok(model.inspect().coat!==0);
 model.reset();assert.equal(step(1),undefined);
 assert.ok(!model.root.visible&&!model.greet());
});

test('每个近景都能在桌面视口接住帽沿和身体，减弱动态时也能挥手',()=>{
 for(const id of Object.keys(habitats)){
  const guest=makeSnowGuest(new Scene(),()=>0),camera=new OrthographicCamera();
  guest.enter('overview',id,'snow');
  for(const [w,h] of [[1280,894],[1440,833],[1920,1010],[2560,1002]]){
   placeCamera(camera,viewFor(id,w/h),w/h);
   const t=guest.tick(.05,camera,()=>[],w,18,h,true);
   const c=guest.body.localToWorld(new Vector3(0,1,.2)).project(camera);
   const x=(c.x+1)*w/2,y=18+(1-c.y)*h/2;
   assert.ok(Math.hypot((t.screen.x-x)/t.w,(t.screen.y-y)/t.h)<1,id);
   assert.ok(t.screen.x>t.w&&t.screen.y>t.h+18&&t.screen.y+t.h<h+18,id);
  }
  assert.ok(guest.greet());
  const arm=guest.body.children.at(-1);
  const old=arm.rotation.z;
  guest.tick(.61,camera,()=>[],2560,18,1002,true);
  assert.notEqual(arm.rotation.z,old);
 }
});

test('小雪人左右两侧探身、挥手时，帽尖与白绒球都在可点椭圆内',()=>{
 for(const draw of [0,.99]){
  const camera=new OrthographicCamera(),guest=makeSnowGuest(new Scene(),()=>draw);
  guest.enter('overview','pond','snow');
  if(!guest.inspect().location)guest.enter('pond','grove','snow');
  const w=1440,h=826;
  placeCamera(camera,viewFor('pond',w/h),w/h);
  const hat=guest.root.getObjectByName('圣诞帽'),pom=hat.getObjectByName('白绒球');
  const point=new Vector3();
  for(let i=0;i<70;i++){
   const t=guest.tick(.046,camera,()=>[],w,0,h,false);
   if(i===32)assert.ok(guest.greet());
   if(i<11)continue;
   guest.root.updateMatrixWorld(true);
   const inside=p=>Math.hypot(((1+p.x)*w/2-t.screen.x)/t.w,((1-p.y)*h/2-t.screen.y)/t.h)<1;
   for(const m of [hat.children[0],...pom.children]){
    const vertices=m.geometry.attributes.position;
    for(let j=0;j<vertices.count;j++){
     point.fromBufferAttribute(vertices,j).applyMatrix4(m.matrixWorld).project(camera);
     assert.ok(inside(point));
    }
   }
  }
 }
});
