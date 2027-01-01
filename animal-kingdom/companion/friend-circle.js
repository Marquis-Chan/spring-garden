import * as T from 'three';
import {makeBeats} from './friend-beats.js';
import {makeDrum,makeNotes} from './friend-music.js';
import {makeDuet} from './friend-duet.js';
import {makeKitty,yarnTarget} from './friend-kitty.js';

const {smoothstep:S}=T.MathUtils;
const supported=m=>['orchard','asia','rainforest'].includes(m);
const lanternsOnly=m=>m==='pond'||m==='ranch';
const upper=(t,a,b,c,d)=>S(t,a,b)*(1-S(t,c,d));
const inviteLength=7;
const beatTones={orchard:'tapPaw',asia:'tapTail',rainforest:'tapLeaf'};

// 动物只在空闲时发起邀请。交互权由孩子决定，邀请本身永远不接管轻按空格。
export function createCircle(deps){
 const {scene,camera,orchard,asia,peacock,rainforest,sloth,env,playKeys,active,
  begin,groundHeight,effect,point,audio,bindButton}=deps;
 const kitty=makeKitty(deps),duet=makeDuet(deps),beats=makeBeats(),notes=makeNotes(scene,camera);
 const drum=makeDrum(begin,bindButton);
 const anchor=new T.Vector3(),tmp=new T.Vector3(),up=new T.Vector3(),side=new T.Vector3();
 let at='',phase='idle',started=0,since=0,session=0,night=-1,later=0;
 let playing=false,ownsFan=false,patAt=-9,response={},prop=null;
 let dayAge=100,nightAge=100,ready=false,wait=0;
 const here=()=>supported(env().mode);
 function set(name,time){if(phase!==name){phase=name;since=time;}}
 function close(){
  if(ownsFan){
   if(asia.fanOpen)asia.tapPeacock();
   asia.peacock.friendPlay=false;ownsFan=false;
  }
  prop=null;response={};wait=0;patAt=-9;ready=false;playing=false;
  beats.reset();notes.clear();kitty.clear();duet.clear();
  const e=env();set('idle',e.time);later=e.time+6;
  drum.setAttribute('aria-pressed','false');drum.classList.remove('offered');
 }
 function hide(){
  if(at){close();at='';}
  duet.resetNight();
  drum.hidden=true;
 }
 function available(mode){
  if(mode==='orchard')return orchard.catHide.phase==='idle'&&orchard.toy.phase==='rest'&&orchard.cat.sleep<.12;
  if(mode==='asia')return !asia.peacock.site&&!asia.peacock.flight&&asia.peacock.sleep<.1&&asia.freeToSing;
  return rainforest.weatherArmFree&&rainforest.sloth.sleep<.1;
 }
 function inPlace(mode){
  if(!available(mode))return false;
  if(mode==='asia'){
   if(!asia.fanOpen){
    asia.tapPeacock();
    if(!asia.fanOpen)return false;
    ownsFan=true;
   }
   if(ownsFan)asia.peacock.friendPlay=true;
   return asia.peacock.fan>.86;
  }
  return true;
 }
 function asked(){
  return phase==='invite'&&!!prop&&env().time-since>1.72&&env().time-since<inviteLength-.54;
 }
 function defer(){
  if(phase==='invite')close();
  later=env().time+5.5;
 }
 function open(){
  const e=env();
  if(phase!=='invite'){close();session=e.time;}
  playing=true;set('listen',e.time);
  drum.setAttribute('aria-pressed','true');
  pat();
 }
 function pat(){
  const t=env().time;
  set('listen',t);beats.tap(t);patAt=t;
 }
 function locate(e,f){
  const p=f.root.position;
  if(e.mode==='orchard')yarnTarget(anchor,f);
  else anchor.set(-.76,.66,.45).applyQuaternion(camera.quaternion).add(p);
 }
 function update(e,f,dt,canAsk,holding){
  if(!supported(e.mode)){
   if(lanternsOnly(e.mode)){
    if(at!==e.mode){hide();at=e.mode;}
   }else hide();
   return {};
  }
  const t=e.time;
  if(at!==e.mode){
   close();at=e.mode;night=e.nightGoal;started=t-30;later=t+4.2;
  }
  if(night!==e.nightGoal){
   night=e.nightGoal;started=t;later=t+6.15;
   if(night)set('night',t);else if(!active())set('morning',t);
  }
  dayAge=night?100:t-started;nightAge=night?t-started:100;
  if(night&&phase!=='night')set('night',t);
  if(phase==='morning'&&(active()||dayAge>=3.5))set('idle',t);
  const legacy=playKeys.active(e.mode)&&!playing;
  drum.hidden=night||legacy||active()&&!playing;
  if(phase==='invite'&&(active()||legacy||!available(e.mode))){
   close();later=t+11;
  }
  if(!playing&&phase==='idle'&&!night&&!active()&&!legacy&&canAsk&&!holding&&!e.holding&&
    !document.hidden&&t>=later&&available(e.mode)&&
    (e.mode!=='orchard'||orchard.cat.z<7.16)&&
    (e.mode!=='asia'||!asia.fanOpen)){
   set('invite',t);session=t;
  }
  if(phase==='invite'&&t-since>=inviteLength&&!holding){close();later=t+22;}
  const together=phase==='invite'||playing;
  ready=together&&inPlace(e.mode);
  if(playing){
   response=beats.step(t,e.mode,ready);
   set(response.phase,t);
  }
  drum.classList.toggle('offered',asked());
  locate(e,f);
  const target=playing?(response.phase==='answer'?1:.56):phase==='invite'?upper(t-since,1.21,1.79,2.88,3.49)*.64:0;
  wait+=(target-wait)*(1-Math.exp(-dt*10));
  const rest=!active()&&!legacy;
  return {
   goodnight:night&&nightAge<.84?upper(nightAge,0,.33,.47,.82):0,
   goodmorning:rest&&phase==='morning'?upper(dayAge,.48,.97,1.31,1.86):0,
   wait,pat:response.pat||0,focus:together,
   delay:night&&nightAge<.67,smile:playing&&(t-patAt<.63||response.phase==='answer'&&response.elapsedSinceLastBeat>.34)||phase==='morning'&&rest&&dayAge<2
  };
 }
 function render(e,actor,dt){
  if(!at)return;
  if(lanternsOnly(e.mode)){
   // 池塘和牧场也有晚安萤火，不启用拍手，不接管空格或喂食。
   duet.tick({...e,actor,dt,phase:e.nightGoal?'night':active()?'idle':'morning'});
   return;
  }
  if(!here())return;
  const {mode,time}=e;
  const ctx={...e,pulse:0,burst:false,count:0,...response,actor,phase,dt,anchor,age:time-since,sessionAge:time-session,
   nightAge,dayAge,inviteLength,voice:audio.voiceLevel('cat')};
  // 正在吃饭、午睡或飞行时，小伙伴仍旧拍手，动物等动作完成再回拍。
  if(playing&&!available(mode))ctx.phase='idle';
  if(mode==='orchard')kitty.tick(ctx);
  duet.tick(ctx);
  const state=mode==='orchard'?kitty.inspect():duet.inspect();
  prop=mode==='orchard'?state.ball:state.prop;
  if(response.handHit){
   effect('tapHands');
   actor.hands[0].getWorldPosition(tmp);actor.hands[1].getWorldPosition(up);
   side.set(mode==='orchard'?.58:-.58,.10,0).applyQuaternion(camera.quaternion);
   notes.pop(tmp.lerp(up,.5).add(side),time,false);
  }
  if(response.struck){
   effect(beatTones[mode]);
   if(mode==='orchard'){
    const c=orchard.cat;
    tmp.set(c.x,c.y+1.11,c.z);
   }else if(mode==='asia'){
    peacock.bill.getWorldPosition(tmp);
    tmp.add(side.set(.46,.02,0).applyQuaternion(camera.quaternion));
   }else{
    sloth.face.getWorldPosition(tmp);
    tmp.add(side.set(.44,-.22,0).applyQuaternion(camera.quaternion));
   }
   notes.pop(tmp,time,true);
  }
  notes.tick(time,e.quiet);
 }
 function inspect(){
  return {phase,age:env().time-since,playing,invited:asked(),ready,
   ...response,prop:prop?point(...prop):null,fireflies:duet.inspect().fireflies,
   animal:at==='orchard'?kitty.inspect():duet.inspect()};
 }
 function target(add){
  if(prop&&(playing||phase==='invite'))add('friend-music',point(...prop),.34,.34,23,23,0,false);
 }
 return {open,pat,close,update,render,hide,asked,here,defer,inspect,target,
  get playing(){return playing;}};
}
