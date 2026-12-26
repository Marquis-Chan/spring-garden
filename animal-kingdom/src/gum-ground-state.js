import {clamp,ease,mix} from './state.js';

export const wallabyHome={x:2.98,z:1.36};
export const wallabyStop={x:.48,z:2.48};
export const grazingTuft={x:-.10,z:2.85};
export const hedgehogDoor={x:-2.47,z:1.05,yaw:.26};
export const forageDistance=2.00;
const pulse=t=>Math.sin(Math.PI*clamp(t));
const frame=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
const follow=(value,target,dt,speed=8)=>mix(value,target,1-Math.exp(-speed*dt));

export function createGumGround(emit){
 const wallaby={...wallabyHome,action:'rest',site:0,yaw:-.94,up:0,tuck:0,nibble:0,peek:0,look:0,ears:0};
 const grass={height:1,bend:0};
 const hedgehog={action:'stir',dist:-1.08,turn:0,feet:0,gait:0,bite:0,preyHidden:false,visible:false,night:false};
 let time=0,age=0,night=false,listen=9,pouch=10,regrow=10,linger=0,depart=0,to=0,phaseAge=0;
 let sleepAtDen=false,queuedFeed=false,queuedPouch=false,previousDist=hedgehog.dist,grazed=false;
 function act(action){wallaby.action=action;age=0;grazed=false;}
 function hop(site){
  if(wallaby.site===site){act('feed');return;}
  to=site;act('hop');emit({type:'wallaby-hop',site});
 }
 function birdSong(){listen=0;emit({type:'wallaby-listen'});}
 function canTap(kind){return kind!=='hedgehog'||(hedgehog.visible&&hedgehog.dist>-.41);}
 function settleHedgehog(action){depart=hedgehog.dist;phaseAge=0;hedgehog.action=action;}
 function comeOut(){
  if(hedgehog.action==='peek'||hedgehog.action==='stir'||hedgehog.action==='den'){
   settleHedgehog('out');emit({type:'hedgehog-emerge'});
  }else if(hedgehog.action==='forage'){settleHedgehog('home-turn');emit({type:'hedgehog-return'});}
 }
 function tap(kind){
  if(kind==='wallaby'){
   if(wallaby.action==='hop'){queuedPouch=true;return;}
   pouch=0;emit({type:'wallaby-peek'});return;
  }
  if(kind==='wallaby-grass'){
   grass.bend=1;
   if(wallaby.action==='hop'){queuedFeed=true;return;}
   hop(1);return;
  }
  if(kind==='hedgehog'||kind==='hedgehog-den'){
   if(night){
    if(hedgehog.action==='den')emit({type:'hedgehog-den-sleep'});else sleepAtDen=true;
    return;
   }
   comeOut();
  }
 }
 function step(dt,dark){
  night=dark;time+=dt;listen+=dt;pouch+=dt;age+=dt;regrow+=dt;phaseAge+=dt;
  const w=wallaby;
  w.up=w.tuck=w.nibble=0;
  w.look=frame(listen,.12,.52,1.52,2.32);
  w.ears=Math.max(w.look,.15*Math.sin(time*2.1),frame(pouch,0,.22,1.15,1.9));
  let targetPeek=Math.max(frame(pouch,.18,1.0,2.4,3.10),frame(listen,.59,1.1,1.75,2.4));
  grass.bend*=Math.exp(-dt*2.8);
  if(w.action==='hop'){
   const a=w.site===0?wallabyHome:wallabyStop,b=to===1?wallabyStop:wallabyHome;
   const angle=Math.atan2(b.x-a.x,b.z-a.z);
   // 回窝需要接近半圈转身，给长尾和后脚多留一拍。
   const turnTime=to===1?.47:.68;
   const align=ease(age/turnTime);
   const oldYaw=w.site===0?-.94:-.99;
   w.yaw=oldYaw+Math.atan2(Math.sin(angle-oldYaw),Math.cos(angle-oldYaw))*align;
   // 两段跳弧中间留一拍落脚，行程变长后同时增加腾空和缓冲时间。
   const duration=1.63,landing=age-turnTime-duration;
   const hopTime=clamp((age-turnTime)/duration)*2,index=Math.min(1,Math.floor(hopTime)),local=clamp((hopTime-index-.06)/.84);
   const s=(index+local)/2;
   w.x=mix(a.x,b.x,s);w.z=mix(a.z,b.z,s);
   w.up=.35*4*local*(1-local);w.tuck=pulse(local);
   if(landing>0){
    const finalYaw=to===1?-.99:-.94;
    w.yaw=angle+Math.atan2(Math.sin(finalYaw-angle),Math.cos(finalYaw-angle))*ease(landing/turnTime);
   }
   if(landing>turnTime){
    w.site=to;w.yaw=to===1?-.99:-.94;act(to===1?'feed':'rest');
    // 去草地时吃完会自然探头，勿让袋中幼崽的提前探头占掉整个低头动作。
    if(queuedPouch&&!to){pouch=0;emit({type:'wallaby-peek'});}
    queuedPouch=false;
    if(queuedFeed&&!to)hop(1);
    queuedFeed=false;
   }
  }else if(w.action==='feed'){
   // 鸟鸣让正在吃草的妈妈抬起头；等它重新低头后，草才继续变短。
   const graze=frame(age,0,.67,2.16,2.95);
   w.nibble=graze*(1-w.look)*(1-frame(pouch,0,.25,2.35,3));
   if(w.nibble>.88){grass.height=Math.max(.41,grass.height-.34*dt);regrow=0;}
   if(!grazed&&w.nibble>.88){grazed=true;emit({type:'wallaby-graze'});}
   if(age>=2.95){pouch=0;act('rest');linger=0;emit({type:'wallaby-peek'});}
  }else if(w.site===1){
   linger+=dt;if(linger>10&&pouch>3.2&&listen>2.5)hop(0);
  }else if(age>21&&pouch>3.5&&listen>3){hop(1);}
  if(w.action==='hop'||w.nibble>.38)targetPeek=0;
  w.peek=follow(w.peek,targetPeek,dt);
  if(regrow>3.3)grass.height=follow(grass.height,1,dt,.85);
  const b=hedgehog;
  if(b.night!==night){
   b.night=night;
   if(!night){sleepAtDen=false;if(b.action==='den')settleHedgehog('stir');}
   else if(['out','forage'].includes(b.action)){settleHedgehog('home-turn');}
   else if(['peek','stir'].includes(b.action))settleHedgehog('hide');
  }
  previousDist=b.dist;b.bite=0;
  if(b.action==='stir'){
   if(phaseAge>.92){settleHedgehog('peek');emit({type:'hedgehog-peek'});}
  }else if(b.action==='peek'){
   b.dist=mix(depart,-.17,ease(phaseAge/1.70));
  }else if(b.action==='out'){
   b.dist=mix(depart,forageDistance,ease(phaseAge/3.16));
   if(phaseAge>=3.16){settleHedgehog('forage');emit({type:'hedgehog-forage'});}
  }else if(b.action==='forage'){
   b.bite=frame(phaseAge,0,.50,3.1,3.8);
   if(phaseAge>.88)b.preyHidden=true;
   if(phaseAge>6){settleHedgehog('home-turn');emit({type:'hedgehog-return'});}
  }else if(b.action==='home-turn'){
   // 身体尚在洞内就倒退藏回，完全出了洞才转身，避开洞壁。
   if(b.dist<.82){settleHedgehog('hide');}
   else {b.turn=ease(phaseAge/.9);if(phaseAge>=.9)settleHedgehog('home');}
  }else if(b.action==='home'||b.action==='hide'){
   b.dist=mix(depart,-1.08,ease(phaseAge/(b.action==='hide'?1.85:3.45)));
   if(b.dist<=-1.079){b.dist=-1.08;b.turn=0;b.preyHidden=false;settleHedgehog(night?'den':'stir');
    if(night&&sleepAtDen){sleepAtDen=false;emit({type:'hedgehog-den-sleep'});}}
  }
  b.visible=b.dist>-.97;
  // 洞内遇到天黑时原路退回，完全出洞后则转过身，向前走回家。
  const step=(b.dist-previousDist)*(b.turn>.5?-1:1);
  const turning=b.action==='home-turn';
  b.feet+=step*Math.PI/.096+(turning?dt*10:0);
  b.gait=turning?.42:clamp(Math.abs(step)/Math.max(.001,dt*.53));
 }
 return {wallaby,hedgehog,grass,tap,step,canTap,birdSong,get time(){return time;}};
}
