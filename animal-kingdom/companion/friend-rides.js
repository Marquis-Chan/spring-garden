import {mix,ease,clamp} from '../src/state.js';
import {bambooOrigin} from '../src/bamboo-state.js';
import {seesawPoint,seesawSpec} from '../src/bamboo-seesaw.js';
import {slidePoint,slideYaw,slideHeight} from '../src/rainforest-slide.js';
import {floorAt,location} from './friend-spots.js';
import {applyRidePose} from './friend-ride-pose.js';

const floor=(x,z)=>floorAt('rainforest',x,z);
const slide=(u,v=0)=>slidePoint(u,v,floor);
const {sin,cos,atan2,PI,hypot,max}=Math;
const spin=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t;
const arc=t=>4*t*(1-t);
const between=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)});
const turn=(a,b)=>atan2(b.x-a.x,b.z-a.z);
const base={x:16.69,z:bambooOrigin.z+seesawSpec.z};
const runway=slide(-.64,-1.43);
const path=[slide(2.51,-1.36),slide(1.22,-1.43),runway];
const top=slide(-.036);
const fit=(t,d)=>clamp(t/d);

// 用实际路程控制迈步，不把道具的播放时长拿来缩放走路速度。
function walkPath(stops,duration,age,firstYaw,lastYaw){
 const distances=stops.slice(1).map((p,i)=>hypot(p.x-stops[i].x,p.z-stops[i].z));
 const length=distances.reduce((a,b)=>a+b,0),t=fit(age,duration);
 const weight=ease(t/.13)*ease((1-t)/.13);
 const ramp=.115;
 const meters=length*(t<ramp?t*t/(2*ramp):t>1-ramp?1-ramp-(1-t)**2/(2*ramp):t-ramp/2)/(1-ramp);
 let i=0,left=meters;
 while(i<distances.length-1&&left>distances[i])left-=distances[i++];
 const a=stops[i],b=stops[i+1],p=between(a,b,fit(left,distances[i]));
 let yaw=turn(a,b);
 if(i)yaw=spin(turn(stops[i-1],a),yaw,.5+.5*ease(left/.31));
 if(i<distances.length-1)yaw=spin(yaw,turn(b,stops[i+2]),.5*ease(1-(distances[i]-left)/.31));
 const facing=spin(spin(firstYaw,yaw,ease(t/.18)),lastYaw,ease((t-.79)/.21));
 return {...p,yaw:facing,step:meters*PI/.266,walk:weight};
}
function boardPoint(board){
 const p=seesawPoint(seesawSpec.playerX,board.angle);
 return {x:bambooOrigin.x+p.x,z:bambooOrigin.z+p.z,angle:board.angle,pad:.061*(1-.40*board.press)*(1-.985*board.padFold)};
}

