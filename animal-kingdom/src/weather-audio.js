// 同一场陆地小雨共用一条循环；水滴与动物实录各有音轨，切图时不抢动物的声源。
export function createRainAmbience(context,master,encoded){
 let loop=null,impact=null,bed=null,drop=null,pending=0,level=0,sources=0,contacts=0;
 const bus=context.createGain();bus.gain.value=0;bus.connect(master);
 function volume(){
  if(!bed)return;
  if(pending>.002&&!loop){
   loop=context.createBufferSource();loop.buffer=bed;loop.loop=true;loop.connect(bus);
   loop.start();sources++;
  }
  if(Math.abs(level-pending)>.012||(level!==0&&pending===0)){
   level=pending;bus.gain.setTargetAtTime(level,context.currentTime,.16);
  }
  if(loop&&pending===0&&bus.gain.value<.001){
   loop.stop();loop.disconnect();loop=null;
  }
 }
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 const ready=context.decodeAudioData(bytes.buffer).then(raw=>{
  const rate=raw.sampleRate,n=raw.length,mono=new Float32Array(n);
  for(let ch=0;ch<raw.numberOfChannels;ch++){
   const data=raw.getChannelData(ch);
   for(let i=0;i<n;i++)mono[i]+=data[i]/raw.numberOfChannels;
  }
  let first=0,end=n;
  while(first<end&&Math.abs(mono[first])<.003)first++;
  while(end>first&&Math.abs(mono[end-1])<.003)end--;
  const cross=Math.min(Math.floor(rate*.28),Math.floor((end-first)/5)),length=end-first-cross;
  if(length<rate*.2)return;
  bed=context.createBuffer(1,length,rate);
  const samples=bed.getChannelData(0);
  let sum=0;
  for(let i=0;i<length;i++){
   let value=mono[first+cross+i];
   if(i>=length-cross){
    const j=i-length+cross,a=(j+.5)/cross;
    value=value*(1-a)+mono[first+j]*a;
   }
   samples[i]=value;sum+=value*value;
  }
  const scale=Math.min(8,.14/Math.max(.001,Math.sqrt(sum/length)));
  for(let i=0;i<length;i++)samples[i]=Math.max(-.9,Math.min(.9,samples[i]*scale));
  // 从同一段无叫声的实录取一个短雨点，头尾包络避免触点出现爆音。
  const size=Math.min(Math.round(rate*.15),length);
  let start=0,peak=0;
  for(let i=0;i<length-size;i+=48)if(Math.abs(samples[i])>peak){peak=Math.abs(samples[i]);start=Math.max(0,i-Math.round(.012*rate));}
  drop=context.createBuffer(1,size,rate);const single=drop.getChannelData(0);
  for(let i=0;i<size;i++)single[i]=samples[start+i]*Math.min(1,i/(rate*.009))*Math.pow(1-i/size,1.65);
  volume();
 }).catch(()=>{});
 function stopContact(){
  if(impact){impact.stop();impact=null;}
 }
 return {
  ready,
  update(amount,ducked,paused){
   pending=paused?0:Math.max(0,Math.min(1,amount))*(ducked?.105:.20);
   volume();
  },
  contact(){
   if(!drop||pending<.01||impact)return;
   const node=context.createBufferSource(),gain=context.createGain();
   gain.gain.value=.44;node.buffer=drop;node.connect(gain);gain.connect(master);impact=node;contacts++;
   node.onended=()=>{node.disconnect();gain.disconnect();if(impact===node)impact=null;};node.start();
  },
  stopContact,
  inspect(){return {loaded:!!bed,looping:!!loop,level,starts:sources,contacts};}
 };
}
