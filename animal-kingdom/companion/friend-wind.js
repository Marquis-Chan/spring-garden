import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// 把野花放在小路的外侧。留出胡萝卜、种子石和小伙伴身前递东西的空地。
const beds={
 orchard:[[2.21,10.27,.94,0],[6.79,9.30,1.04,1],[8.20,6.44,.82,2],[-.89,5.92,.78,1]],
 asia:[[16.72,3.52,1.16,1],[19.84,4.00,.84,2],[21.80,3.80,.96,0],[25.62,.48,.86,1]]
};
const petals=['#f2afac','#fff0cb','#d4bce7'];
const greens=['#72984e','#8fad53','#9bb85f','#6c9356','#8aa85a'];
const {cos,sin,exp,hypot,min,max}=Math;
const {clamp}=T.MathUtils;

// 叶尖收细，花瓣略向上卷。每一丛合并成一件，从埋在土里的根部受风。
function rounded(leaf=false){
 const g=new T.SphereGeometry(1,12,9),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(leaf)p.setXYZ(i,x*(1-.38*y),y,z+.85*y*y);
  else p.setXYZ(i,x,y+.58*x*x,z*(1+.26*x));
 }
 g.computeVertexNormals();
 return g;
}
function sprig(hue,leaf,petal,ball){
 const parts=[];
 function add(base,color,x,y,z,sx,sy,sz,rotation){
  const g=base.clone().scale(sx,sy,sz).applyQuaternion(new T.Quaternion().setFromEuler(rotation)).translate(x,y,z);
  const tint=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
  parts.push(g.setAttribute('color',new T.BufferAttribute(rgb,3)));
 }
 const tilt=.61;
 for(let i=0;i<5;i++){
  const a=i*2.4+hue*1.81,h=.12+i*.012;
  add(leaf,greens[i],sin(a)*.107,h*.70,cos(a)*.107,.061,h,.038,new T.Euler(.74+(i%3)*.15,a,0,'YXZ'));
 }
 add(ball,'#7ca453',0,.212,0,.021,.24,.021,new T.Euler());
 for(let i=0;i<5;i++){
  const a=i*Math.PI*.4+hue;
  add(petal,petals[hue],.099*cos(a),.41-.099*sin(tilt)*sin(a),.099*cos(tilt)*sin(a),
   .103,.041,.070,new T.Euler(tilt,-a,0));
 }
 add(ball,'#efb04e',0,.41+.044*cos(tilt),.044*sin(tilt),.074,.051,.074,new T.Euler(tilt,0,0));
 const result=mergeGeometries(parts);
 for(const part of parts)part.dispose();
 return result;
}

