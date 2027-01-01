import {clamp,ease,mix} from './state.js';

// 飞行路线选在树梢上方的空隙。只在起飞时探测，换景或拖动镜头时由前景自然遮挡。
function chooseLane(width,height,sun,cloud,skyAt,weatherLeft,random){
 const size=Math.min(height*.109,width*.106,112);
 const margin=size*.44+5;
 // 左上预留一整排操作钮。小屏时按现有的两排布局留白。
 const low=(width<=480?112:width<=704?128:190)+margin,high=weatherLeft-margin;
 const sunLeft=sun.left-margin,sunRight=sun.right+margin;
 if(high-low<margin*.45)return null;
 const choices=[];
 for(let i=0;i<10;i++){
  const x=mix(low,high,(i+.15+.7*random())/10);
  if(x>sunLeft&&x<sunRight)continue;
  const from=x<sunLeft?low:Math.max(low,sunRight);
  const to=x<sunLeft?Math.min(high,sunLeft):high;
  if(to-from<margin*.45)continue;
  const score=random()+(Math.abs(x-cloud)>size*1.55?1:0);
  choices.push({x,from,to,score});
 }
 choices.sort((a,b)=>b.score-a.score);
 for(const {x,from,to} of choices){
  if(!skyAt(x,height*.079))continue;
  const span=Math.min(width*.15,to-from);
  const a=clamp(x-span/2,from,to-span),b=a+span;
  return {a,b,size};
 }
 return null;
}

export function createBalloonFlight(random=Math.random){
 let wait=4+random()*5,journey=null;
 function step(dt,{width,height,sun,cloud,skyAt,mode,night,weather,reduced,travel,weatherLeft}){
  const visibility=1-ease(Math.max(night/.84,(weather.rain+weather.snow)/.56));
  if(reduced||mode==='ocean'||!visibility){
   if(journey){journey=null;wait=6+random()*7;}
   return null;
  }
  if(!journey){
   if(travel||weather.kind!=='clear'||night>.025)return null;
   wait-=dt;
   if(wait>0)return null;
   const lane=chooseLane(width,height,sun,cloud,skyAt,weatherLeft(),random);
   if(!lane){wait=4;return null;}
   journey={...lane,width,height,reverse:random()<.5,age:0,duration:17+random()*5,color:Math.floor(3*random())};
  }
  const j=journey;
  j.age+=dt;
  // 改变窗口后重新选空隙，避免原来的航线撞上新布局的控件。
  if(j.age>=j.duration||j.width!==width||j.height!==height){
   wait=j.age>=j.duration?28+random()*36:3;
   journey=null;return null;
  }
  const t=j.age/j.duration,wind=Math.sin(j.age*.89);
  const x=mix(j.a,j.b,j.reverse?1-t:t);
  const rise=Math.max(j.size*1.52,height*.067+j.size*.32);
  const y=height*.067+rise*(1-2*t)**3+j.size*(.77*(.5-t)+wind*.033);
  return {x,y,size:j.size,color:j.color,roll:wind*2.7,opacity:ease(t/.19)*visibility};
 }
 return {step};
}

const silks=[['#f86544','#ffbe45','#219d9d'],['#2baba8','#f58b57','#ffc84a'],['#c96aa1','#ffad48','#288695']];

// 气球和吊篮置于山丘、日月、云和游戏画布之后，不占用点击区域。
export function makeSkyBalloon(sky){
 const flight=createBalloonFlight(),art=document.createElement('div');
 art.id='sky-balloon';
 art.hidden=true;
 art.style.cssText='position:absolute;inset:0 auto auto 0;pointer-events:none;aspect-ratio:88/116';
 art.innerHTML=`<svg viewBox="0 0 88 116" width="100%" height="100%" aria-hidden="true">
  <defs>
   <radialGradient id="envelope-light" cx=".31" cy=".20" r=".83">
    <stop stop-color="#fff9c8" stop-opacity=".57"/><stop offset=".43" stop-color="#ffdf9b" stop-opacity="0"/>
    <stop offset=".81" stop-color="#983d49" stop-opacity=".12"/><stop offset="1" stop-color="#783749" stop-opacity=".43"/>
   </radialGradient>
   <linearGradient id="basket-reed">
    <stop stop-color="#975034"/><stop offset=".3" stop-color="#f6ae49"/><stop offset=".72" stop-color="#d88c42"/><stop offset="1" stop-color="#8b492e"/>
   </linearGradient>
   <path id="envelope" d="M44 2C19 2 5 17 5 36S21 64 33 78Q44 82 55 78C67 64 83 55 83 36S69 2 44 2Z"/>
  </defs>
  <path fill="none" stroke="#805135" stroke-width="1.8" d="M31 74l3 29m23-29-3 29"/>
  <use href="#envelope" fill="var(--silk)"/>
  <path fill="#fff6d8" d="M44 2C24 2 14 21 14 36S26 65 35 78L53 78C62 65 74 52 74 36S64 2 44 2"/>
  <path fill="var(--gold)" d="M44 2C32 2 24 21 24 37S32 63 38 79H50C56 63 64 53 64 37S56 2 44 2"/>
  <path fill="var(--silk)" d="M44 2C33 2 33 56 41 79H47C55 56 55 2 44 2"/>
  <use href="#envelope" fill="url(#envelope-light)"/>
  <path d="M8 45q12 16 23 6 13 13 26 0 11 10 23-6" fill="none" stroke="#fffae0" stroke-width="1.7"/>
  <path d="M15 51l1 8 7-4m18 3 3 8 4-8m16-3 7 4 2-8" fill="var(--trim)"/>
  <path d="M18 18q5-7 12-8" fill="none" stroke="#fff8dc" stroke-width="4" opacity=".63" stroke-linecap="round"/>
  <rect x="33" y="76" width="22" height="6" rx="3" fill="var(--trim)"/>
  <path d="M36 94q-5-13 0-11 3 0 5 9m6 0q2-9 5-9 5-2 0 11" fill="#fff2db"/>
  <ellipse cx="44" cy="97.5" rx="9" ry="7" fill="#fff4dd"/>
  <path d="M40 97v.8m8-.8v.8" stroke="#50312b" stroke-width="2.2" stroke-linecap="round"/>
  <path fill="url(#basket-reed)" d="M31 102h26l-2 9q-.5 3-4 3H37q-3 0-4-3Z"/>
  <path d="M32 102h24" stroke="#8a482f" stroke-width="4.3" stroke-linecap="round"/>
  <path d="M34 106h20m-19 4h18" stroke="#ffda97" stroke-width="1.3" opacity=".7"/>
  <path d="M39 102h.8m8 0h.8" stroke="#ffefd3" stroke-width="4" stroke-linecap="round"/>
 </svg>`;
 sky.insertBefore(art,sky.querySelector('.hills'));
 let current=null;
 function tick(dt,options){
  const next=flight.step(dt,options);
  if(!next){if(current)art.hidden=true;current=null;return;}
  if(!current||current.color!==next.color){
   const [silk,gold,trim]=silks[next.color];
   art.style.setProperty('--silk',silk);art.style.setProperty('--gold',gold);art.style.setProperty('--trim',trim);
   art.style.height=next.size+'px';art.hidden=false;
  }
  art.style.transform='translate('+next.x+'px,'+next.y+'px) translate(-50%,-50%) rotate('+next.roll+'deg)';
  art.style.opacity=String(next.opacity*(1-.31*options.shade));
  current=next;
 }
 return {tick,inspect:()=>current};
}
