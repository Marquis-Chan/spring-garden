// 每次输入只给领队排一步。伙伴各自保留正在执行的旧动作，连按时不会被拉回队头。
const clamp=x=>Math.min(1,Math.max(0,x));
export function ease(x){x=clamp(x);return x*x*(3-2*x);}
const {sin,PI}=Math;
const roles=['child','rabbit','cat','corgi'];
const joins=[0,0,2,4];
export const tossTimes=[0,1.96,1.23,.5];
export const spacing=1.79,launch=.12,contact=.535,period=.705,lag=.152;
export const lane=n=>.47*sin(n*1.21)+.1*sin(n*2.09);
export function makeWalk(hit){
 let now=0,steps=0,started=0,ready=0,queued=false,party=null,tail=0;
 let actors,previous,recent,fade;
 function reset(){
  now=steps=started=ready=tail=0;queued=false;party=null;
  recent=previous=-10;fade=null;
  actors=roles.map((kind,i)=>({i,kind,at:-i,shown:joins[i]===0,moves:[],last:-10,born:-10}));
 }
 reset();
 function add(a,at,to,join=false,bounce=false){
  a.moves.push({at,to,join,bounce,duration:bounce?.47:period,big:started%6===0?1:0});
  tail=Math.max(tail,at+a.moves.at(-1).duration);
 }
 // 队伍齐了才传星星。它只占用等待时间，下一次空格始终由孩子发起。
 function relay(){
  if(fade&&now-recent<launch)return {age:fade.age,strength:fade.strength*(1-ease((now-recent)/launch))};
  if(steps<4||started!==steps)return null;
  const age=(now-Math.max(tail+.64,party?party.at+2.55:0))%7.2;
  if(age<0||age>=2.69)return null;
  return {age,strength:ease(age/.22)*(1-ease((age-2.28)/.41))};
 }
 function begin(){
  fade=relay();
  previous=recent;recent=now;
  queued=false;started++;ready=now+period;
  for(const a of actors){
   if(started<joins[a.i])continue;
   add(a,now+lag*a.i,started-a.i,!a.shown);
  }
 }
 function press(){
  if(now<ready)queued=true;
  else begin();
 }
 function tick(dt){
  now+=dt;
  if(queued&&now>=ready)begin();
  // 愿意停下来等的小朋友可以看到一个额外的回应。下一跳不必等这段表演开始。
  if(party&&!party.done&&now>=party.replyAt&&started===party.step){
   party.done=true;
   for(const a of actors.slice(1))add(a,now,a.at,false,true);
   // 第一只只须在下一次跟跳之前落地。
   ready=now+.47-lag;
  }
  for(const a of actors){
   const move=a.moves[0];
   if(!move)continue;
   const age=(now-move.at)*period/move.duration;
   if(move.join&&!a.shown&&age>=-.25){
    a.shown=true;a.born=move.at-.25;a.at=move.to-1;
   }
   if(!move.hit&&age>=contact){
    move.hit=true;a.last=now;a.at=move.to;
    if(!a.i){
     steps=move.to;
     if(steps%6===0)party={step:steps,at:now,replyAt:move.at+period+lag*3+.075,done:false};
    }
    hit(a.i,move.to,move.bounce);
   }
   if(age>=period-1e-7)a.moves.shift();
  }
 }
 function sample(i){
  const a=actors[i],m=a.moves[0],age=m?(now-m.at)*period/m.duration:-1;
  const u=clamp((age-launch)/(contact-launch)),flight=.78*u+.22*ease(u);
  const from=m?m.to-(m.bounce?0:1):a.at,to=m?.to??a.at;
  const laneFrom=m?.join?-1.92:lane(from);
  const z=laneFrom+(lane(to)-laneFrom)*flight;
  const crouch=age>0&&age<launch?sin(PI*age/launch):0;
  const land=age>=contact&&age<period?sin(PI*(age-contact)/(period-contact)):0;
  const pause=now-a.last;
  const release=party&&started>party.step?1-ease((now-recent)/.22):1;
  const look=party&&started-party.step<=1?release*ease((now-party.at-.06)/.34)*(1-ease((now-party.at-1.48)/.58)):0;
  const wait=(now-Math.max(0,a.last))%5.6;
  const glance=ease((wait-2.1)/.65)*(1-ease((wait-3.35)/.75));
  const settled=age<0?1:1-ease(age/.155)+ease((age-contact)/(period-contact));
  // 第十二跳从队尾依次歪头，第十八跳一起望过来。脚底始终不动。
  const picture=(party?.step??0)%18;
  const wave=party&&picture===12?ease((now-party.at-.45-.125*(3-i))/.19):1;
  const turn=i?Math.min(1,look*wave*(picture===6?.5:1.3)):0;
  const pass=relay(),beat=pass?pass.age-tossTimes[i]:-3;
  const catchStar=i&&pass?pass.strength*ease((beat+.48)/.42)*(1-ease((beat-.09)/.36)):0;
  const toss=i===3?catchStar*ease((beat+.21)/.21):0;
  const watch=pass?pass.strength*(i?.25:.92):0;
  return {i,kind:a.kind,catchStar,toss,time:now,u,crouch,land,big:m?.big||0,show:a.shown?ease((now-a.born)/.26):0,
    joy:Math.max(look,1-ease((pause-.31)/.57)),lookBack:(m?.bounce?1:settled)*Math.max(i?turn:look,glance*.84,watch),
    x:(from+(to-from)*flight)*spacing,z,landing:a.at,last:pause};
 }
 function camera(){
  // 稍等队尾离地再追平。连续跳时，上一跳还没走完的镜头路程也要接上。
  const pan=at=>ease((now-at-.147)/.81);
  return (started-2+pan(previous)+pan(recent))*spacing;
 }
 return {reset,press,relay,cancel(){queued=false;},tick,sample,camera,get time(){return now;},get steps(){return steps;},
  get party(){return party?{step:party.step,age:now-party.at}:null;},
  inspect(){return {steps,started,queued,busy:queued||now<tail||!!(party&&!party.done&&started===party.step),companions:actors.slice(1).filter(a=>a.shown).map(a=>a.kind),relay:relay(),
   time:now,actors:actors.map(a=>sample(a.i)),party:party?.step??0};}};
}
