// 游戏时钟负责回放。只听当前一句，孩子插话时旧句立刻让出，不排长队。
export function makeBeats(){
 let palms=[],heard=false,times=[],notes=[],last=-99,playerAt=-99,songAt=-99,seen=0,phase='listen',fast=false,played=0,replies=0,lastCount=0;
 const pulse=(a,up,stay,end)=>{
  if(a<0||a>end)return 0;
  const t=Math.min(1,a<up?a/up:a<stay?1:(end-a)/(end-stay));
  return t*t*(3-2*t);
 };
 function reset(){
  palms=[];heard=false;times=[];notes=[];last=playerAt=songAt=-99;seen=played=replies=lastCount=0;fast=false;phase='listen';
 }
 function tap(time){
  // 动物刚抬手还没落爪时又按了一下，仍算上一句，避免第一拍凭空丢失。
  if(phase==='answer'?seen>0:time-last>1.12){times=[];fast=false;}
  phase='listen';notes=[];seen=0;played++;
  if(times.length<4)times.push(time);
  else fast=true;
  if(times.length===4&&time-times[0]<1.2)fast=true;
  last=time;
  // 很快的两下也要能看清两次合掌。最多延后约半秒，多出来的按键合在翻身等收尾里。
  if(palms.length<3)palms.push(Math.max(time,(palms.at(-1)??playerAt)+.227));
 }
 function step(time,mode,ready=true){
  if(palms.length&&time>=palms[0]){playerAt=palms.shift();heard=false;}
  const handHit=!heard&&playerAt>=0&&time-playerAt>=.10;
  if(handHit)heard=true;
  const slow=mode==='rainforest',gap=slow?1.02:.80;
  if(phase==='listen'&&times.length&&ready&&!palms.length&&time-playerAt>=.31&&time-last>=gap){
   phase='answer';songAt=time;seen=0;
   notes=[0];
   for(let i=1;i<times.length;i++){
    const separation=Math.min(.92,Math.max(slow?.60:.43,(times[i]-times[i-1])*(slow?1.32:1)));
    notes.push(notes[i-1]+separation);
   }
   lastCount=notes.length;
  }
  let a=time-songAt,p=0,beat=0,struck=false,elapsed=0;
  if(phase==='answer'){
   for(let i=0;i<notes.length;i++){
    const age=a-notes[i];
    if(age<0)break;
    beat=i+1;
    p=pulse(age,.155,.20,.405);
    // 拍爪或抖羽的最高点只触发一次声音。
    if(age>=.13&&seen<=i){seen=i+1;struck=true;replies++;}
   }
   elapsed=a-notes.at(-1);
   if(elapsed>(fast?1.4:.68)){phase='listen';times=[];notes=[];fast=false;beat=0;p=0;}
  }
  return {phase,handHit,pat:pulse(time-playerAt,.105,.149,.255),count:times.length,pulse:p,beat,struck,
   elapsedSinceLastBeat:elapsed,burst:fast,played,replies,lastCount};
 }
 return {reset,tap,step};
}
