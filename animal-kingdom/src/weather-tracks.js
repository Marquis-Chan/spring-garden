import * as T from 'three';
import {walkingFloor} from './weather-surfaces.js';
import {bambooOrigin} from './bamboo-state.js';
import {seesawSpec} from './bamboo-seesaw.js';

const capacity=72;
const profiles={
 rabbit:{test:/^(left|right) hind paw$/i,width:.084,length:.145,sole:.039},
 dog:{test:/dog paw$/,width:.054,length:.073,sole:.043},
 fox:{test:/^爪 狐掌$/,width:.051,length:.074,sole:0},
 tiger:{test:/ tiger foot$/,width:.095,length:.12,sole:0},
 bear:{test:/^(前掌|后足) 掌$/,width:.108,length:.13,sole:0},
 panda:{test:/^(前掌|后脚掌)$/,width:.106,length:.126,ellipsoid:true},
 polar:{test:/^厚实的足掌$/,width:.134,length:.165,sole:0},
 cow:{test:/^接地的蹄$/,width:.077,length:.080,sole:.044},
 lamb:{test:/^接地的蹄$/,width:.049,length:.051,sole:.028},
 hen:{test:/^抓地的趾爪$/,width:.046,length:.065,sole:.013},
 chick:{test:/^抓地的趾爪$/,width:.027,length:.038,sole:.013},
 peacock:{test:/ peacock foot contact$/,width:.042,length:.061,sole:0},
};
const families={polar:'paw',panda:'paw',dog:'paw',fox:'paw',tiger:'paw',bear:'paw',cow:'hoof',lamb:'hoof',
 hen:'bird',chick:'bird',peacock:'bird',rabbit:'rabbit'};
function stampGeometry(family){
 const shapes=[];
 function pad(x,z,w,d,angle=0){
  const face=new T.Shape();
  face.absellipse(x,-z,w,d,0,Math.PI*2,false,-angle);shapes.push(face);
 }
 if(family==='hoof'){pad(-.39,.05,.34,.88,-.12);pad(.39,.05,.34,.88,.12);}
 else if(family==='bird'){
  for(const i of [-1,0,1])pad(i*.32,.38,.115,.67-i*i*.07,i*.65);
  pad(0,-.32,.13,.38);
 }else if(family==='rabbit'){
  pad(0,-.15,.69,.75);for(const i of [-1,0,1])pad(i*.30,.57,.18,.30);
 }else{
  pad(0,-.31,.71,.56);
  for(let i=0;i<4;i++){const x=(i-1.5)*.44;pad(x,.43-.32*Math.abs(x),.19,.29,-x*.26);}
 }
 const geo=new T.ShapeGeometry(shapes,8);geo.rotateX(-Math.PI/2);return geo;
}

