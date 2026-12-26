import {clamp,ease,frogBank,mix,sites,pondCove,pondReed} from './state.js';

// 雨滴从荷叶边缘滑下，雪粒从芦苇上弹落。点击区、动画与被击中的水面同步。
const pad=sites[1];
const lily={x:pad.x+.60,y:.222,z:pad.z+.41},reed={x:pondReed.x-.02,y:.52,z:pondReed.z+.04};
const cove={x:pondCove.x-.02,y:.04,z:pondCove.z-.01};
const leafMouth={x:frogBank[2].x+.08,y:frogBank[2].y+.79,z:frogBank[2].z+.24};
const powder={x:10.35,y:.42,z:2.17};
// 大池塘的落水波需要传到两侧鱼道，画面和鱼的感知以同一速度推进。
const dropWaveSpeed=2.34;
const impacts={rain:{x:pad.x+.83,y:.023,z:pad.z+.76},snow:{x:pondReed.x-.25,y:.023,z:pondReed.z+.34}};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const pulse=q=>Math.sin(Math.PI*clamp(q));
const between=(from,to,t)=>({x:mix(from.x,to.x,t),y:mix(from.y,to.y,t),z:mix(from.z,to.z,t)});

export function createPondGroveWeather({pond,pondYoung,grove,woodland,diorama,timber,pondNeighbors,onContact=()=>{}}){
 const hints={'weather-lily':diorama.hintNodes.sites[1],'weather-reed':diorama.hintNodes.reed,
  'frog-refuge':diorama.hintNodes.refuge,'tadpole-cove':diorama.hintNodes.cove,
  'cone-cache':timber.hintNodes.cache,'rabbit-snow':timber.hintNodes.softSnow};
 let mode='overview',weather='clear',night=false,reduced=false,time=0,snow=0;
 let story=null,preview=null,opening=-10,powderTouch=-10,cacheTouch=-10;
 let lastPrint=null,fishResponse=null,contacts=0,trailPending=false,trailRuns=0;
 function targets(name){
  const list=[];
  function add(kind,point,rx,ry){list.push({kind,point,rx,ry});}
  if(name==='pond'){
   if(weather==='rain')add('weather-lily',lily,.44,.27);
   if(weather==='snow')add('weather-reed',reed,.36,.51);
   if(weather==='snow'||pond.frog.away)add('frog-refuge',{...leafMouth,y:frogBank[2].y+.41+.44*(pond.frog.leafLoad??0)},.69,.44);
   if(weather!=='clear')add('tadpole-cove',cove,.29,.20);
  }else if(name==='grove'){
   if(weather!=='clear'||woodland.coneStored)add('cone-cache',woodland.cachePoint,.34,.25);
   if(weather==='snow')add('rabbit-snow',powder,.58,.29);
  }
  return list;
 }
 function startDrop(animals){
  if(story||weather==='clear')return;
  story={kind:weather,age:reduced?.89:0,animals:animals&&!night,landed:false,fish:null};
  if(weather==='rain'&&pond.frog.away)pond.delayShelter(2.25);
 }
 function tryTrail(){
  const started=grove.startTrail(point=>{
   if(mode!=='grove'||weather!=='snow'||night)return;
   timber.footprint(point);lastPrint=point;
  },point=>{
   if(mode==='grove'&&weather==='snow'&&!night)woodland.sniffPrint(point,grove.rabbit);
  },woodland.reserveTrail);
  if(started)trailRuns++;
  return started;
 }
 function groveSnow(animals,replay=false){
  powderTouch=time;
  if(!animals||night)return;
  // 兔子抵达末印后，狐狸可能还在嗅或回程；此时再点只保留一次下一轮邀请。
  // 正在进行的前两跳收到连点时，只拨动雪粒。
  if(tryTrail())trailPending=false;
  else if(replay&&(grove.trailLeg===null||grove.trailLeg>=2))trailPending=true;
 }
 function groveRain(animals){
  cacheTouch=time;
  if(animals&&!night)woodland.cacheStory('rain');
 }
 function tap(name,kind,index){
  if(name!==mode)return false;
  if(mode==='pond'){
   if((kind==='weather-lily'||kind==='site'&&index===1)&&weather==='rain'){startDrop(true);return true;}
   if(kind==='weather-reed'&&weather==='snow'){startDrop(true);return true;}
   if(kind==='frog-refuge'){opening=time;return true;}
   if(kind==='tadpole-cove'){
    pondYoung.tapCove(pond.frog);diorama.ripple(cove.x,cove.z,pond.time,.54);return true;
   }
   if(kind==='site'&&(weather==='snow'||pond.frog.away)){
    const p=sites[index];
    if(p)diorama.ripple(p.x+(index===0?.89:.72),p.z+.46,pond.time,.82);
    return true;
   }
  }
  if(mode==='grove'){
   if(kind==='rabbit-snow'&&weather==='snow'){groveSnow(true,true);return true;}
   trailPending=false;
   if(kind==='cone-cache'||kind==='squirrel-root'&&index===1&&weather!=='clear'){
    cacheTouch=time;
    if(weather==='rain')groveRain(true);
    else if(!night)woodland.cacheStory('eat');
    return true;
   }
  }
  return false;
 }
 // 仅预约最近一条鱼，圈纹推进到它此刻的位置才允许摆尾。
 function nearestFish(point){
  const candidates=pondNeighbors.map((n,index)=>({index,p:n.resident,react:()=>n.touch(pond.time,point)}));
  if(!pond.target)candidates.push({index:-1,p:pond.fish,react:()=>pond.dartFrom(point)});
  return candidates.reduce((best,item)=>!best||distance(item.p,point)<distance(best.p,point)?item:best,null);
 }
 function stepDrop(dt){
  if(!story)return {drop:null,leaf:0,reedBend:0};
  story.age+=dt;
  const {age,kind}=story,rain=kind==='rain',impact=impacts[kind];
  const leaf=rain?pulse((age-.36)/.76):0,reedBend=rain?0:pulse((age-.38)/.66);
  const source=rain?{x:sites[1].x+.09,y:.22,z:sites[1].z+.10}:{x:pondReed.x,y:.84,z:pondReed.z+.07};
  const edge=rain?{x:sites[1].x+.77,y:.15,z:sites[1].z+.65}:source;
  let drop=null;
  if(age<.38)drop=between({...source,y:source.y+1.27},source,ease(age/.38));
  else if(age<.70)drop=between(source,edge,ease((age-.38)/.32));
  else if(age<.92)drop=between(edge,impact,((age-.70)/.22)**2);
  if(age>=.92&&!story.landed){
   story.landed=true;contacts++;
   diorama.ripple(impact.x,impact.z,pond.time,1.52,dropWaveSpeed);
   onContact(impact,kind);
   if(story.animals&&!night)story.fish=nearestFish(impact);
  }
  if(story.fish&&!night){
   const gap=distance(story.fish.p,impact);
   const radius=.10+(age-.92)*dropWaveSpeed;
   if(gap<=radius+.042){
    if(story.fish.react()){fishResponse=story.fish.index;if(rain)pond.watchWater(impact);}
    story.fish=null;
   }
  }
  if(age>=2.05)story=null;
  return {drop:reduced?null:drop,leaf,reedBend};
 }
 woodland.onRainContact(point=>{if(mode==='grove'&&weather==='rain'&&!night){contacts++;onContact(point,'rain');}});
 function update(dt,settings){
  dt=clamp(dt,0,.05);time+=dt;
  const changed=weather!==settings.weather,entered=mode!==settings.mode;
  if(entered||changed){
   story=null;lastPrint=null;fishResponse=null;trailPending=false;
   if(entered){grove.cancelWeather();woodland.cancelWeather();}
   mode=settings.mode;weather=settings.weather;
   if(changed){
    pond.setWeather(weather);pondYoung.setWeather(weather);grove.setWeather(weather);woodland.setWeather(weather);
   }
  }
  night=!!settings.night;reduced=!!settings.reduced;
  if(night)trailPending=false;
  if(night&&story){story.animals=false;story.fish=null;}
  pond.foreground(mode==='pond');grove.foreground(mode==='grove');woodland.foreground(mode==='grove');
  snow=clamp(snow+dt*(weather==='snow'?1.34:-.145));
  const invited=preview===mode;
  if((invited||entered)&&weather!=='clear'){
   if(mode==='pond'){
    startDrop(invited);
    if(invited&&!night)pondYoung.weatherPaddle();
   }
   if(mode==='grove'){
    if(weather==='rain')groveRain(invited);
    else groveSnow(invited);
   }
  }
  preview=null;
  if(trailPending&&tryTrail())trailPending=false;
  const pose=stepDrop(dt);
  diorama.weatherPose({...pose,snow,kind:weather,opening:pulse((time-opening)/.8),pass:pond.frog.leafPass??0,load:pond.frog.leafLoad??0});
  timber.weatherPose(snow,pulse((time-powderTouch)/.55),pulse((time-cacheTouch)/.48));
 }
 return {update,tap,targets,hintNodes:hints,demo(name){preview=name;},
  inspect(){return {weather,mode,story:story?.kind??null,contacts,fishResponse,lastPrint,trailRuns,trailPending,
    frogTouchable:pond.frogTouchable,sheltered:pond.sheltered,coneOwner:woodland.squirrel.coneOwner,cachePhase:woodland.cachePhase};}};
}
