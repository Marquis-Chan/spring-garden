// 只在物件真正接触时播放短音，动物声音仍来自原来的实录。
export const playSounds=['rise','fall','bubble','pod','rustle','splash'];
export function makePlaySound(context,kind){
 const pop=kind==='bubble',rate=context.sampleRate,water=kind==='splash',leaves=kind==='rustle';
 const buffer=context.createBuffer(1,Math.round(rate*(pop?.16:water?.38:.31)),rate);
 const samples=buffer.getChannelData(0),tau=2*Math.PI;
 const frequency=kind==='rise'?366:kind==='pod'?207:265;
 // 两级低通压掉沙沙声里尖锐的高频，短水声里加两颗错开的水滴。
 let seed=713,low=0,soft=0;
 const filter=1-Math.exp(-tau*(water?1150:1950)/rate);
 for(let i=0;i<samples.length;i++){
  const t=i/rate,attack=1-Math.exp(-t*550);
  if(pop){
   samples[i]=.40*attack*Math.exp(-t*37)*Math.sin(tau*(340*t+2150*t*t));
  }else if(water||leaves){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   low+=filter*(seed/2147483648-1-low);soft+=filter*(low-soft);
   const fade=(1-i/(samples.length-1))**2;
   const gust=water?1:.70-.30*Math.cos(tau*11*t);
   let value=.72*soft*gust*(1-Math.exp(-t*150));
   if(water){
    const a=Math.max(0,t-.026),b=Math.max(0,t-.117);
    value+=.16*Math.sin(tau*(238*a+730*a*a))*Math.exp(-a*23)
     +.12*Math.sin(tau*(341*b+930*b*b))*Math.exp(-b*26);
   }
   samples[i]=value*fade;
  }else{
   const phase=frequency*tau*t;
   if(kind==='pod'){
    samples[i]=.38*attack*(Math.sin(phase)+.43*Math.sin(phase*2.37))*Math.exp(-t*26);
    continue;
   }
   const wood=Math.sin(phase)*Math.exp(-t*17)+.42*Math.sin(phase*1.82)*Math.exp(-t*29)
     +.19*Math.sin(phase*3.17)*Math.exp(-t*55);
   samples[i]=.38*attack*wood;
  }
 }
 return buffer;
}