// 只有一条木滑道、一块跷跷板。等前一位离开，才给下一位分配座位。
export function makeRides({world,env,effect,change,perform,celebrate,onBambooGift,onSlideEnd,onInterrupt}){
 const {bamboo,rainforest}=world;
 const board=bamboo.seesaw,log=rainforest.slide;
 let mode='',phase='',turns=0,started=0,launch=false,queued=false,leaving=false;
 let basePoint=null,last=null,wait=0,cycle=0,abortPose=null,returnDuration=0,lastAt=0;
 function enter(next){
  phase=next;started=env().time;
  if(!leaving)change('ride-'+phase);
 }
 function clear(){
  if(mode==='rainforest')log.watchSeat=false;
  phase=mode='';leaving=queued=launch=false;last=null;abortPose=null;
 }
 function start(place){
  if(place!=='rainforest'&&place!=='bamboo')return false;
  if(mode===place&&leaving){
   queued=true;change('ride-return');return true;
  }
  clear();
  mode=place;turns=0;basePoint=location(mode,env().width/env().playHeight);
  last={...basePoint,mode,weight:0};lastAt=env().time;perform('idle');
  if(mode==='bamboo'){
   if(board.paired){clear();return false;}
   enter('mount');
   if(!bamboo.seesawRequested)bamboo.tap('panda-seesaw');
  }else{
   log.watchSeat=true;enter('monkey');
   if(!rainforest.slideRequested)rainforest.tapSlide();
  }
  return true;
 }
 function partner(kind){
  return mode==='bamboo'?kind==='panda-right'||kind==='panda-seesaw':
   mode==='rainforest'&&(kind==='monkey-slide'||kind==='ground-monkey');
 }
 function advance(){
  if(leaving)return false;
  if(mode==='rainforest'){
   if(phase==='monkey'&&!launch&&!log.closing&&['climb','ready','approach'].includes(log.phase)){
    launch=true;rainforest.tapSlide();return true;
   }
   if(phase==='ready'){launch=true;return true;}
   return false;
  }
  if(phase==='rock'&&board.angle<-.132&&env().time>=wait&&turns<3){
   wait=env().time+.90;bamboo.tap('panda-seesaw');return true;
  }
  return false;
 }
 function back(){
  if(mode==='rainforest')log.watchSeat=false;
  abortPose=last;
  returnDuration=max(.34,hypot(last.x-basePoint.x,last.z-basePoint.z)/2.48);
  enter('home');
 }
 function leave(soft){
  queued=false;
  if(!mode||leaving)return;
  leaving=true;
  if(mode==='bamboo'){
   if(!soft&&!board.paired)bamboo.leaveSeesaw();
   if(phase==='seat'||phase==='rock'){abortPose=last;enter('down');}
   else if(phase!=='down'&&phase!=='home')back();
  }else{
   // 跳上树干以后，退出时仍顺木槽自然滑到地面，取消后续庆祝与轮次。
   log.watchSeat=false;
   if(!soft)rainforest.leaveSlide();
   if(phase==='monkey')back();
   else if(phase==='ready')launch=true;
  }
 }
 function finish(){
  const place=mode,exiting=leaving,again=queued;
  clear();
  if(again&&!env().nightGoal){start(place);return;}
  if(exiting)return;
  if(place==='bamboo'){
   bamboo.leaveSeesaw();onBambooGift();
  }else onSlideEnd();
 }

 function bambooStep(t){
  if(phase==='mount'){
   if(board.paired){onInterrupt();return;}
   if(!bamboo.seesawRequested&&board.phase==='rest')bamboo.tap('panda-seesaw');
   if(t>1.30&&board.phase==='ride'){
    cycle=board.cycles;
    enter('seat');
   }
  }else if(phase==='seat'&&t>=.72){
   turns=1;cycle=board.cycles;wait=env().time+.20;
   enter('rock');
  }else if(phase==='rock'){
   if(board.paired||!bamboo.seesawRequested){onInterrupt();return;}
   if(board.cycles>cycle){turns++;cycle=board.cycles;}
   if(turns>=3&&board.angle<-.13){
    abortPose=last;enter('down');
   }
  }else if(phase==='down'&&t>=.73)back();
 }
 function slideStep(t){
  if(phase==='monkey'){
   if(log.phase==='idle'&&!rainforest.slideRequested)rainforest.tapSlide();
   // 中断后重邀时，等上一轮回家的小猴重新上场，不能把旧的回程当成新一轮落地。
   if(t>=2.92&&!log.closing&&['landed','return'].includes(log.phase)){
    launch=false;enter('climb');
   }
  }else if(phase==='climb'&&t>=1.20)enter('ready');
  else if(phase==='ready'&&t>=((launch||leaving) ? .37 : 1.66))enter('slide');
  else if(phase==='slide'&&t>=1.31){
   enter('land');
   if(!leaving){
    turns++;effect('rustle');
    celebrate('stars',()=>last,1.55);
   }
  }else if(phase==='land'&&t>=.63)back();
 }
 function tick(e){
  if(!mode)return;
  if(e.mode!==mode||e.travel){clear();return;}
  const t=e.time-started;
  if(phase==='home'){
   if(t>=returnDuration)finish();
  }else if(mode==='bamboo')bambooStep(t);
  else slideStep(t);
 }

 function boardPose(t){
  if(phase==='mount'){
   const p=walkPath([basePoint,base],1.30,t,basePoint.yaw,1.5);
   return {...p,weight:ease(t/.23)};
  }
  const seat=boardPoint(board);
  if(phase==='seat'||phase==='down'){
   const down=phase==='down',u=fit(t,down ? .73 : .72),from=down?abortPose:base;
   const p=between(from,down?base:seat,ease(u)),air=arc(u);
   const sit=down?(from.sit??0)*(1-ease(u/.74)):ease((u-.18)/.72);
   const yaw=down?spin(from.yaw,-1.54,ease(u)):mix(1.5,1.25,ease(u));
   const y=bambooOrigin.y+seesawSpec.pivotY+seesawSpec.playerX*sin(board.angle)+seesawSpec.deckTop*cos(board.angle);
   const boardTop=y+seat.pad;
   const support=down?mix(from.bottom??boardTop,bambooOrigin.y,ease(u)):mix(bambooOrigin.y,boardTop,ease(u));
   return {...seat,...p,sit,yaw,air,jump:.50*air,surface:support,slope:-board.angle*sit};
  }
  const raise=clamp((.19-board.angle)/.375);
  return {...seat,yaw:1.25,sit:1,slope:-board.angle,lean:1-raise,cheer:board.cheer};
 }
 function slidePose(t){
  if(phase==='monkey'){
   const p=walkPath([basePoint,...path],2.92,t,basePoint.yaw,3.07);
   return {...p,weight:ease(t/.25)};
  }
  if(phase==='climb'){
   const landing=slide(-.64),climb=t>=.72;
   const u=fit(climb?t-.72:t,climb ? .48 : .72);
   const a=climb?landing:runway,b=climb?top:landing,air=arc(u);
   const p=between(a,b,ease(u));
   const surface=mix(climb?a.y:floor(a.x,a.z),b.y,ease(u));
   return {...p,yaw:mix(3.07,slideYaw,ease(t/.68)),air,jump:(climb ? .29 : .48)*air,surface,
    slope:climb?-.48*(1-ease(u)):-.48*ease(u),sit:0};
  }
  const prog=phase==='ready'?0:phase==='land'?1:fit(t,1.31);
  const u=mix(-.036,1.98,ease(prog)),p=slide(u);
  const tilt=atan2(slideHeight(u-.06)-slideHeight(u+.34),.40);
  const sit=phase==='ready'?ease(t/.35):phase==='land'?1-ease((t-.12)/.50):1;
  return {...p,yaw:slideYaw,sit,slope:tilt,lean:-tilt*.61,cheer:arc(prog)};
 }
 function homePose(t){
  const u=fit(t,returnDuration);
  const stops=[abortPose,basePoint];
  if(mode==='rainforest'&&abortPose.z>4&&abortPose.x<37.8){
   for(const stop of [...path].reverse())if(stop.x>abortPose.x+.09)stops.splice(-1,0,stop);
  }
  if(hypot(abortPose.x-basePoint.x,abortPose.z-basePoint.z)<.002)return {...basePoint,weight:0};
  return {...walkPath(stops,returnDuration,t,abortPose.yaw,basePoint.yaw),weight:1-ease((u-.8)/.2)};
 }
 function pose(e,f,dt,shade){
  if(!mode)return;
  if(e.travel||mode!==e.mode||e.time-lastAt>.5){clear();return;}
  lastAt=e.time;
  if(leaving)tick(e);
  if(!mode)return;
  const t=e.time-started;
  const p=phase==='home'?homePose(t):mode==='bamboo'?boardPose(t):slidePose(t);
  last={...p,mode};
  applyRidePose(f,last,shade);
  last.y=f.root.position.y;
 }
 function inspect(){return {mode,phase,turns,leaving,launch,x:last?.x,z:last?.z,sit:last?.sit??0};}
 return {start,partner,advance,leave,pose,tick,inspect,
  get returning(){return !!mode&&leaving;},
  get active(){return !!mode&&(!leaving||queued);}};
}
