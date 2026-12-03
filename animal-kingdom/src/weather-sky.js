import {snowStyle,weatherReleaseInside} from './weather-climate.js';

export function bindWeatherSky(root,{select,onWindow,dayNight,allowInput}){
 const group=root.querySelector('#weather-choices'),shelf=root.querySelector('#weather-shelf'),light=root.querySelector('#surface-light');
 const buttons=[...group.querySelectorAll('button')];
 let kind='clear',drag=null,prompted=false,idle=0,lastWindow='',lastNight;
 function end(){
  if(!drag)return;
  const {button,id}=drag;drag=null;button.classList.remove('pressed');
  if(button.hasPointerCapture(id))button.releasePointerCapture(id);
 }
 function inside(ev,button){
  const other=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('button');
  return weatherReleaseInside(button.getBoundingClientRect(),ev.clientX,ev.clientY,!!other&&other!==button);
 }
 for(const button of buttons){
  button.addEventListener('pointerdown',ev=>{
   if(drag||ev.button!==0||!allowInput())return;
   drag={button,id:ev.pointerId,ok:true};button.classList.add('pressed');
   button.setPointerCapture(ev.pointerId);prompted=true;group.classList.remove('invite');
  });
  button.addEventListener('pointermove',ev=>{
   if(drag?.id===ev.pointerId&&!inside(ev,button))drag.ok=false;
  });
  button.addEventListener('pointerup',ev=>{
   if(drag?.id!==ev.pointerId)return;
   const accept=drag.ok&&inside(ev,button);end();
   if(accept){select(button.dataset.kind);button.blur();}
  });
  for(const event of ['pointercancel','lostpointercapture'])button.addEventListener(event,ev=>{if(drag?.id===ev.pointerId)end();});
  // 辅助技术和键盘触发 click，指针只在上面的松手处理一次。
  button.addEventListener('click',ev=>{if(ev.detail===0&&allowInput())select(button.dataset.kind);});
 }
 window.addEventListener('blur',end);
 for(const event of ['pointerdown','pointermove','keydown'])root.addEventListener(event,()=>{idle=0;},{passive:true});
 light.addEventListener('click',dayNight);
 shelf.addEventListener('click',()=>{
  shelf.classList.remove('breeze');void shelf.offsetWidth;shelf.classList.add('breeze');
  onWindow();
 });
 function update(scene,focus,night,weather,dt,reduced){
  if(kind!==weather){kind=weather;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));}
  const ocean=scene==='ocean',windowView=scene==='overview'?focus:scene;
  const windowMode=ocean?'surface':weather==='snow'&&snowStyle(windowView)==='window'?'snow':'';
  if(windowMode!==lastWindow){
   lastWindow=windowMode;shelf.hidden=!windowMode;light.hidden=!ocean;
   shelf.setAttribute('aria-label',ocean?'轻点海面':'轻拂窗台看雪');
   shelf.classList.remove('breeze');
  }
  if(lastNight!==night){lastNight=night;light.setAttribute('aria-label',night?'从水面切换到白天':'从水面切换到夜晚');}
  if(!prompted&&!reduced&&!document.hidden){
   idle+=dt;
   if(idle>=5){prompted=true;group.classList.add('invite');}
  }
 }
 return {update};
}
