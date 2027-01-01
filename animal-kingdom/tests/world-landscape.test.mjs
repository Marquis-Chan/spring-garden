import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,OrthographicCamera,Raycaster,Scene,Vector2,Vector3} from 'three';
import {makeWorldLandscape} from '../src/world-landscape.js';
import {makeRanchDiorama} from '../src/ranch.js';
import {createRanch} from '../src/ranch-state.js';
import {placeCamera,viewFor} from '../src/map-view.js';

const scene=new Scene(),{ground}=makeWorldLandscape(scene);
const ranch=makeRanchDiorama(scene,createRanch());
scene.updateMatrixWorld(true);
const field=ranch.root.children.find(n=>n.isMesh&&n.geometry.attributes.color?.itemSize===4);

test('牧场背后的整片田地都有连续地面，靠竹林的一角不会漏出天空',()=>{
 assert.ok(field);
 const {min,max}=new Box3().setFromObject(field);
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 // 取真实田块的北边界，向竹林多走两米，覆盖原来两片地形相交的凹口。
 for(let x=min.x;x<=max.x+2;x+=.30){
  ray.ray.origin.set(x,3,min.z-.05);
  assert.ok(ray.intersectObject(ground,false).length,'田块下方缺地面 x='+x);
 }
});

test('坡顶保留田垄，四个角逐渐融入地面',()=>{
 const {position,color}=field.geometry.attributes;
 const {min,max}=new Box3().setFromBufferAttribute(position);
 let corners=0,center=0;
 for(let i=0;i<position.count;i++){
  const x=(position.getX(i)-min.x)/(max.x-min.x);
  const z=(position.getZ(i)-min.z)/(max.z-min.z);
  if(Math.min(x,1-x)<.12&&Math.min(z,1-z)<.12){
   corners++;
   assert.ok(color.getW(i)<.05,'田块的四角不能变成直角贴片');
  }
  if(Math.abs(x-.5)<.12&&Math.abs(z-.5)<.12){
   center++;
   assert.ok(color.getW(i)>.97,'田地中间须保持不透明');
  }
 }
 assert.ok(corners&&center);
});

test('宽屏牧场、竹林和大地图向北看，地平线不盖日月也不出现尖缺口',()=>{
 const camera=new OrthographicCamera(),ray=new Raycaster();
 const hit=(x,y)=>{
  ray.setFromCamera(new Vector2(2*x-1,1-2*y),camera);
  return ray.intersectObject(ground,false).length>0;
 };
 for(const ratio of [1280/738,1920/1010,2560/1010]){
  placeCamera(camera,viewFor('ranch',ratio),ratio);
  assert.ok(!hit(.35,.105),'日月处应露出天空');
  for(const x of [.78,.86,.93,.98])assert.ok(hit(x,.29),'围栏后的地面缺口');
  placeCamera(camera,viewFor('bamboo',ratio),ratio);
  assert.ok(!hit(.35,.11),'竹林天空');
  for(const x of [.04,.12,.23])assert.ok(hit(x,.50),'竹林西边的地面缺口');
  const atlas={...viewFor('overview',ratio),x:13.3,z:-14.8};
  placeCamera(camera,atlas,ratio);
  assert.ok(hit(.5,.34),'地图拖到两地之间时仍应相连');
 }
});
