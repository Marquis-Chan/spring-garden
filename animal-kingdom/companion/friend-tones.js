// 仅作轻敲反馈。音量、静音、失焦和切场继续共用原游戏音轨，动物叫声沿用实录。
const starTones={starC:392,starD:440,starE:493.88,starG:587.33,starA:659.26,starBloom:784,bunnyEcho:523.25};
export const replies=['tapHands','tapPaw','tapTail','tapLeaf',...Object.keys(starTones)];
// 一颗星一个木琴音。柔和泛音留给领队，短回声只在兔爪触地时播放。
function starNote(context,name){
 const echo=name==='bunnyEcho',bloom=name==='starBloom',hz=starTones[name];
 const rate=context.sampleRate,len=echo?.132:bloom?.73:.416;
 const track=context.createBuffer(1,Math.round(rate*len),rate);
 const samples=track.getChannelData(0);
 for(let i=0;i<samples.length;i++){
  const t=i/rate,w=t*hz*Math.PI*2;
  const tone=Math.sin(w)+.17*Math.sin(2*w)*Math.exp(-11*t)+.095*Math.sin(3.012*w)*Math.exp(-19*t);
  const shimmer=bloom?.28*Math.sin(.75*w)+.15*Math.sin(1.25*w):0;
  samples[i]=(echo?.095:.29)*Math.min(1,(len-t)*42)*(1-Math.exp(-t*255))*Math.exp(-t*(echo?31:bloom?5:8.9))*(tone+shimmer);
 }
 return track;
}
export function makeReply(context,name){
 if(starTones[name])return starNote(context,name);
 const index=replies.indexOf(name),rate=context.sampleRate;
 const track=context.createBuffer(1,Math.round(rate*.22),rate);
 const samples=track.getChannelData(0),pitch=[340,260,510,305][index];
 let seed=117,low=0,soft=0;
 for(let i=0;i<samples.length;i++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  const t=i/rate,w=t*pitch*Math.PI*2,air=seed/2147483648-1;
  low+=(air-low)*(1-Math.exp(-9400/rate));soft+=(low-soft)*(1-Math.exp(-9400/rate));
  const knock=(Math.sin(w)+.25*Math.sin(1.91*w))*Math.exp(-t*(index===2?19:31));
  const tap=soft*Math.exp(-t*(index===3?19:46));
  samples[i]=(1-Math.exp(-t*520))*Math.min(1,(.22-t)*80)*([.09,.235,.18,.14][index]*knock+[.77,.37,.21,.63][index]*tap);
 }
 return track;
}
