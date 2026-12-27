import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeBird} from '../src/grove-actors.js';
import {makeFox} from '../src/woodland-fox.js';
import {makeSquirrel,makeWoodpecker} from '../src/woodland-actors.js';
import {makeSilvereye,makeKoala} from '../src/eucalyptus-actors.js';
import {makeGumGround} from '../src/gum-ground.js';
import {createGumGround} from '../src/gum-ground-state.js';
import {makeRanchActor} from '../src/ranch-actors.js';
import {makeCat,makeCorgi} from '../src/orchard-actors.js';

test('林缘、树上、袋鼠母子和牧场的双眼都顺着实际脸颊，眼缘收在瞳孔后',()=>{
 const parent=new T.Group();
 makeGumGround(parent);
 const heads=[
  [makeBird(T).root,'Rounded bird face'],
  [makeSilvereye(parent).root,'Rounded bird face'],
  [makeSquirrel(T).root,'Rounded squirrel skull','Short muzzle'],
  [makeWoodpecker(T).root,'Patterned ivory cheek and black cap'],
  [makeFox(T,()=>0).root,'额头','狐吻'],
  [makeKoala(parent).root,'宽颊前额'],
  [parent.getObjectByName('妈妈的头'),'长额和细口鼻'],
  [parent.getObjectByName('小袋鼠的脑袋'),'长额和细口鼻'],
  [parent.getObjectByName('贴地探闻的尖脸'),'由脸颊渐细到鼻尖'],
  ...['cow','lamb'].map(k=>[makeRanchActor(k).root,'额头和脸颊','连到鼻端的脸骨']),
  ...['hen','rooster','chick'].map(k=>[makeRanchActor(k).root,'带绒的脸'])
 ];
 const ray=new T.Raycaster(),p=new T.Vector3(),axis=new T.Vector3();
 for(const [root,...names] of heads){
  root.updateWorldMatrix(true,true);
  const face=names.map(name=>root.getObjectByName(name));
  const eyes=root.getObjectsByProperty('name','Warm iris rim');
  assert.equal(eyes.length,2,root.name);
  for(const lens of eyes){
   const pos=lens.geometry.attributes.position;
   lens.getWorldDirection(axis).negate();
   // 沿眼部法线逐点向内取样。限制的是眼面到脸的距离，而非整颗眼球的包围盒。
   const gap=i=>{
    lens.localToWorld(p.fromBufferAttribute(pos,i));
    ray.set(p,axis);
    return ray.intersectObjects(face,false)[0]?.distance;
   };
   const middle=gap(0);
   assert.ok(middle>0&&middle<.024,root.name+' 瞳孔距脸 '+middle);
   for(let i=pos.count-24;i<pos.count;i+=3){
    const edge=gap(i);
    assert.ok(edge>0&&edge<middle,root.name+' 眼缘距脸 '+edge);
   }
  }
 }
});

test('袋鼠妈妈、小袋鼠与刺猬分别眨眼，考拉熟睡时只显示眼弧',()=>{
 const parent=new T.Group(),state=createGumGround(()=>{}),model=makeGumGround(parent);
 const open=(name,tag)=>parent.getObjectByName(name).getObjectByName(tag+' aperture').visible;
 const tick=time=>model.tick({...state,time});
 tick(1);
 assert.ok(open('妈妈的头','湿润眼珠')&&open('小袋鼠的脑袋','湿润眼珠')&&open('贴地探闻的尖脸','黑亮的小眼睛'));
 tick(4.465);
 assert.ok(!open('妈妈的头','湿润眼珠')&&open('小袋鼠的脑袋','湿润眼珠'));
 tick(2.525);
 assert.ok(open('妈妈的头','湿润眼珠')&&!open('小袋鼠的脑袋','湿润眼珠'));
 tick(2.495);
 assert.equal(open('贴地探闻的尖脸','黑亮的小眼睛'),false);
 const koala=makeKoala(parent);
 for(const sleep of [0,1,0]){
  koala.pose({time:1,koala:{sleep,pull:0,reach:0,ears:0,call:0,chew:0,stretch:0,watch:0},leaf:{eaten:0}},new T.Vector3());
  assert.equal(open('成年考拉','小而明亮的眼'),!sleep);
  assert.equal(koala.root.getObjectByName('小而明亮的眼 folded lid').visible,!!sleep);
 }
});

test('猫追草穗和柯基嗅果子时瞳孔转向，眼眶不滑出脸，闭眼后消失',()=>{
 for(const [actor,name,toward] of [[makeCat(T),'Almond cat eye',{lookDown:1}],[makeCorgi(T),'Almond eye',{sniff:1}]]){
  const eye=actor.root.getObjectByName(name),p=eye.geometry.attributes.position;
  actor.pose({time:1});
  const center=p.getY(0),rim=new T.Vector3().fromBufferAttribute(p,p.count-1);
  actor.pose({time:1,...toward});
  assert.ok(p.getY(0)<center-.003);
  assert.deepEqual(new T.Vector3().fromBufferAttribute(p,p.count-1),rim);
  actor.pose({time:1,sleep:1,...toward});
  assert.equal(eye.visible,false);
  actor.pose({time:1});
  assert.equal(eye.visible,true);
  assert.equal(p.getY(0),center);
 }
});
