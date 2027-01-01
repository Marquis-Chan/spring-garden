import {Vector3} from 'three';
import {clamp,ease,mix} from './state.js';
import {orchardPoints} from './orchard-state.js';
import {rabbitCarrotPoint} from './orchard-rabbits.js';
import {savannaPoints} from './savanna-state.js';
import {riverPoints} from './river-state.js';
import {asiaPoints} from './asia-state.js';
import {rainPoints} from './rainforest-state.js';
import {coastPoints} from './coast-state.js';
import {oceanPoints} from './ocean-state.js';
import {bambooOrigin,hillHeight} from './bamboo-state.js';
import {worldSurfaceHeight} from './world-landscape.js';
import {ranchGrainGutter} from './ranch.js';
import {makeStoryProps} from './weather-story-props.js';
import {snowStyle} from './weather-climate.js';

const p=(x,y,z)=>({x,y,z});
const offset=(a,x,y,z)=>p(a.x+x,a.y+y,a.z+z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const pulse=t=>t>0&&t<1?Math.sin(t*Math.PI):0;
const atNode=new Vector3();
function pointAt(node,fallback){
 if(node?.getWorldPosition){
  node.getWorldPosition(atNode);
  return p(atNode.x,atNode.y,atNode.z);
 }
 return fallback;
}

// 已有实物继续使用原来的唯一所有者和点击入口。新叶片、冰唇、雪垫才注册额外热区。
export function createWeatherStories({scene,models:m,soloHints={},indexedHints={},onContact=()=>{}}){
 const view=makeStoryProps(scene);
 const scenes={};
 function story(site,weather,kind,point,options={}){
  const record={site,weather,kind,point,...options};
  (scenes[site]??={})[weather]=record;
  if(record.shape)record.node=view.prop(kind,point,record.shape);
  return record;
 }
 story('orchard','rain','weather-orchard-leaf',orchardPoints.shelterLeaf,{shape:'leaf'});
 const butterflyLeaf=view.prop('weather-butterfly-leaf',offset(orchardPoints.butterflyShelter,0,.095,-.21),'leaf');
 const feelers=view.prop('weather-hive-antennae',offset(orchardPoints.hive,0,-.015,.021),'antennae');
 story('orchard','snow','rabbit-carrot',rabbitCarrotPoint,{play:()=>m.family.tapCarrot()});
 story('savanna','rain','savanna-flower',savannaPoints.flowers[1],{index:1,play:i=>m.savanna.tapFlower(i??1)});
 story('savanna','snow','lion-seed-pod',savannaPoints.seedPod,{play:()=>m.savanna.tapSeedPod()});
 story('river','rain','weather-river-reed',offset(riverPoints.birdPerch,.33,-.04,.16),{shape:'reed'});
 const dripStone=view.prop('weather-river-pebble',offset(riverPoints.birdPerch,.37,-.68,.66),'rock');
 story('river','snow','croc',p(29.70,.81,11.29),{play:()=>m.croc.tap()});
 story('asia','rain','weather-peacock-fern',offset(asiaPoints.peacockSeedStone,-.36,.36,-.29),{shape:'fern',play:()=>m.asia.tapPeacockSeeds()});
 story('asia','snow','shared-fruit',asiaPoints.sharedFruitBranch,{play:()=>m.asia.tapSharedFruit()});
 story('rainforest','rain','weather-sloth-leaf',p(37.33,1.34,.91),{shape:'leaf'});
 story('rainforest','snow','toucan-berry',rainPoints.berry,{play:()=>m.rainforest.tapBerry()});
 story('coast','rain','weather-tide-rock',offset(coastPoints.tidePool,-.46,.22,-.08),{shape:'rock'});
 story('coast','snow','coast-crab',p(36.43,.73,13.08),{play:()=>m.coast.tapCrab()});
 story('ocean','rain','weather-ocean-surface',p(57.36,4.63,15.73),{play:()=>m.ocean.tap('dolphin','rain')});
 story('ocean','snow','ocean-prop',oceanPoints.kelp,{index:'kelp',play:()=>m.ocean.tapProp('kelp')});
 story('ice','rain','weather-ice-lip',p(43.49,.206,25.93),{shape:'lip'});
 story('ice','snow','weather-bear-trail',p(42.57,.494,22.12),{shape:'snow',play:()=>{
  const f=m.ice.fish.find(f=>m.ice.canFish(f.index));if(f)m.ice.tapFish(f.index);
 }});
 story('eucalyptus','rain','gum-leaves',p(29.2,2.03,-.32),{play:()=>{if(m.gum.koala.sleep<.2)m.gum.tap('gum-leaves');}});
 story('eucalyptus','snow','wallaby-grass',p(28.90,.69,1.85),{play:()=>m.gum.tap('wallaby-grass')});
 story('bamboo','rain','panda-bamboo',p(19.92,2.70,-12.13),{play:()=>{if(m.bamboo.play.phase==='idle')m.bamboo.tap('panda-bamboo');}});
 story('bamboo','snow','panda-seesaw',p(17.83,1.10,-8.25),{play:()=>m.bamboo.tap('panda-seesaw')});
 story('ranch','rain','ranch-grain',p(7.32,.68,-12.11),{index:0,play:()=>m.ranch.tap('grain')});
 story('ranch','snow','weather-lamb-mat',p(8.12,.394,-12.76),{shape:'snow',play:()=>m.ranch.tap('lamb',0)});
 const nightTrail=view.prop('weather-fence-trail',p(4.1,.42,-8.60),'snow');
 let mode='overview',weather='clear',night=false,reduced=false,current=null,age=0,job=null,contactCount=0,fishTurn=0;
 let lastKind=null,landing=null,crocWave=null;
 function resolvePoint(s){
  if(s.kind==='croc')return offset(m.croc.croc,0,.19,0);
  if(s.kind==='coast-crab')return offset(m.coast.crab,0,.10,0);
  if(s.kind==='lion-seed-pod')return m.savanna.seedPod;
  // 根节点可能是整座场景或动物原点，只有直接作锚的小枝取模型实时位置。
  if(['gum-leaves','panda-bamboo','wallaby-grass'].includes(s.kind))return pointAt(soloHints[s.kind],s.point);
  if(s.kind==='ranch-grain')return offset(pointAt(indexedHints[s.kind]?.[0],s.point),0,.19,0);
  return s.point;
 }
 function focus(){
  if(!current)return null;
  if(mode==='ranch'&&night&&weather==='snow')return {kind:'weather-fence-trail',point:nightTrail.position,node:nightTrail};
  if(mode==='bamboo'&&night&&weather==='snow')return {kind:'panda-bamboo',point:pointAt(soloHints['panda-bamboo'],scenes.bamboo.rain.point)};
  return {kind:current.kind,index:current.index,point:resolvePoint(current),node:current.node};
 }
 function targets(){
  const f=focus(),list=[];
  if(f?.node)list.push(f);
  if(mode==='orchard'&&weather!=='clear')list.push({kind:'weather-butterfly-leaf',point:butterflyLeaf.position,node:butterflyLeaf});
  return list;
 }
 function sync(nextMode,nextWeather,dark,lowMotion=false){
  reduced=lowMotion;
  if(nextMode===mode&&nextWeather===weather&&Boolean(dark)===night)return;
  const carrying=mode!==nextMode&&weather===nextWeather;
  if(weather!==nextWeather)m.orchard.setWeather(nextWeather);
  mode=nextMode;weather=nextWeather;night=Boolean(dark);current=scenes[mode]?.[weather]??null;
  if(job?.node)job.node.rotation.x=0;
  m.orchard.dog.listenRain=0;
  job=null;crocWave=null;view.hide();
  for(const n of view.nodes.values())n.visible=false;
  for(const t of targets())if(t.node)t.node.visible=true;
  dripStone.visible=mode==='river'&&weather==='rain';
  view.shoal.visible=mode==='coast'&&weather==='rain';
  if(carrying&&demo())job.quiet=true;
 }
 function floorContact(s,src){
  if(weather==='snow'||mode==='ocean')return {...src};
  switch(mode){
   case 'orchard':return offset(src,.03,-.46,.36);
   case 'river':return offset(src,.04,-.56,.50);
   case 'asia':return offset(asiaPoints.peacockSeedStone,-.15,.033,-.11);
   case 'rainforest':return p(src.x-.19,.39,src.z+.41);
   case 'ice':return p(src.x,-.056,src.z);
   case 'ranch':return p(src.x,worldSurfaceHeight(src.x,src.z)+.02,src.z);
   case 'coast':return offset(coastPoints.tidePool,-.21,.023,-.025);
   case 'eucalyptus':return p(src.x+.21,worldSurfaceHeight(src.x+.21,src.z+.18)+.016,src.z+.18);
   case 'bamboo':{
    const dx=src.x-bambooOrigin.x+.30,dz=src.z-bambooOrigin.z+.17;
    return p(bambooOrigin.x+dx,bambooOrigin.y+hillHeight(dx,dz)+.027,bambooOrigin.z+dz);
   }
   default:return {...src};
  }
 }
 function start(intent,preview=false){
  const f=focus();
  if(!f)return false;
  const butterfly=mode==='orchard'&&(intent.kind==='weather-butterfly-leaf'||
   intent.kind==='butterfly'&&!night&&m.orchard.butterfly.sheltered);
  const hive=intent.kind==='hive'&&mode==='orchard'&&!night&&weather!=='clear';
  const coastPool=mode==='coast'&&intent.kind==='tide-pool';
  if(!butterfly&&!hive&&!coastPool&&intent.kind!==f.kind){
   // 手转去刷牙、追猫草或点动物时，仍落下眼前的水珠，取消尚未发生的邀请。
   if(job&&!job.played&&!preview)job.preview=true;
   return false;
  }
  if(f.index!==undefined&&intent.index!==f.index&&f.kind!=='savanna-flower'&&!butterfly&&!hive)return false;
  if(job&&!job.preview){
   // 水滴、雪花的余韵还在时，已经交给动物的实物继续走普通点击入口。
   // 只属于天气的道具和入夜后改成安静演示的物件仍由当前故事负责。
   if(!preview&&job.handedOff&&intent.kind===current.kind)return false;
   // 第一滴雨还在空中，先记住最后点的花。不能让后来选的花把第一滴雨瞬移走。
   if(!preview&&!job.played&&intent.kind==='savanna-flower')job.nextFlower=intent.index??1;
   return true;
  }
  if(job?.node)job.node.rotation.x=0;
  const clicked=intent.index;
  const source=butterfly?butterflyLeaf.position:hive?orchardPoints.hive:
   (mode==='savanna'&&weather==='rain'?savannaPoints.flowers[clicked??1]:f.point);
  let src=p(source.x,source.y,source.z);
  if(weather==='rain'&&mode==='ranch')src=p(ranchGrainGutter.x,ranchGrainGutter.y,ranchGrainGutter.z);
  if(weather==='rain'&&mode==='ice')src=offset(src,.11,-.145,.34);
  const pure=preview||butterfly||hive;
  job={kind:intent.kind,node:butterfly?butterflyLeaf:hive?undefined:f.node,src,end:floorContact(current,src),
   preview:pure,age:0,index:clicked,contact:false,played:false,noticed:false,
   lookout:null,waitForPerch:false,visualOnly:false,beforeTurn:fishTurn};
  lastKind=intent.kind;
  if(hive||butterfly){job.end=offset(src,.07,0,.18);job.visualOnly=true;}
  if(mode==='ocean')job.visualOnly=true;
  if(!pure&&mode==='orchard'&&weather==='rain'){
   const tip=offset(source,.03,-.115,.36);
   job.cat=distance(m.orchard.cat,tip)<.65&&m.orchard.holdForDrip();
   job.tip=tip;
  }
  if(!pure&&mode==='rainforest'&&weather==='rain')job.sloth=m.rainforest.holdUmbrella();
  // 妈妈先压竹、考拉先拉叶，枝梢真正动过以后才让那颗水珠落下。
  if(!pure&&weather==='rain'&&['bamboo','eucalyptus'].includes(mode))play();
  return true;
 }
 function play(){
  if(job.played||job.preview)return;
  job.played=true;
  if(night){
   if(mode==='ranch'){if(weather==='snow')m.ranch.tap('dog');return;}
   if(mode==='rainforest'){if(weather==='snow')m.rainforest.shakeBerry();return;}
   if(['orchard','ice','bamboo'].includes(mode))return;
   if(weather==='rain'&&['river','asia'].includes(mode))return;
  }
  if(mode==='river'&&weather==='rain'){
   job.waitForPerch=true;return;
  }
  if(mode==='coast'&&weather==='rain'){fishTurn=1-fishTurn;return;}
  if(mode==='ice'&&weather==='rain'){
   const f=m.ice.fish.filter(f=>f.mode==='swim').sort((a,b)=>distance(a,job.end)-distance(b,job.end))[0];
   if(f&&distance(f,job.end)<2.6)job.lookout=f;
   return;
  }
  if(current.play){
   job.handedOff=!current.kind.startsWith('weather-');
   current.play(job.index);
   if(job.nextFlower!==undefined)current.play(job.nextFlower);
  }
 }
 function tap(intent){return Boolean(intent&&start(intent));}
 function demo(selected=false){
  if(!current||weather==='snow'&&snowStyle(mode)!=='ground')return false;
  if(!start(focus(),true))return false;
  job.selected=selected;
  return true;
 }
 function draw(dt){
  const j=job,t=j.age,winter=weather==='snow',surface=mode==='ocean';
  const stop=(t0,t1)=>clamp((t-t0)/(t1-t0));
  const liveBranch=!winter&&!j.preview&&(mode==='bamboo'||mode==='eucalyptus');
  const touch=reduced&&j.preview?0:winter?.55:mode==='orchard'&&j.cat?1.48:mode==='rainforest'||liveBranch?1.55:.96;
  const at=touch+(j.preview?0:.10),after=t-touch;
  if(liveBranch&&t<touch-.36){
   const stem=resolvePoint(current);
   j.src=offset(stem,mode==='bamboo'?.17:.085,.009,.045);
   j.end=floorContact(current,j.src);
  }
  if(j.kind==='hive'){
   feelers.visible=t>.12&&t<1.70;
   const peek=pulse((t-.12)/1.58);
   feelers.position.z=orchardPoints.hive.z+.019+.066*peek;
   feelers.rotation.z=.15*Math.sin(t*7)*peek;
  }
  if(j.node&&!['weather-tide-rock','weather-ice-lip'].includes(j.kind))
   j.node.rotation.x=(reduced&&j.preview?0:j.preview?.10:.20)*pulse(t/(touch+.42));
  if(!j.visualOnly&&!surface){
   const bead=winter?view.snow:view.drop;
   const fall=ease(stop(touch-.36,touch));
   bead.visible=t<touch;
   const onLeaf=Boolean(j.node)&&!winter&&j.kind!=='weather-ice-lip'&&j.kind!=='weather-tide-rock';
   const spout=j.kind==='ranch-grain'||j.kind==='weather-ice-lip';
   const roll=onLeaf?ease(stop(.35,touch-.46)):0,tip=j.tip??offset(j.src,.02,-.095,.30);
   bead.position.set(mix(mix(j.src.x,tip.x,roll),j.end.x,fall),
    mix(mix(j.src.y,tip.y,roll)+(spout?0:winter?.41:.46)*(1-ease(stop(0,.42))),j.end.y,fall),
    mix(mix(j.src.z,tip.z,roll),j.end.z,fall));
   if(!winter){
    const size=spout?.33+.67*ease(stop(0,touch-.34)):1;
    bead.scale.set(.069*size,(.076+.036*fall)*size,.069*size);
   }
  }
  if(after>=0&&!j.contact){
   j.contact=true;contactCount++;landing={...j.end};
   if(!j.quiet&&(!j.visualOnly||surface&&weather==='rain'))onContact(landing,weather);
  }
  const r=clamp(after/.94);
  const wetGround=!j.visualOnly&&!winter&&!['ranch','savanna'].includes(mode);
  view.ring.visible=after>=0&&r<1&&(wetGround||surface&&weather==='rain');
  if(view.ring.visible){
   const ring=view.ring;ring.position.set(j.end.x,j.end.y+.014,j.end.z);
   const radius=(surface?.52:.073)+(surface?1.23:.34)*ease(r);
   ring.scale.set(radius,radius,1);ring.material.opacity=(1-r)*(j.visualOnly?.48:.80);
   ring.material.color.set(j.visualOnly&&!surface?'#f6dda3':winter?'#dce5df':'#b7ecdc');
  }
  if(t>=at)play();
  if(!j.preview||j.selected&&after>=0)react(j,after,t);
  if(t>(mode==='river'&&weather==='rain'?6.0:mode==='savanna'&&weather==='snow'?8:3.6)){
   if(j.node)j.node.rotation.x=0;
   job=null;view.hide();feelers.visible=false;
  }
 }
 function react(j,after,t){
  const strength=pulse(after/1.15);
  if(mode==='orchard'&&weather==='rain'){
   const cat=m.orchard.cat,available=!night&&j.cat&&m.orchard.catHide.phase==='idle'&&m.orchard.toy.phase==='rest'&&cat.sleep<.15;
   if(available){
    const reach=ease((t-.39)/.52)*(1-ease((t-1.15)/.53));
    const dx=j.tip.x-cat.x,dz=j.tip.z-cat.z;
    cat.toyReach=reach;cat.toyPawX=dx*Math.cos(cat.yaw)-dz*Math.sin(cat.yaw);
    cat.toyPawZ=dx*Math.sin(cat.yaw)+dz*Math.cos(cat.yaw);
    cat.toyPawY=j.tip.y-cat.y;cat.toySide=cat.toyPawX<0?-1:1;
    cat.lookUp=Math.max(cat.lookUp,reach*.42);
   }
   if(m.orchard.dogFree&&distance(m.orchard.dog,j.end)<2.55)m.orchard.dog.listenRain=strength;
  }
  if(mode==='rainforest'&&weather==='rain'){
   const {sloth,groundMonkey}=m.rainforest;
   if(j.sloth&&sloth.sleep<.12&&sloth.crawl<0&&!sloth.hold&&!sloth.bring&&sloth.stretch<.05&&
    m.rainforest.weatherArmFree){
    const weight=.97*pulse((t-.16)/2.38),dx=j.src.x-sloth.x,dz=j.src.z+.12-sloth.z;
    sloth.reach=Math.max(sloth.reach,weight);sloth.reachX=dx*Math.cos(sloth.yaw)-dz*Math.sin(sloth.yaw);
    sloth.reachZ=dx*Math.sin(sloth.yaw)+dz*Math.cos(sloth.yaw);sloth.reachY=j.src.y-sloth.y;
   }
   if(!night&&groundMonkey.sleep<.15&&!groundMonkey.hold&&groundMonkey.reach<.1&&distance(groundMonkey,j.end)<3.2){
    groundMonkey.look=Math.max(groundMonkey.look,strength*.90);groundMonkey.alert=Math.max(groundMonkey.alert,strength);
   }
  }
  if(!night&&mode==='coast'&&weather==='rain'&&after>.35&&!j.noticed){
   j.noticed=true;j.lookout=m.coast.penguins.filter(a=>a.phase==='land'&&a.sleep<.15&&a.gait<.25)
    .sort((a,b)=>distance(a,j.end)-distance(b,j.end))[0];
  }
  if(mode==='coast'&&j.lookout&&j.lookout.phase==='land'&&distance(j.lookout,j.end)<2.4){
   const look=pulse((after-.35)/1.25);
   j.lookout.look=Math.sign(j.end.x-j.lookout.x)*look;j.lookout.crouch=Math.max(j.lookout.crouch,.34*look);
  }
  if(mode==='ice'&&weather==='rain'){
   if(j.lookout?.mode==='swim'){
    j.lookout.z+=.39*strength;
    const turnOffset=.52*strength;
    j.lookout.yaw+=turnOffset-(j.previousTurn??0);
    j.previousTurn=turnOffset;
   }
   if(!night&&m.ice.bear.sleep<.15&&['den','outside'].includes(m.ice.bear.phase)){
    m.ice.bear.sniff=Math.max(m.ice.bear.sniff,pulse((after-.42)/1.20)*.80);
   }
  }
  if(!night&&mode==='river'&&weather==='rain'&&j.waitForPerch&&after>.1&&!m.river.bird.to){
   const departure=m.river.bird.site;
   if(m.river.landBirdOnRhino())j.waitForPerch=departure==='rhino';
  }
  if(!night&&mode==='savanna'&&weather==='snow'){
   const {seedPod,zebra}=m.savanna;
   if(!j.noticed&&seedPod.phase==='returning'&&distance(zebra,seedPod)<2.84&&zebra.sleep<.10&&zebra.gait<.22){
    j.noticed=true;j.lookAt=t;
   }
   if(j.noticed){const glance=pulse((t-j.lookAt)/1.03);zebra.listen=Math.max(zebra.listen,glance);zebra.notice=Math.max(zebra.notice,glance);}
  }
 }
 // 鳄鱼入水的坐标来自身体经过沙坡下缘那一帧。波前抵达时才选一位邻居回应。
 function crocSplash(x,z){
  if(mode!=='river'||weather!=='snow')return false;
  const center=p(x,riverPoints.waterY+.018,z);
  const turtle=m.river.turtle;
  const swimmers=[...m.river.fish];
  if(!night&&turtle.sleep<.12&&!turtle.swim)swimmers.push(turtle);
  const near=swimmers.sort((a,b)=>distance(a,center)-distance(b,center))[0];
  crocWave={center,near,age:0,arrivedAt:null};return true;
 }
 function spreadCrocWave(dt){
  const w=crocWave;w.age+=dt;
  const radius=Math.min(3,w.age*2.35);
  view.ring.visible=w.age<1.4;view.ring.position.copy(w.center);view.ring.scale.set(radius,radius,1);
  view.ring.material.opacity=.60*(1-ease(w.age/1.45));view.ring.material.color.set('#b2e6df');
  if(w.near&&w.arrivedAt===null&&radius>=distance(w.near,w.center)){
   w.arrivedAt=w.age;
   if(w.near!==m.river.turtle)m.river.tapWater(w.near.x,w.near.z);
  }
  if(w.near===m.river.turtle&&w.arrivedAt!==null&&!night)
   w.near.bask=Math.max(w.near.bask,pulse((w.age-w.arrivedAt)/.76)*.87);
  if(w.age>2.3){crocWave=null;view.ring.visible=false;}
 }
 function step(dt){
  dt=clamp(dt,0,.08);age+=dt;m.orchard.dog.listenRain=0;
  if(job){job.age+=dt;draw(dt);}
  if(crocWave)spreadCrocWave(dt);
  if(view.shoal.visible){
   const turning=job&&!job.preview&&job.played?mix(job.beforeTurn,fishTurn,ease((job.age-1.06)/.47)):fishTurn;
   view.tideFish(age,turning);
  }
 }
 return {sync,step,tap,demo,crocSplash,targets,focus,hint:kind=>view.nodes.get(kind),
  inspect:()=>({mode,weather,night,kind:lastKind,active:job?.kind??null,contacts:contactCount,landing})};
}
