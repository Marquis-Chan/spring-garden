import {clamp,ease,mix} from './state.js';
import {oceanLanes,sampleLane} from './ocean-routes.js';
import {Euler, Vector3} from 'three';

// 尾根落水和实际模型用同一套姿态，水流起点跟着鲸的朝向移动。
const flukePoint=new Vector3(),whaleRotation=new Euler(0,0,0,'YXZ');
const currentSpeed=4.62;
export const wakeRadius=11.82;
export const whaleTailDrift=a=>-.35*(a.bend??0);
export const whaleTailBase={x:-1.80,y:-.075};
export const whaleTailLift=a=>.14*a.sweep+.21*a.pose;
export function poseWhale(a,rotation=whaleRotation) {
  return rotation.set(.12+.28*a.pose+a.roll,(a.heading??1.25)-Math.PI/2+a.turn*.23,
    .055*a.sweep+.115*a.pose+.4*(a.pitch??0)+.14*Math.cos(a.heading??Math.PI/2),'YXZ');
}
export function whaleWakeOrigin(a){
 const p=flukePoint.set(whaleTailBase.x,whaleTailBase.y+whaleTailLift(a),whaleTailDrift(a)).applyEuler(poseWhale(a));
  return {x:a.x+p.x,y:a.y+p.y,z:a.z+p.z};
}

const swimmers=['whale','dolphin','shark','clown','horse'];
export const oceanPoints={
 ...Object.fromEntries(swimmers.map(name=>{
  const pose={};
  sampleLane(pose,oceanLanes[name],0);
  return [name,pose];
 })),
 star:{x:53.39,y:.171,z:17.27},
 anemone:{x:55.66,y:.65,z:16.46},
 kelp:{x:57.71,y:.39,z:16.81},
 shell:{x:54.29,y:.28,z:17.16}
};
export const oceanStarLedge={x:53.42,y:.09,z:17.28,rx:1.37,ry:.17,rz:.82,cap:.45,pitch:.23};
export function oceanStarTopAt(x,z){
 const ledge=oceanStarLedge;
 return ledge.y+ledge.cap*ledge.ry/Math.cos(ledge.pitch)-Math.tan(ledge.pitch)*(z-ledge.z);
}
const names=[...swimmers,'star'];
// 点按大鱼时摆尾加快，沿当前泳道多游一段；结束后不退回点击前的位置。
const sprint={whale:.42,dolphin:.68,shark:1.08,clown:.56,horse:.25};
const duration={whale:2.3,dolphin:1.55,shark:2.05,clown:1.6,horse:1.6,star:2.4};
const pulse=x=>x>0&&x<1?Math.sin(Math.PI*x):0;
const nearby=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<r;
const turnBetween=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const starTouchSpot={x:53.69,z:17.20};
export const kelpBlade={x:57.82,y:.815,z:16.94};
const horseBrush={x:57.65,y:.61,z:17.20};
// 吻端、转身与倾角在造型和接触判断之间共用，侧身靠近时也能吻到叶尖。
export function poseSeahorse(a,rotation) {
 return rotation.set(0,(a.heading??Math.PI/2-.04)-Math.PI/2+a.turn*.24,
  .091*a.sweep+.31*a.pose-.24*(a.touch??0),'YXZ');
}
const horseRotation=new Euler(),muzzle=new Vector3();
// 鱼身与鲨鱼发出气泡的位置共用同一朝向和转弯倾角。
export function poseSwimmer(a,rotation){
 const heading=(a.heading??Math.PI/2-.31)-Math.PI/2+a.turn*.25;
 const lift=(a.name==='shark'?.028:.065)*a.sweep+(a.name==='dolphin'?.11:-.055)*a.pose;
 const arc=(a.name==='dolphin'||a.name==='shark')?.15*Math.sin(heading):0;
 return rotation.set(a.roll,heading,lift+(a.pitch??0)*.40-arc,'YXZ');
}
const sharkRotation=new Euler(),snout=new Vector3();