export function makeWeatherTracks(refs,root,atlas){
 const actors=[],legacy=[],marks=[];
 const pose=new T.Object3D(),point=new T.Vector3(),body=new T.Vector3(),surface={};
 const material=new T.MeshStandardMaterial({color:'#888a68',roughness:.96,transparent:true,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-2});
 const batches={};
 for(const family of new Set(Object.values(families))){
  const mesh=new T.InstancedMesh(stampGeometry(family),material,capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;
  mesh.name='雪地足迹';mesh.renderOrder=3;root.add(mesh);batches[family]=mesh;
 }
 function register(root,view,kind){
  if(!root)return;
  const feet=[],profile=profiles[kind];
  root.traverse(node=>{
   if(profile.test.test(node.name))feet.push({node,armed:false,ready:false,start:new T.Vector3()});
  });
  if(feet.length)actors.push({root,view,kind,profile,feet});
 }
 register(refs.rabbit?.root,'grove','rabbit');register(refs.fox?.root,'grove','fox');
 for(const a of refs.orchardRabbits??[])register(a.root,'orchard','rabbit');
 register(refs.dog?.root,'orchard','dog');register(refs.bear?.root,'asia','bear');register(refs.tiger?.root,'asia','tiger');
 register(refs.peacock?.root,'asia','peacock');
 for(const a of refs.bambooView?.bears??[])register(a.root,'bamboo','panda');
 register(refs.iceView?.hintNodes.bear,'ice','polar');
 refs.iceView?.root.traverse(n=>{if(n.name==='雪地里的五趾掌印')legacy.push(n);});
 for(const [key,roots] of Object.entries(refs.ranchView?.indexedHints??{})){
  const kind=key.substring(6),profile=kind==='rooster'?'hen':kind;
  if(profiles[profile])for(const n of roots)register(n,'ranch',profile);
 }
 function record(actor,now,yaw,x,z,y,size){
  // 留住真正从洞口走过的最近一串掌印。其他站点的巡逻不会挤掉它。
  if(actor.kind==='polar'&&marks.filter(m=>m.kind==='polar').length>=16)marks.splice(marks.findIndex(m=>m.kind==='polar'),1);
  if(marks.length>=capacity)marks.splice(Math.max(0,marks.findIndex(m=>m.kind!=='polar')),1);
  marks.push({view:actor.view,kind:actor.kind,x,y:y+.007,z,yaw,size,at:now});
 }
 function sample(actor,now){
  const {root,feet,profile,view,kind}=actor;
  root.getWorldPosition(body);
  const yaw=Math.atan2(root.matrixWorld.elements[8],root.matrixWorld.elements[10]);
  const elements=root.matrixWorld.elements,size=Math.hypot(elements[0],elements[1],elements[2]);
  for(const foot of feet){
   const node=foot.node;
   if(profile.ellipsoid){
    // 熊猫滚坡时掌面也会旋转。由椭球的世界矩阵取朝下最低点。
    node.updateWorldMatrix(true,false);
    const e=node.matrixWorld.elements,r=Math.hypot(e[1],e[5],e[9]);
    if(!r)continue;
    point.set(e[12]-(e[0]*e[1]+e[4]*e[5]+e[8]*e[9])/r,e[13]-r,e[14]-(e[2]*e[1]+e[6]*e[5]+e[10]*e[9])/r);
   }else node.localToWorld(point.set(0,-profile.sole,.020));
   const floor=walkingFloor(view,point.x,point.z),gap=point.y-floor;
   if(!foot.ready){foot.ready=true;foot.start.copy(body);foot.armed=false;}
   if(gap>.041*size){foot.armed=true;continue;}
   if(!foot.armed||gap>.017*size)continue;
   foot.armed=false;
   const distance=Math.hypot(body.x-foot.start.x,body.z-foot.start.z);
   foot.start.copy(body);
   if(gap<-.070||distance<.048*size||distance>2.7||!atlas.sample(point.x,point.z,surface)||
    surface.water||surface.y>floor+.30)continue;
   if(view==='bamboo'&&Math.abs(point.z-bambooOrigin.z-seesawSpec.z)<seesawSpec.halfWidth+.13&&
    Math.abs(point.x-bambooOrigin.x-seesawSpec.x)<seesawSpec.halfLength+.10)continue;
   record(actor,now,yaw,point.x,point.z,floor,size);
  }
 }
 let lastView=null,tracking=false;
 function update(view,now,weight,canPrint,lowDetail=false){
  if(view!==lastView||canPrint!==tracking){
   for(const a of actors)for(const f of a.feet)f.ready=f.armed=false;
   lastView=view;tracking=canPrint;
  }
  if(weight>.02&&view==='ice')for(const n of legacy)n.visible=false;
  if(canPrint)for(const a of actors)if(a.view===view&&a.root.visible){
   // 林缘的兔子在专属软雪台上落脚时，软雪台自己依据同一动作留下成组印子。
   if(a.root.userData.weatherTrail){for(const f of a.feet)f.ready=f.armed=false;}
   else sample(a,now);
  }
  for(const mesh of Object.values(batches))mesh.count=0;
  let drawn=0;
  for(let i=marks.length-1;i>=0;i--){
   const m=marks[i],duration=m.kind==='polar'?65:27,age=now-m.at;
   if((m.kind!=='polar'&&age>=duration)||weight<=.008){marks.splice(i,1);continue;}
   if(m.view!==view||lowDetail&&drawn>=28)continue;
   drawn++;
   const profile=profiles[m.kind],mesh=batches[families[m.kind]];
   const fade=(1-(m.kind==='polar'?.46:1)*T.MathUtils.smoothstep(age,duration*.61,duration))*Math.min(1,weight*1.7);
   pose.position.set(m.x,m.y,m.z);pose.rotation.set(0,m.yaw,0);
   pose.scale.set(profile.width*m.size*fade,1,profile.length*m.size*fade);
   pose.updateMatrix();mesh.setMatrixAt(mesh.count++,pose.matrix);
  }
  material.opacity=.81*Math.min(1,weight*1.6);
  for(const mesh of Object.values(batches)){mesh.visible=mesh.count>0;if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;}
 }
 return {update,inspect:()=>marks.map(({view,kind,x,y,z,at})=>({view,kind,x,y,z,at}))};
}
