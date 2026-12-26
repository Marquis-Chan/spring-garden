// 岸石和荷叶向两侧让开，水波、挡路的石头和泡泡的接触点共用这组位置。
export const sites=[{x:-2.25,z:-.48,y:.29},{x:1.23,z:.23,y:.23}];
export const pondCove={x:2.89,z:-1.30};
export const pondReed={x:sites[0].x+.12,z:.72};
export const bubbleSource={x:-.66,y:.50,z:2.66};
// 两处额外的落脚点只属于避雪路线，原有的石头与荷叶仍各自可点。
export const frogBank=[sites[0],{x:-2.83,z:-1.82,y:.25},{x:-3.22,z:-3.08,y:.45}];
export const bounds={x:5.65,z:3.57,cx:0,cz:.34};
export const callPulses=[[.044,.356],[.827,1.134],[1.636,1.935]];
export const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
export const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
export const mix=(a,b,q)=>a+(b-a)*q;
// 本地 +Z 是前方。sin 为正时抬脚前送，落地半周匀速向后抵消身体位移。
// 有些互动会沿原路退半步，负相位也要沿同一条脚印倒放。
export function forwardStep(phase){
 const turns=phase/Math.PI;
 const t=turns-2*Math.floor(turns/2);
 return t<1?-Math.cos(t*Math.PI):3-2*t;
}
// 0 为完全清醒，1 为睡稳。中途再点日月，从当前姿势平顺反向。
export function sleepStep(value, resting, dt){
 return clamp(value+(resting?dt/2.4:-dt/1.8));
}
// 留出观察时间，点按触发的动作仍沿实际时间播放。
export const idleDelay=seconds=>seconds*1.32;
// 等待下一次自发活动和匀速巡游各自减半。跳跃、触碰和叫声继续使用真实时间。
export const idleClockRate=.5;
export const idleTravelRate=.84*idleClockRate;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const deltaAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const rock=sites[0], rockX=1.15, rockZ=.88;

