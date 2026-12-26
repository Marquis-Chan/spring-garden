import {clamp,ease,mix} from './state.js';

// 竹林的局部坐标。承重点和孩子按压处都随这块板绕同一根轴旋转。
export const seesawSpec={
  x:0,z:3.75,pivotY:.43,halfLength:1.62,halfWidth:.43,deckTop:.09,
  seatX:1.10,playerX:-1.17,lowAngle:-.185,highAngle:.19
};
export function seesawPoint(distance,angle,top=seesawSpec.deckTop){
  const s=seesawSpec;
  return {x:s.x+distance*Math.cos(angle)-top*Math.sin(angle),
    y:s.pivotY+distance*Math.sin(angle)+top*Math.cos(angle),z:s.z};
}

const s=seesawSpec;
const direction=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
const angleTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const arc=t=>4*t*(1-t);

// 两条路线分别通向各自一端的后板沿，两只幼崽都用实际板面计算落座高度。
function createRider(home,side){
  const bank={x:side*1.16,z:2.48},seatX=side>0?s.seatX:s.playerX;
  const seat=seesawPoint(seatX,0);
  const distance=Math.hypot(bank.x-home.x,bank.z-home.z);
  let phase='rest',age=0,road=0,yaw=home.yaw,gait=0,attention=0,pace=0;
  function enter(next){phase=next;age=0;}
  function start(){road=gait=attention=pace=0;yaw=home.yaw;enter('approach');}
  function leave(){
    if(phase==='approach')enter('return');
    if(phase==='ride')enter('settle');
  }
  function face(target,dt,rate=4.6){yaw+=clamp(angleTo(yaw,target),-rate*dt,rate*dt);}
  function roadPose(cub,dt,goingHome){
    const heading=goingHome?direction(bank,home):direction(home,bank);
    const atEnd=goingHome?road<=0:road>=1;
    const wanted=atEnd?(goingHome?home.yaw:direction(bank,seat)):heading;
    face(wanted,dt);
    const alignment=Math.max(0,Math.cos(angleTo(yaw,heading)))**6;
    const move=!atEnd&&alignment>0;
    const lyingDown=atEnd&&goingHome&&Math.abs(angleTo(yaw,home.yaw))<.16;
    attention=clamp(attention+(lyingDown?-2.4:3.0)*dt);
    const old=road;
    if(move)road=clamp(road+(goingHome?-1:1)*dt*1.90*alignment*ease(attention)/distance);
    cub.x=mix(home.x,bank.x,road);cub.z=mix(home.z,bank.z,road);
    pace+=Math.abs(road-old)*distance*7.8;
    gait=mix(gait,move?alignment:0,1-Math.exp(-dt*12));
    cub.stride=Math.sin(pace);cub.walk=gait*ease(attention);cub.attention=ease(attention);cub.yaw=yaw;
    return atEnd&&Math.abs(angleTo(yaw,wanted))<.035&&(!goingHome||attention===0);
  }
  function tick(cub,dt,state,canLand,ending,paired){
    if(phase==='rest')return;
    age+=dt;
    const level=canLand&&Math.abs(state.angle-(side>0?s.lowAngle:s.highAngle))<.004;
    if(phase==='approach'){
      if(roadPose(cub,dt,false)&&level)enter('mount');
      return;
    }
    if(phase==='return'){
      if(roadPose(cub,dt,true)&&gait<.02)enter('rest');
      return;
    }
    let travel=1,air=0;
    const seatYaw=-side*(paired?.92:.69);
    if(phase==='mount'||phase==='dismount'){
      const t=clamp(age/.75);
      travel=phase==='mount'?t:1-t;air=arc(travel);
      const approachYaw=direction(bank,seat);
      face(phase==='mount'?approachYaw+angleTo(approachYaw,seatYaw)*ease(travel):direction(seat,bank),dt,6);
      if(phase==='mount'){
        gait*=Math.exp(-dt*12);cub.walk=gait;cub.stride=Math.sin(pace);
      }
    }else if(phase==='settle')face(direction(seat,bank),dt,4);
    else face(seatYaw,dt);
    const support=ease(travel);
    cub.x=mix(bank.x,seat.x,support);cub.z=mix(bank.z,seat.z,support);cub.yaw=yaw;
    cub.boardSupport=support;cub.boardLift=.48*air;cub.boardTilt=state.angle*support;
    cub.boardSurface=s.pivotY+s.deckTop/Math.cos(state.angle)+(cub.x-s.x)*Math.tan(state.angle);
    cub.attention=1;cub.tuck=.52*air;cub.look=-side*.30*support;cub.ear=Math.max(cub.ear,state.cheer);
    if(phase==='mount'&&age>=.75)enter(ending?'settle':'ride');
    else if(phase==='settle'&&level&&Math.abs(angleTo(yaw,direction(seat,bank)))<.055)enter('dismount');
    else if(phase==='dismount'&&age>=.75)enter('return');
  }
  return {seat,start,leave,tick,get phase(){return phase;},get age(){return age;}};
}

