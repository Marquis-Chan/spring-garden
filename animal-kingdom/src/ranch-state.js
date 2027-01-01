import {clamp,ease,sleepStep} from './state.js';
import {createCorgiWalk} from './corgi-walk.js';
import {createBarnQueue} from './ranch-barn.js';

const homes={
 cow:[[-3.82,-1.50,.70],[-.08,-1.93,-.68]],
 lamb:[[1.34,-1.83,.19],[3.40,-1.60,-.38]],
 hen:[[-3.23,1.40,.52]],rooster:[[4.50,1.35,-.60]],
 chick:[[-1.55,1.14,.25],[-.46,.99,.06],[.62,1.07,.21],[1.75,.73,.09],[2.90,1.32,-.15]],
 dog:[[-4.26,3.08,.94]]
};
// 闲走时分开各自的小路。小鸡前后错开，公鸡朝里走，避开右边的栅栏和巡逻的狗。
const strollOffsets={cow:[.69,-.19],lamb:[.50,-.23],hen:[-.54,.25],rooster:[-.59,.32],chick:[.22,.25]};
const scatterZ=i=>i%2?1.23:1.04;
const henFeeding=[-2.12,1.43,.69];
const cowNose=.810;
const chickBeak=index=>.197*(1+.022*(index%3)/.545);
const hayMouths=[[-2.07,-.09],[-1.57,-.09]];
const waitForSleep=.57;
// 各处棚檐与退雨后的原站位分开。鸡仔从左到右各走一条短路，母鸡沿后排横向走。
export const ranchShelter={
 pens:[{x:-1.97,z:-2.43,w:4.48,d:1.63,h:1.84},{x:2.69,z:-2.36,w:4.38,d:1.78,h:1.55}],
 grainRoof:{x:-.13,z:.43,w:2.78,d:1.94,h:1.52},
 cow:[[-2.79,-1.91,.63],[-.65,-2.07,-.57]],
 lamb:[[1.39,-2.03,.27],[3.36,-1.97,-.38]],
 hen:[[-.38,.43,.06]],rooster:[[4.26,-1.59,-.46]],
 chick:[[-1.20,1.03,.37],[-.88,1.15,.17],[-.02,1.02,-.08],[.30,.49,-.19],[.66,1.12,-.30]]
};
const gap=(a,x,z)=>Math.hypot(a.x-x,a.z-z);
const bearing=(x,z)=>Math.atan2(x,z);
const pulse=t=>t>0&&t<1?Math.sin(Math.PI*t):0;
const approach=(v,to,dt,rate)=>v+clamp(to-v,-dt*rate,dt*rate);

export function poultrySize(kind,index){
 return kind==='chick'?.545+.022*(index%3):kind==='rooster'?1.12:.92;
}
// 半步覆盖两倍的前后摆幅。支撑期内脚向后的位移刚好抵消身体前进的距离。
function stepLength(kind,index){
 if(kind==='cow')return .32;
 if(kind==='lamb')return .32*.64;
 return .21*poultrySize(kind,index);
}

function turn(a,yaw,dt){
 const difference=Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw));
 const limit=(a.kind==='dog'?1.85:a.kind==='lamb'?3.5:3.1)*dt;
 a.yaw+=clamp(difference,-limit,limit);
}

// 蹄和爪先转向，迈过的距离再带动步相。抵达精确落点后只调整朝向。
function walkTo(a,x,z,dt,speed,yaw){
 const distance=gap(a,x,z);
 if(distance<.00001){
  a.x=x;a.z=z;
  if(yaw!==undefined)turn(a,yaw,dt);
  return true;
 }
 const direction=bearing(x-a.x,z-a.z);
 turn(a,direction,dt);
 const alignment=ease((Math.cos(direction-a.yaw)-.72)/.28);
 const travel=Math.min(distance,speed*dt*alignment);
 if(travel>0)a.sheltered=false;
 a.x+=(x-a.x)*travel/distance;a.z+=(z-a.z)*travel/distance;
 if(a.kind!=='dog')a.stride+=Math.PI*travel/stepLength(a.kind,a.index);
 a.walking=travel/Math.max(.0001,speed*dt);
 return false;
}

