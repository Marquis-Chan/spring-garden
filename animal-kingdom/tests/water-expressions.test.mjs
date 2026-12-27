import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makePenguin} from '../src/coast-actors.js';
import {makeDuckling,makeTadpole} from '../src/pond-young-actors.js';
import {makeSilverFry} from '../src/coast-tidepool.js';
import {makeFish} from '../src/animals.js';
import {createIce,makeIceDiorama} from '../src/ice.js';
import {createOcean} from '../src/ocean-state.js';
import {makeOceanDiorama} from '../src/ocean-diorama.js';

// 用真实几何体核对轮廓，避免在正脸好看、转侧面却变成悬空的珠子。
function checkSurface(root,head,tolerance){
 root.updateMatrixWorld(true);
 const lenses=root.getObjectsByProperty('name','Warm iris rim');
 assert.equal(lenses.length,2);
 const ray=new T.Raycaster(),pt=new T.Vector3(),dir=new T.Vector3();
 for(const lens of lenses){
  lens.getWorldDirection(dir).negate();
  const attr=lens.geometry.attributes.position;
  for(let i=0;i<attr.count;i+=7){
   lens.localToWorld(pt.fromBufferAttribute(attr,i));
   ray.set(pt,dir);
   const d=ray.intersectObject(head,false)[0]?.distance;
   assert.ok(d>0&&d<tolerance,head.name+' 眼睛离面部 '+d);
  }
 }
}
test('企鹅、小鸭和鸭妈妈转头时眼睛贴合羽毛，睡着只留下闭眼弧',()=>{
 for(const actor of [makePenguin(T),makeDuckling(T),makeDuckling(T,{adult:true})]){
  const head=actor.root.getObjectByName('带脸颊的圆头')??actor.root.getObjectByName('Penguin charcoal hood with cheek stripe');
  actor.pose({time:.7,look:.74,followLook:.87});
  checkSurface(actor.root,head,.015);
  const lids=actor.root.getObjectsByProperty('name','Warm iris rim').map(lens=>lens.parent);
  for(const sleep of [1,0]){
   actor.pose({time:2,sleep});
   for(const eye of lids){
    assert.equal(eye.visible,!sleep);
    assert.equal(eye.parent.children.find(n=>n.name.endsWith('folded lid')).visible,!!sleep);
   }
  }
 }
});
test('鱼和蝌蚪保留睁眼，眼面不超出头部轮廓',()=>{
 for(const [model,name] of [[makeFish(T),'Shaped fish body'],[makeTadpole(T),'蝌蚪的大圆头']]){
  model.pose({time:2.3,tail:.72});
  checkSurface(model.root,model.root.getObjectByName(name),.012);
 }
});
test('海岸和冰洞给小鱼换银色鳞片时保留眼神',()=>{
 const gold=makeFish(T),silver=makeSilverFry(new T.Group(),0);
 const colors=(model,name)=>model.root.getObjectByName(name).geometry.attributes.color.array;
 assert.notDeepEqual(colors(gold,'Shaped fish body'),colors(silver,'Shaped fish body'));
 assert.deepEqual(colors(gold,'Warm iris rim'),colors(silver,'Warm iris rim'));
});
test('海底哺乳动物能眨眼，小丑鱼、鲨鱼与海马转向时仍睁眼',()=>{
 const world=createOcean(),water=makeOceanDiorama(new T.Scene());
 for(const name of ['whale','dolphin','clown','shark','horse']){
  const actor=water.actors[name],mammal=['whale','dolphin'].includes(name);
  for(const closing of [false,true,false]){
   const phase=closing?(name==='whale'?1.38*(6.5-.085):3.5*(4.7-.085)):.2;
   actor.pose({...world.animals[name],phase});
   const eyes=actor.root.getObjectsByProperty('name',name+' eye aperture');
   assert.equal(eyes.length,2);
   for(const eye of eyes)assert.equal(eye.visible,!(mammal&&closing));
  }
 }
});
test('北极熊入睡时左右眼都合起，醒来后恢复，眼睛始终跟随头骨',()=>{
 const ice=createIce(),view=makeIceDiorama(new T.Scene());
 const eyes=view.root.getObjectsByProperty('name','杏形眼 aperture');
 assert.equal(eyes.length,2);
 for(const sleep of [0,1,0]){
  ice.bear.sleep=sleep;
  view.tick(ice);
  for(const eye of eyes){
   assert.equal(eye.visible,!sleep);
   assert.equal(eye.parent.parent.name,'前额与五官');
  }
 }
});
