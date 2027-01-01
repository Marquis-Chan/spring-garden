import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {group,egg,cord,lathe,patch,tau,V} from './forms.js';

const {sin,cos,asin,PI}=Math;
const cream='#fff1bb',gold='#ffb539',sun='#ffce58',blue='#36c0cc',sea='#168ca6',deep='#155670';

// 船壳、尾桨各自合批。静态装饰和动态零件只需要各一次绘制。
function batch(root){
 const parts=[];
 root.updateMatrixWorld(true);
 root.traverse(m=>{
  if(!m.isMesh)return;
  const g=m.geometry.clone().applyMatrix4(m.matrixWorld);
  const rgb=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)m.material.color.toArray(rgb,i);
  g.deleteAttribute('uv');g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
 });
 const geometry=mergeGeometries(parts);
 for(const g of parts)g.dispose();
 const surface=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.62}));
 surface.castShadow=surface.receiveShadow=true;
 root.clear();root.add(surface);
}
function ring(parent,name,color,y,r,t){
 return patch(parent,name,color,68,10,(u,v)=>{
  const a=u*tau,b=v*tau,w=r+t*cos(b);
  return [sin(a)*w,y+t*sin(b),cos(a)*w];
 },true);
}

// 罩顶高于跳起时的头发。后半圈是实心的蓝色框架，前半圈只在弧面边沿显色。
function canopy(root){
 const radius=1.427,cy=1.475,h=1.78,start=asin((.758-cy)/h);
 const at=(a,b)=>[radius*cos(b)*sin(a),cy+h*sin(b),radius*cos(b)*cos(a)];
 const glass=new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.34});
 const dome=patch(root,'海蓝泡泡罩',glass,64,38,(u,v)=>at(u*tau,start+(PI/2-start)*v),true);
 dome.castShadow=dome.receiveShadow=false;
 const geo=dome.geometry,p=geo.attributes.position,rgba=new Float32Array(p.count*4);
 const eye=V(-.16,.44,.88).normalize(),normal=V(),tint=new T.Color('#abedff');
 for(let i=0;i<p.count;i++){
  normal.set(p.getX(i)/radius**2,(p.getY(i)-cy)/h**2,p.getZ(i)/radius**2).normalize();
  const rim=1-Math.abs(normal.dot(eye));
  rgba.set([tint.r,tint.g,tint.b,.014+.53*rim**3.5],i*4);
 }
 geo.setAttribute('color',new T.BufferAttribute(rgba,4));
}

function cockpit(hull){
 const arch=[];
 for(let i=0;i<=24;i++){
  const a=-.402+(PI+.804)*i/24;
  arch.push([1.397*cos(a),1.475+1.759*sin(a),-.166]);
 }
 cord(hull,'后舱架',sea,.054,arch,54,8);
 for(const sign of [-1,1]){
  egg(hull,'转轴',gold,sign*1.278,.854,-.164,.12,.148,.144);
  egg(hull,'转轴帽',cream,sign*1.287,.852,-.066,.086,.084,.060);
 }
 // 两段细窄的窗边反光跟随曲面，避开中间的脸和高举的手。
 for(const [a,b,c,r] of [[-1.25,.69,1.04,.032],[-1.25,.57,.61,.032],[1.04,.37,.62,.019]]){
  const path=[];
  for(let i=0;i<=8;i++){
   const f=b+(c-b)*i/8;
   path.push([1.428*cos(f)*sin(a),1.475+1.781*sin(f),1.428*cos(f)*cos(a)]);
  }
  cord(hull,'水光','#d7fbff',r,path);
  for(const end of [path[0],path.at(-1)])egg(hull,'圆边','#d7fbff',...end,r,r,r,8);
 }
}

