import * as T from 'three';
import {breezeGift} from './friend-breeze.js';
import {makeTour} from './friend-tour.js';
import {makeSub} from './friend-sub.js';
import {places,original,floorAt} from './friend-spots.js';
import {spot} from './friend-frame.js';
import {makeFriend} from './friend-poses.js';
import {makeAtlasFriend} from './friend-atlas.js';
import {makeFriendWind} from './friend-wind.js';
import {featherFlight,shoeShadow} from './friend-magic.js';
import {makeNightStar} from './friend-night.js';
import {createCircle} from './friend-circle.js';
import {friendKeys} from './friend-keys.js';
import {makeThanks} from './friend-thanks.js';

const {clamp,lerp,smoothstep}=T.MathUtils;
const flower='clay-friend';
const localMode=m=>Object.hasOwn(places,m);
export function createCompanionGame({scene,camera,groundHeight,orchard,family,asia,peacock,point,env,feedback,
  playKeys,openView,switchDayNight,rest,wake,effect,world,cat:kitten,sloth,audio,bindButton}){
 const root=new T.Group(),styles={knit:makeFriend('knit'),berry:makeFriend('berry'),sky:makeFriend('sky')};
 const costumes=Object.fromEntries(Object.entries(places).map(([m,p])=>[m,styles[p[4]]]));
 const shade=shoeShadow(root,(x,z)=>floorAt(env().mode,x,z)),star=makeNightStar(scene),gift=breezeGift(scene),sub=makeSub();
 scene.add(root);root.visible=false;
 for(const f of Object.values(styles))root.add(f.root);
 const guide=makeAtlasFriend({actor:costumes.orchard,style:places.orchard[4],pins:world.pins,env,openView,audio});
 root.add(sub.root);sub.root.visible=false;
 const wind=makeFriendWind(scene,groundHeight),flight=featherFlight(scene,peacock.fanEyes);
 const plane=new T.Plane(new T.Vector3(0,1,0),-.38),ray=new T.Raycaster(),hit=new T.Vector3();
 const cat=orchard.cat,bird=asia.peacock,bush=orchard.catHide;
 document.getElementById('enter-orchard').after(document.getElementById('enter-asia'));
 const marks=[...document.querySelectorAll('#places [id^="enter-"]')];
 let stage='idle',since=0,action='idle',acted=0,pending=null,shown='',holdColor=-1,lastColor=-1,eye=7,
  cover=0,sleep=0,look=0,fan=0,shine=0,peek=0,joy=0,flash=-100,previous='',touched=-100,
  hoverEye=-1,hoverGroup=-1,bite=false,rabbit=-1,rattle=false,found=0;
 const active=()=>stage!=='idle',local=()=>localMode(env().mode);
 const thanks=makeThanks(scene,camera);
 let watch=0,waveStep=0,show=0;
 const circle=createCircle({scene,camera,world,family,groundHeight,orchard,asia,peacock,cat:kitten,sloth,rainforest:world.rainforest,env,playKeys,active,begin:playMusic,effect,point,audio,bindButton});
 const key=friendKeys({env,guide,invited:circle.asked,repeatMusic:playMusic,isLocal:local,playing:active,wake,start,next,leave:reset,switchDayNight,openView,playKeys});
 const now=()=>env().time;
 // 角色真正在场、礼物抵达以后才回应。动物移动时，表情跟着它走。
 function celebrate(kind,target,height=.3,scale=.84){
  const place=env().mode;
  feedback.show(kind,()=>{
   const e=env();
   if(e.mode!==place||e.travel||e.nightGoal||!active())return null;
   const a=target();
   return a?point(a.x,a.y+height,a.z):null;
  },scale);
 }
 const tour=makeTour({world,scene,camera,env,perform,change,effect,playKeys,active,celebrate,
  current:()=>stage,success:()=>found++,abort:()=>reset(true)});
 function change(s){
  stage=s;since=now();
  marks.forEach(m=>m.classList.toggle('in-play',active()&&m.id==='enter-'+env().mode));
 }
 function perform(kind,offset=0){action=kind;acted=now()-offset;}
 function blur(){pending=null;key.cancel();guide.stop();clearHover();}
 function reset(soft=false){
  blur();
  circle.close();tour.leave(soft);
  if(active()&&env().mode==='orchard')orchard.leaveCatHide();
  if(bird.friendPlay&&asia.fanOpen)asia.tapPeacock();
  cat.friendSpot=null;bird.friendPlay=false;
  change('idle');perform('idle');holdColor=-1;
  rabbit=-1;bite=false;flash=-100;star.clear();
  flight.clear();wind.clear();gift.clear();
 }
 function weather(){blur();if(!active())circle.defer();wind.clear();gift.clear();tour.weather();}
 function clearHover(){hoverEye=hoverGroup=-1;}
 // 小鼓、Enter、收到礼物时长按空格都可以邀请同一位朋友。普通短按一直负责切换昼夜。
 function playMusic(){
  const e=env();
  if(tour.rides.returning)return;
  if(!circle.here()||e.travel||e.nightGoal||document.hidden||active()&&!circle.playing||!active()&&playKeys.active(e.mode))return;
  wake();key.cancel();
  if(circle.playing){circle.pat();return;}
  pending=null;perform('idle');flash=-100;rabbit=-1;bite=false;
  gift.clear();flight.clear();playKeys.reset();change('music');circle.open();
 }
 window.addEventListener('keydown',event=>{
  const e=env();
  if(event.key!=='Enter'||event.defaultPrevented||event.repeat||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||
    !circle.here()||e.travel||e.holding||e.nightGoal||active()&&!circle.playing||!active()&&playKeys.active(e.mode)||
    event.target?.closest?.('input,textarea,select,[contenteditable],#weather-choices,#weather-shelf'))return;
  event.preventDefault();playMusic();
 });
 function start(choice){
  if(!local()||env().travel||env().nightGoal||active())return;
  circle.defer();pending=null;rabbit=-1;flash=now();perform('idle');
  if(!original(env().mode)){tour.start(choice);return;}
  if(env().mode==='orchard'){
   if(orchard.toy.phase==='carry'){orchard.putToyDown();}
   change('approach');
   if(bush.phase==='idle')orchard.tapCatHide();
   if(bush.phase==='hidden')change('hidden');
  }else{
   bird.friendPlay=true;
   change('opening');
   if(!asia.fanOpen)asia.tapPeacock();
  }
 }
 // 一次只记一个节拍。猫走到位、尾羽抖开或颜色落到袖口后才继续。
 function next(index=-1){
  if(circle.playing){circle.pat();return;}
  if(!active()){start();return;}
  flash=now();
  if(!advance(index))pending={index};else pending=null;
 }
 function advance(index){
  if(!original(env().mode))return tour.advance();
  const age=now()-since;
  if(stage==='hidden'&&age>.64&&bush.phase==='hidden'){
   orchard.tapCatHide();change('revealing');return true;
  }
  if(stage==='your-turn'&&bush.phase==='idle'){
   change('search');cat.friendSpot={x:costumes.orchard.root.position.x,z:costumes.orchard.root.position.z};
   return true;
  }
  if(stage==='search'&&age>1.02){
   change('boo');orchard.tapCat();perform('cheer');found++;
   celebrate('heart',()=>cat,.95);return true;
  }
  if(stage==='again'){
   change('approach');orchard.tapCatHide();return true;
  }
  if(stage==='spread'&&bird.fan>=.93){
   const color=index<0?(lastColor+1)%3:zone(index);
   eye=index<0?eyeOf(color):index;
   rattle=false;asia.tapPeacockFan();
   if(!rattle)return false;
   lastColor=holdColor=color;
   change('borrowing');return true;
  }
  if(stage==='wear'&&age>.52){
   change('returning');return true;
  }
  return false;
 }
 function notice(source,event){
  const e=env();
  if(source!==e.mode||circle.playing)return;
  if(!localMode(e.mode)||e.nightGoal||e.travel&&!active())return;
  if(!original(e.mode)){tour.notice(event);return;}
  if(e.mode==='asia'){
   if(event.type==='peacock-rattle')rattle=true;
   return;
  }
  if(event.type==='cat-hide-ready'&&stage==='approach')change('hidden');
  if(event.type==='cat-call'&&event.reason==='found'&&stage==='revealing'){
   change('found');perform('paws');found++;
  }
  if(!active()&&event.type==='rabbit-hop'&&!event.routine&&family.carrot.phase==='ready'){
   if(event.phase==='start')rabbit=event.index;
   if(event.phase==='land'&&event.index===rabbit){perform('cheer');rabbit=-1;}
  }
  if(!active()&&event.type==='carrot-eat')bite=true;
 }
 function tap(intent){
  const e=env(),{kind,index}=intent;
  if(!localMode(e.mode)||e.travel)return false;
  key.cancel();
  if(e.nightGoal){
   if(kind===flower){rest();flash=now();return true;}
   return false;
  }
  if(kind==='friend-music'){playMusic();return true;}
  if(circle.playing){
   if([flower,'cat','peacock','peacock-fan','sloth','sloth-bough'].includes(kind)){circle.pat();return true;}
   reset();
  }
  if(kind===flower){next();return true;}
  if(!active())circle.defer();
  if(!original(e.mode)){
   // 从实物直接进入也要演完吹气或起脚。不能跳过角色，先让青蛙跳或让果荚滚走。
   if((e.mode==='pond'&&kind==='frog-bubble')||(e.mode==='savanna'&&kind==='lion-seed-pod')){
    if(active())next();else start();
    return true;
   }
   if(e.mode==='ice'&&kind==='ice-fish'&&world.ice.canFish(index)){
    // 从鱼本身发起也有完整的捞鱼、送雪花过程。正在捞时不替换目标。
    if(stage==='fishing')return true;
    if(active())reset(true);
    start({fish:index});return true;
   }
   if(e.mode==='rainforest'&&(kind==='monkey-slide'||kind==='sloth-bough')){
    if(active()&&tour.partner(intent))next();
    else if(!tour.rides.active){
     if(active())reset();
     start(kind==='sloth-bough'?'branch':undefined);
    }
    return true;
   }
   if(active()){
    if(tour.partner(intent)){next();return true;}
    reset(tour.yieldToy(intent));
   }
   return false;
  }
  if(e.mode==='orchard'){
   if(kind==='cat-hide-bush'||(kind==='cat'&&active())){
    next();return true;
   }
   if(kind==='cat-toy'&&active())reset();
   if(!active()){
    if(kind==='rabbit-carrot')rabbit=-1;
    if(kind==='cat'){perform('paws');flash=now();}
   }
  }else{
   if(kind==='peacock'){next();return true;}
   if(kind==='peacock-fan'){
    if(stage==='borrowing'&&now()-touched<.72)return true;
    if(!active())start();next(index);return true;
   }
   if(kind==='peacock-seeds'&&active())reset();
  }
  return false;
 }
 function featherX(i){
  peacock.fanEyes[i].getWorldPosition(hit);
  return point(hit.x,hit.y,hit.z).x;
 }
 function zone(i){
  const a=featherX(0),b=featherX(peacock.fanEyes.length-1);
  return clamp(Math.floor((featherX(i)-Math.min(a,b))/Math.max(1,Math.abs(a-b))*3),0,2);
 }
 function eyeOf(color){
  const n=peacock.fanEyes.length-1;
  const i=Math.round([.19,.5,.81][color]*n);
  return featherX(0)<featherX(n)?i:n-i;
 }
 function hover(x,y,intent){
  if(!local()||env().travel)return;
  if(!intent)sweep(x,y,false);
  if(intent?.kind==='peacock-fan'&&bird.fan>=.93){
   const group=zone(intent.index);
   if(group!==hoverGroup&&stage==='spread'&&now()-touched>.37){
    touched=now();hoverEye=intent.index;
    next(hoverEye);
   }
   hoverGroup=group;
  }else clearHover();
 }
 function sweep(x,y,tap){
  const e=env();
  if(!original(e.mode)||e.travel||y<=e.playTop)return;
  ray.setFromCamera({x:x/e.width*2-1,y:1-(y-e.playTop)/e.playHeight*2},camera);
  if(!ray.ray.intersectPlane(plane,hit))return;
  const {x:wx,z}=hit;
  if(e.mode==='orchard'?(z<4.6||z>12.25||wx< -1.6||wx>9.6):(z< -1.5||z>5.85||wx<15.2||wx>27.5))return;
  wind.sweep(wx,z,tap);
  if(!active()&&!e.nightGoal&&e.weather==='clear')gift.brush(wx,z,tap,e.time);
  if(tap&&!active()&&!e.nightGoal)flash=now();
 }
 function tickStory(e){
  if(circle.playing)return;
  if(!original(e.mode)){
   tour.tick(e);
   if(pending&&advance(pending.index))pending=null;
   return;
  }
  const age=e.time-since;
  if(active()&&e.mode==='orchard'&&orchard.toy.phase==='carry'){reset();return;}
  if(stage==='approach'){
   if(bush.phase==='idle')orchard.tapCatHide();
   if(bush.phase==='hidden')change('hidden');
  }else if(stage==='found'&&bush.phase==='idle'){
   change('your-turn');perform('ears');
  }else if(stage==='boo'&&age>1.42){
   cat.friendSpot=null;change('again');
  }else if(stage==='opening'){
   if(!asia.fanOpen)asia.tapPeacock();
   if(asia.fanOpen&&bird.fan>=.93)change('spread');
  }else if(stage==='borrowing'&&age>=.91){
   change('wear');effect('rustle');
  }else if(stage==='returning'&&age>=.91){
   asia.tapPeacockFan();holdColor=-1;change('spread');found++;
   celebrate('stars',()=>bird,1.48);
  }
  if(family.carrot.phase!=='ready')rabbit=-1;
  if(bite&&family.carrot.phase==='eat'&&family.carrot.bite>.007){
   if(!active())perform('clap');
   bite=false;
  }
  if(pending&&advance(pending.index))pending=null;
 }
 function place(e,f,dt){
  const orch=e.mode==='orchard';
  const {x,y,z,scale,yaw}=spot(e.mode,e.width/e.playHeight);
  if(cat.friendSpot&&orch){cat.friendSpot.x=x;cat.friendSpot.z=z;}
  const diving=e.mode==='ocean',bob=diving&&!e.quiet?.065*Math.sin(e.time*1.58):0;
  f.root.position.set(x,y+(e.mode==='rainforest'?.031:.008)+bob,z);
  // 草原待机时看向孩子，先侧身再踢，触球阶段维持精确的朝向。
  const kickAge=e.time-acted;
  const turn=action==='kick'?smoothstep(kickAge,0,.37)*(1-smoothstep(kickAge,1,1.48)):0;
  f.root.rotation.y=e.mode==='savanna'?lerp(.72,yaw,turn):yaw;
  // 随孔雀的实际站位转身看开屏，接到彩羽再转回来展示。
  waveStep=0;
  if(e.mode==='asia'){
   const admire=!e.nightGoal&&stage!=='wear'&&stage!=='borrowing'&&
    (stage==='opening'||stage==='spread'||stage==='returning'||bird.fan>.67);
   watch=clamp(watch+(admire?1:-1)*dt/.74,0,1);
   const bearing=Math.atan2(bird.x-x,bird.z-z);
   const diff=Math.atan2(Math.sin(bearing-yaw),Math.cos(bearing-yaw));
   f.root.rotation.y+=smoothstep(watch,0,1)*(diff+.27);
   waveStep=e.quiet?0:Math.sin(watch*Math.PI*2);
  }
  f.root.scale.setScalar(scale);
  shade(x,z,scale,diving?1:f.root.children[0].position.y);
  sub.root.visible=diving;
  if(diving){
   sub.root.position.copy(f.root.position);sub.root.rotation.copy(f.root.rotation);sub.root.scale.copy(f.root.scale);
   sub.tick(e.time,active(),e.quiet);
  }
 }
 function screen(height=1.42,x=0){
  const actor=costumes[env().mode];if(!actor)return null;
  hit.set(x,height,0);actor.root.localToWorld(hit);
  return point(hit.x,hit.y,hit.z);
 }
 function pillow(){
  const f=costumes[env().mode]||costumes.orchard;
  return {x:f.root.position.x,y:f.root.position.y+f.root.scale.x*2.65-.51,z:f.root.position.z};
 }
 function tick(dt){
  guide.tick(dt,key.holding);
  const e=env();
  if(e.mode==='overview'&&!e.travel)key.tick(guide.clock());
  wind.tick({...e,dt});
  root.visible=localMode(e.mode)&&!e.travel;
  if(!root.visible){circle.hide();tour.hide();star.clear();flight.clear();gift.clear();thanks.hide();if(!e.travel||previous!==e.mode)previous='';return;}
  const f=costumes[e.mode],orch=e.mode==='orchard';
  if(previous!==e.mode){
   for(const c of Object.values(styles))c.root.visible=c===f;
   previous=e.mode;shown=e.mode;
   sleep=e.nightGoal;cover=fan=look=shine=peek=joy=watch=show=0;
   if(!e.nightGoal)flash=e.time;
  }
  place(e,f,dt);
  key.tick(screen(2.9));
  if(!e.nightGoal){
   if(!active()&&orch&&['approach','hidden'].includes(bush.phase))start();
   tickStory(e);
  }
  const song=circle.update(e,f,dt,!tour.rides.returning&&action==='idle'&&!bite&&rabbit<0&&gift.phase!=='perch',key.holding);
  const t=e.time-since,age=e.time-acted;
  const extended=!original(e.mode);
  const holding=extended&&tour.holding;
  if(age>1.54&&!holding)action='idle';
  const damp=(from,to,speed)=>lerp(from,Number(to),1-Math.exp(-dt*speed));
  const hiding=stage==='hidden'||stage==='revealing'||stage==='search'||stage==='found'&&pending&&t>1.32;
  const drape=stage==='borrowing'||stage==='wear'||stage==='returning';
  sleep=damp(sleep,song.delay?0:e.nightGoal,song.delay?5:circle.here()&&e.nightGoal?5.4:3.7);
  cover=damp(cover,hiding,hiding?9:11);
  peek=damp(peek,stage==='search'?smoothstep(Math.sin(t*2.2-1.8),.18,.76):stage==='hidden'?cat.hidePeek:0,9);
  fan=damp(fan,stage==='wear'&&!e.quiet?.91+.09*Math.cos(t*4.25):drape||stage==='spread'&&t<1.1,7);
  shine=damp(shine,stage==='wear'||stage==='borrowing'&&t>.74||stage==='returning'&&t<.14,15);
  joy=damp(joy,!!song.smile||extended&&tour.happy||stage==='wear'&&t<2||stage==='found'&&t<1.3||stage==='boo'||action==='paws',9);
  const gazing=song.focus||active()&&!['again','your-turn','wear','found','boo'].includes(stage)||rabbit>=0||bite;
  // 收到礼物时先看对方，再转向屏幕，把东西捧给孩子看。等多久都不会替她送走。
  const side=Math.sign(f.root.rotation.y);
  const target=e.mode==='savanna'?(gazing?-.22:-.68):gazing?(extended?side*.50:orch?.93:-.9):0;
  const share=stage==='waiting-hands'?smoothstep(t,.08,.86):0;
  show=stage==='waiting-hands'?smoothstep(t,0,.78):Math.max(0,show-dt*2.9);
  look=damp(look,lerp(target,-.90*side,share),5);
  const greeting=Math.max(0,Math.sin(Math.PI*clamp((e.time-flash)/1.06,0,1)));
  f.pose({...song,time:e.time,action:holding?'give':action,age:holding?Math.min(.76,age):tour.poseAge(action,age),look,joy,sleep,cover,peek,fan,color:holdColor,shine,step:waveStep,show,
    wave:(!active()||stage==='approach'||stage==='opening')&&action==='idle'?greeting:0});
  tour.rides.pose(e,f,dt,shade);
  // 连按时轻轻点头，提示已经接到，原来的动作仍从容做完。
  const shake=original(e.mode)?gift.tick(f,e,camera,active()):0;
  if(extended)tour.render(e,f);
  circle.render(e,f,dt);
  thanks.tick(f,e,stage==='wear'?t:tour.giftAge);
  if(!e.quiet&&cover<.08&&sleep<.05){
   f.head.rotation.z+=shake*.13;
   if(pending)f.head.rotation.x+=.092*Math.sin(Math.PI*clamp((e.time-flash)/.41,0,1));
  }
  star.tick(f,camera,sleep,e.time,e.shade,greeting);
  flight.update(f,eye,holdColor,stage==='returning',stage==='borrowing'||stage==='returning'?t/.91:-1,camera,e.quiet);
 }
 function targets(add){
  if(!root.visible||!local()||env().mode==='orchard'&&orchard.toy.phase==='carry')return;
  circle.target(add);
  add(flower,screen(),.56,.90,29,42);
  if(tour.holding){
   const held=tour.inspect().prop;
   if(held)add(flower,point(...held.xyz),.33,.33,23,23,undefined,false);
  }
  if(env().mode==='ocean')add(flower,screen(.57),.96,.55,39,24,undefined,false);
  add(flower,screen(2.05),.53,.55,27,28,undefined,false);
  if(fan>.25)for(const side of [-1,1])add(flower,screen(.97,side),.49,.54,25,27,undefined,false);
 }
 function cue(idle,available,hover){
  if(!local()||env().nightGoal)return null;
  const beat=(idle-3)%7;
  const favored=!original(env().mode)?tour.hint(idle):stage==='spread'?'peacock-fan':stage==='hidden'?'cat-hide-bush':active()?flower:
   env().mode==='asia'&&idle<10?'peacock':null;
  const target=available.find(v=>v.kind===(hover?.kind??favored));
  if(!target||beat>=1.65)return null;
  return {target,strength:.57*Math.sin(Math.PI*beat/1.65)**2};
 }
 function inspect(){
  const atlas=guide.inspect();
  return {visible:root.visible||!!atlas,atlas,stage,music:circle.inspect(),trip:tour.inspect(),gift:gift.phase,active:active(),queued:!!pending,action,cover,sleep,shine,fan,joy,peek,
   color:holdColor,eye,found,watch,show,thanks:thanks.visible,yaw:root.visible?costumes[shown].root.rotation.y:null,
   mouth:root.visible&&action==='bubble'?costumes[shown].mouth.getWorldPosition(hit).toArray():null,
   screen:root.visible?screen():atlas?.screen??null,position:root.visible?costumes[shown].root.position.toArray():null};
 }
 return {guide,root:Object.values(styles).map(f=>f.root),releaseToBoard(){if(active())reset(true);},reset,weather,blur,down:key.down,tick,targets,tap,notice,inspect,pillow,hover,clearHover,sweep,cue,
   get tripBoard(){return tour.rides.active&&env().mode==='bamboo';},
   get active(){return active();},get local(){return local();}};
}