const idleDelay={cow:18,lamb:23,hen:12,rooster:27,chick:15,dog:1};
function makeAnimal(kind,index,[x,z,yaw]){
 return {kind,index,x,y:0,z,yaw,time:0,gait:0,stride:index*1.3,sleep:0,bite:0,look:0,
  display:0,call:0,hop:0,voice:9,attention:9,walking:0,idleAway:false,sheltered:false,nextIdle:idleDelay[kind]+index*2.7};
}

export function createRanch(emit=()=>{}){
 const groups=Object.fromEntries(Object.entries(homes).map(([kind,places])=>
  [kind,places.map((place,index)=>makeAnimal(kind,index,place))]));
 const animals=Object.values(groups).flat();
 const advanceDogFeet=createCorgiWalk(groups.dog[0]);
 const hay={kind:'hay',index:0,x:-1.82,y:0,z:-.05,amount:1,pulse:0};
 const seeds=homes.chick.map(([x,z],i)=>({x:x+.23,z:z+scatterZ(i),amount:1}));
 const henSeed={x:henFeeding[0]+Math.sin(henFeeding[2])*.418,z:henFeeding[1]+Math.cos(henFeeding[2])*.418,amount:1};
 const grain={kind:'grain',index:0,x:.82,y:0,z:-.11,amount:1,pulse:0,seeds,henSeed};
 const props=[hay,grain];
 let time=0,night=false,cowTurn=0,meal=null,queuedCow=null,hayRest=0;
 let flock=null,grainRest=0,queuedFlock=false,flockCaller=null;
 let jumps=null,queuedLamb=null,nextLeap=18,patrolSide=1,patrolWait=1.0;
 let wakingTap=null,weather='clear',weatherAt=0,overnight=false;
 const barn=createBarnQueue(groups,homes,stepLength);
 const indoors=()=>barn.active;
 const waitingSleep=new Set();
 const action=(name,kind,index)=>emit({type:'ranch-'+name,kind,index});

 function walk(a,x,z,dt,speed,yaw){
  // 雨棚、雪舍和谷粒的队列从左到右一致。天气连切时等前一只让开再跟上。
  if(a.kind!=='chick')return walkTo(a,x,z,dt,speed,yaw);
  const left=groups.chick[a.index-1],right=groups.chick[a.index+1];
  const lane=Math.max(left?left.x+.31:-Infinity,Math.min(x,right?right.x-.31:Infinity));
  return walkTo(a,lane,z,dt,speed,lane===x?yaw:undefined)&&lane===x;
 }

 function voice(a){
  if(a.voice<1.6)return;
  a.voice=0;action('call',a.kind,a.index);
 }
 function feedCow(index){
  const cow=groups.cow[index];
  cow.attention=0;hay.pulse=1;
  if(meal){queuedCow=index;return;}
  meal={index,phase:'walk',age:0};
  hay.amount=1;voice(cow);action('hay-offer','cow',index);
 }
 function leap(index,manual){
  if(jumps){if(manual)queuedLamb=index;return;}
  jumps={lead:index,age:0,starts:groups.lamb.map(a=>({x:a.x,z:a.z,grounded:false}))};
  if(manual)voice(groups.lamb[index]);
  action('follow-hop','lamb',index);
 }
 function scatterFeed(caller){
  caller.attention=0;grain.pulse=1;
  if(flock){queuedFlock=true;flockCaller=caller;return;}
  voice(caller);
  const dry=weather==='rain';
  flock={age:0,peckTimes:Array(5).fill(0),allFedAt:null,dry};
  const henPlace=dry?ranchShelter.hen[0]:henFeeding;
  henSeed.x=henPlace[0]+Math.sin(henPlace[2])*.418;henSeed.z=henPlace[1]+Math.cos(henPlace[2])*.418;
  seeds.forEach((seed,i)=>{
   const [x,z,yaw]=dry?ranchShelter.chick[i]:homes.chick[i];
   seed.x=dry?x+Math.sin(yaw)*chickBeak(i):x+.23;
   seed.z=dry?z+Math.cos(yaw)*chickBeak(i):z+scatterZ(i);
  });
  for(const seed of [henSeed,...seeds])seed.amount=1;
  action('scatter',caller.kind,caller.index);
 }
 function tap(kind,index=0){
  const a=kind==='room'&&indoors()?groups.cow[0]:groups[kind]?.[index];
  if(!a&&!(index===0&&(kind==='hay'||kind==='grain')))return;
  if(barn.active&&weather!=='snow'&&!overnight){
   if(kind!=='room'&&!night)wakingTap={kind,index,actor:a||groups.hen[0]};
   return;
  }
  if(a?.kind==='dog'&&weather!=='snow'){
   if(kind==='room')return;
   if(a.sleep>.2){wakingTap={kind,index,actor:a};return;}
   a.attention=0;patrolWait=night?.68:.88;
   if(!night)voice(a);
   action('dog-watch','dog',0);return;
  }
  if(night||indoors()){
   const resting=a||(kind==='hay'?groups.cow[cowTurn]:groups.hen[0]);
   if(resting.sleep>=waitForSleep&&(!indoors()||resting.sheltered))action('sleep',resting.kind,resting.index);
   else waitingSleep.add(resting);
   return;
  }
  const actor=a||(kind==='hay'?groups.cow[cowTurn]:groups.hen[0]);
  if(actor.sleep>.20){wakingTap={kind,index,actor};return;}
  if(kind==='cow'||kind==='hay'){
   const first=kind==='cow'?index:cowTurn;cowTurn=1-first;feedCow(first);
  }else if(kind==='lamb')leap(index,true);
  else if(kind==='chick'){
   const sibling=groups.chick[index===groups.chick.length-1?index-1:index+1];
   actor.attention=0;sibling.attention=-.39;voice(actor);action('wing-wave',kind,index);
  }else scatterFeed(actor);
 }

 function idle(a,dt){
  if(a.sleep>.20)return;
  const [x,z,yaw]=homes[a.kind][a.index];
  const place=ranchShelter[a.kind]?.[a.index];
  if(weather==='rain'&&place){
   const delay=a.kind==='cow'?.24+.84*a.index:a.kind==='chick'?.65+.23*a.index:.32;
   if(time-weatherAt<delay)return;
   let [sx,sz,heading]=place;
   // 母鸡从谷堆背面来，避开前面五只小鸡的腿；退雨后也沿同一条后路走。
   if(a.kind==='hen'&&a.x<sx-.12&&a.z>sz+.10){sx=a.x;heading=undefined;}
   const arrived=walk(a,sx,sz,dt,a.kind==='cow'?.58:a.kind==='hen'||a.kind==='chick'?.70:.60,heading);
   if(arrived&&Math.hypot(a.x-place[0],a.z-place[1])<.04){
    if(!a.sheltered){a.sheltered=true;a.attention=0;}
    if(a.kind==='hen')a.display=Math.max(a.display,.34);
   }
   return;
  }
  if(a.kind==='hen'&&a.z<.65&&a.x>x+.12){walk(a,x,a.z,dt,.65);return;}
  if(time>a.nextIdle){a.idleAway=!a.idleAway;a.nextIdle=time+idleDelay[a.kind]+a.index*1.6;}
  const side=a.index%2?-1:1;
  const [dx,dz]=strollOffsets[a.kind];
  walk(a,x+(a.idleAway?side*dx:0),z+(a.idleAway?dz:0),dt,a.kind==='chick'?.30:.40,yaw);
 }
 function cows(dt){
  for(const a of groups.cow){
   const [hx,hz,hy]=homes.cow[a.index];
   if(!meal||meal.index!==a.index){
    if(meal){
     a.look=approach(a.look,a.index?-.58:.58,dt,1.8);
     turn(a,hy,dt);
    }else idle(a,dt);
    continue;
   }
   const side=a.index===0?1:-1,yaw=side*.64,[mx,mz]=hayMouths[a.index];
   if(meal.phase==='walk'){
    const arrived=walk(a,mx-cowNose*Math.sin(yaw),mz-cowNose*Math.cos(yaw),dt,.68,yaw);
    if(arrived&&Math.cos(yaw-a.yaw)>.998){meal.phase='bite';meal.age=0;}
   }else if(meal.phase==='bite'){
    meal.age+=dt;a.bite=ease(meal.age/.51)*(1-ease((meal.age-1.73)/.53));
    if(meal.age>.50&&hay.amount>.34)hay.amount=Math.max(.34,hay.amount-dt*.55);
    if(meal.age>=2.27){action('hay-eaten',a.kind,a.index);meal.phase='home';}
   }else if(walk(a,hx,hz,dt,.61,hy)){
    meal=null;hayRest=0;
    if(queuedCow!==null){const index=queuedCow;queuedCow=null;feedCow(index);}
   }
  }
  if(!meal&&(hayRest+=dt)>1.6)hay.amount=approach(hay.amount,1,dt,.55);
 }
 // 每只羊在自己的跳道表演；先蓄力，前掌抬起，再依次落蹄。入夜时空中的一跃照常落地。
 function lambs(dt){
  const resting=night||indoors();
  if(!jumps&&time>nextLeap&&!resting&&weather!=='rain')leap(Math.floor(time/18)%2,false);
  if(!jumps){if(!resting)for(const a of groups.lamb)idle(a,dt);return;}
  jumps.age+=dt;
  for(const a of groups.lamb){
   const j=a.index,home=homes.lamb[j],origin=jumps.starts[j];
   const flight=.87;
   const delay=j===jumps.lead?0:.50;
   const t=jumps.age-delay;
   if(t<0||origin.grounded)continue;
   const reverse=origin.z>home[1]+.40;
   const dx=home[0]+(reverse?0:j?-.49:.49)-origin.x;
   const dz=home[1]+(reverse?0:1.07)-origin.z,yaw=bearing(dx,dz);
   const takeoff=.65+(reverse?.32:0);
   turn(a,yaw,dt);
   const p=clamp((t-takeoff)/flight);
   a.hop=pulse(p);a.y=.36*a.hop;
   a.display=Math.max(a.display,.72*pulse(t/takeoff));
   a.x=origin.x+dx*ease(p);a.z=origin.z+dz*ease(p);
  }
  // 黄昏不再等待已取消的第二跳。所有羊蹄落地就可以转身，走回睡处后再闭眼。
  if((resting&&groups.lamb.every(a=>a.hop<.001))||jumps.age>2.36){
   jumps=null;nextLeap=time+19;
   if(!resting&&queuedLamb!==null){const i=queuedLamb;queuedLamb=null;leap(i,true);}
  }
 }
 function birds(dt){
  const hen=groups.hen[0],rooster=groups.rooster[0];
  if(!flock){
   for(const a of [hen,rooster,...groups.chick])idle(a,dt);
   if((grainRest+=dt)>2.4)for(const seed of [henSeed,...seeds])seed.amount=approach(seed.amount,1,dt,.65);
  }else{
   flock.age+=dt;
   hen.look=.42*(1-ease((flock.age-.65)/.45));hen.display=Math.max(hen.display,.65*pulse(flock.age/1.17));
   const [hx,hz,hy]=flock.dry?ranchShelter.hen[0]:henFeeding;
   const enterBack=flock.dry&&hen.x<hx-.12&&hen.z>hz+.10;
   // 雨刚停就再撒谷也先从鸡仔背后绕出，避免斜穿第一只鸡仔。
   const exitBack=!flock.dry&&hen.x>hx+.02&&hen.z<.65;
   const guide=walk(hen,enterBack?hen.x:hx,exitBack?hen.z:hz,dt,.63,hy)&&!enterBack&&!exitBack;
   if(guide&&flock.age>1.05&&Math.cos(hen.yaw-hy)>.998){
    hen.bite=Math.max(0,Math.sin((flock.age-1.05)*7));
    if(hen.bite>.87)henSeed.amount=Math.max(0,henSeed.amount-2.4*dt);
   }
   rooster.look=-.58;
   for(const a of groups.chick){
    const seed=seeds[a.index],yaw=flock.dry?ranchShelter.chick[a.index][2]:.29-a.index*.06;
    if(flock.age<.29+a.index*.12)continue;
    const reach=chickBeak(a.index);
    if(walk(a,seed.x-Math.sin(yaw)*reach,seed.z-Math.cos(yaw)*reach,dt,.65,yaw)&&Math.cos(yaw-a.yaw)>.998){
     const age=(flock.peckTimes[a.index]+=dt);
     a.bite=age<1.55?Math.max(0,Math.sin(age*7.4)):0;
     if(a.bite>.86)seed.amount=Math.max(0,seed.amount-3.4*dt);
    }
   }
   if(flock.peckTimes.every(t=>t>1.55)&&(!flock.dry||henSeed.amount<.06)){
    for(const seed of seeds)seed.amount=0;
    if(flock.allFedAt===null){flock.allFedAt=time;action('grain-eaten','hen',0);}
    if(time-flock.allFedAt>.48){
     flock=null;grainRest=0;
     if(queuedFlock){queuedFlock=false;scatterFeed(flockCaller);}
    }
   }
  }
  grain.amount=seeds.reduce((sum,s)=>sum+s.amount,0)/seeds.length;
 }
 function dog(dt){
  const a=groups.dog[0];
  if(patrolWait>0){patrolWait-=dt;a.bite=.69*pulse(Math.min(1,Math.max(0,patrolWait)/1.1));}
  else if(walk(a,patrolSide===1?3.96:homes.dog[0][0],patrolSide===1?3.14:homes.dog[0][1],dt,night?.74:.55)){
   patrolSide*=-1;patrolWait=night?1.30:2.4;
  }
  a.display=Math.max(a.display,.28+.22*Math.sin(time*3));
 }
 function resetActivity(rest){
  queuedCow=null;queuedLamb=null;queuedFlock=false;wakingTap=null;waitingSleep.clear();
  if(rest){
   meal=null;flock=null;
   for(const a of animals){a.voice=9;a.attention=9;a.sheltered=a.inside;}
   if(jumps){
    groups.lamb.forEach((a,i)=>{jumps.starts[i].grounded=a.hop<.001;});
    if(jumps.starts.every(p=>p.grounded))jumps=null;
   }
  }else{
   nextLeap=time+17;
   for(const a of animals)a.nextIdle=time+idleDelay[a.kind]+a.index*1.7;
  }
 }
 function setNight(value){
  if(night===value)return;
  night=value;
  if(weather==='snow')return;
  if(overnight)overnight=false;
  resetActivity(night);
 }
 function setWeather(kind){
  if(kind===weather)return;
  const snow=kind==='snow',thaw=weather==='snow';
  // 雪夜停雪，只叫醒小狗。牛羊和鸡群原地睡到早晨，不闭着眼滑出屋子。
  overnight=night&&!snow&&(thaw||overnight);
  weather=kind;weatherAt=time;
  if(snow)barn.begin();
  if(snow||thaw){
   resetActivity(snow);
   patrolWait=0;patrolSide=1;
   if(snow){hay.pulse=grain.pulse=0;hayRest=grainRest=0;}
  }
  for(const a of animals){
   a.sheltered=a.inside;
   a.idleAway=false;a.nextIdle=time+idleDelay[a.kind]+a.index*1.7;
  }
  if(!jumps)nextLeap=time+18;
 }
 function settle(a,dt){
  const [x,z,yaw]=homes[a.kind][a.index];
  if(gap(a,x,z)>.00001||Math.cos(a.yaw-yaw)<=.995){
   a.sleep=sleepStep(a.sleep,false,dt);
   if(a.sleep>.14)return;
   const exitBack=a.kind==='hen'&&a.z<.65&&a.x>x+.02;
   walk(a,x,exitBack?a.z:z,dt,a.kind==='cow'?.65:.75,yaw);
   return;
  }
  sleepAtRest(a,dt);
 }
 function sleepAtRest(a,dt){
  a.sleep=sleepStep(a.sleep,true,dt);
  if(a.sleep>=waitForSleep&&waitingSleep.delete(a))action('sleep',a.kind,a.index);
 }
 function step(seconds,active=true,dark=false){
  setNight(Boolean(dark));
  const dt=clamp(seconds,0,.065);if(!dt)return;
  const resting=night||indoors();
  if(!active){
   // 离开时放下待办点按；日落仍会归位，避免下次打开才在黑夜里开始赶路。
   wakingTap=null;queuedCow=null;queuedLamb=null;queuedFlock=false;waitingSleep.clear();
   if(!resting){for(const a of animals)a.sleep=sleepStep(a.sleep,false,dt);return;}
  }
  time+=dt;hay.pulse=Math.max(0,hay.pulse-1.8*dt);grain.pulse=Math.max(0,grain.pulse-1.8*dt);
  for(const a of animals){
   a.time=time;a.voice+=dt;a.attention+=dt;a.walking=0;
   a.call=pulse(a.voice/1.20);a.display=pulse(a.attention/1.52);
   a.bite=resting?approach(a.bite,0,dt,2.8):0;a.look=approach(a.look,0,dt,.74);
   if(barn.active){
    if(a.inside&&(weather==='snow'||overnight&&a.kind!=='dog'))sleepAtRest(a,dt);
    else a.sleep=sleepStep(a.sleep,false,dt);
   }else if(!resting||a.kind==='dog')a.sleep=sleepStep(a.sleep,false,dt);
  }
  if(wakingTap&&!barn.active&&wakingTap.actor.sleep<=.20){const {kind,index}=wakingTap;wakingTap=null;tap(kind,index);}
  lambs(dt);
  if(barn.active){
   barn.step(dt,{snow:weather==='snow',overnight,walk,jumping:!!jumps});
   if(overnight&&barn.dogFree&&groups.dog[0].sleep<=.2)dog(dt);
   advanceDogFeet(dt);
   for(const a of animals)a.gait=approach(a.gait,a.walking,dt,6.2);
   return;
  }
  if(groups.dog[0].sleep<=.2)dog(dt);
  if(!resting){cows(dt);birds(dt);}
  else{
   for(const a of animals){
    if((a.kind==='dog'&&weather!=='snow')||(a.kind==='lamb'&&jumps))continue;
    settle(a,dt);
   }
  }
  advanceDogFeet(dt);
  for(const a of animals)a.gait=approach(a.gait,a.walking,dt,6.2);
 }
 return {animals,props,tap,step,setNight,setWeather,get weather(){return weather;},
  get snowRest(){return weather==='snow';},get roomsOpen(){return indoors();},
  get door(){return barn.door;},get insideCount(){return barn.count;},
  get sheltered(){return weather==='snow'&&!barn.door&&animals.every(a=>a.inside&&a.sleep>=.99);},
  get time(){return time;},get night(){return night;}};
}
