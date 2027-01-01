import * as T from 'three';
import {makePrize} from './friend-props.js';

const {clamp,smoothstep}=T.MathUtils;
const V=()=>new T.Vector3();
const asPoint=(ref,out)=>{const p=typeof ref==='function'?ref():ref;return out.set(p.x,p.y,p.z);};

// 物件的两端绑定当前模型。传到手里才跟手，送回去时从掌心的实际位置起飞。
export function createFlight(scene,camera,bubbleBall){
 const root=new T.Group(),items=new Map(),a=V(),b=V(),src=V(),dst=V(),tmp=V(),rise=V(),right=V();
 const geometry=new T.SphereGeometry(1,9,6);
 const sparkles=Array.from({length:9},(_,i)=>{
  const g=new T.Mesh(geometry,new T.MeshBasicMaterial({color:[0xffefb8,0xffdc84,0xaff2eb][i%3]}));
  root.add(g);return g;
 });
 scene.add(root);root.visible=false;
 let state=null,lastPoint=V();
 function fly(kind,from,to,now,duration,{wait=0,arc=.82,scale=1,carry=false}={}){
  for(const m of items.values())m.visible=false;
  if(!items.has(kind)){
   // 吹出的泡泡沿用池塘的彩膜与高光，位置、可见性和大小各自独立。
   let model;
   if(kind==='bubble'&&bubbleBall){
    model=new T.Group();
    const pearl=bubbleBall().clone(false);
    pearl.position.set(0,0,0);pearl.scale.setScalar(.20);pearl.visible=true;
    model.add(pearl);
   }else model=makePrize(kind);
   root.add(model);items.set(kind,model);
  }
  const inHand=from==='palm'&&state?.carry;
  if(inHand)from=lastPoint.clone();
  state={kind,from,to,start:now+wait,duration,arc,scale,carry,inHand,receive:kind==='shell'&&inHand};
  root.visible=false;
 }
 function aim(actor,spec,point){
  if(spec==='palm'){
   actor.hands[0].getWorldPosition(a);actor.hands[1].getWorldPosition(b);
   point.lerpVectors(a,b,.5);point.y+=.165;point.z+=.029;
  }else if(spec==='flurry'){
   point.copy(actor.root.position);
   point.x-=1.29;point.y+=3.05;point.z+=.37;
  }else if(spec==='mouth')actor.mouth.getWorldPosition(point);
  else if(spec==='brush')actor.brushTip.getWorldPosition(point);
  else if(spec==='hand'){actor.hand.getWorldPosition(point);point.y+=.12;}
  else if(spec==='hair'){point.set(.04,.87,.13);actor.head.localToWorld(point);}
  else asPoint(spec,point);
 }
 function tick(e,f){
  root.visible=false;
  if(!state||e.time<state.start||e.nightGoal||e.travel)return;
  const {kind,from,to,start,duration,arc,scale,carry,receive}=state;
  // 轻吹时先让小泡泡贴着嘴唇长大，再脱离嘴边，最后并入池塘的泡泡。
  const breath=from==='mouth'&&kind==='bubble';
  const t=clamp((e.time-start)/duration,0,1),u=smoothstep(t,breath?.18:0,1);
  const finish=e.time-start-duration;
  if((finish>=(receive?.98:0)&&!carry)||(state.released!==undefined&&e.time>=state.released+.49)){state=null;return;}
  const model=items.get(kind);
  aim(f,from,src);aim(f,to,dst);
  if(breath)src.z+=.10*smoothstep(t,0,.19);
  if(!Number.isFinite(src.x+src.y+src.z+dst.x+dst.y+dst.z)){state=null;return;}
  const height=arc*(e.quiet?.26:1);
  rise.set(0,1,0).applyQuaternion(camera.quaternion);
  right.set(1,0,0).applyQuaternion(camera.quaternion);
  function path(out,p){
   const bow=Math.sin(p*Math.PI);
   out.lerpVectors(src,dst,p).addScaledVector(rise,bow*height);
   out.z+=bow*.22;
   if(!e.quiet&&['leaf','feather','snow','sprig'].includes(kind))out.addScaledVector(right,.24*Math.sin(p*4*Math.PI)*bow);
  }
  root.visible=model.visible=true;
  path(model.position,u);lastPoint.copy(model.position);
  model.quaternion.copy(camera.quaternion);
  model.rotateZ(((e.quiet?0:.31*Math.sin(4*Math.PI*u)+.075*Math.sin(e.time*4))-.20)*(receive?1-u:1));
  const size=state.inHand?1:.18+.82*smoothstep(t,0,.21);
  // 贝壳落到左钳尖再跟随钳子举起，留出看清交接的时间，不能缩进蟹身。
  const remain=breath?1-.35*smoothstep(t,.87,1):receive?(1-.50*smoothstep(t,.52,1))*(1-smoothstep(finish,.61,.98)):
   carry?(state.released===undefined?1:1-smoothstep(e.time-state.released,0,.49)):1-smoothstep(t,.79,1);
  model.scale.setScalar(Math.max(.001,size*scale*remain));
  for(let i=0;i<sparkles.length;i++){
   const dot=sparkles[i],p=u-(i+1)*.031;
   dot.visible=!e.quiet&&p>0&&t<.99;
   if(!dot.visible)continue;
   path(tmp,p);
   dot.position.copy(tmp).addScaledVector(right,.036*Math.sin(i*18)).addScaledVector(rise,.045*Math.cos(i*2));
   dot.scale.setScalar((.039-i*.003)*Math.min(1,(1-t)*7));
  }
 }
 function clear(){state=null;root.visible=false;}
 return {fly,tick,clear,release(now){if(state)state.released=now;},hide(){root.visible=false;},get kind(){return state?.kind??null;},
  inspect:()=>root.visible?{kind:state.kind,xyz:lastPoint.toArray()}:null};
}