export function createOcean(emit=()=>{}){
 const animals=Object.fromEntries(names.map((name,i)=>[name,{
  ...oceanPoints[name],name,yaw:i===1||i===3?-.96:1.14,turn:0,roll:0,pose:0,
  sweep:0,phase:i*.83,hide:0,shift:0,crawl:0,touch:0,pitch:0
 }]));
 const actions=new Map();
 const distance=Object.fromEntries(swimmers.map(name=>[name,0]));
 const signal={visible:false,amount:0};
 const visitor={...oceanPoints.anemone,visible:false,amount:0,phase:0,sweep:0,pose:0,turn:0,roll:0};
 let time=0,waterTime=0,current=null,shellAt=-Infinity,visitorAt=-Infinity,visitorTouchAt=-Infinity;
 function start(name,reason='tap'){
  if(!Object.hasOwn(animals,name)||actions.has(name))return false;
  const a=animals[name];
  const extra=name==='clown'&&['anemone','shark'].includes(reason)
   ?clamp((Math.abs(a.x-oceanPoints.anemone.x)-1.35)*.24,0,.42):0;
  actions.set(name,{at:time,duration:duration[name]+extra,reason,sent:false});
  emit({type:'ocean-'+name, reason, x:a.x,y:a.y,z:a.z});
  return true;
 }
 function tapProp(name){
  const animal={anemone:'clown',kelp:'horse',shell:'star'}[name];
  if(animal)start(animal,name);
  if(name==='anemone'&&time-visitorAt>=7.8){
   visitorAt=time;
   emit({type:'ocean-visitor',reason:'anemone'});
  }
 }
 function tapVisitor(){
  if(visitor.amount<.55||time-visitorTouchAt<.56)return;
  visitorTouchAt=time;
  emit({type:'ocean-visitor-turn'});
 }
 function settleDirection(a,name,dx,dy,dz,dt){
  const gap=Math.hypot(dx,dz);
  if(name==='star'){
   if(a.touch<.10&&gap>.00015){
    const h=a.heading??0;
    a.heading=h+clamp(turnBetween(h,Math.atan2(dx,dz)),-dt*2.4,dt*2.4);
   }
   a.crawl=Math.max(a.touch*.36,clamp(gap/Math.max(.001,dt*.14)));
   a.phase+=gap*(2*Math.PI/.31);
   a.sweep=Math.sin(a.phase);
   return;
  }
  if(gap<.00015)return;
  const h=a.heading??(Math.PI/2-.31);
  const target=Math.atan2(dx,dz);
  if((name!=='horse'||a.touch===0)&&(name!=='clown'||a.hide<.76))a.heading=h+clamp(turnBetween(h,target),-dt*4.5,dt*4.5);
  if(name!=='horse') a.pitch=mix(a.pitch,clamp(Math.atan2(dy,gap),-.20,.20),Math.min(1,dt*7));
 }
 // 鲨鱼从远处经过时，先把水泡推到小丑鱼身边。它若正在回应别的动作，等空出来再躲一次。
 function warnClown(a,m,progress){
  if(m.sent||progress<.09)return;
  const other=animals.clown;
  if(!m.wake){
   const {x,y,z}=snout.set(1.095,-.042,0).applyEuler(poseSwimmer(a,sharkRotation)).add(a);
   const length=Math.hypot(other.x-x,other.y-y,other.z-z);
   m.wake={x,y,z,at:time,duration:clamp(length/5.45,.24,1.08)};
  }
  const wake=m.wake,t=clamp((time-wake.at)/wake.duration);
  if(t===1){m.sent=start('clown','shark');return;}
  signal.visible=true;signal.amount=t;
  signal.x=mix(wake.x,other.x,t);
  signal.y=mix(wake.y,other.y,t)+.13*pulse(t);
  signal.z=mix(wake.z,other.z,t);
  signal.dx=other.x-wake.x;signal.dy=other.y-wake.y;signal.dz=other.z-wake.z;
 }
 function step(seconds,active=false){
  const dt=clamp(seconds,0,.05);time+=dt;
  const moving=active||actions.size>0||current;
  if(moving)waterTime+=dt;
  signal.visible=false;
  for(const name of names){
   const a=animals[name],m=actions.get(name),path=oceanLanes[name];
   const before={x:a.x,y:a.y,z:a.z,heading:a.heading};
   const progress=m?clamp((time-m.at)/m.duration):0,effort=pulse(progress);
   a.turn=a.roll=a.hide=a.touch=a.crawl=0;
   a.pose=effort;
   if(path){
    const boost=m&&m.reason==='tap'?sprint[name]*effort:0;
    if(moving)distance[name]+=dt*path.speed*(1+boost);
    sampleLane(a,path,distance[name]);
    a.heading=before.heading+turnBetween(before.heading,a.heading);
    a.phase+=dt*(name==='whale'?1.38:3.5)*(1+.65*boost);
    a.sweep=Math.sin(a.phase);
    a.roll=a.bend*(name==='shark'?-.20:name==='dolphin'?-.15:0);
   }else{
    const route=waterTime*.26+.66;
    a.x=53.15+.33*Math.sin(route);
    a.z=17.28+.11*Math.cos(route);
    a.y=oceanStarTopAt(a.x,a.z);
    a.turn=.06*Math.sin(time*.34);
   }
   if(m&&name==='whale'){a.y+=.16*effort;a.turn-=.15*effort;}
   if(m&&name==='dolphin'){
    // 与蓝鲸并游时，翻向前方，给鲸腹和尾叶留出视线。
    const beside=ease((2.70-Math.abs(animals.whale.x-a.x))/1.3);
    a.y+=(.46-.12*beside)*effort;a.z+=.62*effort;
    a.roll+=Math.sin(progress*Math.PI*2)*.62*effort;
   }
   if(m&&name==='shark')a.y-=.06*effort*ease((16.8-a.z)/.8);
   if(m&&name==='clown'){
    const stage=ease(progress/.30)*(1-ease((progress-.65)/.35));
    if(m.reason==='shark'||m.reason==='anemone'){
     a.x=mix(a.x,55.69,stage);
     // 先越过海葵顶端再潜到后方，避开前排小鱼和水螅。
     a.z=mix(a.z,16.08,ease(stage/.77));
     a.y=mix(a.y,.71,ease((stage-.15)/.85))+.14*pulse(stage);
     a.hide=stage;
     a.heading=before.heading;
     if(stage>.43){
      a.heading+=clamp(turnBetween(a.heading,2.5),-dt*8.9,dt*8.9);
      a.turn*=1-stage;
     }
    }else if(m.reason==='shell'){a.turn-=.48*effort;a.y+=.20*effort;}
    else if(m.reason==='kelp'){a.turn+=.32*effort;a.roll=-.14*effort;a.x-=.16*effort;}
    else{a.y+=.22*effort;a.z+=.21*effort;a.roll=.20*effort;}
    if(!m.sent&&progress>.38&&(m.reason==='tap'||m.reason==='anemone'&&nearby(a,animals.horse,2.53))){
     m.sent=start('horse','clown');
    }
   }
   if(m&&name==='horse'){
    if(m.reason==='kelp'){
     const brush=ease(progress/.37)*(1-ease((progress-.58)/.42));
     a.x=mix(a.x,horseBrush.x,brush);a.y=mix(a.y,horseBrush.y,brush);a.z=mix(a.z,horseBrush.z,brush);
     a.touch=brush;
     const h=before.heading;
     a.heading=h+clamp(turnBetween(h,Math.atan2(kelpBlade.x-a.x,kelpBlade.z-a.z)),-dt*4.6,dt*4.6);
     // 由模型鼻尖局部坐标和当前倾身反推真实水草触点，身体挨近不算碰到。
     const offset=muzzle.set(.367,.204,0).applyEuler(poseSeahorse(a,horseRotation));
     const settle=ease((progress-.36)/.12)*(1-ease((progress-.58)/.19));
     a.x=mix(a.x,kelpBlade.x-offset.x,settle);
     a.y=mix(a.y,kelpBlade.y-offset.y,settle);
     a.z=mix(a.z,kelpBlade.z-offset.z,settle);
     const nose={x:a.x+offset.x,y:a.y+offset.y,z:a.z+offset.z};
     if(!m.sent&&progress>.42&&nearby(nose,kelpBlade,.023)){
      m.sent=true;
      emit({type:'ocean-kelp-touch',...kelpBlade,nose});
      if(nearby(kelpBlade,animals.clown,2.36))start('clown','kelp');
     }
    }else{a.z+=.17*effort;a.y+=.22*effort;a.turn-=.48*effort;}
   }
   if(m&&name==='star'){
     const crawl=ease(progress/.42)*(1-ease((progress-.65)/.35));
     a.x=mix(a.x,starTouchSpot.x,crawl);a.z=mix(a.z,starTouchSpot.z,crawl);
     a.y=oceanStarTopAt(a.x,a.z);
     a.touch=ease((progress-.29)/.14)*(1-ease((progress-.57)/.23));
     const desired=Math.atan2(oceanPoints.shell.x-a.x,oceanPoints.shell.z-a.z),h=a.heading??0;
     a.heading=h+clamp(turnBetween(h,desired),-dt*5.1,dt*5.1);
    if(!m.sent&&progress>.44&&a.touch>.75){
     m.sent=true;shellAt=time;
     emit({type:'ocean-shell',...oceanPoints.shell});
    }
   }
   if(!path || name==='clown' || name==='horse'){
    if(path&&!a.touch&&!a.hide)a.heading=before.heading;
    settleDirection(a,name,a.x-before.x,a.y-before.y,a.z-before.z,dt);
   }else{
    const gap=Math.hypot(a.x-before.x,a.z-before.z);
    if(gap>.0001)a.pitch=mix(a.pitch,clamp(Math.atan2(a.y-before.y,gap),-.20,.20),Math.min(1,dt*7));
   }
   if(!m)continue;
   if(name==='shark')warnClown(a,m,progress);
   if(name==='whale'&&!m.sent&&progress>.22){
    m.sent=true;current={...whaleWakeOrigin(a),at:time};
   }
   if(progress===1)actions.delete(name);
  }
  if(current){
   const radius=(time-current.at)*currentSpeed;
   if(!current.sent&&nearby(current,animals.dolphin,radius)){
    current.sent=start('dolphin','whale');
   }
   if(radius>wakeRadius)current=null;
  }
  const bubbleAge=time-shellAt;
  if(bubbleAge>=.33&&bubbleAge<=.38&&nearby(oceanPoints.shell,animals.clown,2.85))start('clown','shell');
  const age=time-visitorAt,peek=ease((age-.14)/.91)*(1-ease((age-6.69)/1.09));
  const flick=pulse((time-visitorTouchAt)/.61);
  visitor.visible=peek>.04;visitor.amount=peek;
  // 来客从海葵左前方游出，在贝壳和大鱼之间兜一圈再回去。
  sampleLane(visitor,oceanLanes.visitor,clamp(age-.14,0,7.8)*oceanLanes.visitor.speed);
  visitor.x=mix(oceanPoints.anemone.x,visitor.x,peek);
  visitor.y=mix(oceanPoints.anemone.y,visitor.y,peek)+flick*.13;
  visitor.z=mix(oceanPoints.anemone.z+.43,visitor.z,peek);
  visitor.phase=time*6.9;visitor.sweep=Math.sin(visitor.phase)*(1+flick*.39);
  visitor.turn=flick*.8;
  visitor.pose=flick;visitor.roll=.33*flick;
 }
 return {animals,visitor,signal,step,tap:start,tapProp,tapVisitor,get time(){return time;},
  get shellAge(){return time-shellAt;},
  get current(){return current&&{...current,radius:(time-current.at)*currentSpeed};}};
}
