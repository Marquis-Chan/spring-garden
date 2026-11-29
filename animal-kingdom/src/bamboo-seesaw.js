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

const s=seesawSpec,bank={x:1.16,z:2.48},seatYaw=-.69;
const direction=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
const angleTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const arc=t=>4*t*(1-t);

export function createSeesaw(home,emit){
  const seat=seesawPoint(s.seatX,0);
  const state={phase:'rest',angle:0,seat,held:false,press:0,cycles:0,cheer:0};
  let age=0,road=0,yaw=home.yaw,gait=0,attention=0,pace=0,velocity=0,drive=0;
  let pulse=0,inactive=0,firstRock=false,armed=false,ending=false;
  const phase=name=>{state.phase=name;age=0;};

  function cue(held){
    pulse=1;state.held=held;state.press=1;
  }
  function invite(held){
    road=0;yaw=home.yaw;gait=attention=pace=0;inactive=0;ending=false;
    cue(held);state.cycles=0;state.cheer=0;armed=false;firstRock=true;
    phase('approach');emit({type:'seesaw-invite',animal:'panda-right'});
  }
  function press(held){
    if(ending)return;
    cue(held);inactive=0;
    if(state.phase==='ride'){drive=.70;firstRock=false;}
  }
  function release(){state.held=false;inactive=0;}
  function leave(){
    if(state.phase==='rest'){state.press=pulse=0;state.held=false;return;}
    if(ending)return;
    ending=true;state.held=false;drive=pulse=0;firstRock=false;state.cheer=0;
    if(state.phase==='approach')phase('return');
    else if(state.phase==='ride')phase('settle');
    // 已经腾空就先稳稳落在原定的那一端，之后才下板。
  }
  function incline(target,dt){
    // 小步积分阻尼弹簧，连点只改变受力方向，位置、角速度不会重置。
    const steps=Math.ceil(dt*120),step=dt/steps;
    for(let i=0;i<steps;i++){
      velocity+=((target-state.angle)*86-velocity*16)*step;
      state.angle=clamp(state.angle+velocity*step,s.lowAngle,s.highAngle);
    }
    if(Math.abs(target-state.angle)<.00025&&Math.abs(velocity)<.003){
      state.angle=target;velocity=0;
    }
    Object.assign(seat,seesawPoint(s.seatX,state.angle));
  }
  function face(target,dt,rate=4.6){yaw+=clamp(angleTo(yaw,target),-rate*dt,rate*dt);}
  function roadPose(cub,dt,goingHome){
    const heading=goingHome?direction(bank,home):direction(home,bank);
    const atEnd=goingHome?road<=0:road>=1;
    const wanted=atEnd?(goingHome?home.yaw:direction(bank,seat)):heading;
    face(wanted,dt);
    const move=!atEnd&&Math.abs(angleTo(yaw,heading))<.38;
    // 从前趴到四足行进要先抬肩。回家朝向恢复后，再慢慢把下巴放下。
    const lyingDown=atEnd&&goingHome&&Math.abs(angleTo(yaw,home.yaw))<.16;
    attention=clamp(attention+(lyingDown?-2.4:3.0)*dt);
    const old=road;
    if(move)road=clamp(road+(goingHome?-1:1)*dt*.77*ease(attention));
    cub.x=mix(home.x,bank.x,road);cub.z=mix(home.z,bank.z,road);
    // 脚步跟着实际走过的距离；转回家时不倒着滑。
    pace+=Math.abs(road-old)*16;
    gait=mix(gait,move?1:0,1-Math.exp(-dt*12));
    cub.stride=Math.sin(pace);cub.walk=gait*ease(attention);cub.attention=ease(attention);cub.yaw=yaw;
    return atEnd&&Math.abs(angleTo(yaw,wanted))<.035&&(!goingHome||attention===0);
  }
  function aboard(cub,dt){
    let travel=1,air=0;
    if(state.phase==='mount'||state.phase==='dismount'){
      const t=clamp(age/.75);
      // 先垫脚起跳，再越过板后沿。下板反向重用同一条落脚轨迹。
      travel=state.phase==='mount'?t:1-t;
      air=arc(travel);
      const approachYaw=direction(bank,seat),returnYaw=direction(seat,bank);
      face(state.phase==='mount'?approachYaw+angleTo(approachYaw,seatYaw)*ease(travel):returnYaw,dt,6);
      if(state.phase==='mount'){
        gait*=Math.exp(-dt*12);cub.walk=gait;cub.stride=Math.sin(pace);
      }
    }else if(state.phase==='settle'){
      face(direction(seat,bank),dt,4.0);
    }else face(seatYaw,dt);
    const horizontal=ease(travel),support=ease(travel);
    cub.x=mix(bank.x,seat.x,horizontal);cub.z=mix(bank.z,seat.z,horizontal);cub.yaw=yaw;
    cub.boardSupport=support;
    cub.boardLift=.48*air;
    cub.boardTilt=state.angle*support;
    cub.boardSurface=s.pivotY+s.deckTop/Math.cos(state.angle)+(cub.x-s.x)*Math.tan(state.angle);
    cub.attention=1;cub.tuck=.52*air;
    cub.look=-.30*support;cub.ear=Math.max(cub.ear,state.cheer);
  }
  function tick(dt,cub){
    age+=dt;
    pulse=Math.max(0,pulse-dt*2.5);
    state.cheer=Math.max(0,state.cheer-dt*.92);
    state.press=Math.max(pulse,Number(state.held));
    if(state.phase==='rest'){incline(.055*state.press,dt);return false;}
    let target=s.lowAngle;
    if(state.phase==='approach'&&age<.25)target=.09;
    if(state.phase==='return')target=0;
    if(state.phase==='ride'){
      inactive+=dt;
      if(firstRock&&age>=.32){firstRock=false;drive=.72;}
      if(drive>0||state.held)target=s.highAngle;
      drive=Math.max(0,drive-dt);
      if(!state.held&&inactive>12.5)leave();
    }
    incline(target,dt);
    if(state.phase==='approach'){
      if(roadPose(cub,dt,false))phase('mount');
    }else if(state.phase==='return'){
      if(roadPose(cub,dt,true)&&Math.abs(state.angle)<.003&&gait<.02){
        phase('rest');state.angle=velocity=0;Object.assign(seat,seesawPoint(s.seatX,0));
        emit({type:'seesaw-home',animal:'panda-right'});return true;
      }
    }else{
      aboard(cub,dt);
      if(state.phase==='mount'&&age>=.75){
        phase(ending?'settle':'ride');inactive=0;armed=true;
        if(!ending)emit({type:'seesaw-seated',animal:'panda-right'});
      }else if(state.phase==='ride'){
        if(state.angle<-.09)armed=true;
        if(armed&&state.angle>.12){
          armed=false;state.cycles++;
          emit({type:'seesaw-rise',animal:'panda-right',cycle:state.cycles});
          if(state.cycles%3===0){state.cheer=1;emit({type:'seesaw-cheer',cycle:state.cycles});}
        }
      }else if(state.phase==='settle'&&Math.abs(state.angle-s.lowAngle)<.004&&
        Math.abs(angleTo(yaw,direction(seat,bank)))<.055)phase('dismount');
      else if(state.phase==='dismount'&&age>=.75)phase('return');
    }
    return false;
  }
  return {state,invite,cue,press,release,leave,tick,get leaving(){return ending;}};
}