// 点按目标由水面的真实椭圆范围限制，鱼的整个身体都留在深水区。
export function waterPoint(p,margin=1) {
 const dx=(p.x-bounds.cx)/bounds.x,dz=(p.z-bounds.cz)/bounds.z,r=Math.max(1,Math.hypot(dx,dz)/margin);
 return {x:bounds.cx+dx*bounds.x/r,z:bounds.cz+dz*bounds.z/r};
}
export function aroundRock(point,other,clearance=1){
 const x=(point.x-rock.x)/rockX,z=(point.z-rock.z)/rockZ,length=Math.hypot(x,z);
 if(length>=clearance)return point;
 const a=length<.03?Math.atan2((other.z-rock.z)/rockZ,(other.x-rock.x)/rockX):Math.atan2(z,x);
 return {x:rock.x+Math.cos(a)*rockX*clearance,z:rock.z+Math.sin(a)*rockZ*clearance};
}
// 游向石头另一面时先沿石缘转过去，避免鱼身穿过水下的石头。
function steerAroundRock(from,to){
 const x=(from.x-rock.x)/rockX,z=(from.z-rock.z)/rockZ;
 if(Math.hypot(x,z)>1.53)return to;
 const dx=(to.x-from.x)/rockX,dz=(to.z-from.z)/rockZ;
 const length=dx*dx+dz*dz;
 if(length<.001)return to;
 const u=clamp(-(x*dx+z*dz)/length);
 if(Math.hypot(x+dx*u,z+dz*u)>.99)return to;
 const fromAngle=Math.atan2(z,x);
 const toAngle=Math.atan2((to.z-rock.z)/rockZ,(to.x-rock.x)/rockX);
 const route=fromAngle+Math.sign(deltaAngle(fromAngle,toAngle)||1)*.56;
 return {x:rock.x+Math.cos(route)*rockX*1.18,z:rock.z+Math.sin(route)*rockZ*1.18};
}
export function createPond(emit=()=>{}) {
 const initial=sites[0],frog={site:0,x:initial.x,z:initial.z,y:initial.y,yaw:.25,crouch:0,air:0,land:0,look:0,nod:0,throat:0,blink:0};
 const fish={x:1.93,z:1.23,y:-.17,yaw:-1.15,tail:0,dive:0,near:false};
 let t=0,hop=null,queued=null,callAt=-100,delivery=0,target=null,touchAt=-100,touchFishAt=-100,bobUntil=-100,
 greetingAt=-100,eligible=false,awaitDeparture=false,releaseAt=0,greetings=0,speed=0,dragging=false,loopPhase=.2,lastRipple=-1;
 let pondTime=0,nextRoutine=7;
 let tadpoleVisit=null,weather='clear',shore=0,weatherPause=0,weatherLook=null,foreground=true;
 const bubble={...bubbleSource,active:false,phase:'float',count:0,visible:true,burst:null,celebrate:0,refill:1};
 let bubbleAt=-Infinity,again=false,lastPop=-Infinity,prizeAt=-Infinity;
 frog.away=false;
 const model={frog,fish,bubble,get time(){return t},get busy(){return !!hop},get target(){return target},get greetingCount(){return greetings},
  get frogTouchable(){return !frog.away},get sheltered(){return shore===2&&!hop}};
 // 声音与世界位移分开；音频播放不会阻塞下一步点按。
 function speak(audible=true){
  if(t-callAt<2.18)return false;
  callAt=t;delivery=1;emit({type:'call',audible});return true;
 }
 function nudge(){touchAt=t;}
 function startHop(n,quiet=false) {
  if(n===frog.site){nudge();speak();return;}
  const from=sites[frog.site],to=sites[n];
  hop={from,to,n,at:t,quiet,interactive:!quiet,flight:quiet?.68:.60,height:quiet?.88:1.20};
  if(!quiet){
   eligible=false;awaitDeparture=false;
   nudge();emit({type:'ready',site:n,x:to.x,z:to.z});
  }
 }
 function playSite(n) {
  if(!sites[n])return;
  if(bubble.active)leaveBubbles();
  if(frog.away||weather==='snow'){
   const p=sites[n];
   emit({type:'bank-touch',site:n,x:p.x+(n===0?.89:.72),z:p.z+.46});return;
  }
  nextRoutine=pondTime+7;
  if(hop){
   if(hop.quiet&&!hop.interactive&&n===frog.site&&t-hop.at<.18){
    hop=null;queued=null;
   }else{
    queued=n===hop.n?null:n;
    // 玩家赶上了同一次起跳，接管落点反馈，不重起、不改变已经发生的抛物线。
    if(hop.quiet&&!hop.interactive&&!hop.landed&&n===hop.n){
     hop.interactive=true;eligible=false;awaitDeparture=false;
    }
    emit({type:'leaf-touch',site:n,x:sites[n].x,z:sites[n].z});return;
   }
  }
  startHop(n);
 }
 function tapFrog(){
  if(frog.away)return;
  if(bubble.active){tapBubble();return;}
  nextRoutine=pondTime+7;
  if(hop?.quiet&&!hop.interactive&&t-hop.at<.18){hop=null;queued=null;}
  nudge();speak();
 }
 // 保留荷叶原来的起落点。孩子提前连点只预约下一跳，不会在半空改变方向。
 function tapBubble(){
  if(weather==='snow'||frog.away||!foreground)return;
  bubble.active=true;nextRoutine=pondTime+7;
  if(hop||bubble.phase==='rise'||bubble.phase==='burst'){again=true;return;}
  again=false;bubbleAt=t;bubble.phase='rise';
  emit({type:'ripple',x:bubbleSource.x,z:bubbleSource.z,strength:.82});
 }
 function leaveBubbles(){
  bubble.active=again=false;bubble.phase='float';bubble.count=0;
  bubble.burst=null;bubble.celebrate=0;bubble.refill=1;prizeAt=lastPop=-Infinity;
  if(hop)hop.bubble=false;
  Object.assign(bubble,bubbleSource);
 }
 function stepBubble(){
  bubble.visible=weather!=='snow'&&!frog.away&&foreground;
  if(!bubble.visible)return;
  if(bubble.burst&&t-lastPop>.60)bubble.burst=null;
  bubble.celebrate=clamp((t-prizeAt)/1.48);
  if(bubble.celebrate===1)bubble.celebrate=0;
  if(bubble.phase==='float'){
   bubble.y=bubbleSource.y+.043*Math.sin(t*2.1);
   bubble.refill=ease((t-lastPop-.55)/.35);
   if(again&&!hop)tapBubble();
   else if(bubble.active&&!hop&&t-bubbleAt>11)bubble.active=false;
  }
  if(bubble.phase==='rise'){
   const age=t-bubbleAt,u=ease(age/.59),side=frog.site===0?1:-1;
   bubble.refill=Math.max(bubble.refill,ease(age/.2));
   // 青蛙在飞行约 42% 时接到泡泡。横移落点后，按实际弧线重算鼻尖前的交点。
   const [a,b]=sites,reach=.52,span=dist(a,b);
   const q=ease(.417)+reach/span;
   const along=side===1?q:1-q;
   bubble.x=mix(bubbleSource.x,mix(a.x,b.x,along),u);
   bubble.z=mix(bubbleSource.z,mix(a.z,b.z,along),u);
   bubble.y=mix(bubbleSource.y,2.70,u)+.15*Math.sin(u*Math.PI);
   if(!hop&&age>=.34){
    startHop(1-frog.site);hop.bubble=true;
   }
  }
  if(bubble.phase==='burst'&&!hop&&t-lastPop>.58){
   bubble.phase='float';bubbleAt=t;bubble.refill=0;Object.assign(bubble,bubbleSource);
  }
 }
 function noticeTadpoles({site,x,z}){
  if(frog.away)return;
  tadpoleVisit={site,x,z,at:t};
 }
 function guide(p,held=false) {
  if(bubble.active)leaveBubbles();
  target=aroundRock(waterPoint(p,.81),fish);dragging=held;
  releaseAt=t+(held?4.8:4.7);
  if(t-lastRipple>.13){lastRipple=t;emit({type:'ripple',...waterPoint(p,.97),strength:held ? .78 : .98});}
 }
 function finishDrag(){dragging=false;releaseAt=t+4.7;}
 function fishTap(){
  if(bubble.active)leaveBubbles();
  touchFishAt=t;
  const s=Math.sign(fish.x)||1;
  target=aroundRock(waterPoint({x:fish.x-.88*s,z:fish.z+.68},.73),fish);
  releaseAt=t+2.6;emit({type:'ripple',x:fish.x,z:fish.z,strength:.74});
 }
 function testGreeting(){
  if(hop||frog.away||bubble.active)return;
  const distance=dist(frog,fish);
  const canExhaust=distance>1.42;
  if(awaitDeparture&&canExhaust&&t-greetingAt>1.5){awaitDeparture=false;eligible=true;}
  if(target&&eligible&&!awaitDeparture&&distance<1.18&&t-greetingAt>2.4){
   awaitDeparture=true;greetingAt=t;greetings++;bobUntil=t+.8;
   speak();emit({type:'greet',x:fish.x,z:fish.z,site:frog.site});
  }
 }
 function setWeather(value){
  if(value===weather)return;
  if(value==='snow')leaveBubbles();
  weather=value;weatherPause=t+(value==='snow'?1.05:1.6);
  weatherLook=null;
 }
 // 先走完原跳跃/叫声，再在岸石、踏石、叶口之间逐段决定下一步。
 function planShelter(){
  if(hop||t<weatherPause||t-callAt<2.18||t<bobUntil||dragging||target||t-(tadpoleVisit?.at??-10)<1.75)return;
  if(weather==='snow'&&frog.site===1&&!shore){
   startHop(0,true);hop.shoreApproach=true;frog.away=true;return;
  }
  const next=shore+Math.sign((weather==='snow'?2:0)-shore);
  if(next===shore){frog.away=shore!==0;return;}
  hop={from:frogBank[shore],to:frogBank[next],n:0,shore:next,at:t,quiet:true,flight:.62,height:shore===2||next===2?.32:.66};
  frog.away=true;eligible=false;awaitDeparture=false;tadpoleVisit=null;queued=null;
 }
 function watchWater(p){
  if(!frog.away&&!hop&&frog.site===0&&dist(frog,p)<3.8)weatherLook={...p,at:t};
 }
 function dartFrom(p){
  if(target||dragging)return false;
  const dx=fish.x-p.x,dz=fish.z-p.z,dd=Math.hypot(dx,dz)||1;
  target=aroundRock(waterPoint({x:fish.x+.62*dx/dd,z:fish.z+.62*dz/dd},.8),fish);
  touchFishAt=t;releaseAt=t+.84;return true;
 }
 function step(dt,active=false) {
  dt=clamp(dt,0,.05);t+=dt;
  stepBubble();
  if(active){
   if(foreground)planShelter();
   pondTime+=dt*idleClockRate;
   // 拖水引鱼、问候和叫声都先完成；日常跳不会抢走孩子正在观察的动作。
   if(!bubble.active&&weather!=='snow'&&!frog.away&&pondTime>=nextRoutine&&!hop&&!target&&!dragging&&t-callAt>=2.18&&t>=bobUntil){
    nextRoutine=pondTime+idleDelay(9.2);
    startHop(1-frog.site,true);
   }
  }
  frog.crouch=frog.land=frog.air=frog.nod=frog.leafPass=0;frog.leafLoad=shore===2?1:0;
  const touched=t-touchAt;
  if(touched<.22)frog.crouch=Math.sin(Math.PI*touched/.22)*.22;
  if(hop){
   if(!foreground&&(hop.shore!==undefined||hop.shoreApproach))hop.at+=dt;
   const h=t-hop.at;
   const landing=.18+hop.flight;
   const u=clamp((h-.18)/hop.flight);const m=ease(u);
   frog.x=mix(hop.from.x,hop.to.x,m);frog.z=mix(hop.from.z,hop.to.z,m);
   frog.y=mix(hop.from.y,hop.to.y,m)+hop.height*4*u*(1-u);
   frog.crouch=h<.18?ease(h/.18):0;frog.air=Math.sin(Math.PI*u);
   frog.land=u>=1?1-ease((h-landing)/.23):0;
   if(hop.shore===2||hop.from===frogBank[2]){
    frog.leafPass=ease(h/.18)*(1-ease((h-landing)/.23));
    frog.leafLoad=hop.shore===2?ease(h/.18):1-ease((h-landing)/.23);
   }
   const face=Math.atan2(hop.to.x-hop.from.x,hop.to.z-hop.from.z);
   frog.yaw+=deltaAngle(frog.yaw,face)*Math.min(1,dt*14)*(h<landing+.06?1:.1);
   // 鼻尖先于跳跃最高点碰到泡膜，按飞行进度触发，跨帧也只破一次。
   if(hop.bubble&&bubble.phase==='rise'&&u>=.417){
    lastPop=t;bubble.phase='burst';bubble.count++;
    bubble.burst={x:bubble.x,y:bubble.y,z:bubble.z,at:t};
    emit({type:'bubble-pop',count:bubble.count,...bubble.burst});
   }
   if(h>=landing&&!hop.landed){
    hop.landed=true;frog.site=hop.n;
    if(hop.shore!==undefined)shore=hop.shore;
    emit({type:hop.shore!==undefined||hop.shoreApproach?'bank-land':hop.interactive?'land':'routine-land',site:hop.n,x:frog.x,z:frog.z});
    if(hop.bubble&&bubble.count%3===0){
     prizeAt=t;speak();emit({type:'bubble-celebrate',count:bubble.count});
    }
   }
   if(h>=landing+.23){
    // 观察里的一跳没有解锁问候，已有的引鱼进度也不会被清掉。
    if(hop.interactive)eligible=true;
    if(hop.shore!==undefined||hop.shoreApproach){
     weatherPause=t+.23;
     frog.away=shore!==0||weather==='snow';
     nextRoutine=pondTime+7;
    }
    hop=null;const next=queued;queued=null;
    if(next!==null&&next!==frog.site)startHop(next);
   }
  }else {
   if(shore===2)frog.crouch=.58;
   const young=tadpoleVisit?.site===frog.site&&t-tadpoleVisit.at<1.75?tadpoleVisit:null;
   const nearby=dist(frog,fish)<2;
   const recentDrop=weatherLook&&t-weatherLook.at<1.1?weatherLook:null;
   const watched=frog.away?null:bubble.phase==='rise'?bubble:recentDrop||young||(nearby?fish:null);
   const desired=frog.away?.62:watched?Math.atan2(watched.x-frog.x,watched.z-frog.z):.37;
   frog.yaw+=deltaAngle(frog.yaw,desired)*dt*4.2;
   frog.look=watched?clamp((watched.x-frog.x)*.7,-1,1):.16;
   if(young)frog.nod=Math.sin(Math.PI*clamp((t-young.at)/.85))**2;
  }
  const age=t-callAt;
  frog.throat=callPulses.reduce((value,[a,b])=>age>=a&&age<=b?Math.sin(Math.PI*(age-a)/(b-a))*delivery:value,0);
  const blink=t%4.9;
  frog.blink=blink>4.72?Math.sin(Math.PI*(blink-4.72)/.18):0;
  if(target&&!dragging&&t>releaseAt)target=null;
  // 大鱼绕前排深水游一大圈，转弯时不钻进蛙石或贴上岸。引鱼结束再平滑跟回航线。
  const intent=target||{x:.56+Math.cos(loopPhase)*2.82,z:1.60+Math.sin(loopPhase)*1.02};
  if(!target&&(dist(intent,fish)<.37||speed<.01))loopPhase+=dt*.48*idleTravelRate;
  const approach=steerAroundRock(fish,intent);
  const dx=approach.x-fish.x,dz=approach.z-fish.z,dd=Math.hypot(dx,dz);
  // 先转头再加速，避免在原地不自然地横移或转圈。
  const turn=dd>.13?deltaAngle(fish.yaw,Math.atan2(dx,dz)):0;
  fish.yaw+=clamp(turn,-dt*4.3,dt*4.3);
  const goal=Math.min(target?2.55:1.1*idleTravelRate,dd*3.1)*Math.max(.06,Math.cos(turn))*(t<bobUntil ? .32 : 1);
  speed+=(goal-speed)*Math.min(1,dt*5);
  if(dd>.12){
   const step=Math.min(dd,speed*dt);
   const next=waterPoint({x:fish.x+Math.sin(fish.yaw)*step,z:fish.z+Math.cos(fish.yaw)*step},.82);
   Object.assign(fish,aroundRock(next,fish));
  }
  fish.dive=t-touchFishAt<.85?Math.sin(Math.PI*(t-touchFishAt)/.85):0;
  fish.near=dist(frog,fish)<1.2;
  frog.look=clamp(frog.look,-1,1);
  fish.y=-.20-.20*fish.dive+(t<bobUntil?Math.sin(Math.PI*clamp(1-(bobUntil-t)/.8))*.11:0);
  fish.tail=Math.sin(t*(speed>.65?10:5))*Math.min(.9,.24+speed*.31);
  testGreeting();
 }
 return Object.assign(model,{step,playSite,guide,finishDrag,fishTap,tapFrog,tapBubble,leaveBubbles,noticeTadpoles,setWeather,watchWater,dartFrom,
  foreground(value){if(!value&&bubble.active)leaveBubbles();foreground=value;},delayShelter(seconds){weatherPause=Math.max(weatherPause,t+seconds)}});
}
