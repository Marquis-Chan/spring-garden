import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const {sin,cos,abs,sqrt,pow,PI,atan2,hypot}=Math;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const prototypes=new Map();
const pearl='#fff4ce';

// 每件礼物先在局部坐标雕塑，再按不透明的软陶和彩色薄膜分别合批。
// 颜色随表面走，旋转时背面也有体积，不需要贴图或发光平面。
function sculpt(kind){
 const solid=[],film=[];
 function part(g,color,shape,layers=solid){
  const p=g.attributes.position,colors=new Float32Array(p.count*3);
  const base=typeof color==='function'?null:new T.Color(color);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   (base||color(x,y,z)).toArray(colors,i*3);
   if(shape)p.setXYZ(i,...shape(x,y,z));
  }
  if(shape)g.computeVertexNormals();
  g.deleteAttribute('uv');
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  layers.push(g);
 }
 function egg(color,x,y,z,w,h=w,d=w){
  part(new T.SphereGeometry(1,12,8).scale(w,h,d).translate(x,y,z),color);
 }
 function stroke(color,r,...points){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
  part(new T.TubeGeometry(path,points.length*3,r,6,false),color);
  for(const end of [points[0],points.at(-1)])egg(color,...end,r);
 }
 function shade(low,high){
  const a=new T.Color(low),b=new T.Color(high);
  return (_,y)=>a.clone().lerp(b,.5+.5*y);
 }

 // 透过肥皂膜可见手指。高光是贴球面的弧线，彩虹留在薄膜边上。
 function bubble(x,y,z,r,foam=false){
  const palette=(foam?['#86dcea','#f4ffff','#cceaff','#f3fffe','#86dcea']:['#66eaff','#6eeccb','#ffed72','#ff88b7','#b0a3ff','#66eaff']).map(c=>new T.Color(c));
  const center=new T.Color(foam?'#e8f8ff':'#b4eaff');
  part(new T.SphereGeometry(1,24,16),(u,v)=>{
   const f=(atan2(v,u)/PI+1)*.5*(palette.length-1),i=Math.min(palette.length-2,Math.floor(f));
   return center.clone().lerp(palette[i].clone().lerp(palette[i+1],f-i),hypot(u,v));
  },(a,b,c)=>[x+a*r,y+b*r,z+c*r],film);
  const rim=(a)=>[x+cos(a)*.77*r,y+sin(a)*.77*r,z+.635*r];
  stroke('#fffbe6',r*.073,rim(1.89),rim(2.19),rim(2.49));
  egg('#fafef2',x-.728*r,y+.248*r,z+.635*r,r*.067);
  if(!foam){
   stroke('#f7caee',.046,rim(4.92),rim(5.25),rim(5.62));
   stroke('#8deae8',.029,rim(3.69),rim(3.98),rim(4.28));
  }
 }
 function acorn(){
  part(new T.SphereGeometry(1,24,18),shade('#b46830','#f1a956'),
   (x,y,z)=>[x*(.75+.14*y),.90*y-.17,z*(.75+.14*y)]);
  egg('#a35e37',0,-1.05,0,.086,.11,.086);
  part(new T.SphereGeometry(1,24,14),shade('#804326','#ad7045'),
   (x,y,z)=>[x*(.86-.22*y),.49+.42*y,z*(.86-.22*y)]);
  for(let i=0;i<12;i++){
   const a=i*PI/6;
   egg(i%2?'#ab7248':'#9a6037',cos(a)*.71,.39,sin(a)*.71,.211,.155,.211);
  }
  stroke('#774426',.082,[0,.82,0],[.053,1.03,0],[.28,1.17,-.04]);
 }
 function drop(){
  // 水滴尖端稍微向一旁弯，腰部的彩色光带包到背面。
  const colors=['#3d9fdb','#92d8f6','#84e4cc','#f8e077','#fb958c','#88ddf4','#b3eff2'].map(c=>new T.Color(c));
  part(new T.SphereGeometry(1,32,36),(x,y,z)=>{
   const t=T.MathUtils.clamp(y-.20*x+.11*z,-1,1);
   const f=t<-.56?(t+1)/.44:t<.04?1+(t+.56)/.12:6;
   const i=Math.min(5,Math.floor(f));
   return colors[i].clone().lerp(colors[i+1],f-i);
  },(x,y,z)=>{
   const w=.61*pow(1-y,.63);
   return [x*w+.17*Math.max(0,y)**2,y,z*w];
  });
  stroke('#fafcea',.058,[-.30,.29,.378],[-.39,.10,.414],[-.49,-.09,.404]);
 }
 function shell(){
  const rose=new T.Color('#ec7390'),blush=new T.Color('#ffd2bc');
  const ridge=(x,y)=>.5+.5*cos(27*atan2(x,y+1.2));
  part(new T.SphereGeometry(1,80,48),(x,y)=>rose.clone().lerp(blush,.27+.21*y+.47*ridge(x,y)),
   (x,y,z)=>{
    const r=ridge(x,y),w=1+.37*y;
    return [x*w*(1+.065*r),.90*y+.105*r*Math.max(y,0),.32*z*(.72+.42*r)];
   });
  for(const side of [-1,1])egg('#fa9a99',side*.27,-.78,0,.31,.145,.117);
  egg('#ffbba3',0,-.80,.045,.232,.17,.15);
 }
 function starfish(){
  const shadeStar=shade('#ef6c48','#ffb85e');
  part(new T.SphereGeometry(1,60,42),shadeStar,(x,y,z)=>{
   const r=hypot(x,y),wave=.5+.5*cos(5*atan2(x,y));
   const radial=.49+.53*pow(wave,2)*r;
   return [x*radial,y*radial,z*(.29-.092*wave*r)];
  });
  for(let i=0;i<5;i++){
   const a=i*PI*.4;
   for(const r of [.31,.53,.72]){
    const f=(-.49+sqrt(.49**2+4*.53*r))/1.06;
    egg('#ffe19d',sin(a)*r,cos(a)*r,sqrt(1-f*f)*(.29-.092*f),.069-.04*r);
   }
  }
  egg('#ffd488',0,0,.281,.09,.09,.043);
 }
 function snow(){
  for(let i=0;i<6;i++){
   const a=i*PI/3;
   const at=(u,v)=>[sin(a)*u+cos(a)*v,cos(a)*u-sin(a)*v,0];
   stroke('#a5e8fc',.088,at(.08,0),at(.95,0));
   for(const side of [-1,1])stroke('#c8f5ff',.066,at(.52,0),at(.75,side*.21));
   egg('#e2fcff',...at(.96,0),.097);
  }
  egg('#78cfed',0,0,0,.297,.297,.157);
  egg('#e7fbfa',0,0,.13,.158,.158,.081);
 }

 // 叶片、羽片共用一条弯曲的叶脉，左右各有厚度，边缘随中脉一起收尖。
 function blade(from,to,w,bend,low,high,style=''){
  const [a,b,c]=from,dx=to[0]-a,dy=to[1]-b,dz=to[2]-c,len=hypot(dx,dy);
  const point=(t,side=0,top=0)=>{
   const arc=sin(t*PI),d=side+bend*arc;
   return [a+dx*t+dy*d/len,b+dy*t-dx*d/len,c+dz*t+.09*arc+top];
  };
  const feather=style==='feather',wide=style==='leaf',rounded=style==='sprig';
  part(new T.SphereGeometry(1,feather?28:16,feather?64:22),shade(low,high),(x,y,z)=>{
   const t=.5+.5*y;
   let side=w*x*(rounded?1:pow(Math.max(0,1-y*y),.48));
   if(feather){
    const s=t+(x<0?.057:0)-.11*abs(x);
    const notch=pow(.5+.5*cos(s*PI*16),6);
    side*=1-.29*notch*abs(x);
   }
   return point(t,side,.22*w*z-.10*abs(side));
  });
  const vein=feather?'#ffedaa':wide?'#afe165':'#b0ce72';
  // 从叶片的截面反算叶脉高度，避免曲面把侧脉分割成悬空的小段。
  function veinPoint(t,u=0){
   const r=sqrt(Math.max(0,1-(2*t-1)**2)),side=w*(rounded?r:r**1.96)*u;
   return point(t,side,.22*w*r*sqrt(1-u*u)-.10*abs(side));
  }
  stroke(vein,feather?.036:wide?.032:.019,...[0,.06,.18,.43,.65,.80,.90].map(t=>veinPoint(t)));
  if(wide)for(const sign of [-1,1])for(const t of [.24,.40,.56]){
   stroke('#b8df68',.017,veinPoint(t),veinPoint(t+.06,sign*.35),veinPoint(t+.16,sign*.70));
  }
 }
 switch(kind){
  case 'bubble':bubble(0,0,0,1);break;
  case 'foam':
   bubble(-.43,-.08,.07,.57,true);bubble(.36,-.09,.26,.65,true);
   bubble(.05,.52,-.11,.50,true);bubble(-.13,-.49,.45,.35,true);
   bubble(.78,.67,.18,.20,true);break;
  case 'acorn':acorn();break;
  case 'drop':drop();break;
  case 'shell':shell();break;
  case 'starfish':starfish();break;
  case 'snow':snow();break;
  case 'leaf':
   stroke('#6f9d38',.053,[-.79,-1,0],[-.45,-.56,.02]);
   blade([-.55,-.69,0],[.73,1,0],.68,.14,'#388f52','#96d643','leaf');break;
  case 'sprig':
   stroke('#946649',.046,[-.38,-1,0],[-.08,-.28,0],[.07,.34,0],[.15,.64,0]);
   blade([-.17,-.54,0],[.86,-.16,.03],.303,-.09,'#3c9771','#95c989','sprig');
   blade([-.09,-.25,0],[-.88,.49,.03],.344,-.08,'#368572','#94c797','sprig');
   blade([.04,.22,0],[.72,.89,-.06],.259,.094,'#538a5d','#bfda72','sprig');
   blade([.12,.51,0],[-.22,1.09,.04],.206,-.066,'#5a9e64','#a8d87f','sprig');break;
  case 'bamboo':
   stroke('#89953b',.065,[-.45,-.94,0],[-.18,-.35,0],[.03,.11,0]);
   egg('#b8c84d',-.18,-.35,0,.088,.06,.081);
   blade([-.19,-.37,0],[.96,.18,0],.194,.16,'#5f9e34','#91ca44');
   blade([-.02,.03,0],[-.67,.95,0],.191,-.13,'#4d8b42','#97ce59');
   blade([0,.07,0],[.51,1.14,.06],.201,-.13,'#79aa30','#c4e45c');break;
  case 'grain':
   // 一小把松散的玉米粒，深浅分开，飞过浅色草地时也看得见。
   for(const [x,y,r] of [[-.99,-.21,.19],[-.58,.39,.235],[-.23,-.35,.21],[.22,.28,.245],[.55,-.52,.196],[.97,.07,.217]]){
    egg(y<0?'#ea9526':'#ffcd38',x,y,0,r,r*1.1,r*.77);
    egg('#fff0a8',x-r*.35,y+r*.35,r*.61,r*.34);
   }
   break;
  case 'feather':
   stroke(pearl,.036,[-.69,-1,0],[-.49,-.61,.014]);
   blade([-.51,-.66,0],[.57,1,0],.481,.174,'#f6a12f','#ffe86f','feather');break;
  default:throw new Error('不认识的礼物 '+kind);
 }
 const root=new T.Group();root.name='prize-'+kind;
 const box=new T.Box3();
 for(const layer of [solid,film]){
  if(!layer.length)continue;
  const glass=layer===film;
  const geo=mergeGeometries(layer);
  for(const g of layer)g.dispose();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:glass?.27:.76,
   transparent:glass,depthWrite:!glass,opacity:glass?(kind==='foam'?.75:.43):1});
  const mesh=new T.Mesh(geo,mat);
  mesh.castShadow=!glass&&!film.length;mesh.receiveShadow=true;
  root.add(mesh);geo.computeBoundingBox();box.union(geo.boundingBox);
 }
 const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 const scale=.40/Math.max(size.x,size.y,size.z);
 for(const m of root.children)m.geometry.translate(-center.x,-center.y,-center.z).scale(scale,scale,scale);
 return root;
}

// 调用者只需控制组的位置和朝向。相同礼物复用几何体，淡入淡出互不影响。
export function makePrize(kind){
 if(!prototypes.has(kind))prototypes.set(kind,sculpt(kind));
 const prize=prototypes.get(kind).clone();
 for(const mesh of prize.children)mesh.material=mesh.material.clone();
 return prize;
}
