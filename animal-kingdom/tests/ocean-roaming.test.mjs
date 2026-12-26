import assert from 'node:assert/strict';
import test from 'node:test';
import {Matrix4,OrthographicCamera,Scene,Vector3} from 'three';
import {makeOceanDiorama} from '../src/ocean-diorama.js';
import {createOcean} from '../src/ocean-state.js';
import {placeCamera,viewFor} from '../src/map-view.js';

function projection(width,height){
 const ratio=width/height,camera=new OrthographicCamera();
 placeCamera(camera,viewFor('ocean',ratio),ratio);
 return new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
}

test('两条直道各超过五个场景单位，鲨鱼加速或转弯时仍持续前进，镜头里看得出位移',()=>{
 for(const fps of [20,60]){
  const sea=createOcean(),a=sea.animals.shark;
  const matrix=projection(1440,900),p=new Vector3(),previous=new Vector3();
  let right=0,left=0,line=0,arcs=0,boost=0;
  for(let frame=0;frame<fps*56;frame++){
   if(frame===fps*27||frame===fps*31)sea.tap('shark');
   previous.copy(a).applyMatrix4(matrix);
   const {x,z,heading}=a;
   sea.step(1/fps,true);
   const dx=a.x-x,dz=a.z-z,distance=Math.hypot(dx,dz);
   const velocity=distance*fps;
   assert.ok(velocity>.88 && velocity<1.90);
   assert.ok((Math.sin(a.heading)*dx+Math.cos(a.heading)*dz)/distance>.99);
   boost=Math.max(boost,velocity);
   const angle=Math.abs(a.heading-heading);
   assert.ok(angle<2.21/fps);
   if(angle>0.001){
    line=0;
    if(angle>.9/fps)arcs++;
   }else{
    line+=Math.abs(dx);
    if(dx>0)right=Math.max(right,line);else left=Math.max(left,line);
   }
   p.copy(a).applyMatrix4(matrix);
   const onscreen=Math.hypot((p.x-previous.x)*720,(p.y-previous.y)*450)*fps;
   assert.ok(onscreen>15,'正对镜头时不原地转圈');
  }
  assert.ok(right>5.25&&left>5.25&&arcs>fps*8&&boost>1.8);
 }
});

test('海底各泳道实际跨度和前后水层，海葵小鱼也游出自己的回路',()=>{
 const sea=createOcean(),routes={};
 for(let frame=0;frame<30*65;frame++){
  if(frame%250===0)sea.tapProp('anemone');
  sea.step(1/30,true);
  for(const [name,a] of Object.entries({...sea.animals,visitor:sea.visitor})){
   if(a.visible===false)continue;
   const r=routes[name]??={min:Infinity,max:-Infinity};
   r.min=Math.min(r.min,a.x);r.max=Math.max(r.max,a.x);
  }
  assert.ok(sea.animals.dolphin.z-sea.animals.whale.z>2.7);
 }
 for(const [name,width]of Object.entries({whale:4.8,dolphin:6.6,shark:7,clown:3.55,horse:2.20,visitor:1.35})){
  assert.ok(routes[name].max-routes[name].min>width,name+' 巡游范围不足');
 }
});

test('鲨鱼在各处发出的水泡从实际吻端出发，抵达后小丑鱼躲一次，随后恢复巡游',()=>{
 const world=makeOceanDiorama(new Scene());
 const skin=world.actors.shark.root.children[0].children[0];
 for(const phase of [0,5.7,7.25,11,14.6,16.1]){
  const events=[],sea=createOcean(event=>events.push(event));
  for(let i=0;i<phase*60;i++)sea.step(1/60,true);
  assert.ok(sea.tap('shark'));
  assert.ok(!sea.tap('shark'));
  let started=false,dipped=false;
  for(let frame=0;frame<60*4;frame++){
   sea.step(1/60,true);
   if(sea.signal.visible){
    assert.ok(!events.some(e=>e.reason==='shark'));
    if(!started){
     world.tick(sea,0);
     const nose=skin.localToWorld(new Vector3(1.095,-.042,0));
     assert.ok(nose.distanceTo(new Vector3().copy(sea.signal))<.002);
     started=true;
    }
   }
   dipped ||= sea.animals.clown.hide>.9;
  }
  assert.ok(started&&dipped);
  assert.equal(events.filter(e=>e.type==='ocean-clown'&&e.reason==='shark').length,1);
  assert.equal(sea.animals.clown.hide,0);
 }
});

test('高频互动下用实际网格核对两种桌面取景和完整尾部，访客、小丑鱼和海马互相让开',()=>{
 const sea=createOcean(),world=makeOceanDiorama(new Scene());
 const cameras=[projection(1440,900),projection(1920,1080)];
 const fish=Object.fromEntries(Object.entries(world.actors).map(([name,actor])=>[name,actor.root]));
 fish.visitor=world.hintNodes.visitor;
 const point=new Vector3(),local=new Vector3(),tail=new Vector3();
 const bounds={};
 for(let i=0;i<30*80;i++){
  if(i%118===0)sea.tap('shark');
  if(i%90===13)sea.tap('whale');
  if(i%173===45)sea.tap('dolphin');
  if(i%124===49)sea.tapProp('kelp');
  if(i%261===10)sea.tapProp('anemone');
  if(i%190===150)sea.tap('clown');
  if(i%91===51)sea.tapVisitor();
  sea.step(1/30,true);
  if(i%5)continue;
  world.tick(sea,0);
  world.root.updateMatrixWorld(true);
  for(const [name,root] of Object.entries(fish)){
   if(!root.visible)continue;
   const lo=new Vector3(Infinity,Infinity,Infinity),hi=new Vector3(-Infinity,-Infinity,-Infinity);
   bounds[name]={lo,hi};
   root.traverseVisible(node=>{
    if(!node.geometry)return;
    const vertices=node.geometry.attributes.position;
    for(let k=0;k<vertices.count;k+=Math.max(1,Math.ceil(vertices.count/210))){
     point.fromBufferAttribute(vertices,k).applyMatrix4(node.matrixWorld);
     lo.min(point);hi.max(point);
     for(const cam of cameras){
      local.copy(point).applyMatrix4(cam);
      assert.ok(Math.abs(local.x)<.93 && Math.abs(local.y)<.94,name+' 游出画面');
     }
    }
   });
   if(['shark','dolphin'].includes(name)){
    const [skin,joint]=root.children[0].children;
    tail.set(0,0,0);
    for(let k=0;k<36;k++)tail.add(point.fromBufferAttribute(skin.geometry.attributes.position,k));
    assert.ok(tail.divideScalar(36).distanceTo(joint.position)<.035,'尾柄与躯干要一起弯曲');
   }
  }
  const disjoint=(a,b)=>['x','y','z'].some(k=>a.lo[k]>b.hi[k]||b.lo[k]>a.hi[k]);
  assert.ok(disjoint(bounds.whale,bounds.dolphin));
  assert.ok(disjoint(bounds.shark,bounds.dolphin));
  assert.ok(disjoint(bounds.clown,bounds.horse));
  if(fish.visitor.visible){
   assert.ok(disjoint(bounds.clown,bounds.visitor));
   assert.ok(disjoint(bounds.horse,bounds.visitor));
  }
 }
});
