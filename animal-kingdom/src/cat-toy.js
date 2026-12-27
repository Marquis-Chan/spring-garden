import {clamp,ease,mix} from './state.js';

// 猫和柯基之间，给追苹果的转身路线留出前景空地。穗尖也是猫掌接触点。
export const catToyRest={x:3.23,y:.84,z:7.70};
const point=({x,y,z})=>({x,y,z});
const poses={
 bat:{prepare:.15,contact:.37,hold:.14,end:.83},
 pounce:{prepare:.32,contact:.53,hold:.29,end:1.21},
 stand:{prepare:.34,contact:.61,hold:.24,end:1.33}
};

export function createCatToy(cat,emit){
 const toy={...catToyRest,phase:'rest',shake:0,contact:0,yaw:0,tilt:0,plays:0};
 let lastCatch=null;
 let age=0,side=.31,height=.49,source=point(toy),facing=0,nextPlay=0,action=null;
 let sourceTilt=0,sourceYaw=0,lastPaw=-1;
 const smooth=(a,b,dt,speed)=>mix(a,b,1-Math.exp(-dt*speed));
 function begin(phase){
  source=point(toy);sourceTilt=toy.tilt;sourceYaw=toy.yaw;
  toy.phase=phase;age=0;action=null;
 }
 function putDown(){if(toy.phase==='carry')begin('return');}
 function tap(yaw){
  if(toy.phase==='carry')putDown();
  else if(toy.phase==='rest'){
   facing=yaw;side=.31;height=.49;nextPlay=.43;begin('carry');
   toy.plays=0;lastCatch=null;
  }
 }
 function guide(x,y){
  if(toy.phase!=='carry')return;
  const nextX=clamp(x,-1,1),nextY=clamp(y);
  if(Math.hypot(nextX-side,nextY-height)>.055)toy.shake=1;
  if(lastCatch&&Math.hypot(nextX-lastCatch.x,nextY-lastCatch.y)>.09)lastCatch=null;
  side=nextX;height=nextY;
 }
 function resetPose(dt){
  for(const key of ['toyReach','toyRear','toyCoil','toyLunge','toyBrace']){
   const value=smooth(cat[key]??0,0,dt,11);
   cat[key]=value<.001?0:value;
  }
 }
 function step(dt){
  age+=dt;
  toy.shake=Math.max(0,toy.shake-2.7*dt);toy.contact=Math.max(0,toy.contact-dt/.55);
  if(toy.phase!=='carry'){
   resetPose(dt);
   if(toy.phase==='return'){
    const p=ease(age/.45);
    toy.x=mix(source.x,catToyRest.x,p);toy.y=mix(source.y,catToyRest.y,p)+.19*Math.sin(Math.PI*p);
    toy.z=mix(source.z,catToyRest.z,p);toy.tilt=sourceTilt*(1-p);toy.yaw=sourceYaw*(1-p);
    if(p===1)toy.phase='rest';
   }
   return;
  }
  const turn=Math.atan2(Math.sin(facing-cat.yaw),Math.cos(facing-cat.yaw));
  cat.yaw+=clamp(turn,-dt*4.9,dt*4.9);
  const sin=Math.sin(cat.yaw),cos=Math.cos(cat.yaw);
  // 即使指针扫过屏幕边缘，穗尖仍在猫面前。低处能扑，高处能立起，左右均能换掌。
  const lateral=side*(.40-.13*height),lift=.13+.72*height;
  // 后脚立起后肩膀抬高且向后收。穗头随举高过程弧形内收，让前腿仍能自然弯曲。
  const extended=.51+.10*(1-height),drawIn=.28*ease((height-.58)/.39);
  const raised=.56+.44*ease((height-.68)/.30),rim=.13*ease((height-.54)/.18);
  const forwardAt=rear=>extended-drawIn*rear+rim*(1-rear)+.083*Math.sin(Math.PI*rear);
  const forward=forwardAt(cat.toyRear??0);
  const target={x:cat.x+Math.cos(facing)*lateral+Math.sin(facing)*forward,y:cat.y+lift,
   z:cat.z-Math.sin(facing)*lateral+Math.cos(facing)*forward};
  const pickup=ease(age/.41);
  for(const key of ['x','y','z']){
   toy[key]=age<=.41?mix(source[key],target[key],pickup):smooth(toy[key],target[key],dt,15);
  }
  toy.yaw=cat.yaw*pickup;
  toy.tilt=mix(sourceTilt,-1.42+.50*height,pickup);
  cat.look=smooth(cat.look,side*.94,dt,12);cat.lookDown=(1-height)*.75;cat.lookUp=height*.79;
  if(!action && age>=nextPlay && Math.abs(turn)<.16){
   const move=height<.32?'pounce':height>.68?'stand':'bat';
   lastPaw=Math.abs(lateral)>.075?Math.sign(lateral):-lastPaw;
   action={move,time:0,x:lateral,y:lift,z:forwardAt(move==='stand'?raised:0),raised,paw:lastPaw,checked:false};
  }
  if(!action){resetPose(dt);return;}
  const a=action,timing=poses[a.move];a.time+=dt;
  const t=a.time,crest=timing.contact;
  const advance=ease((t-timing.prepare)/(crest-timing.prepare));
  const release=ease((t-crest-timing.hold)/(timing.end-crest-timing.hold));
  cat.toyReach=advance*(1-release);
  cat.toyRear=a.move==='stand'?a.raised*ease(t/(crest-.12))*(1-release):0;
  cat.toyCoil=a.move==='pounce'?ease(t/timing.prepare)*(1-.81*advance)*(1-release):0;
  cat.toyLunge=a.move==='pounce'?cat.toyReach:0;
  cat.toyBrace=a.move==='bat'?0:cat.toyReach;
  cat.toyPawX=a.x;cat.toyPawY=a.y;cat.toyPawZ=a.z;cat.toySide=a.paw;
  if(!a.checked&&t>=crest){
   a.checked=true;
   const dx=toy.x-cat.x,dz=toy.z-cat.z;
   const distance=Math.hypot(cos*dx-sin*dz-a.x,toy.y-cat.y-a.y,sin*dx+cos*dz-a.z);
   if(distance<.065){
    // 鼠标静止时猫还会自己轻拍，但只在孩子换了位置且真实碰到穗尖后记下一次。
    const played=!lastCatch;
    if(played){lastCatch={x:side,y:height};toy.plays++;}
    toy.contact=1;emit({type:'cat-toy-touch',move:a.move,...point(toy),played,plays:toy.plays});
   }
  }
  if(t>=timing.end){action=null;nextPlay=age+.52;}
 }
 resetPose(0);
 return {toy,tap,guide,step,putDown};
}
