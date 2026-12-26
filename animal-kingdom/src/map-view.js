import {clamp,ease,mix} from './state.js';

export const portals={
 pond:{x:3.27,y:.54,z:3.24},
 grove:{x:7.02,y:.54,z:.71},
 orchard:{x:5.33,y:.84,z:3.24},
 savanna:{x:11.75,y:.54,z:3.66},
 river:{x:9.52,y:.54,z:5.08},
 asia:{x:9.47,y:.58,z:-1.77},
 rainforest:{x:11.03,y:.58,z:-1.02},
 coast:{x:5.05,y:.54,z:5.46},
 ocean:{x:6.47,y:.54,z:6.55}
};

// 中心与半径覆盖每处动物的实际活动区。总图和近景共用同一套世界坐标。
export const habitats={
 pond:{x:0,z:.35,r:5.85},grove:{x:10.2,z:.55,r:5},orchard:{x:4.7,z:7.7,r:5.25},
 savanna:{x:18.45,z:6.6,r:6.35},river:{x:27.8,z:8,r:5.3},asia:{x:21,z:-.75,r:5.5},
 rainforest:{x:36.9,z:.2,r:5.5},coast:{x:36.7,z:14.2,r:5.35},ice:{x:43.7,z:21.9,r:4.5},
 ocean:{x:54.8,z:16.1,r:6},eucalyptus:{x:29,z:-1,r:3.7},bamboo:{x:19,z:-12,r:4.25},ranch:{x:6.5,z:-12,r:5.5}
};

// 总图路牌沿用世界坐标，放在各处的空地或水边，给动物和可玩的物件留出位置。
export const atlasWaymarks={
 pond:{x:-2.85,z:3.69},grove:{x:12.5,z:2.67},orchard:{x:8.75,z:8.56},
 savanna:{x:21.3,z:10.21},river:{x:25.35,z:10.5},asia:{x:23.8,z:1.92},
 rainforest:{x:39.1,z:3.55},coast:{x:39.8,z:13.15},ice:{x:43,z:25.45},
 ocean:{x:56.8,z:19.8},eucalyptus:{x:32.2,z:3.35},bamboo:{x:21.95,z:-9.12},ranch:{x:11.15,z:-8.85}
};
const mapEdges=[[-2.4,-6.5],[1.8,-15],[9.4,-16.1],[22,-14.1],[37.8,-1.8],[56.2,13.8],[56.2,18.2],[44.5,23.15],
 [41.6,23.15],[3.4,10.95],[-1.3,3.9]];

function onMap(x,z){
 let inside=true,distance=Infinity,nearest={x,z};
 for(let i=0;i<mapEdges.length;i++){
  const [ax,az]=mapEdges[i],[bx,bz]=mapEdges[(i+1)%mapEdges.length];
  const dx=bx-ax,dz=bz-az;
  if(dx*(z-az)-dz*(x-ax)<0)inside=false;
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz));
  const px=ax+t*dx,pz=az+t*dz,d2=(x-px)**2+(z-pz)**2;
  if(d2<distance){distance=d2;nearest={x:px,z:pz};}
 }
 return inside?{x,z}:nearest;
}

