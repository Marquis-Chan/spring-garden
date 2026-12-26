import {sleepStep,  aroundRock, clamp, idleClockRate, ease, idleTravelRate, mix, waterPoint, sites, pondCove as cove } from './state.js';

const duckWaterY = .025;
const duckPath = { x: .30, z: -1.58, rx: 1.82, rz: .50 };
const lilyPass = { x: sites[1].x+1.30, z: .72 };
const openWater = { x: 1.84, z: 1.56 };
const swimmingRoute = [lilyPass, openWater];
const returnRoute = [openWater, lilyPass, cove];
const reunionSpots = [{ x: sites[0].x+.56, z: 1.02 }, { x: sites[1].x+.23, z: 1.30 }];
const reeds = [{ x: -.58, z: -2.12, yaw: -.20 }, { x: .46, z: -2.30, yaw: .21 }];
const startingAngles = [.82, -1.43];
const orbit = 2 * Math.PI;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const pulse = value => value > 0 && value < 1 ? Math.sin(Math.PI * value) : 0;
const spatial = ({ x, y, z, yaw }) => ({ x, y, z, yaw });

function duckPoint(angle) {
  return { x: duckPath.x + duckPath.rx * Math.sin(angle), z: duckPath.z + duckPath.rz * Math.cos(angle) };
}

function tadpolePoint(index, phase, center = cove) {
  const angle = index * orbit / 4 + phase;
  const spacing = 1 + .27 * ease(distance(center, cove) / .65);
  return {
    x: center.x + Math.cos(angle) * (.245 + .036 * Math.sin(phase * 1.7 + index)) * spacing,
    z: center.z + Math.sin(angle) * (.19 + .024 * Math.cos(phase * 1.9 + index)) * spacing
  };
}

