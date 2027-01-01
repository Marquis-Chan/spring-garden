import {makeWalk} from './star-walk.js';
import {makeStarView} from './star-view.js';

const gateIcon=`<svg viewBox="0 0 56 56" aria-hidden="true">
 <g fill="#fff9e9" stroke="#ffe5b7" stroke-width=".9">
  <ellipse cx="19" cy="14" rx="5.7" ry="12.7" transform="rotate(-21 19 14)"/>
  <ellipse cx="37" cy="14" rx="5.7" ry="12.7" transform="rotate(21 37 14)"/>
 </g>
 <g fill="#ffad9b"><ellipse cx="19" cy="14" rx="2.7" ry="8.2" transform="rotate(-21 19 14)"/>
 <ellipse cx="37" cy="14" rx="2.7" ry="8.2" transform="rotate(21 37 14)"/></g>
 <path d="M28 14 35 26 49 28 39 38 41 51 28 45 15 51 17 38 7 28 21 26Z" stroke-width="4" stroke-linejoin="round" stroke="#ffd858" fill="#ffe575"/>
 <path d="M8 28 21 26 28 14 35 26 48 28" fill="none" stroke="#fff6be" stroke-width="2.8" stroke-linejoin="round"/>
 <g fill="#6c482d"><circle cx="22.5" cy="32.2" r="2.25"/><circle cx="33.5" cy="32.2" r="2.25"/></g>
 <path d="M25 36q3 4 6 0" fill="none" stroke="#854a35" stroke-width="1.85" stroke-linecap="round"/>
 <path fill="#fff" d="M48 10l1.6 5 4.4 1.5-4.4 1.2L48 23l-1.5-5.3-4.4-1.2 4.4-1.5Z"/>
 </svg>`;
const backIcon=`<svg viewBox="0 0 48 48" aria-hidden="true">
 <path d="M20 9 6 22l14 12v-8c12 0 16 5 20 13 3-17-5-22-20-22Z" fill="#539574" stroke="#347657" stroke-width="3" stroke-linejoin="round"/></svg>`;
const songs=[['C','D','E','G','A'],['G','E','D','C','E'],['E','G','D','A','G']];
export function createStarGame({renderer,audio,bindButton,canOpen,canEnter,prepare,quiet}){
 const habitat=document.getElementById('habitat'),root=document.getElementById('pond');
 let active=false,view=null,opening=false;
 const walk=makeWalk((i,n,bounce)=>{
  view.hit(i,n,walk.time);
  if(!i)audio.effect(n%6===0?'starBloom':'star'+songs[Math.floor(n/6)%3][(n-1)%6]);
  else if(!bounce||i===1)audio.effect('bunnyEcho');
 });
 function button(id,action,label,key,icon){
  const el=document.createElement('button');el.type='button';el.id=id;
  if(icon)el.className='shell';
  el.hidden=true;el.setAttribute('aria-label',label);el.setAttribute('aria-keyshortcuts',key);el.innerHTML=icon;
  bindButton(el,()=>{el.blur();action();});habitat.append(el);return el;
 }
 const gate=button('star-gate',enter,'和小兔、小猫、柯基跳星星','ArrowUp',gateIcon);
 const path=button('star-path',jump,'跳到下一颗星星','Space','');
 const back=button('star-back',leave,'回到动物王国','Escape ArrowDown',backIcon);
 path.innerHTML=gateIcon;
 function display(value){
  active=value;root.classList.toggle('star-walk',value);
  gate.hidden=value||!canOpen();path.hidden=back.hidden=!value;
 }
 function enter(){
  if(active||!canOpen()||!canEnter()||document.hidden)return;
  prepare();audio.clear();audio.wake();audio.weather(0);
  // 先把入口变成可以点的兔耳星，下一帧才构建第一块路面。期间按空格依旧有效。
  opening=!view;path.classList.toggle('arrive',opening);
  walk.reset();view?.reset();display(true);
 }
 function leave(){
  if(!active)return;
  audio.clear();walk.reset();display(false);
 }
 function jump(){if(active&&!document.hidden){audio.wake();walk.press();}}
 function interrupt(){if(active){walk.cancel();audio.clear();}}
 window.addEventListener('blur',interrupt);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();});
 // 在按键进入旧地图之前处理，避免一次按键同时开关昼夜和起跳。
 window.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||
   event.target?.closest?.('input,textarea,select,[contenteditable]'))return;
  const space=event.code==='Space'||event.key===' ';
  if(!active){
   if(event.key!=='ArrowUp'||event.shiftKey||!canOpen())return;
   event.preventDefault();event.stopImmediatePropagation();
   if(!event.repeat)enter();
   return;
  }
  if(!space&&!['Enter','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
  if(event.key==='Enter'&&event.target?.matches?.('#sound,#star-back,#star-path')){
   event.stopImmediatePropagation();return;
  }
  event.preventDefault();event.stopImmediatePropagation();
  if(event.repeat)return;
  if(event.key==='Escape'||event.key==='ArrowDown')leave();
  else if(space)jump();
 },true);
 window.addEventListener('keyup',event=>{
  if(active&&(event.code==='Space'||event.key===' ')){event.preventDefault();event.stopImmediatePropagation();}
 },true);
 function frame(dt,width,height){
  if(!active){
   const hide=!canOpen();
   if(gate.hidden!==hide)gate.hidden=hide;
   return false;
  }
  audio.weather(0);
  if(!document.hidden&&width>0&&height>0){
   if(opening){opening=false;return true;}
   const first=!view;
   view??=makeStarView();
   walk.tick(dt);view.tick(walk,width,height,quiet.matches);
   renderer.render(view.scene,view.camera);
   if(first)path.classList.remove('arrive');
  }
  return true;
 }
 return {frame,get active(){return active;},inspect:()=>({active,...walk.inspect()})};
}
