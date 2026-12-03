const warmHomes=new Set(['savanna','river','rainforest','coast','eucalyptus']);

export function snowStyle(view){
 if(view==='ocean')return 'surface';
 return warmHomes.has(view)?'window':'ground';
}

// 天气只表示此刻的天空；昼夜和动物自己的动作继续由各自状态管理。
export function createWeatherClimate(){
 const state={kind:'clear',rain:0,snow:0,revision:0};
 let startRain=0,startSnow=0,elapsed=2;
 function select(kind){
  if(!['clear','rain','snow'].includes(kind)||kind===state.kind)return false;
  startRain=state.rain;startSnow=state.snow;elapsed=0;
  state.kind=kind;state.revision++;return true;
 }
 function step(seconds,reduced=false){
  elapsed+=Math.max(0,seconds);
  const t=Math.min(1,elapsed/(reduced?.16:1.45));
  const weight=t*t*(3-2*t);
  state.rain=startRain+((state.kind==='rain'?1:0)-startRain)*weight;
  state.snow=startSnow+((state.kind==='snow'?1:0)-startSnow)*weight;
 }
 return {state,select,step};
}

// 手指滑进两个圆景之间的空隙，仍能接住这一次指向原圆景的点按。
export function weatherReleaseInside(rect,x,y,touchesNeighbor=false){
 const dx=Math.max(rect.left-x,0,x-rect.right),dy=Math.max(rect.top-y,0,y-rect.bottom);
 return !touchesNeighbor&&Math.hypot(dx,dy)<=8;
}