// 把屏幕位移还原到地面，手指按住的那片草会跟着它走。到岸边后反向拖立即生效。
export function dragAtlas(view,dx,dy,canvasHeight){
 const scale=view.height/canvasHeight,a=view.azimuth;
 const across=-dx*scale,forward=-dy*scale/Math.sin(view.elevation);
 return onMap(view.x+across*Math.cos(a)+forward*Math.sin(a),view.z-across*Math.sin(a)+forward*Math.cos(a));
}
export function atlasNeighborhood(view,ratio){
 const result=[];
 for(const [name,p] of Object.entries(habitats)){
  const dx=p.x-view.x,dz=p.z-view.z;
  const horizontal=dx*Math.cos(view.azimuth)-dz*Math.sin(view.azimuth);
  const vertical=(1.1-view.y)*Math.cos(view.elevation)-(dx*Math.sin(view.azimuth)+dz*Math.cos(view.azimuth))*Math.sin(view.elevation);
  if(Math.abs(horizontal)<=view.height*ratio/2+p.r&&Math.abs(vertical)<=view.height/2+p.r*Math.sin(view.elevation)+2.8)result.push(name);
 }
 return result;
}
export function nearestHabitat(view){
 return Object.keys(habitats).reduce((best,name)=>{
  const d=p=>(p.x-view.x)**2+(p.z-view.z)**2;
  return d(habitats[name])<d(habitats[best])?name:best;
 },'pond');
}
export const adjacentPortals={
 grove:{asia:{x:12.85,y:.57,z:-.52}},
 asia:{grove:{x:17.59,y:.57,z:1.93},rainforest:{x:24.32,y:.56,z:1.83}},
 rainforest:{asia:{x:33.48,y:.56,z:2.54}},
 savanna:{river:{x:23.3,y:.64,z:8.60}},
 river:{savanna:{x:25.51,y:.65,z:10.70},coast:{x:30.75,y:.62,z:10.18}},
 coast:{river:{x:33.74,y:.68,z:11.73},ice:{x:40.25,y:.58,z:15.8},ocean:{x:39.68,y:.64,z:11.57}},
 ocean:{coast:{x:51.02,y:.12,z:16.51},ice:{x:50,y:.12,z:19.2}},
 ice:{coast:{x:40.3,y:.48,z:20},ocean:{x:47,y:.48,z:21.5}}
};

// 桌面横屏给动物两侧的折返和飞行留白，地图拖拽、切换和点击共用同一镜头。
export function viewFor(mode,ratio) {
 const frame=habitatFrame(mode,ratio);
 frame.height*=1+(mode==='overview'?.03:.06)*ease((ratio-1)/.32);
 return frame;
}
function habitatFrame(mode,ratio) {
 const portrait=ease((1.2-ratio)/.62);
 if(mode==='ranch')return {
  x:6.5,y:mix(1.58,1.26,portrait),z:-12.2,height:Math.max(6.80,mix(12.15,9.35,portrait)/ratio),
  azimuth:mix(-.04,-.065,portrait),elevation:mix(.415,.51,portrait)
 };
 if(mode==='bamboo')return {
  // 取景同时容纳后排的妈妈和前排压到最低的座位，底边留给手指。
  x:19,y:mix(2.25,1.52,portrait),z:mix(-11.40,-11.20,portrait),height:Math.max(6.80,mix(10.6,6.65,portrait)/ratio),
  azimuth:mix(-.055,-.10,portrait),elevation:mix(.30,.38,portrait)
 };
 if(mode==='eucalyptus')return {
  x:29,y:mix(2.32,1.82,portrait),z:-1,height:Math.max(6.45,mix(11.3,6.95,portrait)/ratio),
  azimuth:mix(-.07,-.14,portrait),elevation:mix(.24,.34,portrait)
 };
 if(mode==='overview')return {
  x:mix(4.68,4.88,portrait),y:mix(.92,1.30,portrait),z:mix(3.18,3.35,portrait),
  height:Math.max(12.0,mix(18.85,18.8,portrait)/ratio),
  azimuth:mix(-.045,-.23,portrait),elevation:mix(.67,.73,portrait)
 };
 if(mode==='orchard')return {
  // 后排树冠、猫狗经过的中庭和两只兔子的前排草坪同时入镜。
  x:mix(4.70,3.87,portrait),y:mix(2.18,1.62,portrait),z:mix(6.68,6.58,portrait),
  height:Math.max(7.67,mix(11.95,8.70,portrait)/ratio),
  azimuth:mix(.018,-.14,portrait),elevation:mix(.23,.37,portrait)+Math.PI/18
 };
 if(mode==='savanna')return {
  // 从象池到晒石横向展开，略抬高视线，留出斑马回转的前景。
  x:18.45,y:mix(2.32,1.75,portrait),z:6.60,
  height:Math.max(7.35,13.05/ratio),
  azimuth:mix(.01,-.12,portrait),elevation:mix(.38,.42,portrait)
 };
 if(mode==='river')return {
  // 加俯角后稍微拉远并抬高取景中心，给日月与可拖云朵保留天空。
  x:mix(27.77,27.68,portrait),y:2.24,z:mix(7.91,7.85,portrait),
  height:Math.max(8.50,mix(11.5,8.40,portrait)/ratio),
  azimuth:mix(.01,-.14,portrait),elevation:mix(.25,.43,portrait)+Math.PI/18
 };
 if(mode==='asia')return {
  x:mix(20.97,21.21,portrait),y:mix(1.72,1.51,portrait),z:mix(-.81,-.72,portrait),
  height:Math.max(6.83,mix(11.75,8.14,portrait)/ratio),
  azimuth:mix(.028,-.12,portrait),elevation:mix(.19,.30,portrait)+Math.PI/18
 };
 if(mode==='rainforest')return {
  x:mix(36.89,36.95,portrait),y:mix(1.79,1.67,portrait),z:mix(.19,.30,portrait),
  height:Math.max(6.65,mix(11.85,7.55,portrait)/ratio),
  azimuth:mix(-.065,-.14,portrait),elevation:mix(.18,.29,portrait)+Math.PI/18
 };
 if(mode==='coast')return {
  x:mix(36.77,36.70,portrait),y:mix(1.33,1.39,portrait),z:14.15,
  height:Math.max(6.69,mix(11.4,7.85,portrait)/ratio),
  azimuth:mix(-.08,-.10,portrait),elevation:mix(.28,.45,portrait)+Math.PI/9
 };
 if(mode==='ocean')return {
  // 高角度下鲸尾上扬会贴近宽屏上沿，少量拉远并抬高中心，保留海星脚下的礁石。
  x:54.8,y:mix(3.08,2.16,portrait),z:16.10,
  height:Math.max(7.6,mix(13.25,9.55,portrait)/ratio),
  azimuth:mix(-.021,-.08,portrait),elevation:mix(.12,.22,portrait)+Math.PI/9
 };
 if(mode==='ice')return {
  x:43.7,y:1.13,z:22.45,height:Math.max(6.85,mix(12.10,8.75,portrait)/ratio),
  azimuth:-.16,elevation:mix(.28,.38,portrait)
 };
 if(mode==='grove')return {
  x:mix(10.18,10.22,portrait),y:mix(1.62,1.98,portrait),z:mix(.54,.52,portrait),
  height:Math.max(6.84,mix(10.5,7.4,portrait)/ratio),
  azimuth:mix(-.09,-.28,portrait),elevation:mix(.26,.43,portrait)+Math.PI/18
 };
 return {
  x:mix(0,-.19,portrait),y:.08,z:mix(-.96,.16,portrait),
  height:Math.max(6.90,mix(11.6,7.3,portrait)/ratio),
  azimuth:mix(0,.021,portrait),elevation:mix(.53,.73,portrait)
 };
}

