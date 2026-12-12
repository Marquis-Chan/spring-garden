import * as T from 'three';
import {bounds} from './state.js';
import {habitats} from './map-view.js';
import {bambooOrigin,hillHeight} from './bamboo-state.js';
import {groundHeight} from './diorama.js';
import {worldSurfaceHeight} from './world-landscape.js';
import {coastLandHeight,isCoastWater} from './coast-diorama.js';
import {coastPoints,coastWaterY} from './coast-state.js';
import {riverPoints} from './river-state.js';
import {savannaPoints} from './savanna-state.js';
import {snowStyle} from './weather-climate.js';

export const relief={x:-7,z:-22,width:536,height:416,step:.125,minY:-1,range:10};
export function nearestSite(x,z){
 let name=null,best=Infinity;
 for(const id in habitats){
  const p=habitats[id],distance=(p.x-x)**2+(p.z-z)**2;
  if(distance<best){name=id;best=distance;}
 }
 return name;
}

export function walkingFloor(view,x,z){
 if(view==='bamboo')return bambooOrigin.y+hillHeight(x-bambooOrigin.x,z-bambooOrigin.z);
 if(view==='ranch'||view==='eucalyptus')return worldSurfaceHeight(x,z);
 if(view==='ice')return .48;
 if(view==='coast')return coastLandHeight(x,z);
 return groundHeight(x,z);
}

const ellipse=(x,z,cx,cz,w,d)=>((x-cx)/w)**2+((z-cz)/d)**2<=1;
// 真正的水域取自各站水面轮廓。顶部传入的是从静态实物上方测得的第一处接触高度。
export function weatherSurface(x,z,top=-Infinity,site=nearestSite(x,z)){
 const p=habitats[site];
 let land=walkingFloor(site,x,z),water=-Infinity;
 if(site==='ice'||site==='ocean'){land=-Infinity;water=site==='ice'?-.14:-.064;}
 if(site==='pond'&&ellipse(x,z,0,bounds.cz,bounds.x,bounds.z))water=.012;
 if(site==='river'){
  const {pool,waterY}=riverPoints;
  if(ellipse(x,z,pool.x,pool.z,pool.rx,pool.rz))water=waterY;
 }
 if(site==='savanna'){
  const {water:puddle}=savannaPoints;
  if(ellipse(x,z,puddle.x,puddle.z,.81,.53))water=puddle.y;
 }
 if(site==='coast'){
  const tide=coastPoints.tidePool;
  if(isCoastWater(x,z))water=coastWaterY;
  if(ellipse(x,z,tide.x,tide.z,.64,.30))water=tide.y+.015;
 }
 const surface=Math.max(land,top),open=water>=surface-.008;
 const distance=Math.hypot(x-p.x,z-p.z);
 const zone=(snowStyle(site)==='ground'?1:0)*(1-T.MathUtils.smoothstep(distance,p.r+.3,p.r+1.9));
 return {y:open?water:surface,water:open,zone};
}

// 只有静态布景接收薄雪，动态果实、动物、餐具和跷跷板席位维持各自的材质。
export function weatherMeshes(refs){
 const {scene,diorama,landscape,forest,garden,grassland,bank,timber,thicket,canopy,coastView,iceView,gumView,bambooView,ranchView}=refs;
 const excluded=new Set();
 const omit=(...items)=>items.flat(Infinity).filter(Boolean).forEach(item=>excluded.add(item));
 omit(garden?.hintNodes.apple,garden?.hintNodes.carrot,garden?.hintNodes.catToy,
  grassland?.hintNodes.seedPod,bank?.hintNodes.toothbrush,thicket?.hintNodes.fruits,thicket?.hintNodes.sharedFruit,
  thicket?.hintNodes.leaf,canopy?.hintNodes.dropBanana,canopy?.hintNodes.bananas,canopy?.hintNodes.berry,
  coastView?.hintNodes.crab,coastView?.hintNodes.fry,coastView?.hintNodes.pool,iceView?.hintNodes.bear,iceView?.hintNodes.fish);
 for(const key of ['koala','silvereye','wallaby','hedgehog'])omit(gumView?.hintNodes[key]);
 omit(bambooView?.bears.map(b=>b.root),bambooView?.shoot.root,bambooView?.seesaw.base,bambooView?.seesaw.beam);
 if(ranchView)omit(...Object.values(ranchView.indexedHints));
 const nodes=[];
 function visit(node){
  if(!node||excluded.has(node)||!node.visible||node.isSkinnedMesh)return;
  if(node.isMesh&&node.material?.isMeshStandardMaterial&&!node.material.transparent)nodes.push(node);
  for(const child of node.children)visit(child);
 }
 // 池塘的草和睡莲直接挂在 scene 上，直到连续地表的根节点为止。
 if(diorama&&landscape){
  const pondStart=scene.children.indexOf(diorama.land),end=scene.children.indexOf(landscape.root);
  if(pondStart>=0&&end>pondStart)scene.children.slice(pondStart,end).forEach(visit);
  nodes.push(landscape.ground);
 }
 for(const view of [forest,garden,grassland,bank,timber,thicket,canopy,coastView,iceView,gumView,bambooView,ranchView]){
  // 站点根的可见性由镜头控制，子物件本身隐藏才排除。
  view?.root.children.forEach(visit);
 }
 return nodes;
}
