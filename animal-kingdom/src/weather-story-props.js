import * as T from 'three';
import {makeSilverFry} from './coast-tidepool.js';

const leafMaterial=new T.MeshStandardMaterial({color:'#6b9f62',roughness:.62,side:T.DoubleSide});
const ribMaterial=new T.MeshStandardMaterial({color:'#a4bc75',roughness:.8});
const slate=new T.MeshStandardMaterial({color:'#6d9488',flatShading:true,roughness:.72});
const frost=new T.MeshStandardMaterial({color:'#dcebe4',flatShading:true,roughness:.84});
const crystal=new T.MeshStandardMaterial({color:'#add9df',roughness:.35});
const antennaMaterial=new T.MeshStandardMaterial({color:'#4f3a2a',roughness:.87});
const flatStone=new T.IcosahedronGeometry(1,0), round=new T.SphereGeometry(1,12,9);
const stem=new T.CylinderGeometry(.014,.019,1,6);
const v=(x,y,z)=>new T.Vector3(x,y,z);
function attach(root,geometry,material,position,scale){
 const part=new T.Mesh(geometry,material);root.add(part);
 part.position.set(...position);part.scale.set(...scale);part.receiveShadow=true;
 return part;
}
function stalk(root,from,to){
 const delta=to.clone().sub(from);
 const part=attach(root,stem,ribMaterial,from.clone().lerp(to,.5).toArray(),[1,delta.length(),1]);
 part.quaternion.setFromUnitVectors(v(0,1,0),delta.normalize());return part;
}
// 叶身有凸起的中脉、下垂的两缘和一个尖端。水珠沿这条斜面滚到自由端。
function blade(root,length,width,yaw=0){
 const leaf=new T.Group();root.add(leaf);leaf.rotation.y=yaw;
 const coords=[],faces=[];
 for(let i=0;i<=8;i++){
  const u=i/8,w=width*Math.sin(Math.PI*u)**.75,h=.06*Math.sin(Math.PI*u)-.11*u;
  coords.push(-w,h-w*.28,length*u,0,h+.006,length*u,w,h-w*.28,length*u);
  if(i<8){const j=i*3;faces.push(j,j+3,j+1,j+1,j+3,j+4,j+1,j+4,j+2,j+2,j+4,j+5);}
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setIndex(faces);geo.computeVertexNormals();
 leaf.add(new T.Mesh(geo,leafMaterial));stalk(leaf,v(0,.005,0),v(0,.016,length*.53));
 stalk(leaf,v(0,.016,length*.53),v(0,-.10,length*.96));return leaf;
}
export function makeStoryProps(scene){
 const root=new T.Group();root.name='天气故事的近处落点';scene.add(root);
 const nodes=new Map();
 function prop(kind,p,shape){
  const node=new T.Group();root.add(node);node.name=kind;node.position.set(p.x,p.y,p.z);
  node.visible=false;nodes.set(kind,node);
  if(['leaf','fern','reed'].includes(shape)){
   const len=shape==='reed'?.54:.40;
   if(shape==='reed'){
    stalk(node,v(-.05,-.79,-.17),v(0,0,0));blade(node,.40,.077,-.78);
   }else stalk(node,v(-.32,-.38,-.19),v(0,0,0));
   blade(node,len,shape==='reed'?.072:.17,.08);
   if(shape==='fern')for(let i=0;i<3;i++)for(const side of [-1,1]){
    const wing=blade(node,.22-i*.033,.067,side*(1.20-i*.14));wing.position.z=i*.095;
   }
  }else if(shape==='lip'){
   attach(node,flatStone,crystal,[0,-.018,-.13],[.49,.14,.29]);
   attach(node,flatStone,crystal,[.067,-.015,.14],[.23,.074,.34]);
   const icicle=attach(node,new T.ConeGeometry(.062,.18,6),crystal,[.11,-.055,.34],[1,1,1]);
   icicle.rotation.z=Math.PI;
  }else if(shape==='antennae'){
   for(const side of [-1,1]){
    const feeler=attach(node,stem,antennaMaterial,[side*.041,.019,.030],[.55,.069,.55]);feeler.rotation.z=-side*.42;
    attach(node,round,antennaMaterial,[side*.055,.050,.031],[.013,.014,.013]);
   }
   attach(node,round,new T.MeshStandardMaterial({color:'#b98c45'}),[0,-.006,.010],[.050,.04,.030]);
  }else if(shape==='rock')attach(node,flatStone,slate,[0,0,0],[.30,.11,.22]);
  else if(shape==='snow'){
   for(let i=0;i<3;i++)attach(node,round,frost,[(i-1)*.15,.008,.035*Math.sin(i*3)],[.20,.034,.12]);
  }
  return node;
 }
 const drop=attach(root,round,new T.MeshStandardMaterial({color:'#9bdef0',emissive:'#407a87',emissiveIntensity:.4,roughness:.22}),[0,0,0],[.061,.094,.061]);
 const snow=attach(root,new T.IcosahedronGeometry(.066,0),frost,[0,0,0],[1,.72,1]);
 const lightMat=new T.MeshBasicMaterial({color:'#f0f7d7',transparent:true,depthWrite:false,side:T.DoubleSide});
 const ring=attach(root,new T.RingGeometry(.91,1,38),lightMat,[0,0,0],[1,1,1]);ring.rotation.x=-Math.PI/2;
 const shoal=new T.Group();root.add(shoal);shoal.visible=false;
 const fry=[0,1,2].map(i=>makeSilverFry(shoal,i));
 drop.visible=snow.visible=ring.visible=false;
 function hide(){drop.visible=snow.visible=ring.visible=false;}
 // 小鱼留在潮池水皮内，水圈到近侧才一起转向。
 function tideFish(time,turn){
  for(const [i,f] of fry.entries()){
   const yaw=-1.12+Math.PI*turn,t=time*.48+i*.69;
   f.root.position.set(36.74+(i-1)*.19+.043*Math.cos(t),.548,13.47+(i%2-.5)*.105+.025*Math.sin(t));
   f.root.scale.setScalar(.23);f.root.rotation.y=yaw;f.pose({time,tail:Math.sin(time*8+i)*.44,dive:0});
  }
 }
 return {prop,nodes,drop,snow,ring,shoal,hide,tideFish};
}