export function makeFriendWind(scene,groundHeight){
 const root=new T.Group();root.name='掠过草尖的风';root.visible=false;scene.add(root);
 const leaf=rounded(true),petal=rounded(),ball=new T.SphereGeometry(1,10,8);
 const clay=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
 const blooms=petals.map((_,hue)=>sprig(hue,leaf,petal,ball));
 const plants=[];
 for(const [sceneName,spots] of Object.entries(beds)){
  for(const [x,z,s,hue] of spots){
   const mesh=new T.Mesh(blooms[hue],clay);
   mesh.position.set(x,groundHeight(x,z)-.015,z);mesh.scale.setScalar(s);
   mesh.receiveShadow=mesh.castShadow=true;root.add(mesh);
   plants.push({sceneName,mesh,x,z,hue,phase:x+z,s,vx:0,vz:0});
  }
 }
 leaf.dispose();
 const shades=[...petals,'#eef8ff'].map(color=>new T.MeshStandardMaterial({color,roughness:.83}));
 const motes=Array.from({length:4},()=>{
  const mesh=new T.Mesh(petal,shades[0]);mesh.visible=false;mesh.receiveShadow=true;root.add(mesh);
  return {mesh};
 });
 let mode,weather,time=0,quiet=false,night=0,last=null,travelled=0,next=0,id=0;
 function clear(){
  last=null;travelled=next=id=0;
  for(const f of motes)f.mesh.visible=false;
  for(const p of plants){p.mesh.rotation.set(0,0,0);p.vx=p.vz=0;}
 }
 function lift(x,z,dx,dz,hue,sign){
  const f=motes.find(f=>!f.mesh.visible);
  if(!f)return;
  const snow=weather==='snow',rain=weather==='rain';
  const drift=(rain?.54:.90)*(1-night*.36),side=sign*.22;
  f.mesh.geometry=snow?ball:petal;
  f.mesh.material=shades[snow?3:hue];
  f.mesh.visible=true;
  Object.assign(f,{x,z,dx:drift*(dx-side*dz),dz:drift*(dz+side*dx),sign,snow,start:time,
   duration:(rain?.58:.87)+.05*sign,height:(snow?.28:rain?.32:.52)*(1-night*.36)});
  flutter(f);
 }
 function flutter(f){
  const t=clamp((time-f.start)/f.duration,0,1),m=f.mesh;
  if(t===1){m.visible=false;return;}
  const arc=4*t*(1-t),drift=t*(1.64-.64*t);
  const x=f.x+f.dx*drift,z=f.z+f.dz*drift;
  m.position.set(x,groundHeight(x,z)+.055+f.height*arc,z);
  const s=min(1,.45+t*5,(1-t)*4);
  if(f.snow)m.scale.setScalar(.055*s);
  else m.scale.set(.122*s,.036*s,.080*s);
  m.rotation.set(.48+4.2*t*f.sign,.57*f.sign+t*1.4,.62*sin(t*7));
 }

 // 用本次划过的整段轨迹找花，避免快划时跨过花朵。低机位下草尖投影比根部偏后。
 function sweep(x,z,tap=false){
  if(!root.visible||!Number.isFinite(x)||!Number.isFinite(z)||groundHeight(x,z)<.20)return;
  const joined=!tap&&last&&time-last.time<.20&&hypot(x-last.x,z-last.z)<3.2;
  const dx=joined?x-last.x:0,dz=joined?z-last.z:0;
  last={x,z,time};
  if(!joined)travelled=0;
  const distance=hypot(dx,dz*.52);
  if(!tap&&distance<.001)return;
  travelled+=distance;
  const length=hypot(dx,dz),ux=tap?.68:dx/length,uz=tap?-.47:dz/length;
  let hue=id%3,nearest=1;
  for(const p of plants){
   if(!p.mesh.visible)continue;
   const sx=p.x-x,sz=(p.z-.56*p.s-z)*.52;
   const t=tap?0:clamp(-(sx*dx+sz*dz*.52)/(distance*distance),0,1);
   const d=hypot(sx+dx*t,sz+dz*.52*t);
   if(d>=1)continue;
   const impulse=(1-d)*(quiet?.28:1)*(tap?6:min(5,distance*17));
   p.vx=clamp(p.vx+(tap?Math.sign(sx||1):ux)*impulse,-8,8);
   p.vz=clamp(p.vz+(tap?.4:uz)*impulse,-7,7);
   if(d<nearest){nearest=d;hue=p.hue;}
  }
  if(quiet||time<next||(!tap&&travelled<.085))return;
  lift(x,z,ux,uz,hue,id%2?1:-1);
  if(tap&&night<.55)lift(x,z,-ux,uz*.45,(hue+1)%3,1);
  id++;travelled=0;next=time+(tap?.18:.27)+night*.16;
 }
 function tick(state){
  const visible=!state.travel&&(state.mode==='orchard'||state.mode==='asia');
  if(visible!==root.visible||mode!==state.mode||weather!==state.weather||quiet!==state.quiet){
   clear();root.visible=visible;mode=state.mode;weather=state.weather;quiet=state.quiet;
   for(const p of plants)p.mesh.visible=visible&&p.sceneName===mode;
  }
  if(!visible)return;
  time=state.time;night=state.night;
  const dt=clamp(state.dt,0,.05),damping=exp(-8.4*dt);
  for(const p of plants){
   if(!p.mesh.visible)continue;
   const r=p.mesh.rotation;
   p.vx=(p.vx+113*r.z*dt)*damping;p.vz=(p.vz-113*r.x*dt)*damping;
   r.z=clamp(r.z-p.vx*dt,-.50,.50);r.x=clamp(r.x+p.vz*dt,-.38,.38);
   r.y=quiet?0:.065*sin(time*1.43+p.phase)*(1-.66*night);
  }
  for(const f of motes)if(f.mesh.visible)flutter(f);
 }
 return {tick,sweep,clear};
}
