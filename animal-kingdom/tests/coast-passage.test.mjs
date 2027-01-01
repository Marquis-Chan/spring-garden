import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createCoast} from '../src/coast-state.js';
import {makePenguin} from '../src/coast-actors.js';
import {coastLandHeight,makeCoastDiorama} from '../src/coast-diorama.js';

const scene=new T.Scene(),view=makeCoastDiorama(scene);
const actor=view.hintNodes.crab;
const legs=actor.children.filter(n=>n.name==='小蟹步足');
const point=new T.Vector3();

function vertices(root,visit){
 root.updateWorldMatrix(true,true);
 root.traverseVisible(node=>{
  if(!node.isMesh)return;
  const pos=node.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)visit(point.fromBufferAttribute(pos,i).applyMatrix4(node.matrixWorld));
 });
}

test('横走来回，八只步足在平沙上交错抬起，足尖互不穿过',()=>{
 assert.equal(legs.length,8);
 const coast=createCoast(),tips=legs.map(()=>new T.Vector3());
 for(const night of [false,true]){
  coast.setNight(night);
  coast.tapCrab();
  for(let i=0;i<160;i++){
   coast.step(1/60,true);view.tick(coast,Number(night),0);
   let planted=0;
   for(const [index,leg] of legs.entries()){
    let gap=Infinity;
    vertices(leg,v=>{gap=Math.min(gap,v.y-coastLandHeight(v.x,v.z));});
    assert.ok(gap>=0,'步足陷入沙坡');
    if(gap<.006)planted++;
    const toe=leg.children.at(-1).getWorldPosition(tips[index]);
    for(let k=0;k<index;k++)assert.ok(toe.distanceTo(tips[k])>.026,'相邻足尖交叉');
   }
   assert.ok(planted>=(coast.crab.gait>.01 ? 4 : 8),'走动时至少四足触地，站定时八足触地');
  }
  assert.equal(coast.crab.phase,night?'den':'ledge');
 }
});

test('蟹道与石拱、潮池、岸草、两只企鹅的伸鳍和滑行范围分开',()=>{
 const coast=createCoast(),birds=[makePenguin(T),makePenguin(T,{scale:.94,speckled:true})];
 const lane=new T.Box3(),frame=new T.Box3(),shores=birds.map(()=>new T.Box3());
 // 两边的输入各自独立，比较两者整段动作所占的范围，而非只看某一时刻的中心距离。
 for(let i=0;i<450;i++){
  if(i%81===0)coast.tapCrab();
  for(const j of [0,1]){
   if(i===0)coast.tapPenguin(j);
   if(i===252)coast.tapRamp(j);
   if(i===327)coast.tapStone(j);
  }
  coast.step(1/30,true);
  for(const [j,model] of birds.entries()){
   const p=coast.penguins[j];
   model.root.position.set(p.x,p.y,p.z);model.root.rotation.y=p.yaw;
   model.pose(p,coast.time);
   if(p.z<13.65)shores[j].union(frame.setFromObject(model.root,true));
  }
  view.tick(coast,0,0,birds);
  if(i<162)lane.union(frame.setFromObject(actor,true));
 }
 assert.ok(shores[0].max.x<lane.min.x-.02,'左企鹅摇鳍会碰到蟹腿');
 assert.ok(shores[1].min.x>lane.max.x+.02,'右企鹅转身会碰到蟹腿');
 const strip=lane.clone().expandByScalar(.10);
 const fixed=view.root.getObjectByName('潮池礁石与岸花');
 assert.ok(fixed);
 const clearance=v=>{
  if(v.x>strip.min.x&&v.x<strip.max.x){
   assert.ok(v.z<strip.min.z||v.z>strip.max.z,'蟹道上的障碍物 '+v.toArray());
  }
 };
 vertices(fixed,clearance);
 vertices(view.hintNodes.pool,clearance);
 view.root.children.filter(n=>n.name==='岸草').forEach(g=>vertices(g,clearance));
});

test('两只企鹅散步到岸台最外侧，花草和石拱仍给脚和身体留足转身空间',()=>{
 const coast=createCoast();
 const paths=coast.penguins.map(p=>new T.Line3(new T.Vector3(p.x,0,p.z)));
 for(let i=0;i<252;i++)coast.step(1/30,true);
 for(const p of coast.penguins){
  const path=paths[p.index];
  path.end.set(p.x,0,p.z);
  assert.ok(path.distance()>1.2,'散步未走到岸台外侧');
 }
 const nearest=new T.Vector3();
 const obstacles=view.root.children.filter(n=>n.name==='岸草');
 obstacles.push(view.root.getObjectByName('潮池礁石与岸花'));
 for(const obstacle of obstacles)vertices(obstacle,v=>{
  if(v.y<.645)return;
  v.y=0;
  for(const path of paths){
   path.closestPointToPoint(v,true,nearest);
   assert.ok(nearest.distanceToSquared(v)>.34**2,'岸台的花草或礁石挡路');
  }
 });
});
