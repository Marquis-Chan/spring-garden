import {clamp,ease,mix} from './state.js';

// 前排走过两簇嫩叶，在象池、晒石前各画一个半圆，从树下的后排返回。
// 用路程取样，整圈只在回到觅食处休息。相邻路段共用切线。
const left=17.19,right=20.54,radius=.79,front=4.91;
const straight=right-left,bend=Math.PI*radius,lap=2*(straight+bend);
const angle=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
function track(distance){
  let s=((distance%lap)+lap)%lap;
  if(s<straight)return {x:left+s,z:front};
  s-=straight;
  if(s<bend)return {x:right+radius*Math.sin(s/radius),z:front-radius*(1-Math.cos(s/radius))};
  s-=bend;
  if(s<straight)return {x:right-s,z:front-2*radius};
  s-=straight;
  return {x:left-radius*Math.sin(s/radius),z:front-radius*(1+Math.cos(s/radius))};
}

// 左后、左前、右后、右前依次迈步。位置为模型四条腿自然垂下时的蹄心。
const stance=[[-.222,.324],[-.215,-.669],[.222,.324],[.215,-.669]];
const order=[1,0,3,2];
function sole(x,z,yaw,i){
  const [side,ahead]=stance[i],c=Math.cos(yaw),s=Math.sin(yaw);
  return {x:x+side*c+ahead*s,z:z-side*s+ahead*c};
}
export function makeGiraffeWalk(body){
  const floor=body.y;
  body.feet=stance.map((_,i)=>({...sole(body.x,body.z,body.yaw,i),y:floor}));
  let step=null,beat=0,speed=0,turn=null,route=null;

  // 停稳后才需要原地调整朝向。角速度缓入缓出，不用某只脚的落脚时刻来开关身体。
  function face(heading,dt){
    if(!turn){
      const delta=angle(body.yaw,heading);
      if(Math.abs(delta)<.001)return true;
      const duration=Math.abs(delta)/1.18+.22;
      turn={start:body.yaw,delta,age:0,duration,ramp:Math.min(.22,duration*.5)};
      // 半步中改点另一簇叶时，下一拍先收会被身子压到的内侧后蹄。
      beat=delta>0?0:2;
    }
    turn.age+=dt;
    const {age,duration,ramp}=turn,t=Math.min(age,duration);
    const progress=t<ramp?t*t/(2*ramp):t>duration-ramp?duration-ramp-(duration-t)**2/(2*ramp):t-ramp/2;
    body.yaw=turn.start+turn.delta*progress/(duration-ramp);
    if(age<duration)return false;
    turn=null;
    return true;
  }

  function interrupt(){
    route=turn=null;
    speed=0;
  }

  // 吃叶后沿近的一边接回前排。远处先走近，最后一步缓停，站稳后再伸脖子。
  function approach(to,dt){
    const dx=to.x-body.x,dz=to.z-body.z,d=Math.hypot(dx,dz);
    if(d<.0001){speed=0;return true;}
    if(!face(Math.atan2(dx,dz),dt))return false;
    speed=Math.min(speed+dt*2.64,1.22,Math.sqrt(4.10*d));
    const travel=Math.min(d,speed*dt);
    body.x+=dx*travel/d;body.z+=dz*travel/d;
    if(travel<d)return false;
    speed=0;
    return true;
  }

  function stroll(dt){
    if(!route){
      const dir=Math.sin(body.yaw)>.23?1:-1;
      const start=clamp(body.x,left+.23,right-.23)-left;
      route={dir,start,s:0,offsetX:body.x-left-start,offsetZ:body.z-front};
    }
    const r=route;
    if(!r.started){
      if(!face(r.dir*Math.PI/2,dt))return false;
      r.started=true;
    }
    speed=Math.min(.64,speed+dt*1.22,Math.sqrt(2.1*(lap-r.s)));
    r.s=Math.min(lap,r.s+dt*speed);
    const at=r.start+r.dir*r.s,point=track(at),a=track(at-.19*r.dir),b=track(at+.19*r.dir);
    const blend=1-ease(r.s/.95);
    body.x=point.x+r.offsetX*blend;
    body.z=point.z+r.offsetZ*blend;
    // 在弯道前后约半步内渐进转头，不在半圆的接缝突变角速度。
    body.yaw+=angle(body.yaw,Math.atan2(b.x-a.x,b.z-a.z));
    if(r.s<lap)return false;
    interrupt();
    return true;
  }

  // 以秒预测落蹄位置，世界坐标锁住另外三只蹄子。掉头时缩短步幅、加快换脚。
  function feet(before,dt){
    if(dt<=0)return;
    const dx=body.x-before.x,dz=body.z-before.z,dyaw=angle(before.yaw,body.yaw);
    const travel=Math.hypot(dx,dz),rate=Math.abs(dyaw)/dt;
    const moving=travel>1e-7||Math.abs(dyaw)>1e-6;
    const cadence=clamp(.165-.08*rate-.11*Math.max(0,travel/dt-.64),.098,.165);
    const duration=Math.max(2,Math.round(cadence/dt))*dt;
    body.gait=mix(body.gait,clamp((travel+.24*Math.abs(dyaw))/(dt*.76)),1-Math.exp(-dt*11));
    if(!step){
      let index=order[beat];
      if(!moving){
        index=body.feet.findIndex((foot,i)=>{
          const p=sole(body.x,body.z,body.yaw,i);
          return Math.hypot(foot.x-p.x,foot.z-p.z)>.038;
        });
        if(index<0)return;
      }
      step={index,age:0,from:{...body.feet[index]},duration};
      beat=(order.indexOf(index)+1)%4;
    }
    step.age=Math.min(step.duration,step.age+dt+1e-9);
    const progress=clamp(step.age/step.duration),t=ease(progress);
    const lead=1.5*step.duration/dt;
    const to=sole(body.x+dx*lead,body.z+dz*lead,body.yaw+dyaw*lead,step.index);
    const foot=body.feet[step.index];
    foot.x=mix(step.from.x,to.x,t);
    foot.z=mix(step.from.z,to.z,t);
    const lift=clamp(Math.hypot(to.x-step.from.x,to.z-step.from.z)*.42,.034,.128);
    foot.y=progress===1?floor:floor+lift*Math.sin(Math.PI*progress);
    for(const other of body.feet){
      if(other===foot)continue;
      const gap=Math.hypot(foot.x-other.x,foot.z-other.z);
      if(gap>.0001&&gap<.236){
        foot.x=other.x+(foot.x-other.x)*.236/gap;
        foot.z=other.z+(foot.z-other.z)*.236/gap;
      }
    }
    if(moving)body.stride+=dt*Math.PI/(2*step.duration);
    if(progress===1)step=null;
  }
  return {face,interrupt,approach,stroll,feet};
}
