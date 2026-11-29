import {clamp,ease,mix} from './state.js';

// 点击中心在叶冠中部。脚印沿右侧空地绕行，原路回来时也从已走过的路点起步。
export const catHideBush={x:1.57,y:.95,z:5.33};
const flank={x:2.70,z:5.40},back={x:2.62,z:4.51};
export const catPeekStep=.21;
const point=({x,z})=>({x,z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

export function createCatHide(cat,emit){
 const state={phase:'idle',side:-1,rustle:0};
 let path=[],walked=[],age=0,stretchAt=null,homeYaw=0,initialPeek=0,called=false;
 function phase(value){state.phase=value;age=0;}
 function tap(){
  if(state.phase==='hidden'){
   retreat(true);
   return;
  }
  if(state.phase!=='idle')return;
  state.side*=-1;
  walked=[point(cat)];homeYaw=cat.yaw;
  path=[flank,back,{x:catHideBush.x+state.side*.31,z:catHideBush.z-.86}];
  phase('approach');
  emit({type:'cat-hide-start',side:state.side});
 }
 function retreat(found=false){
  if(state.phase==='idle'||state.phase==='return')return;
  if(state.phase==='approach'||state.phase==='hidden'){
   path=walked.slice().reverse();
   if(path.length>1&&distance(cat,path[0])<.002)path.shift();
  }
  stretchAt=null;
  initialPeek=cat.hidePeek;called=false;
  phase(found?'reveal':'return');
 }
 function turnTo(yaw,dt){
  const delta=angle(cat.yaw,yaw);
  const turn=clamp(delta,-dt*5.0,dt*5.0);
  cat.yaw+=turn;
  return delta-turn;
 }
 function walk(dt){
  const to=path[0],gap=distance(cat,to);
  const yaw=Math.atan2(to.x-cat.x,to.z-cat.z);
  const alignment=gap>.001?Math.max(0,Math.cos(turnTo(yaw,dt))):1;
  const travel=Math.min(gap,dt*1.05*alignment**3);
  if(gap>0){
   cat.x=mix(cat.x,to.x,travel/gap);cat.z=mix(cat.z,to.z,travel/gap);
  }
  if(gap-travel<.0001){
   if(state.phase==='approach')walked.push(to);
   path.shift();
   if(state.phase==='reveal'&&to===flank)stretchAt=age;
  }
  return travel;
 }
 function step(dt){
  age+=dt;
  const yaw=cat.yaw;
  let travel=0,crouch=0,peek=0,stretch=0;
  if(state.phase==='hidden'){
   // 每一轮在固定一边探头。两次探头之间留足观察耳尖的时间，一直等孩子来找。
   const beat=age%3.35;
   peek=ease((beat-.36)/.58)*(1-ease((beat-1.65)/.68));
   crouch=1;
   state.rustle=(.27+.73*peek)*Math.sin(age*6);
  }else if(state.phase==='reveal'&&age<.63){
   // 弯腰时点中也会立即从同一侧抬头，脸露出来的瞬间才喵一声。
   peek=mix(initialPeek,1,ease(age/.28));
   crouch=1;
   state.rustle=.9*Math.sin(age*11);
   if(age>=.20&&!called){
    called=true;emit({type:'cat-call',reason:'found',side:state.side});
   }
  }else if(stretchAt!==null){
   turnTo(.03,dt);
   const t=age-stretchAt;
   stretch=Math.sin(Math.PI*clamp((t-.15)/1.05));
   if(t>=1.2){stretchAt=null;phase('return');}
  }else if(path.length){
   travel=walk(dt);
  }else if(state.phase==='approach'){
   const turn=turnTo(state.side*.41,dt);
   crouch=1;
   if(Math.abs(turn)<.035&&cat.hideCrouch>.96){
    phase('hidden');emit({type:'cat-hide-ready',side:state.side});
   }
  }else if(Math.abs(turnTo(homeYaw,dt))<.025){
   phase('idle');walked=[];state.rustle=0;
   cat.hideCrouch=cat.hidePeek=cat.stretch=0;
   cat.gait=0;
   return;
  }
  if(state.phase!=='hidden'&&!(state.phase==='reveal'&&age<.63))state.rustle=0;
  if(state.phase==='hidden'||(state.phase==='reveal'&&age<.63)){
   cat.x=catHideBush.x+state.side*(.31+catPeekStep*peek);
  }
  if(state.phase==='approach'&&path.length===1)crouch=.75*(1-ease(distance(cat,path[0])/.65));
  cat.hideCrouch=mix(cat.hideCrouch,crouch,Math.min(1,dt*8));
  cat.hidePeek=state.phase==='hidden'||peek>0?peek:mix(cat.hidePeek,0,Math.min(1,dt*8));
  cat.hideSide=state.side;
  cat.stretch=mix(cat.stretch,stretch,Math.min(1,dt*10));
  cat.paw=mix(cat.paw,0,Math.min(1,dt*10));
  cat.look=mix(cat.look,0,Math.min(1,dt*10));
  cat.lookDown=mix(cat.lookDown,0,Math.min(1,dt*10));
  cat.lookUp=mix(cat.lookUp,0,Math.min(1,dt*10));
  // 原地转身也小步换脚，身体配合实际位移起伏。
  const motion=travel+.115*Math.abs(cat.yaw-yaw);
  cat.stride+=motion*(2*Math.PI/.46);
  cat.gait=mix(cat.gait,dt?clamp(motion/(dt*.85)):0,Math.min(1,dt*12));
 }
 return {state,tap,step,leave:()=>retreat(false)};
}
