import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeBambooDiorama,createBamboo,bambooOrigin} from '../src/bamboo.js';
import {hillHeight} from '../src/bamboo-state.js';
import {makeRestShadows} from '../src/rest-shadows.js';
import {groundHeight} from '../src/diorama.js';
import {worldSurfaceHeight} from '../src/world-landscape.js';
import {createOrchard} from '../src/orchard-state.js';
import {makeCat,makeCorgi} from '../src/orchard-actors.js';
import {createOrchardRabbits} from '../src/orchard-rabbits.js';
import {makeRabbit} from '../src/grove-actors.js';
import {createWoodland} from '../src/woodland-state.js';
import {makeSquirrel} from '../src/woodland-actors.js';
import {createIce,makeIceDiorama} from '../src/ice.js';
import {createCoast,coastGroundHeight} from '../src/coast-state.js';
import {makePenguin} from '../src/coast-actors.js';
import {createRanch} from '../src/ranch-state.js';
import {makeRanchDiorama} from '../src/ranch.js';
import {createPondYoung} from '../src/pond-young-state.js';
import {createRiver,riverPoints} from '../src/river-state.js';
import {makeDuckling} from '../src/pond-young-actors.js';

// 逐个量实际蒙皮后的表面，防止一只脚着地掩盖了其余身体悬空的问题。
function clearance(mesh,floor,lowest=new T.Vector3()){
 const p=new T.Vector3();
 let gap=Infinity;
 for(let i=0;i<mesh.geometry.attributes.position.count;i++){
  mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);
  const h=p.y-floor(p.x,p.z);
  if(h<gap){gap=h;lowest.copy(p);}
 }
 return gap;
}
function place(model,actor){
 model.root.position.set(actor.x,actor.y,actor.z);
 model.root.rotation.y=actor.yaw;
 model.pose(actor);
 model.root.updateMatrixWorld(true);
 return model.root;
}
function lying(root,name,floor){
 const gap=clearance(root.getObjectByName(name),floor);
 assert.ok(gap>-.012&&gap<.028,name+' 距离承重面 '+gap);
}
function night(state){
 state.setNight(true);
 for(let i=0;i<300;i++)state.step(1/30,true);
 return state;
}

test('三只熊猫在坡顶两侧入睡、被打断、醒来，腹部与后掌贴坡，趴下时前掌也贴坡',()=>{
 const state=createBamboo(),view=makeBambooDiorama(new T.Scene());
 const grass=view.root.getObjectByName('向前缓缓落下的草坡');
 const slope=(x,z)=>bambooOrigin.y+.008+hillHeight(x-bambooOrigin.x,z-bambooOrigin.z);
 const ray=new T.Raycaster(),lowest=new T.Vector3();
 const supports=view.bears.map(({root})=>{
  const list=[];
  root.traverse(c=>{if(['奶油色肚皮与绕肩的深色毛带','前掌','后脚掌'].includes(c.name))list.push(c);});
  assert.equal(list.length,5);
  return list;
 });
 let asleep=false;
 for(const [dark,frames] of [[false,6],[true,78],[false,36],[true,180],[false,120]]){
  for(let f=1;f<=frames;f++){
   state.step(1/60,true,dark);
   if(f%6)continue;
   view.tick(state);view.root.updateMatrixWorld(true);
   for(const b of state.bears){
    const prone=b.sleep>.999||b.index===2;
    for(const part of supports[b.index]){
     const gap=clearance(part,slope,lowest);
     const bearing=prone||part.name!=='前掌';
     assert.ok(gap>-.006&&(!bearing||gap<.008),b.index+' '+part.name+' 间隙 '+gap);
     // 睡稳后还要核对草坡实际三角面，避免只与解析函数相符。
     if(b.sleep>.999&&f===frames){
      asleep=true;
      ray.set(new T.Vector3(lowest.x,lowest.y+1,lowest.z),new T.Vector3(0,-1,0));
      const hit=ray.intersectObject(grass,false)[0];
      assert.ok(hit&&Math.abs(hit.point.y-lowest.y)<.009);
     }
    }
   }
  }
 }
 assert.ok(asleep&&state.bears.every(b=>b.sleep===0));
});

