import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {barnFront} from '../src/ranch-barn.js';
import {createRanch} from '../src/ranch-state.js';
import {makeRanchDiorama} from '../src/ranch.js';

const {half,height,doorX,doorZ}=barnFront;

test('一座红谷仓有真正的门洞，积雪落在原屋面，窗灯和门缝等队伍回家才亮',()=>{
 const scene=new T.Scene(),r=createRanch(),view=makeRanchDiorama(scene,r);
 assert.equal(view.rooms.length,1);
 const [room]=view.rooms,b=room.node.parent;
 const pane=b.getObjectByName('谷仓小窗'),seam=b.getObjectByName('门缝暖光');
 const refresh=()=>{view.tick();scene.updateMatrixWorld(true);};
 refresh();assert.equal(room.open,false);assert.equal(seam.visible,false);
 const threshold=b.worldToLocal(view.point(room).clone());
 assert.ok(threshold.distanceTo(new T.Vector3(doorX,height/2,doorZ))<1e-6);
 const [left,right]=[-1,1].map(side=>b.worldToLocal(view.lamp(side)));
 assert.ok(left.x<0&&right.x>0&&left.y!==right.y&&left.z>doorZ);
 const ray=new T.Raycaster();
 function throughDoor(x,y){
  const p=b.localToWorld(new T.Vector3(x,y,1.4));
  ray.set(p,new T.Vector3(0,0,-1).transformDirection(b.matrixWorld));
  return ray.intersectObject(b,true).find(hit=>hit.object.visible).distance;
 }
 assert.ok(throughDoor(doorX+.15,.56)<.6);
 const top=b.localToWorld(new T.Vector3(.39,4,.15));
 ray.set(top,new T.Vector3(0,-1,0));
 const roof=ray.intersectObject(b,true)[0].point;
 assert.ok(Math.abs(roof.y-view.snowSurface(top.x,top.z))<.04);
 r.setWeather('snow');for(let i=0;i<23;i++)r.step(.05);refresh();
 assert.equal(room.open,true);assert.equal(r.door,1);
 for(const dx of [-.48,0,.48])for(const y of [.06,.84,1.46]){
  assert.ok(throughDoor(doorX+dx,y)>1.2,'奶牛肩、蹄和耳朵都应通过真实开孔');
 }
 for(let i=0;i<450;i++)r.step(.05);refresh();
 assert.equal(r.insideCount,12);assert.equal(r.door,0);
 assert.equal(seam.visible,true);assert.ok(pane.material.emissive.r>1);
 for(const t of view.targets.filter(t=>t.body))assert.equal(view.indexedHints[t.kind][t.index].visible,false);
 r.setWeather('clear');for(let i=0;i<580;i++)r.step(.05);refresh();
 assert.equal(r.insideCount,0);assert.equal(room.open,false);assert.equal(seam.visible,false);
 assert.equal(pane.material.emissive.r,0);
});

// 直接取行走每一步变形后的模型顶点。仅检查碰到谷仓的近邻，门板使用滑轨上的实际位置。
test('普通雨、闲逛后落雨、雪天回家及放晴出来，牛角和各只动物不穿门板与门框',()=>{
 const r=createRanch(),view=makeRanchDiorama(new T.Scene(),r),b=view.rooms[0].node.parent;
 const [leaf]=view.rooms[0].node.children;
 const v=new T.Vector3(),matrix=new T.Matrix4(),inverse=new T.Matrix4();
 view.root.updateWorldMatrix(true,true);inverse.copy(b.matrixWorld).invert();
 const crossed=new Set();
 function check(a){
  if(a.inside||a.z> -1.22||a.x>.25||a.x< -5.7)return;
  const body=view.indexedHints['ranch-'+a.kind][a.index];
  body.updateWorldMatrix(true,true);
  const edge=Math.abs(leaf.position.x-doorX)-half/2;
  body.traverseVisible(m=>{
   if(!m.isMesh)return;
   const p=m.geometry.attributes.position;
   matrix.multiplyMatrices(inverse,m.matrixWorld);
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(matrix);
    const offset=Math.abs(v.x-doorX);
    if(v.z>.78&&v.z<.904&&Math.abs(v.x)<1.36){
     assert.ok(offset<half&&v.y<height,a.kind+' 擦到门框');
     crossed.add(a);
    }
    if(Math.abs(v.z-leaf.position.z)<.037&&offset>edge&&offset<edge+half&&v.y<height)
     assert.fail(a.kind+' 撞门板，天气 '+r.weather+'，时刻 '+r.time);
   }
  });
 }
 for(const [weather,frames] of [['rain',100],['clear',140],['snow',440],['clear',550],['rain',155]]){
  r.setWeather(weather);
  for(let frame=0;frame<frames;frame++){
   r.step(.05);
   if(frame%3)continue;
   view.tick();for(const a of r.animals)check(a);
  }
 }
 assert.equal(crossed.size,12);
});
