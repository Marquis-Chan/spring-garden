import {clamp,ease,mix} from './state.js';

const center={x:36.03,z:3.22};
export const slideYaw=1.22;
const dx=Math.sin(slideYaw),dz=Math.cos(slideYaw);
const entrance=-1.48,seat=.03,exit=1.96;
export const slideWidth=.46;

// 木面、掌脚落点、点击区域共用同一条纵剖面，两端与地面相切。
export function slideHeight(u){
  return .79*ease((u-entrance)/1.18)*(1-ease((u-.16)/1.72));
}
export function slidePoint(u,v,groundAt){
  const x=center.x+dx*u+dz*v,z=center.z+dz*u-dx*v;
  return {x,z,y:groundAt(x,z)+slideHeight(u)};
}
export function slideSurface(x,z,groundAt){
  const ox=x-center.x,oz=z-center.z,u=ox*dx+oz*dz,v=ox*dz-oz*dx;
  return groundAt(x,z)+(Math.abs(v)<=slideWidth?slideHeight(u):0);
}

export function createMonkeySlide(groundAt,home){
  const state={phase:'idle',closing:false,leafKick:0};
  let age=0,launch=false,replay=false,waypoint=0;
  const at=(u,v=0)=>slidePoint(u,v,groundAt);
  const foot=at(entrance),top=at(seat);
  const returnPath=[at(exit+.33,-1.08),at(entrance-.23,-1.10),home];
  function enter(phase){state.phase=phase;age=0;}
  function press(){
    if(state.closing)return;
    if(state.phase==='idle'){launch=replay=false;enter('approach');}
    else if(['approach','climb','ready'].includes(state.phase))launch=true;
    else replay=true;
  }
  function leave(){
    if(state.phase==='idle')return;
    state.closing=true;replay=false;launch=true;
    if(state.phase==='approach'){waypoint=2;enter('return');}
  }
  function walk(dt,actor,target,onWood){
    const x=target.x-actor.x,z=target.z-actor.z,dist=Math.hypot(x,z);
    if(dist<.002)return true;
    const heading=Math.atan2(x,z),delta=Math.atan2(Math.sin(heading-actor.yaw),Math.cos(heading-actor.yaw));
    actor.yaw+=clamp(delta,-4.8*dt,4.8*dt);
    const step=Math.min(dist,dt*(onWood?.91:1.45)*Math.max(0,Math.cos(delta)));
    actor.x+=x/dist*step;actor.z+=z/dist*step;
    actor.gait=Math.min(.81,step/Math.max(dt,.001))*(.35+.65*Math.min(1,dist/.16));
    actor.stride+=step*15;
    actor.y=onWood?slideSurface(actor.x,actor.z,groundAt):groundAt(actor.x,actor.z);
    return step>=dist;
  }
  function step(dt,actor){
    age+=dt;
    actor.slideSit=0;
    state.leafKick=0;
    switch(state.phase){
      case 'approach': if(walk(dt,actor,foot,false))enter('climb');break;
      case 'climb':
        if(walk(dt,actor,top,true)){actor.yaw=slideYaw;enter('ready');}
        break;
      case 'ready':
        actor.slideSit=ease(age/.30);
        if(age>=(launch?.32:1.85)){launch=false;enter('slide');}
        break;
      case 'slide': {
        const t=clamp(age/1.24),p=at(mix(seat,exit,ease(t)));
        Object.assign(actor,p);actor.slideSit=1;
        if(t===1){enter('landed');return true;}
        break;
      }
      case 'landed':
        actor.slideSit=1-ease((age-.22)/.42);
        state.leafKick=Math.sin(Math.PI*clamp(age/.66));
        if(age>=.70){waypoint=0;enter('return');}
        break;
      case 'return':
        if(walk(dt,actor,returnPath[waypoint],false)){
          waypoint++;
          if(waypoint===2&&replay){replay=false;enter('approach');}
          else if(waypoint===returnPath.length){
            const again=replay;state.closing=false;enter('idle');if(again)press();
          }
        }
        break;
    }
    return false;
  }
  return {state,step,press,leave};
}
