import {clamp,ease} from './state.js';

// 只回应小游戏真正完成的一拍。睡觉、闲逛、空按和青蛙自己的三连呱都不再添提示。
export function playJoyCue(event){
 if(event.routine||event.reason==='routine')return null;
 switch(event.type){
  case 'hippo-brush-sweep':
   if(event.sweeps>0&&event.sweeps%5===0)return 'hearts';
   break;
  case 'cat-toy-touch':
   if(event.played&&event.plays>0&&event.plays%3===0)return 'notes';
   break;
  case 'cat-call':if(event.reason==='found')return 'heart';break;
  case 'lion-returns-pod':if(event.trick)return 'stars';break;
  case 'monkey-call':if(event.reason==='slide-land')return 'stars';break;
  case 'fishing-finished':if(event.caught)return 'heart';break;
  case 'seesaw-cheer':
  case 'panda-taste':
  case 'dog-sniff':
  case 'shared-fruit-mouth':
  case 'peacock-fed':
  case 'ground-monkey-fed':
  case 'squirrel-taste':
  case 'berry-pick':
  case 'carrot-eat':
  case 'ranch-hay-eaten':
  case 'ranch-grain-eaten':return 'heart';
 }
 return null;
}

// 软边和高光由矢量图本身画出，离线、静音时都能看清，也不依赖电脑上的表情字体。
const heart='M0 12C-3 10-13 4-13-4C-13-12-5-15 0-8C5-15 13-12 13-4C13 4 3 10 0 12Z';
const note='M-4-9Q-4-12-1-12Q1-12 4-10L10-7Q12-6 11-3Q10 0 7-1L1-4V5C1 13-12 15-12 8C-12 4-8 2-4 2Z';
const star='M-2-12Q0-15 2-12L5-6L11-5Q15-4 12-1L8 3L9 10Q9 13 6 11L0 8L-6 11Q-9 13-9 10L-8 3L-12-1Q-15-4-11-5L-5-6Z';
const shine='M-9-4Q-9-7-6-8';
const sprites={
 hearts:[heart,shine,['#ff617c','#ff926a','#ee587b','#ff8194']],
 heart:[heart,shine,['#ff5a79']],
 notes:[note,'M-9 8Q-9 6-7 6',['#ef6795','#449bbb','#ee9350']],
 stars:[star,'M-8-2L-4-3',['#ffc043','#ff9162','#ffd652']]
};

// 爱心从河马周围升起，前排向两旁让开，始终露出牙刷和眼睛。
function pose(kind,i,t,p,reduced){
 const rise=reduced?0:ease(t);
 const pop=reduced?1:.56+.44*ease(t/.17)+.1*Math.sin(Math.PI*clamp(t/.26));
 if(kind==='hearts'){
  const angle=(i+.5)*Math.PI/4,c=Math.cos(angle),s=Math.sin(angle);
  const front=Math.max(0,s)*ease((rise-.08)/.56);
  const x=(p.rx??100)*(c*(1+.11*rise)+Math.sign(c)*front*.55);
  const y=(p.ry??72)*(s-.96*rise);
  return [x,y,pop*(i%2?.82:1),c*(11+9*rise)];
 }
 const side=kind==='heart'?0:[0,-1,1][i];
 const x=side*(26+10*rise)+(kind==='notes'?Math.sin(5*rise+i)*5:0);
 const y=-18-(side?0:15)-rise*(side?37:50);
 return [x,y,pop*(side?.76:1.05),side*16+(kind==='notes'?9:0)];
}

export function createPlayJoy(habitat){
 let active=null;
 const layer=document.createElement('div');
 layer.id='play-joy';
 layer.setAttribute('aria-hidden','true');
 layer.style.cssText='position:absolute;left:0;top:0;pointer-events:none';
 habitat.querySelector('#stage').after(layer);
 function clear(){
  if(!active)return;
  active=null;
  layer.replaceChildren();
 }
 function show(kind,anchor,scale=1){
  const [shape,highlight,colors]=sprites[kind];
  const count=kind==='hearts'?8:colors.length;
  const pieces=Array.from({length:count},(_,i)=>{
   const piece=document.createElement('div');
   piece.style.cssText='position:absolute;left:-18px;top:-18px;width:36px;height:36px;opacity:0;filter:drop-shadow(0 2px 2px #61393644)';
   piece.innerHTML='<svg width="36" height="36" viewBox="-17 -17 34 34">'+
    '<path d="'+shape+'" fill="'+colors[i%colors.length]+'" stroke="#fff7df" stroke-width="2.4" stroke-linejoin="round"/>'+
    '<path d="'+highlight+'" fill="none" stroke="#fff9e9" stroke-opacity=".82" stroke-width="2" stroke-linecap="round"/></svg>';
   return piece;
  });
  layer.replaceChildren(...pieces);
  active={kind,anchor,scale,pieces,age:0,point:null};
 }
 function tick(dt,reduced=false){
  if(!active)return;
  const {kind,anchor,pieces,scale}=active;
  active.age+=dt;
  const p=anchor(),age=active.age;
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return clear();
  active.point=p;
  const ring=kind==='hearts',duration=ring?1.65:1.26;
  const delay=reduced?0:ring?.034:.115;
  if(age>=duration+delay*(ring?3:pieces.length-1))return clear();
  layer.style.transform='translate('+p.x+'px,'+p.y+'px)';
  pieces.forEach((piece,i)=>{
   // 环绕从两边对称地亮起。减少动态效果时同时淡入，保留形状而不飘动。
   const t=clamp((age-delay*(ring?[1,3,3,1,0,2,2,0][i]:i))/duration);
   const [x,y,size,tilt]=pose(kind,i,t,p,reduced);
   piece.style.opacity=String(ease(t/.10)*(1-ease((t-.69)/.31)));
   const distance=ring?1:scale;
   piece.style.transform='translate('+x*distance+'px,'+y*distance+'px) rotate('+tilt+'deg) scale('+size*scale+')';
  });
 }
 function inspect(){
  if(!active)return null;
  return {kind:active.kind,age:active.age,count:active.pieces.length,x:active.point?.x,y:active.point?.y};
 }
 return {show,tick,clear,inspect};
}
