import * as T from 'three';
import {bambooOrigin,hillHeight} from './bamboo-state.js';
import {ranchOrigin} from './ranch.js';
import {worldSurfaceHeight} from './world-landscape.js';
import {riverPoints} from './river-state.js';
import {coastGroundHeight} from './coast-state.js';

const slope=(x,z)=>bambooOrigin.y+.008+hillHeight(x-bambooOrigin.x,z-bambooOrigin.z);
const shore=(x,z)=>coastGroundHeight(z);
const herd={cow:[.57,.94],lamb:[.35,.53],hen:[.31,.40],rooster:[.36,.47],chick:[.17,.19]};
const sides=20,rings=[.025,.38,.67,.81,.89,1],span=sides*rings.length,capacity=40;
const circle=Array.from({length:sides},(_,i)=>[Math.cos(i*2*Math.PI/sides),Math.sin(i*2*Math.PI/sides)]);

// 月光投影会偏向身体后侧。用一张随地面起伏的透明网格补出身体正下方的柔影，
// 水禽则在实际水线处画浅弧。所有场景共用一批顶点，不给提示描边增加可选物。
export function makeRestShadows(scene,{bamboo,ranch,orchard,family,woodland,coast,ice,rainforest,pondYoung,river}){
 const geo=new T.BufferGeometry(),indices=[];
 const xyz=new T.BufferAttribute(new Float32Array(capacity*span*3),3).setUsage(T.DynamicDrawUsage);
 const tint=new T.BufferAttribute(new Float32Array(capacity*span*4),4).setUsage(T.DynamicDrawUsage);
 for(let i=0;i<capacity;i++){
  const base=i*span;
  for(let j=1;j<sides-1;j++)indices.push(base,base+j,base+j+1);
  for(let r=1;r<rings.length;r++)for(let j=0;j<sides;j++){
   const a=base+(r-1)*sides+j,b=base+(r-1)*sides+(j+1)%sides;
   indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
 }
 const perPatch=indices.length/capacity;
 geo.setAttribute('position',xyz);geo.setAttribute('color',tint);geo.setIndex(indices);
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({transparent:true,vertexColors:true,
  side:T.DoubleSide,depthWrite:false,toneMapped:false,forceSinglePass:true}));
 mesh.name='卧姿贴地柔影和鸭身水纹';mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh);
 let count=0;
 function patch(a,rx,rz,weight,forward=0,surface=null,origin=null,water=false){
  if(!(weight>=.005)||count>=capacity)return;
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  const cx=a.x+forward*s+(origin?.x??0),cz=a.z+forward*c+(origin?.z??0);
  let index=span*count++;
  for(const r of rings){
   const line=water&&r===.81;
   const alpha=weight*(water?(line?.54:r>.7?0:.5*(1-r)):(1-r*r)**2);
   for(const [u,v] of circle){
    const x=cx+(rx*u*c+rz*v*s)*r,z=cz+(rz*v*c-rx*u*s)*r;
    const y=typeof surface==='function'?surface(x,z):surface??a.y;
    xyz.setXYZ(index,x,y+(water?.002:.005),z);
    if(line)tint.setXYZW(index,.66,.95,.98,alpha);
    else tint.setXYZW(index,.009,.018,.022,alpha);
    index++;
   }
  }
 }
 function waterline(ducks,y){
  for(const a of ducks){
   if(a.present===false)continue;
   const size=(a.index===0?1:.81)*(1+.055*Math.sin(a.time*3.1));
   patch(a,.31*size,.43*size,.52,-.036,y,null,true);
  }
 }
 function tick(visible){
  count=0;
  if(visible('bamboo'))for(const b of bamboo.bears){
   // 背着地翻滚时沿用原有投影。上板和跳起时不能在草地上留下坐姿的影子。
   const ground=(1-b.boardSupport)*(1-b.tuck)*(1-b.walk)*Math.max(0,1-b.boardLift*6);
   const flat=b.index===2?Math.max(b.sleep,1-b.reach-b.attention):b.sleep;
   patch(b,.64*b.size,(.55+.31*flat)*b.size,.58*ground,.04*b.size,slope,bambooOrigin);
   patch(b,.55*b.size,.38*b.size,.42*flat*ground,.57*b.size,slope,bambooOrigin);
  }
  if(visible('ranch'))for(const a of ranch.animals){
   if(a.sleep>0&&herd[a.kind]){
    const [w,d]=herd[a.kind];
    patch(a,w,d,.55*a.sleep,-.04,worldSurfaceHeight,ranchOrigin);
   }
  }
  if(visible('orchard')){
   for(const a of [orchard.cat,orchard.dog])if(a.visible!==false)patch(a,.36,.69,.53*a.sleep);
   for(const a of family.rabbits)patch(a,.46*a.scale,.53*a.scale,.53*a.sleep);
  }
  if(visible('grove')&&woodland.squirrel.site!==2&&!woodland.squirrel.air){
   patch(woodland.squirrel,.28,.31,.44*woodland.squirrel.sleep);
  }
  if(visible('coast'))for(const a of coast.penguins)patch(a,.34,.34,.49*a.sleep,.04,shore);
  if(visible('rainforest'))patch(rainforest.groundMonkey,.35,.38,.5*rainforest.groundMonkey.sleep);
  if(visible('ice'))patch(ice.bear,.69,1.48,.49*ice.bear.sleep,.11);
  if(visible('pond'))waterline(pondYoung.ducks,.012);
  if(visible('river'))waterline(river.ducks,riverPoints.waterY);
  mesh.visible=count>0;geo.setDrawRange(0,count*perPatch);
  if(mesh.visible)for(const attribute of [xyz,tint]){
   attribute.clearUpdateRanges();attribute.addUpdateRange(0,count*span*attribute.itemSize);attribute.needsUpdate=true;
  }
 }
 return {mesh,tick};
}
