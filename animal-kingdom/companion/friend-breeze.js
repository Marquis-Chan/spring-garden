import * as T from 'three';

// 从草地带起的一朵花只在空闲时落下。碰到小伙伴，花朵被抖落，同一下仍然能开始游戏。
export function breezeGift(scene){
 const bud=new T.Group(),geometry=new T.SphereGeometry(1,14,10);
 const petal=new T.MeshStandardMaterial({color:0xff95ac,roughness:.75});
 const center=new T.MeshStandardMaterial({color:0xffc338,roughness:.7});
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,p=new T.Mesh(geometry,petal);
  p.position.set(.074*Math.sin(a),.074*Math.cos(a),0);p.rotation.z=-a;
  p.scale.set(.046,.079,.032);bud.add(p);
 }
 const heart=new T.Mesh(geometry,center);heart.scale.set(.066,.066,.042);heart.position.z=.024;bud.add(heart);
 scene.add(bud);bud.visible=false;
 const start=new T.Vector3(),end=new T.Vector3();
 let mode='idle',since=-30,last=null,distance=0,cool=0;
 function clear(){bud.visible=false;mode='idle';last=null;distance=cool=0;}
 function brush(x,z,tap,time){
  if(time<cool||mode!=='idle')return;
  const lastT=last&&time-last.time;
  if(!last||lastT>.75)distance=0;
  if(tap)distance+=1.7;
  else if(last)distance+=Math.min(1.1,Math.hypot(last.x-x,last.z-z));
  last={x,z,time};
  if(distance<3.2)return;
  distance=0;since=time;mode='rising';
  start.set(x,.63,z);
 }
 function tick(actor,e,camera,inGame){
  const t=e.time-since;
  if(e.quiet||e.nightGoal||e.weather!=='clear'){clear();return 0;}
  if(mode==='idle')return 0;
  bud.visible=true;
  const side=e.mode==='asia'?-1:1;
  if(mode==='rising'||mode==='perch'){
   end.set(.30*side,.815,.244);
   actor.head.localToWorld(end);
   const u=T.MathUtils.smootherstep(t,0,1.35);
   bud.position.lerpVectors(start,end,u);
   bud.position.y+=Math.sin(Math.PI*u)*.9;
   bud.position.x+=side*Math.sin(2*Math.PI*u)*.24;
   bud.quaternion.copy(camera.quaternion);bud.rotateZ(.15+u*2*Math.PI);
   bud.scale.setScalar(.78+.2*Math.sin(Math.PI*u));
   if(t>=1.35)mode='perch';
   if(t>=6.5||inGame){
    mode='away';start.copy(bud.position);since=e.time;
   }
   return 0;
  }
  const u=Math.min(1,t/.92);
  bud.position.copy(start);bud.position.y+=.38*Math.sin(Math.PI*u)-.37*u;
  bud.position.x+=side*.92*u;bud.position.z+=.4*u;
  bud.quaternion.copy(camera.quaternion);bud.rotateZ(.15+u*4);bud.scale.setScalar(.78*(1-u*u));
  if(u>=1){clear();cool=e.time+4;}
  return Math.sin(u*3*Math.PI)*(1-u);
 }
 return {brush,tick,clear,get phase(){return mode;}};
}