export function createPondYoung(emit = () => {}) {
  const ducks = startingAngles.map((angle, index) => ({ ...duckPoint(angle), y: duckWaterY, index, yaw: 1.52,
    time: 0, swim: 0, paddle: 0, headUp: 0, dip: 0, wing: 0, shake: 0, call: 0, follow: 0, followLook: 0, sleep: 0 }));
  const tadpoles = Array.from({ length: 4 }, (_, index) => ({ ...tadpolePoint(index, 0), y: -.07 - index * .004,
    index, yaw: 0, time: 0, tail: 0, scatter: 0 }));
  const actions = [null, null];
  const reactions = tadpoles.map(() => null);
  const waves = [];
  const youngCenter = {...cove};
  let time = 0;
  let dayTime = 0;
  let tadpolePhase = 0;
  let visitClock = 0;
  let nextVisit = 4.45;
  let visit = null;
  let swimSpeed = 0;
  let followAt = -Infinity;
  let lastTapAt = -Infinity;
  let night = false;
  let sunset = null;
  let dawn = null;
  let weather='clear', paddle=null,splitAt=-Infinity;

  function tapDuck(index) {
    const duck = Number.isInteger(index) ? ducks[index] : null;
    if (!duck) return;
    if (night) {
      emit({ type: 'sleep', animal: 'duck', index, x: duck.x, z: duck.z });
      return;
    }
    if (actions[index] && time - actions[index].at < .96) return;
    actions[index] = { at: time, rippled: false, replied: false };
    emit({ type: 'duck-call', index, x: duck.x, z: duck.z });
  }

  function startWave(duck) {
    const direction = duck.index === 1 ? .15 : -.23;
    const wave = {
      x: duck.x + Math.sin(duck.yaw) * direction,
      z: duck.z + Math.cos(duck.yaw) * direction,
      index: duck.index, at: time, speed: 1.04, strength: duck.index === 1 ? .91 : .73,
      radius: 0, seen: new Set(), reported: false
    };
    wave.previous = tadpoles.map(actor => distance(actor, wave));
    waves.push(wave);
    if (waves.length > 8) waves.shift();
    emit({ type: 'duck-ripple', index: wave.index, x: wave.x, z: wave.z, speed: wave.speed, strength: wave.strength });
  }

  function waterLane(actor) {
    const home = tadpolePoint(actor.index, tadpolePhase, youngCenter);
    const bypass=clamp((time-splitAt-actor.index*.13)/1.9),side=actor.index%2===0?1:-1;
    home.x+=side*.38*pulse(bypass);
    home.z+=.27*Math.sin(2*Math.PI*bypass);
    return home;
  }

  function markScatter(actor, point, amount) {
    const home=waterLane(actor);
    const startX = actor.x - home.x;
    const startZ = actor.z - home.z;
    const outward = Math.atan2(actor.x - youngCenter.x, actor.z - youngCenter.z);
    const away = distance(actor, point) > .04 ? Math.atan2(actor.x - point.x, actor.z - point.z) : outward;
    let direction = outward + angleDelta(outward, away) * .49;
    const offset = Math.hypot(startX, startZ);
    if (offset > .045) {
      const current = Math.atan2(startX, startZ);
      direction = current + angleDelta(current, direction) * .32;
    }
    const reach = Math.max(amount, Math.min(night ? .32 : .50, offset + .26 * amount));
    // 连点或不同来源水波叠加时，从真实位置与当前尾摆继续，不跳回藏身点。
    reactions[actor.index] = {
      at: time, startX, startZ, startSpread: actor.scatter,
      x: Math.sin(direction) * reach, z: Math.cos(direction) * reach
    };
  }

  function tapTadpoles(index = 0) {
    const actor = Number.isInteger(index) ? tadpoles[index] : null;
    if (!actor || time - lastTapAt < .34) return;
    lastTapAt = time;
    const point = { x: actor.x, z: actor.z };
    for (const item of tadpoles) markScatter(item, point, night ? .19 : .36);
    emit({ type: 'tadpole-scatter', cause: 'tap', index, ...point });
  }

  function stepWaves() {
    while (waves[0] && time - waves[0].at > 1.06) waves.shift();
    for (const wave of waves) {
      const age = time - wave.at;
      // 与水面正在展开的第一道波使用相同半径。波纹从旁边经过的蝌蚪继续游。
      const radius = .10 + age * wave.speed;
      for (const actor of tadpoles) {
        if (wave.seen.has(actor.index)) continue;
        const gap = distance(actor, wave);
        if (age >= .08 && wave.previous[actor.index] > wave.radius && gap <= radius + .035) {
          wave.seen.add(actor.index);
          markScatter(actor, wave, .32);
          if (!wave.reported) {
            wave.reported = true;
            emit({ type: 'tadpole-scatter', cause: 'duck', source: wave.index, index: actor.index,
              x: actor.x, z: actor.z, radius, distance: gap });
          }
        }
        wave.previous[actor.index] = gap;
      }
      wave.radius = radius;
    }
  }

  function setNight(value) {
    const next = Boolean(value);
    if (next === night) return;
    night = next;
    paddle=null;
    actions.fill(null);
    waves.length = 0;
    followAt = -Infinity;
    if (night) {
      const positions = ducks.map(spatial);
      const order = ducks[0].x < ducks[1].x ? reeds : [reeds[1], reeds[0]];
      sunset = { at: time, positions, order };
      dawn = null;
    } else {
      dawn = { at: time, positions: ducks.map(spatial) };
      sunset = null;
    }
  }

  function stepDuck(duck, dt, active) {
    const index = duck.index;
    const before = spatial(duck);
    duck.time = time;
    duck.headUp = duck.dip = duck.wing = duck.shake = duck.call = duck.follow = duck.followLook = 0;
    if (night) {
      const age = time - sunset.at;
      const travel = ease(age / 1.43);
      const start = sunset.positions[index];
      const nest = sunset.order[index];
      duck.x = mix(start.x, nest.x, travel);
      duck.z = mix(start.z, nest.z, travel);
      duck.y = mix(start.y, .018, travel);
      const facing = distance(before, duck) > .001 ? Math.atan2(duck.x - before.x, duck.z - before.z) : nest.yaw;
      const turning = mix(facing, nest.yaw, ease((age - .94) / .49));
      duck.yaw += angleDelta(duck.yaw, turning) * Math.min(1, dt * 10);
      if(age>=1.08)duck.sleep=sleepStep(duck.sleep,true,dt);
      duck.swim = clamp(distance(before, duck) / Math.max(.001, dt * .96)) * (1 - duck.sleep);
    } else {
      const action = actions[index];
      const age = action ? time - action.at : Infinity;
      const followAge = time - followAt;
      duck.follow = index === 1 ? pulse(followAge / 1.15) : 0;
      const angle = startingAngles[index] + dayTime * .43 * idleTravelRate + duck.follow * .12;
      let point = duckPoint(angle);
      if(paddle){
        // 根据两鸭当前前后位置选择同向水道，两条轨迹不交叉。
        const start=paddle.starts[index],finish=paddle.stops[index];
        const u=ease((paddle.age-index*.35)/1.8);
        const back=ease((paddle.age-3.15)/1.50);
        point={x:mix(mix(start.x,finish.x,u),point.x,back),z:mix(mix(start.z,finish.z,u),point.z,back)};
      }
      const travel = dawn ? ease((time - dawn.at) / 1.13) : 1;
      const origin = dawn ? dawn.positions[index] : before;
      duck.x = mix(origin.x, point.x, travel);
      duck.z = mix(origin.z, point.z, travel);
      duck.y = mix(origin.y, duckWaterY, travel);
      const heading = Math.atan2(duckPath.rx * Math.cos(angle), -duckPath.rz * Math.sin(angle));
      const facing = (travel < .83||paddle) && distance(before, duck) > .001
        ? Math.atan2(duck.x - before.x, duck.z - before.z) : heading;
      duck.yaw += angleDelta(duck.yaw, facing) * Math.min(1, dt * 8.5);
      duck.sleep=sleepStep(duck.sleep,false,dt);
      duck.swim = clamp(distance(before, duck) / Math.max(.001, dt * .87));
      if (!action && duck.follow > 0) {
        const leader = ducks[0];
        const toward = Math.atan2(leader.x - duck.x, leader.z - duck.z);
        duck.followLook = clamp(angleDelta(duck.yaw, toward), -.90, .90) * duck.follow;
        duck.headUp = .68 * pulse((followAge - .045) / .76);
      }
      if (action) {
        duck.call = pulse(age / .76);
        if (index === 0) {
          duck.headUp = .93 * pulse((age - .02) / .83);
          if (!action.replied && age >= .38) {
            action.replied = true;
            followAt = time;
            emit({ type: 'duck-follow', index: 1, source: 0, x: ducks[1].x, z: ducks[1].z });
          }
        } else {
          duck.wing = .88 * pulse(age / .76);
          duck.shake = .50 * pulse((age - .39) / .48);
          duck.dip = .74 * pulse((age - .23) / .54);
        }
        if (!action.rippled && age >= (index === 0 ? .50 : .47)) {
          action.rippled = true;
          startWave(duck);
        }
        if (age >= 1.05) actions[index] = null;
      }
      if (!active && travel === 1 && !action) duck.swim = 0;
    }
    duck.paddle = (duck.paddle + dt * (1.1 + 2.0 * duck.swim) * duck.swim) % 1;
  }

  function swimCenter(goal, dt) {
    const gap = distance(youngCenter, goal);
    const speed = Math.min(night ? .79 : 1.24, gap * 5.1);
    swimSpeed = mix(swimSpeed, speed, Math.min(1, dt * 7));
    if (gap < .026) {
      Object.assign(youngCenter, goal);
      return true;
    }
    const travel = Math.min(1, swimSpeed * dt / gap);
    youngCenter.x = mix(youngCenter.x, goal.x, travel);
    youngCenter.z = mix(youngCenter.z, goal.z, travel);
    return false;
  }

  // 经过荷叶外沿的敞水区，分开追寻目标及回浅水窝的两段路。
  function seekFrog(dt, frog, jumping) {
    visitClock += visit ? dt : dt * idleClockRate;
    if(frog.away){
      if(!visit)return;
      if(visit.phase!=='return'){visit.phase='return';visit.leg=distance(youngCenter,openWater)<.8?0:1;}
    }
    if (!visit) {
      if (visitClock < nextVisit || jumping) return;
      visit = {phase:'seek', leg:0, site:frog.site, metAt:0};
      emit({type:'tadpoles-seek', ...youngCenter});
    }
    if (visit.phase === 'met') {
      if (visitClock - visit.metAt < 2.35) return;
      visit.phase = 'return';
      visit.leg = 0;
    }
    if (visit.phase === 'return') {
      if (!swimCenter(returnRoute[visit.leg], dt)) return;
      if (++visit.leg < returnRoute.length) return;
      visit = null;
      swimSpeed = 0;
      nextVisit = visitClock + 6.7;
      emit({type:'tadpoles-home', ...youngCenter});
      return;
    }
    if (visit.leg < swimmingRoute.length) {
      if (swimCenter(swimmingRoute[visit.leg], dt)) visit.leg++;
      return;
    }
    if (!jumping) visit.site = frog.site;
    if (!swimCenter(reunionSpots[visit.site], dt) || jumping) return;
    visit.phase = 'met';
    visit.metAt = visitClock;
    emit({type:'tadpoles-met', site:visit.site, ...youngCenter});
  }

  function stepTadpole(actor, dt) {
    const old = spatial(actor);
    const home=waterLane(actor);
    const reaction = reactions[actor.index];
    const age = reaction ? time - reaction.at : Infinity;
    const scatter = reaction ? ease(age / .28) : 0;
    const returnFade = 1 - ease((age - .35) / .94);
    const spread = reaction ? mix(reaction.startSpread, 1, scatter) * returnFade : 0;
    const offsetX = reaction ? mix(reaction.startX, reaction.x, scatter) * returnFade : 0;
    const offsetZ = reaction ? mix(reaction.startZ, reaction.z, scatter) * returnFade : 0;
    const point = aroundRock(waterPoint({ x: home.x + offsetX, z: home.z + offsetZ }, .88), old, 1.10);
    actor.x = point.x;
    actor.z = point.z;
    actor.y = -.070 - actor.index * .004 - .017 * spread + .007 * Math.sin(tadpolePhase * 1.9 + actor.index);
    actor.time = time;
    actor.scatter = spread;
    if (distance(old, actor) > .0006) {
      const heading = Math.atan2(actor.x - old.x, actor.z - old.z);
      actor.yaw += angleDelta(actor.yaw, heading) * Math.min(1, dt * 14);
    }
    const speed = distance(old, actor) / Math.max(.001, dt);
    actor.tail = Math.sin(time * (night ? 6.1 : 12.4) + actor.index * 1.83) *
      clamp((night ? .43 : .72) + spread * .24 + speed * .12);
    if (age > 1.34) reactions[actor.index] = null;
  }

  function step(seconds, active = false, frog = null, jumping = false) {
    const dt = clamp(seconds, 0, .05);
    time += dt;
    if (active) {
      if (!night && (!dawn || time - dawn.at >= 1.13)){
        // 结伴离开环线时保留各自的回程点，避免两只鸭子在回游途中对穿。
        if(paddle)paddle.age+=dt;
        else dayTime+=dt;
      }
      tadpolePhase += dt * idleClockRate * (night ? .42 : .91);
      if (frog) seekFrog(dt, frog, jumping);
    }
    for (const duck of ducks) stepDuck(duck, dt, active);
    if(active&&!night&&paddle&&!actions.some(Boolean)){
      // 母鸭先划，幼鸭从侧后方向她看。收住划水才抖羽。
      const respond=pulse((paddle.age-.35)/1.9);
      ducks[1].followLook=respond*clamp(angleDelta(ducks[1].yaw,Math.atan2(ducks[0].x-ducks[1].x,ducks[0].z-ducks[1].z)),-.9,.9);
      if(weather==='rain')ducks[1].shake=pulse((paddle.age-2.22)/.70)*.65;
      else if(weather==='snow')ducks[0].followLook=-.5*pulse((paddle.age-2)/.85);
    }
    if(paddle&&paddle.age>=4.65)paddle=null;
    if (dawn && time - dawn.at >= 1.13) dawn = null;
    for (const tadpole of tadpoles) stepTadpole(tadpole, dt);
    stepWaves();
  }

  function tapCove(frog){
    tapTadpoles(0);
    if(!frog.away&&!visit)nextVisit=visitClock;
    if(frog.away&&time-splitAt>2.4)splitAt=time;
  }
  return { ducks, tadpoles, get time() { return time; }, step, setNight, tapDuck, tapTadpoles,tapCove,
    setWeather(value){
      if(weather!==value&&paddle){
        // 中途变天，从此刻的水面位置平稳接回原航线。
        paddle={starts:ducks.map(spatial),stops:ducks.map(spatial),age:3.15};
      }
      weather=value;
    },
    weatherPaddle(){
      if(night||dawn||actions.some(Boolean)||paddle)return;
      const direction=ducks[0].x>=ducks[1].x?1:-1;
      const x=.34+direction*1.06,z=weather==='rain'?-1.03:-1.94;
      const firstBehind=ducks[0].z<=ducks[1].z;
      paddle={age:0,starts:ducks.map(spatial),stops:[
        {x,z:z+(firstBehind?0:.38)},{x:x-direction*1.30,z:z+(firstBehind?.38:0)}
      ]};
    }
  };
}