export function panView(base,dx,dy,width,height,wide){
 const scale=base.height/height;
 const right=clamp(-dx*scale,-(wide?2.6:.95),wide?2.6:.95);
 const up=clamp(dy*scale,-(wide?1.10:.68),wide?1.10:.68);
 const sine=Math.sin(base.azimuth),cosine=Math.cos(base.azimuth);
 const across=right*Math.min(1,width/360),depth=-up*Math.sin(base.elevation);
 return {...base,x:base.x+across*cosine+depth*sine,
  y:base.y+up*Math.cos(base.elevation),z:base.z-across*sine+depth*cosine};
}

export function placeCamera(camera,view,ratio){
 const half=view.height/2;
 camera.left=-half*ratio;camera.right=half*ratio;camera.top=half;camera.bottom=-half;
 // 低视角的竖屏需要后移正交镜头，避免近裁切面切掉脚下的地面。
 const distance=Math.max(12,(half*Math.cos(view.elevation)-view.y+.70)/Math.tan(view.elevation));
 camera.far=Math.max(55,distance+27);
 camera.position.set(view.x+Math.sin(view.azimuth)*distance,
  view.y+Math.tan(view.elevation)*distance,
  view.z+Math.cos(view.azimuth)*distance);
 camera.lookAt(view.x,view.y,view.z);
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
}

export function blendView(from,to,t) {
 return Object.fromEntries(Object.keys(from).map(key=>[key,mix(from[key],to[key],t)]));
}