export function createSeesaw(rightHome,leftHome,emit){
  const right=createRider(rightHome,1),left=createRider(leftHome,-1);
  const state={phase:'rest',partner:'rest',paired:false,seat:right.seat,angle:0,held:false,press:0,cycles:0,cheer:0,padFold:0};
  let velocity=0,drive=0,pulse=0,inactive=0,pairBeat=0;
  let firstRock=false,armed=false,ending=false,playing=false;
  function cue(held){pulse=1;state.held=held;state.press=1;}
  function invite(held){
    right.start();state.phase=right.phase;inactive=0;ending=false;state.paired=false;playing=true;
    cue(held);state.cycles=0;state.cheer=0;armed=false;firstRock=true;
    emit({type:'seesaw-invite',animal:'panda-right'});
  }
  function join(){
    if(ending||!playing||state.paired)return;
    state.paired=true;state.held=false;state.press=pulse=drive=0;inactive=0;
  }
  function press(held){
    if(ending||state.paired)return;
    cue(held);inactive=0;
    if(right.phase==='ride'){
      drive=.70;firstRock=false;
      if(left.phase==='ride')pairBeat=state.angle>0?Math.PI:0;
    }
  }
  function release(){state.held=false;if(!state.paired)inactive=0;}
  function leave(){
    if(!playing){state.press=pulse=0;state.held=false;return;}
    if(ending)return;
    ending=true;state.held=false;drive=pulse=0;firstRock=false;state.cheer=0;
    right.leave();left.leave();state.phase=right.phase;state.partner=left.phase;
  }
  function incline(target,dt){
    const steps=Math.ceil(dt*120),step=dt/steps;
    for(let i=0;i<steps;i++){
      velocity+=((target-state.angle)*86-velocity*16)*step;
      state.angle=clamp(state.angle+velocity*step,s.lowAngle,s.highAngle);
    }
    if(Math.abs(target-state.angle)<.00025&&Math.abs(velocity)<.003){state.angle=target;velocity=0;}
    Object.assign(right.seat,seesawPoint(s.seatX,state.angle));
    Object.assign(left.seat,seesawPoint(s.playerX,state.angle));
  }
  function tick(dt,cub,partner){
    pulse=Math.max(0,pulse-dt*2.5);state.cheer=Math.max(0,state.cheer-dt*.92);
    state.press=Math.max(pulse,Number(state.held));
    if(!playing){incline(.055*state.press,dt);return false;}
    if(state.paired&&!ending&&left.phase==='rest'&&right.phase==='ride'){
      firstRock=false;left.start();inactive=0;
      emit({type:'seesaw-join',animal:'panda-left'});
    }
    const leftLoading=['approach','mount','settle','dismount'].includes(left.phase);
    // 同伴上、下板时先压低左端。她完全越过后沿，再压低右端送另一只回家。
    let target=s.lowAngle;
    if(leftLoading)target=s.highAngle;
    else if(right.phase==='return'||right.phase==='rest')target=0;
    else if(right.phase==='approach'&&right.age+dt<.25)target=.09;
    else if(right.phase==='ride'){
      inactive+=dt;
      if(left.phase==='ride'){
        pairBeat+=dt*2.25;
        target=mix(s.lowAngle,s.highAngle,.5+.5*Math.cos(pairBeat));
      }else{
        if(firstRock&&right.age+dt>=.32){firstRock=false;drive=.72;}
        if(drive>0||state.held)target=s.highAngle;
      }
      drive=Math.max(0,drive-dt);
      if(!state.held&&inactive>12.5)leave();
    }
    incline(target,dt);
    const before=right.phase,otherBefore=left.phase;
    // 掌垫随左崽靠近而压平，回程离开后重新鼓起。
    const flatten=leftLoading||left.phase==='ride';
    state.padFold=clamp(state.padFold+(flatten?2:-2)*dt);
    right.tick(cub,dt,state,!leftLoading,ending,left.phase!=='rest');
    left.tick(partner,dt,state,true,ending,true);
    state.phase=right.phase;state.partner=left.phase;
    if(right.phase==='ride'&&left.phase==='ride'){
      // 轮到哪只往下压，它就前倾、收掌，另一只随板端升起舒展。
      cub.boardPush=Math.max(0,Math.sin(pairBeat));
      partner.boardPush=Math.max(0,-Math.sin(pairBeat));
    }
    if(before==='mount'&&right.phase==='ride'){
      inactive=0;armed=true;emit({type:'seesaw-seated',animal:'panda-right'});
    }
    if(otherBefore==='mount'&&left.phase==='ride'){
      // 同伴坐稳时右端已在高位，先等它真正落下，避免下一帧重复报一次上升。
      armed=false;
      inactive=pairBeat=0;emit({type:'seesaw-seated',animal:'panda-left'});
    }
    if(before==='ride'&&right.phase==='ride'&&!leftLoading){
      if(!armed&&state.angle<-.12){
        armed=true;emit({type:'seesaw-fall',animal:'panda-right',cycle:state.cycles});
      }
      if(armed&&state.angle>.12){
        armed=false;state.cycles++;emit({type:'seesaw-rise',animal:'panda-right',cycle:state.cycles});
        if(state.cycles%3===0){state.cheer=1;emit({type:'seesaw-cheer',cycle:state.cycles});}
      }
    }
    if(right.phase==='rest'&&left.phase==='rest'&&Math.abs(state.angle)<.003){
      playing=false;state.paired=false;incline(0,dt);state.angle=velocity=0;
      Object.assign(right.seat,seesawPoint(s.seatX,0));
      emit({type:'seesaw-home',animal:'panda-right'});return true;
    }
    return false;
  }
  return {state,invite,join,cue,press,release,leave,tick,get leaving(){return ending;}};
}