test('果园、树桩、海滩、冰洞与牧场的趴卧姿势随支撑面落稳',()=>{
 const options=[()=>{},{groundAt:groundHeight}];
 const orchard=night(createOrchard(...options)),family=night(createOrchardRabbits(...options));
 const cat=place(makeCat(T),orchard.cat);
 lying(cat,'Painted cat shoulders and spine',groundHeight);
 for(const side of ['Left','Right'])lying(cat,side+' rear cat coat',groundHeight);
 lying(place(makeCorgi(T),orchard.dog),'Long low back and chest',groundHeight);
 for(const a of family.rabbits){
  const rabbit=makeRabbit(T);rabbit.root.scale.setScalar(a.scale);
  lying(place(rabbit,a),'Rounded shoulders and haunch',groundHeight);
 }
 const squirrel=night(createWoodland(...options)).squirrel;
 lying(place(makeSquirrel(T),squirrel),'Rounded russet saddle and pale bib',()=>squirrel.y);
 for(const [i,a] of night(createCoast()).penguins.entries()){
  const model=makePenguin(T,{scale:i===0?1:.94});
  lying(place(model,a),'Continuous black back and pale ventral feathers',(_,z)=>coastGroundHeight(z));
 }
 const scene=new T.Scene(),ice=night(createIce()),den=makeIceDiorama(scene);
 const ranch=createRanch(),farm=makeRanchDiorama(scene,ranch);
 for(let i=0;i<400;i++)ranch.step(1/30,true,true);
 farm.tick();den.tick(ice);scene.updateMatrixWorld(true);
 lying(den.hintNodes.bear,'连贯的肩背与长吻',()=>.48);
 for(const a of ranch.animals){
  if(a.kind==='dog')continue;
  assert.ok(a.sleep>.999);
  const name={cow:'黑白花背和宽胸',lamb:'一整身卷毛'}[a.kind]??'圆胸和背羽';
  lying(farm.indexedHints['ranch-'+a.kind][a.index],name,worldSurfaceHeight);
 }
});

test('池塘与河湾不同大小的鸭子，游水和打盹时鸭身都吃水',()=>{
 for(const [state,y,sizes] of [[createPondYoung(),.012,[1.01,.86]],[createRiver(),riverPoints.waterY,[.92,.77]]]){
  const models=sizes.map((scale,i)=>makeDuckling(T,{scale,adult:i===0}));
  for(const dark of [false,true]){
   state.setNight(dark);
   for(let i=0;i<180;i++){
    state.step(1/30,true);
    if(i%6)continue;
    for(const a of state.ducks){
     if(a.present===false)continue;
     const duck=place(models[a.index],a);
     const depth=-clearance(duck.getObjectByName('连续绒羽的鸭身'),()=>y);
     assert.ok(depth>0&&depth<.1,'吃水深度 '+depth);
    }
   }
  }
 }
});

test('贴地柔影只跟随当前场景，松鼠上树、熊猫上板或镜头离开后地面不留影',()=>{
 const bamboo=createBamboo(),woodland=night(createWoodland());
 const {mesh,tick}=makeRestShadows(new T.Scene(),{bamboo,woodland});
 tick(name=>name==='bamboo');
 assert.ok(mesh.visible&&mesh.geometry.drawRange.count>0);
 for(const b of bamboo.bears)b.boardSupport=1;
 tick(name=>name==='bamboo');
 assert.equal(mesh.visible,false);
 tick(name=>name==='grove');
 assert.equal(mesh.visible,true);
 woodland.squirrel.site=2;
 tick(name=>name==='grove');
 assert.equal(mesh.visible,false);
 tick(()=>false);
 assert.equal(mesh.geometry.drawRange.count,0);
});