function cabin(hull){
 // 舱底托住脚，内沿低于手腕；只有外圈加高，露出胸前的动作。
 lathe(hull,'蜂蜜黄浮舱',sun,[
  [-.236,.001,.001],[-.212,.55,.55],[-.100,.92,.92],[.14,1.246,1.246],
  [.348,1.353,1.353],[.556,1.352,1.352],[.708,1.306,1.306],[.763,1.248,1.248]
 ],null,64,30);
 ring(hull,'琥珀色腰线',gold,.117,1.196,.068);
 ring(hull,'蓝色密封圈',sea,.687,1.301,.058);
 ring(hull,'奶油色舷窗边',cream,.764,1.288,.052);
 ring(hull,'内侧护圈',blue,.755,1.199,.064);
 lathe(hull,'舱内衬',deep,[[0,.84,.84],[.39,1.096,1.096],[.58,1.124,1.124],[.755,1.21,1.21]],
  ([x,y,z])=>[-x,y,z],56,10);
 egg(hull,'脚踏板',sea,0,-.08,0,.89,.101,.89,40);
 egg(hull,'圆弧操纵台',blue,0,.648,1.06,.54,.234,.218,30);
 for(let i=-1;i<=1;i++)egg(hull,'小按键',[gold,cream,'#ff9368'][i+1],i*.167,.881-.014*i*i,1.077,.060,.035,.053,12);
 for(const s of [-1,1]){
  const fin=egg(hull,'小鱼鳍',blue,s*1.358,.305,.026,.358,.143,.381,24);
  fin.rotation.set(-.13,s*.26,s*.31);
  const cap=egg(hull,'小鱼鳍斑',s>0?'#8ae5de':'#91ece1',s*1.506,.459,.010,.104,.033,.217,16);
  cap.rotation.set(-.13,s*.26,s*.31);
  for(const a of [.41,.74,1.055]){
   egg(hull,'铜钉',gold,s*sin(a)*1.352,.446,cos(a)*1.352,.065);
   egg(hull,'铜钉帽',cream,s*sin(a)*1.398,.446,cos(a)*1.398,.037);
  }
 }
 // 船头小圆窗只占下半舱，青色玻璃和两个高光点都做在壳外。
 egg(hull,'舷窗底座','#e8922d',0,.391,1.331,.272,.256,.099,24);
 egg(hull,'铜窗框',cream,0,.403,1.379,.234,.223,.091,24);
 egg(hull,'蓝玻璃',deep,0,.410,1.424,.177,.171,.072,24);
 egg(hull,'窗内海水',sea,.027,.381,1.455,.132,.114,.047,20);
 egg(hull,'窗光','#baf3ef',-.066,.493,1.484,.053,.035,.019).rotation.z=.52;
}

export function makeSub(){
 const root=group(null,'小伙伴的观景潜艇'),hull=group(root,'小鱼号'),prop=group(root,'三叶尾桨');
 cabin(hull);cockpit(hull);canopy(root);
 // 桨叶的平面平行于船头，转动时不会碰到舱壁和鱼鳍。
 cord(hull,'尾舵支架',sea,.10,[[.90,.478,-.83],[.95,.52,-1.262],[1.135,.60,-1.37],[1.42,.69,-1.37]]);
 egg(hull,'尾桨轴承',gold,1.42,.69,-1.338,.135,.135,.131);
 for(let i=0;i<3;i++){
  const angle=i*tau/3;
  const blade=egg(prop,'桨叶',gold,.182*sin(angle),.182*cos(angle),0,.111,.185,.056,16);
  blade.rotation.set(.11,.31,-angle-.27);
 }
 egg(prop,'尾桨轴',cream,0,0,.026,.11,.11,.089);
 egg(prop,'尾桨帽','#ff9661',0,0,.082,.071,.071,.056);
 batch(hull);batch(prop);
 prop.position.set(1.42,.69,-1.16);prop.scale.setScalar(.785);
 let last;
 function tick(time,active,quiet){
  const dt=last===undefined?0:T.MathUtils.clamp(time-last,0,.06);
  last=time;
  if(!quiet)prop.rotation.z-=dt*(active?5.4:1.21);
 }
 return {root,tick};
}
