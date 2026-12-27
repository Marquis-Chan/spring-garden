import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeLion,makeElephant,makeGiraffe,makeZebra} from '../src/savanna-actors.js';
import {makeHippo,makeTurtle} from '../src/river-actors.js';
import {makeRhino} from '../src/river-rhino.js';
import {makeCrocView} from '../src/croc.js';
import {makeTiger,makePeacock} from '../src/asia-actors.js';
import {makeMoonBear,makeScopsOwl} from '../src/asia-bear-owl.js';
import {makeMonkey,makeSloth} from '../src/rainforest-actors.js';
import {makeToucan} from '../src/rainforest-toucan.js';
import {makeMacawDiorama} from '../src/macaw.js';
import {makePanda} from '../src/bamboo-pandas.js';

const portraits=[
 [makeElephant,'Broad forehead and cheeks'], [makeGiraffe,'Giraffe eye ridge and brow','Long giraffe muzzle'],
 [makeZebra,'Sculpted striped head'], [makeLion,'Broad golden lion face','Lion bridge of nose'],
 [makeTiger,'Sculpted face and forehead stripes'], [makePeacock,'Rounded cobalt head'],
 [makeMoonBear,'后脑与脸','短鼻吻'], [makeScopsOwl,'面盘'],
 [makeHippo,'Wide hippo skull'], [makeTurtle,'Rounded olive turtle head','Left turtle cheek stripe','Right turtle cheek stripe'],
 [makeRhino,'连续的犀牛皮肤'], [()=>makeCrocView(new T.Group()),'抬高的眉弓'],
 [makeMonkey,'Pale heart-shaped facial mask','Shallow short muzzle','Pale forehead'],
 [makeSloth,'浅色脸盘与贴着毛面的两道眼纹','Sloth round muzzle'], [makeToucan,'蓝色眼周'],
 [()=>makeMacawDiorama(new T.Group(),()=>0),'绯红头顶'],
 [()=>makePanda(new T.Group(),0),'眼圈长在脸上'],[()=>makePanda(new T.Group(),1),'眼圈长在脸上']
];

test('草原、河湾、亚洲、雨林和竹林的瞳孔与眼缘贴合头部，正面不再凸成球',()=>{
 const ray=new T.Raycaster(),normal=new T.Vector3(),sample=new T.Vector3();
 for(const [make,...surfaces] of portraits){
  const {root}=make(T);
  root.updateMatrixWorld(true);
  const faces=surfaces.flatMap(name=>root.getObjectsByProperty('name',name));
  const lenses=root.getObjectsByProperty('name','Warm iris rim');
  assert.equal(lenses.length,2,root.name);
  for(const lens of lenses){
   const positions=lens.geometry.attributes.position;
   const edge=positions.count-24, radius=positions.getX(edge);
   lens.getWorldDirection(normal).negate();
   // 外圈应当更靠近脸。沿各自的眼面方向逐点检查，不能仅凭正脸截图判断侧面。
   const points=[0];
   for(let i=31;i<edge;i+=31)points.push(i);
   for(let i=edge;i<positions.count;i+=3)points.push(i);
   for(const i of points){
    lens.localToWorld(sample.fromBufferAttribute(positions,i));
    ray.set(sample,normal);
    const distance=ray.intersectObjects(faces,false)[0]?.distance;
    const limit=i>=edge ? .14 : .55;
    assert.ok(distance>0&&distance<limit*radius,root.name+' 眼面离脸 '+distance);
   }
  }
 }
});

test('睡着时只露出弯曲的眼睑，睁眼后跟随动作改变视线',()=>{
 for(const make of [makeZebra,makePeacock,makeScopsOwl,makeTurtle,makeSloth,makeMonkey,makeToucan]){
  const {root,pose}=make(T);
  const shine=root.getObjectByName('Soft pinpoint of light'),aperture=shine.parent;
  const fold=aperture.parent.children.find(part=>part.name.endsWith(' folded lid'));
  pose({time:1,sleep:1});
  assert.equal(aperture.visible,false,root.name);
  assert.equal(fold.visible,true,root.name);
  pose({time:1,sleep:0});
  const atRest=shine.position.clone();
  pose({time:1,listen:1,look:1});
  assert.equal(aperture.visible,true,root.name);
  assert.equal(fold.visible,false,root.name);
  assert.ok(atRest.distanceTo(shine.position)>.0005,root.name);
 }
});
