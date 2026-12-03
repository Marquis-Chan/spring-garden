// 从现有场景三角面烘焙朝天高度。运行 node tools/bake-weather-relief.mjs 刷新离线资源。
import * as T from 'three';
import {readFileSync,writeFileSync} from 'node:fs';
import {makeDiorama,groundHeight} from '../src/diorama.js';
import {makeWorldLandscape} from '../src/world-landscape.js';
import {makeGroveDiorama} from '../src/grove-diorama.js';
import {grovePoints} from '../src/grove-state.js';
import {makeWoodlandDiorama} from '../src/woodland-diorama.js';
import {woodlandPoints} from '../src/woodland-state.js';
import {makeOrchardDiorama} from '../src/orchard-diorama.js';
import {orchardPoints} from '../src/orchard-state.js';
import {makeAsiaDiorama} from '../src/asia-diorama.js';
import {asiaPoints} from '../src/asia-state.js';
import {makeRainforestDiorama} from '../src/rainforest-diorama.js';
import {rainPoints} from '../src/rainforest-state.js';
import {makeSavannaDiorama} from '../src/savanna-diorama.js';
import {savannaPoints} from '../src/savanna-state.js';
import {makeRiverDiorama} from '../src/river-diorama.js';
import {riverPoints} from '../src/river-state.js';
import {makeEucalyptusDiorama} from '../src/eucalyptus.js';
import {makeRanchDiorama} from '../src/ranch.js';
import {createRanch} from '../src/ranch-state.js';
import {makeBambooDiorama} from '../src/bamboo.js';
import {makeIceDiorama} from '../src/ice.js';
import {makeCoastDiorama} from '../src/coast-diorama.js';
import {weatherMeshes,weatherSurface,walkingFloor,nearestSite,relief} from '../src/weather-surfaces.js';

const scene=new T.Scene(),diorama=makeDiorama(scene),landscape=makeWorldLandscape(scene);
const iceView=makeIceDiorama(scene),gumView=makeEucalyptusDiorama(scene),bambooView=makeBambooDiorama(scene);
const ranchView=makeRanchDiorama(scene,createRanch()),forest=makeGroveDiorama(scene,grovePoints);
const garden=makeOrchardDiorama(scene,orchardPoints),grassland=makeSavannaDiorama(scene,savannaPoints);
const bank=makeRiverDiorama(scene,riverPoints,groundHeight),timber=makeWoodlandDiorama(scene,woodlandPoints,groundHeight);
const thicket=makeAsiaDiorama(scene,asiaPoints,groundHeight),canopy=makeRainforestDiorama(scene,rainPoints,groundHeight);
const coastView=makeCoastDiorama(scene);
scene.updateMatrixWorld(true);
const nodes=weatherMeshes({scene,diorama,landscape,gumView,bambooView,ranchView,forest,garden,grassland,bank,timber,thicket,canopy,iceView,coastView});
const {width,height,step}=relief,top=new Float32Array(width*height).fill(-Infinity);
function raster(node){
 const geo=node.geometry,index=geo.index,pos=geo.attributes.position;
 const points=new Float32Array(pos.count*3),p=new T.Vector3();
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i).applyMatrix4(node.matrixWorld);
  points[i*3]=(p.x-relief.x)/step-.5;points[i*3+1]=p.y;points[i*3+2]=(p.z-relief.z)/step-.5;
 }
 for(let t=0,n=index?.count??pos.count;t<n;t+=3){
  const a=(index?index.array[t]:t)*3,b=(index?index.array[t+1]:t+1)*3,c=(index?index.array[t+2]:t+2)*3;
  const ax=points[a],az=points[a+2],bx=points[b],bz=points[b+2],cx=points[c],cz=points[c+2];
  const dx=bx-ax,dz=bz-az,ex=cx-ax,ez=cz-az,area=dx*ez-dz*ex;
  if(Math.abs(area)<1e-6)continue;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)));
  const z0=Math.max(0,Math.ceil(Math.min(az,bz,cz))),z1=Math.min(height-1,Math.floor(Math.max(az,bz,cz)));
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const u=((i-ax)*ez-(j-az)*ex)/area,v=(dx*(j-az)-dz*(i-ax))/area;
   if(u<0||v<0||u+v>1)continue;
   const k=j*width+i;
   top[k]=Math.max(top[k],points[a+1]*(1-u-v)+points[b+1]*u+points[c+1]*v);
  }
 }
}
// 这些大地表由原有连续高度函数采样，否则隐藏的海岸地形会盖住冰洞。
const base=new Set([diorama.land,landscape.ground,coastView.root.children[0]]);
for(const n of nodes)if(!base.has(n))raster(n);
// 谷仓的透光棚板也挡雨，但摄影机可以透过它看见后排动物。
for(const roof of ranchView.weatherRoofs)raster(roof);
const heights=new Uint8Array(top.length),climate=new Uint8Array(top.length),exposure=new Uint8Array(top.length);
for(let z=0;z<height;z++)for(let x=0;x<width;x++){
 const k=z*width+x,px=relief.x+(x+.5)*step,pz=relief.z+(z+.5)*step,site=nearestSite(px,pz);
 const p=weatherSurface(px,pz,top[k],site);
 heights[k]=Math.max(0,Math.min(255,Math.round((p.y-relief.minY)/relief.range*255)));
 climate[k]=(p.water?128:0)+Math.round(p.zone*31);
 exposure[k]=255*(1-T.MathUtils.smoothstep(top[k]-walkingFloor(site,px,pz),.26,.85));
}
// 树冠和屋檐的地面干区留软边；用各向分离的模糊在烘焙时完成，不增加逐帧贴图读取。
const blurred=new Uint8Array(top.length),shelter=new Uint8Array(top.length);
for(const vertical of [false,true]){
 const source=vertical?blurred:exposure,target=vertical?shelter:blurred;
 for(let z=0;z<height;z++)for(let x=0;x<width;x++){
  let sum=0,weight=0;
  for(let d=-5;d<=5;d++){
   const w=6-Math.abs(d),xx=vertical?x:T.MathUtils.clamp(x+d,0,width-1),zz=vertical?T.MathUtils.clamp(z+d,0,height-1):z;
   sum+=w*source[zz*width+xx];weight+=w;
  }
  target[z*width+x]=Math.min(255,Math.round(sum/weight/8)*8);
 }
}
// PackBits 字节串在浏览器里同步解开，第一次点天气时不用分配渲染目标或重画整张地图。
function pack(data){
 const out=[];
 for(let i=0;i<data.length;){
  function repeat(k){let n=1;while(n<128&&k+n<data.length&&data[k+n]===data[k])n++;return n;}
  const n=repeat(i);
  if(n>=3){out.push(127+n,data[i]);i+=n;continue;}
  const start=i++;while(i<data.length&&i-start<128&&repeat(i)<3)i++;
  out.push(i-start-1,...data.subarray(start,i));
 }
 return Buffer.from(out).toString('base64');
}
const output=new URL('../src/weather-relief.js',import.meta.url);
const encoded='// Generated by tools/bake-weather-relief.mjs from the static habitat meshes.\n'+
 'export const packedHeights='+JSON.stringify(pack(heights))+';\n'+
 'export const packedClimate='+JSON.stringify(pack(climate))+';\n'+
 'export const packedExposure='+JSON.stringify(pack(shelter))+';\n';
if(process.argv.includes('--check')){
 if(readFileSync(output,'utf8').replaceAll('\r\n','\n')!==encoded)throw Error('地表已改动，请重新烘焙天气高度图');
}else writeFileSync(output,encoded);
