import {clamp,ease,mix} from './state.js';

export const catToyRest={x:1.62,y:.61,z:7.24};

export function createCatToy(cat,emit){
 const toy={...catToyRest,phase:'rest',shake:0,contact:0};
 let age=0,side=.27,height=.46,source=catToyRest,facing=0,swat=0,settled=0,pawX=0,pawY=0;
 function begin(phase){
  source={x:toy.x,y:toy.y,z:toy.z};toy.phase=phase;age=0;
  swat=settled=0;cat.toyReach=0;
 }
 function putDown(){if(toy.phase==='carry')begin('return');}
 function tap(yaw){
  if(toy.phase==='carry')putDown();
  else if(toy.phase==='rest'){facing=yaw;begin('carry');}
 }
 function guide(x,y){
  if(toy.phase!=='carry')return;
  const nextX=clamp(x,-1,1),nextY=clamp(y);
  if(Math.hypot(nextX-side,nextY-height)>.045)toy.shake=1;
  side=nextX;height=nextY;
 }
 function step(dt){
  age+=dt;
  toy.shake=Math.max(0,toy.shake-2.7*dt);toy.contact=Math.max(0,toy.contact-3*dt);
  cat.toyReach=0;
  if(toy.phase==='rest')return;
  if(toy.phase==='return'){
   const p=ease(age/.38);
   toy.x=mix(source.x,catToyRest.x,p);toy.y=mix(source.y,catToyRest.y,p)+.16*Math.sin(Math.PI*p);
   toy.z=mix(source.z,catToyRest.z,p);
   if(p===1)toy.phase='rest';
   return;
  }
  const turn=Math.atan2(Math.sin(facing-cat.yaw),Math.cos(facing-cat.yaw));
  cat.yaw+=clamp(turn,-dt*4.9,dt*4.9);
  const p=ease(age/.42),sin=Math.sin(cat.yaw),cos=Math.cos(cat.yaw);
  // 穗尖留在脸以下。偏高或偏远时，猫只跟着看，留在地上的三只脚继续支撑。
  const lateral=side*.48,forward=.49+.11*height,lift=.24+.27*height;
  toy.x=mix(source.x,cat.x+cos*lateral+sin*forward,p);
  toy.y=mix(source.y,cat.y+lift,p);
  toy.z=mix(source.z,cat.z-sin*lateral+cos*forward,p);
  cat.look=mix(cat.look,side*.96,Math.min(1,dt*11));cat.lookDown=.27;cat.lookUp=height*.24;
  settled=age>.42&&Math.abs(turn)<.13&&toy.shake<.73?settled+dt:0;
  if(!swat&&settled>.19&&Math.abs(side)>.17&&Math.abs(side)<.73&&height<.62){
   swat=dt;pawX=lateral;pawY=lift;settled=0;
  }else if(swat)swat+=dt;
  if(!swat)return;
  cat.toyPawX=pawX;cat.toyPawY=pawY;cat.toyPawZ=.49+.11*clamp((pawY-.24)/.27);
  cat.toyReach=ease(swat/.29)*(1-ease((swat-.42)/.28));
  if(swat>=.29&&swat-dt<.29&&Math.hypot(lateral-pawX,lift-pawY)<.074){
   toy.contact=1;emit({type:'cat-toy-touch',x:toy.x,y:toy.y,z:toy.z});
  }
  if(swat>=.82){cat.toyReach=0;swat=0;settled=-.80;}
 }
 return {toy,tap,guide,step,putDown};
}
