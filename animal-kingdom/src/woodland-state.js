import {sleepStep,  clamp, idleClockRate, ease, idleDelay, mix } from './state.js';
import {createPawWalk,foxLegs} from './paw-walk.js';

const peckerYaw = -2.10;
const barkOutward = { x: -Math.sin(peckerYaw), z: -Math.cos(peckerYaw) };

function barkPoint(y,offset=0) {
  const height = (y - 2.01) / .57;
  const centerX = 8.60 + height * .04;
  const radius = .30 - height * .05;
  const angle=Math.atan2(barkOutward.x,barkOutward.z)+offset;
  return { x: centerX + radius * Math.sin(angle), y, z: -1.64 + radius * Math.cos(angle) };
}

export const woodlandPoints = {
  squirrelRoots: [{ x: 8.05, y: .51, z: -.48 }, { x: 9.68, y: .38, z: -.21 }],
  squirrelPerch: { x: 7.86, y: 1.22, z: -.58 },
  peckerPerches: [1.58, 2.26].map(y=>barkPoint(y)),
  wood: [1.91, 2.59].map(y=>barkPoint(y)),
  foxStops: [{ x: 9.47, y: .38, z: 3.58 }, { x: 11.47, y: .38, z: 3.34 }],
  litter: [{ x: 9.46, y: .38, z: 4.23 }, { x: 11.77, y: .38, z: 3.96 }]
};

const position = ({ x, y, z }) => ({ x, y, z });
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const pulse = progress => progress > 0 && progress < 1 ? Math.sin(Math.PI * progress) : 0;
const valid = (index, list) => Number.isInteger(index) && index >= 0 && index < list.length;

export function createWoodland(emit = () => {}, { groundAt = () => .38 } = {}) {
  const points = woodlandPoints;
  const squirrelSites = [...points.squirrelRoots, points.squirrelPerch];
  const squirrel = {
    ...squirrelSites[0], yaw: .28, time: 0, site: 0, gait: 0, stride: 0, crouch: 0, air: 0, land: 0,
    climb: 0, hold: 1, carry: 1, listen: 0, look: 0, sleep: 0, call: 0
  };
  const pecker = {
    ...points.peckerPerches[0], yaw: peckerYaw, time: 0, site: 0, flight: 0, flap: 0, peck: 0, sleep: 0,
    climb: 0, stride: 0, climbDirection: 0, targetX: 0, targetY: 0, targetZ: 0, surfaceZ: 0, tailZ: -.028
  };
  const fox = { ...points.foxStops[0], yaw: -.23, time: 0, site: 0, gait: 0, stride: 0, ears: 0, sniff: 0, dig: 0, call: 0 };
  fox.y = groundAt(fox.x, fox.z);
  const advancePaws=createPawWalk(fox,foxLegs,{minSwingTime:.09});
  const litter = points.litter.map((point, index) => ({ ...point, index, selected: false, stir: 0, scatter: 0 }));
  const litterTouchAt = litter.map(() => -Infinity);
  const litterFlipAt = litter.map(() => -Infinity);
  let time = 0;
  let routineTime = 0;
  let foxRoutineAt = .92;
  let squirrelRoutineAt = 2.12;
  let peckerRoutineAt = 3.88;
  let night = false;
  let squirrelGoal = null;
  let squirrelGoalQuiet = false;
  let squirrelMove = null;
  let squirrelLandedAt = -Infinity;
  let squirrelCallAt = -Infinity;
  let squirrelListenAt = -Infinity;
  let soundSource = null;
  let peckerMove = null;
  let peckerPack = null;
  let barkOffset=0,barkShift=null,weatherWood=null;
  let queuedWood = null;
  let foxMove = null;
  let queuedFox = null;
  let foxCallAt = -Infinity;
  let weather='clear',coneStored=false,cacheJob=null,transitionDue=0,snowSettled=false;
  let rainContact=null, shelteredNight=false,peckerShelter=false,foreground=true,foxReserved=false;
  const cachePoint={x:points.squirrelRoots[1].x+.083,y:.447,z:points.squirrelRoots[1].z+.285};
  Object.assign(squirrel,{coneOwner:'paws',rake:0,chew:0});

  function setWeather(value){
    if(value===weather)return;
    if(value!=='clear')shelteredNight=true;
    weather=value;snowSettled=false;transitionDue=time+(weather==='clear'?3:1.25);
    peckerShelter=value==='rain';
    foxReserved=false;
    if(foxMove?.print)leavePrint();
    // 移动中的动物先停在安全落脚点，已拿在手中的同一枚果保留归属。
    if(cacheJob?.phase==='travel'){cacheJob=null;squirrelGoal=null;}
    if(cacheJob)cacheJob.notify=false;
  }
  function cacheStory(kind,notify=true){
    if(night||squirrel.sleep>.1||cacheJob||squirrelMove||time-squirrelCallAt<.7)return false;
    cacheJob={kind,phase:'travel',age:0,notify};
    squirrelGoal=1;squirrelGoalQuiet=true;startSquirrel();
    return true;
  }
  function setCachePhase(phase){cacheJob.phase=phase;cacheJob.age=0;}
  function shelterPerch(){
    if(squirrelMove||squirrel.site===2)return;
    squirrelGoal=2;squirrelGoalQuiet=true;startSquirrel();
  }
  function stepCache(dt,active){
    squirrel.rake=squirrel.chew=0;
    if(!active||!foreground)return;
    if(!cacheJob){
      if(night && shelteredNight){shelterPerch();return;}
      if(!night&&time>=transitionDue&&!snowSettled&&weather==='snow'){
        if(coneStored){shelterPerch();snowSettled=squirrel.site===2&&!squirrelMove;}
        else cacheStory('store',false);
      }else if(!night&&time>=transitionDue&&weather==='clear'&&coneStored)cacheStory('recover',false);
      return;
    }
    const job=cacheJob;
    if(job.phase==='travel'){
      if(night){cacheJob=null;return;}
      if(squirrelMove||squirrel.site!==1)return;
      setCachePhase(coneStored?'pickup':'lower');
    }
    job.age+=dt;
    if(job.phase==='lower'){
      squirrel.rake=pulse(job.age/.48);
      squirrel.hold=1-ease((job.age-.34)/.53);
      if(job.age>=.87){
        coneStored=true;
        if(job.kind==='rain'&&job.notify&&!night&&weather==='rain'){
          rainContact?.(cachePoint);emit({type:'squirrel-rustle',...cachePoint});
        }
        setCachePhase('settle');
      }
    }else if(job.phase==='pickup'){
      squirrel.hold=ease((job.age-.23)/.56);
      if(job.age>=.23)coneStored=false;
      if(job.age>=.82){
        if(job.kind==='recover'){cacheJob=null;return;}
        setCachePhase(job.kind==='eat'?'chew':'lower');
      }
    }else if(job.phase==='chew'){
      squirrel.chew=Math.sin(Math.PI*job.age*2.4)**2;
      if(job.age>=1.65){
        if(job.notify&&!night&&weather==='snow')emit({type:'squirrel-taste'});
        setCachePhase('lower');
      }
    }else if(job.phase==='settle'&&job.age>.26){
      cacheJob=null;snowSettled=false;
      if(weather==='snow'||night)shelterPerch();
      squirrelRoutineAt=routineTime+idleDelay(4.2);
    }
  }

  function sleepTap(animal, motion) {
    if (!motion) emit({ type: 'sleep', animal });
  }

  function startSquirrel() {
    if (squirrelGoal === null || squirrelGoal === squirrel.site || (night&&!(shelteredNight&&squirrelGoal===2))) {
      squirrelGoal = null;
      return;
    }
    // 远树根与低枝之间要经过近根，让攀爬始终沿树干发生。
    const crossesTreeRoot = (squirrelGoal === 2 && squirrel.site === 1) || (squirrelGoal === 1 && squirrel.site === 2);
    const index = crossesTreeRoot ? 0 : squirrelGoal;
    const climbing = index === 2 || squirrel.site === 2;
    squirrelMove = { index, from: position(squirrel), at: time, climbing, quiet: squirrelGoalQuiet };
    if (!squirrelMove.quiet) emit({ type: climbing ? 'squirrel-climb' : 'squirrel-run', index, ...position(squirrel) });
  }

  function goSquirrel(index, quiet = false) {
    if (night) {
      sleepTap('squirrel', squirrelMove);
      return;
    }
    if(cacheJob)return;
    squirrelGoal = index;
    squirrelGoalQuiet = quiet;
    squirrelRoutineAt = routineTime + 3.8;
    if (!squirrelMove) startSquirrel();
  }

  function tapSquirrel() {
    if (night) {
      sleepTap('squirrel', squirrelMove);
      return;
    }
    if (cacheJob||squirrelMove && !squirrelMove.quiet) return;
    squirrelCallAt = time;
    emit({ type: 'squirrel-call' });
    goSquirrel((squirrelMove?.index ?? squirrel.site) === 0 ? 1 : 0);
  }

  function tapRoot(index) {
    if (valid(index, points.squirrelRoots)) goSquirrel(index);
  }

  function tapSquirrelPerch() {
    goSquirrel(2);
  }

  function stepSquirrel(dt, active) {
    squirrel.gait = squirrel.crouch = squirrel.air = squirrel.climb = 0;
    squirrel.land = 1 - ease((time - squirrelLandedAt) / .20);
    squirrel.call = night ? 0 : pulse((time - squirrelCallAt) / .62);
    let heading = .28;
    if (squirrelMove) {
      const { index, from, at, climbing, quiet } = squirrelMove;
      const to = squirrelSites[index];
      const age = time - at;
      const duration = climbing ? .70 : quiet ? 1.11 : .71;
      const progress = clamp((age - .10) / duration);
      const travel = ease(progress);
      const previous = position(squirrel);
      squirrel.x = mix(from.x, to.x, travel);
      squirrel.y = mix(from.y, to.y, travel) + (climbing ? 0 : (quiet ? .053 : .085) * pulse(progress));
      squirrel.z = mix(from.z, to.z, travel);
      squirrel.stride += distance(previous, squirrel) * 14;
      squirrel.crouch = ease(age / .10) * (1 - ease((age - .10) / .19));
      squirrel.climb = climbing ? pulse(progress) : 0;
      squirrel.gait = climbing ? 0 : pulse(progress);
      squirrel.air = climbing ? 0 : (quiet ? .32 : .59) * pulse(progress);
      heading = climbing ? bearing(squirrelSites[0], squirrelSites[2]) : bearing(from, to);
      if (progress === 1) {
        squirrel.site = index;
        Object.assign(squirrel, to);
        squirrelMove = null;
        squirrelLandedAt = time;
        squirrelRoutineAt = routineTime + idleDelay(2.34);
        if (!quiet) emit({ type: 'squirrel-land', index, ...to });
        // 松果真的随松鼠落到朝草窝的树根，才让近处的兔听见一下。
        if (active && !night && index === 1 && !cacheJob) emit({ type: 'squirrel-rustle', ...to });
        startSquirrel();
      }
    }
    squirrel.yaw += angleDelta(squirrel.yaw, heading) * Math.min(1, dt * (squirrelMove ? 14 : 5));
    squirrel.sleep = sleepStep(squirrel.sleep, night && !squirrelMove && (!shelteredNight||squirrel.site===2)&&!cacheJob, dt);
    const listening = night ? 0 : pulse((time - squirrelListenAt) / .95);
    squirrel.listen = listening ? clamp(angleDelta(squirrel.yaw, bearing(squirrel, soundSource)) / 1.2, -1, 1) * listening : 0;
    squirrel.look = squirrel.listen;
    squirrel.hold = coneStored?0:1 - .17 * squirrel.climb;
    stepCache(dt,active);
    squirrel.carry = coneStored?0:squirrel.hold;
    squirrel.coneOwner=coneStored?'cache':squirrelMove?'mouth':'paws';
  }

  function setPeckerTarget(index) {
    const target = barkOffset?barkPoint(points.wood[index].y,barkOffset):points.wood[index];
    const dx = target.x - pecker.x;
    const dz = target.z - pecker.z;
    pecker.targetX = dx * Math.cos(pecker.yaw) - dz * Math.sin(pecker.yaw);
    pecker.targetY = target.y - pecker.y;
    pecker.targetZ = dx * Math.sin(pecker.yaw) + dz * Math.cos(pecker.yaw);
  }

  function startPeck() {
    peckerPack = { at: time, hits: 0, lastAt: -Infinity, heard: false };
    peckerRoutineAt = routineTime + 3.85;
    setPeckerTarget(pecker.site);
  }

  function reachWood(index, quiet = false) {
    if (pecker.site === index) {
      if (!quiet) startPeck();
      return;
    }
    peckerMove = { at: time, from: position(pecker), index, quiet, peckAfter: false };
    if (!quiet) emit({ type: 'pecker-climb', index, ...position(pecker) });
  }

  function tapPecker() {
    if (night) {
      sleepTap('pecker', peckerMove||barkShift);
      return;
    }
    if(barkShift||barkOffset){weatherWood=pecker.site;return;}
    if (peckerMove?.quiet) {
      queuedWood = null;
      peckerMove.peckAfter = true;
    } else if (!peckerPack && !peckerMove) startPeck();
  }

  function tapWood(index) {
    if (!valid(index, points.wood)) return;
    if (night) {
      sleepTap('pecker', peckerMove||barkShift);
      return;
    }
    emit({ type: 'wood-touch', index, ...points.wood[index] });
    if(barkShift||barkOffset){weatherWood=index;return;}
    if (peckerMove?.quiet) {
      peckerMove.peckAfter = index === peckerMove.index;
      queuedWood = peckerMove.peckAfter ? null : index;
      return;
    }
    if (peckerPack || peckerMove) {
      queuedWood = index === (peckerMove?.index ?? pecker.site) ? null : index;
      return;
    }
    reachWood(index);
  }

  function strikeWood(action) {
    const point = points.wood[pecker.site];
    pecker.peck = 1;
    action.hits++;
    action.lastAt = time;
    // 命中帧喙的混合权重为 1，录音与此事件同帧启动。
    emit({ type: 'peck-hit', index: pecker.site, beat: action.hits, ...point });
    if (!action.heard && distance(squirrel, point) < 1.37 && squirrel.sleep < .18) {
      soundSource = point;
      squirrelListenAt = time;
      action.heard = true;
      emit({ type: 'squirrel-listen', index: squirrel.site, ...position(squirrel) });
    }
  }

  function stepPecker(dt) {
    pecker.flight = pecker.flap = pecker.peck = pecker.climb = pecker.climbDirection = 0;
    if(barkShift){
      if(foreground)barkShift.age+=dt;
      const u=clamp(barkShift.age/.92),previous=barkOffset;
      barkOffset=mix(barkShift.from,barkShift.to,ease(u));
      Object.assign(pecker,barkPoint(points.peckerPerches[pecker.site].y,barkOffset));
      pecker.yaw=peckerYaw+barkOffset;pecker.climb=pulse(u);
      pecker.climbDirection=Math.sign(barkShift.to-barkShift.from);pecker.stride+=Math.abs(barkOffset-previous)*12;
      setPeckerTarget(pecker.site);
      if(u===1)barkShift=null;
      return;
    }
    if (peckerMove) {
      const { at, from, index, quiet, peckAfter } = peckerMove;
      const to = points.peckerPerches[index];
      const progress = clamp((time - at) / (quiet ? .99 : .57));
      const glide = ease(progress);
      const grip = Math.min(ease(progress / .16), ease((1 - progress) / .17));
      const clearance = quiet ? .012 * grip : .043 * pulse(progress);
      const previousY = pecker.y;
      pecker.x = mix(from.x, to.x, glide) + barkOutward.x * clearance;
      pecker.y = mix(from.y, to.y, glide);
      pecker.z = mix(from.z, to.z, glide) + barkOutward.z * clearance;
      if (quiet) {
        // 一直贴着树身，翼不摆成离枝姿态；步距驱动前爪交替抓树皮。
        pecker.climb = grip;
        pecker.stride += Math.abs(pecker.y - previousY) * (2 * Math.PI / .22);
        pecker.climbDirection = Math.sign(to.y - from.y);
      } else {
        pecker.flight = .66 * pulse(progress);
        pecker.flap = Math.sin(progress * Math.PI * 7) * pecker.flight;
      }
      if (progress === 1) {
        pecker.site = index;
        Object.assign(pecker, to);
        peckerMove = null;
        setPeckerTarget(index);
        peckerRoutineAt = routineTime + idleDelay(2.92);
        if (!quiet) emit({ type: 'pecker-land', index, ...to });
        if (!night) {
          if (!quiet || peckAfter) startPeck();
          else if (queuedWood !== null) {
            const next = queuedWood;
            queuedWood = null;
            reachWood(next);
          }
        }
      }
    }
    pecker.sleep = sleepStep(pecker.sleep, night && !peckerMove, dt);
    if (!peckerPack) return;
    const action = peckerPack;
    const next = action.at + .23 + action.hits * .25;
    const recoil = time - action.lastAt;
    if (action.hits < 3 && next <= time) strikeWood(action);
    else if (recoil < .115) pecker.peck = 1 - ease(recoil / .115);
    else if (action.hits < 3) pecker.peck = ease((time - next + .11) / .11);
    else if (recoil >= .18) {
      peckerPack = null;
      if (queuedWood !== null) {
        const index = queuedWood;
        queuedWood = null;
        reachWood(index);
      }
    }
  }

  function startFox(index, dig, quiet = false) {
    const from = position(fox);
    const to = points.foxStops[index];
    const length = distance(from, to);
    const heading = length>0 ? bearing(from,to) : fox.yaw;
    const turnTime = Math.abs(angleDelta(fox.yaw,heading))/(quiet?4.8:6);
    const duration = length>0 ? quiet ? length / .72 + .18 : Math.max(.14,length/1.48) : 0;
    foxMove = { index, from, to, duration, heading, fromYaw:fox.yaw, turnTime, dig, quiet, at: time, landed: false, flipped: false };
  }

  function sniffPrint(print,rabbit){
    foxReserved=false;
    const gap=distance(fox,print);
    if(night||weather!=='snow'||foxMove&&!foxMove.quiet||gap>3.05||distance(rabbit,print)<.98)return false;
    // 在雪印前方一个吻长的位置停下，引导鼻尖朝向旧足迹。
    const heading=bearing(fox,print);
    const forward=Math.max(0,gap-.59);
    const to={x:fox.x+Math.sin(heading)*forward,z:fox.z+Math.cos(heading)*forward};
    foxMove={index:fox.site,from:position(fox),to,duration:Math.max(.32,forward/1.42),
      heading,fromYaw:fox.yaw,turnTime:Math.abs(angleDelta(fox.yaw,heading))/4.8,dig:false,quiet:true,at:time,landed:false,print};
    return true;
  }
  function leavePrint(){
    // 嗅过后退回原来的前排观察区，下一轮兔子才会穿过这块雪。
    startFox(fox.site,false,true);foxMove.returning=true;
  }
  function reserveTrail(rabbit,stops){
    if(night||foxReserved||foxMove?.print||foxMove&&!foxMove.quiet)return false;
    let from=rabbit;
    for(const to of stops){
      const dx=to.x-from.x,dz=to.z-from.z;
      const u=clamp(((fox.x-from.x)*dx+(fox.z-from.z)*dz)/(dx*dx+dz*dz||1));
      if(Math.hypot(fox.x-from.x-u*dx,fox.z-from.z-u*dz)<1.02)return false;
      from=to;
    }
    foxMove=null;foxReserved=true;return true;
  }

  function tapFox() {
    if(foxReserved)return;
    if (foxMove && (!foxMove.quiet||foxMove.print)) return;
    foxCallAt = time;
    emit({ type: 'fox-call' });
    startFox(1 - (foxMove?.index ?? fox.site), false);
  }

  function tapLitter(index) {
    if (!valid(index, litter)) return;
    litterTouchAt[index] = time;
    for (const patch of litter) patch.selected = patch.index === index;
    emit({ type: 'litter-touch', index, ...points.litter[index] });
    if(foxReserved)return;
    if (foxMove?.quiet) {
      startFox(index, true);
      return;
    }
    if (foxMove) {
      queuedFox = foxMove.dig && foxMove.index === index ? null : index;
      return;
    }
    startFox(index, true);
  }

  function flipLitter(action) {
    const { index } = action;
    action.flipped = true;
    litterFlipAt[index] = time;
    fox.dig = 1;
    emit({ type: 'litter-flip', index, ...points.litter[index] });
  }

  function stepFox(dt) {
    fox.gait = fox.ears = fox.sniff = fox.dig = 0;
    fox.call = pulse((time - foxCallAt) / .73);
    if (foxMove) {
      const action = foxMove;
      const age = time - action.at;
      const progress = action.duration ? clamp((age - action.turnTime) / action.duration) : 1;
      const travel = ease(progress);
      const before = position(fox);
      fox.x = mix(action.from.x, action.to.x, travel);
      fox.z = mix(action.from.z, action.to.z, travel);
      fox.y = groundAt(fox.x, fox.z);
      const moved = distance(before, fox);
      fox.gait = action.quiet && dt ? clamp(moved / (dt * .82), 0, .91) : pulse(progress);
      const target = points.litter[action.index];
      // 先在原地转到路线方向；抵达叶堆后才转向要翻动的叶子。
      if(progress<1){
        const turn=action.turnTime?clamp(age/action.turnTime):1;
        fox.yaw=action.fromYaw+angleDelta(action.fromYaw,action.heading)*turn;
      }else if(action.dig){
        fox.yaw+=clamp(angleDelta(fox.yaw,bearing(fox,target)),-dt*5,dt*5);
      }
      fox.ears = action.dig ? pulse(age / .48) : 0;
      if (progress === 1) {
        const arrived = age - (action.duration ? action.duration + action.turnTime : 0);
        if (!action.landed) {
          action.landed = true;
          fox.site = action.index;
          if (!action.quiet) emit({ type: 'fox-land', index: action.index, ...position(fox) });
        }
        if (action.dig) {
          fox.ears = Math.max(fox.ears, .56 * pulse(arrived / .47));
          fox.sniff = pulse((arrived - .10) / .50);
          fox.dig = ease((arrived - .48) / .24) * (1 - ease((arrived - .80) / .36));
          if (!action.flipped && arrived >= .74) flipLitter(action);
        } else if (action.quiet) {
          fox.ears = .27 * pulse(arrived / .57);
          fox.sniff = (action.print?.96:.48) * pulse((arrived - .10) / .65);
        }
        // 翻叶前爪落地，就可以接下一次点击。
        if (arrived >= (action.dig ? 1.16 : action.quiet ? .83 : .17)) {
          foxMove = null;
          foxRoutineAt = routineTime + idleDelay(2.03);
          if(action.print)leavePrint();
          else if (queuedFox !== null) {
            const next = queuedFox;
            queuedFox = null;
            startFox(next, true);
          }
        }
      }
    }
    for (const patch of litter) {
      patch.stir = pulse((time - litterTouchAt[patch.index]) / .43);
      patch.scatter = pulse((time - litterFlipAt[patch.index]) / .80);
    }
  }

  function setNight(value) {
    night = Boolean(value);
    if (night) {
      foxReserved=false;
      if(foxMove?.print)leavePrint();
      squirrelGoal = null;
      if(cacheJob){cacheJob.notify=false;if(cacheJob.phase==='travel')cacheJob=null;}
      squirrelCallAt = squirrelListenAt = -Infinity;
      peckerPack = null;
      queuedWood = null;
      weatherWood=null;
    }
  }

  function step(dt, active = false) {
    dt = clamp(dt, 0, .05);
    time += dt;
    if (active) {
    routineTime += dt * idleClockRate;
      if (!foxReserved&&!foxMove && routineTime >= foxRoutineAt) startFox(1 - fox.site, false, true);
      if (!night && weather!=='snow' && !cacheJob && !squirrelMove && routineTime >= squirrelRoutineAt && squirrel.sleep < .18) {
        goSquirrel(squirrel.site === 0 ? 1 : 0, true);
      }
      if(foreground&&!night&&!barkShift&&!peckerMove&&!peckerPack&&pecker.sleep<.1&&barkOffset&&(weather!=='rain'||weatherWood!==null)){
        barkShift={from:barkOffset,to:0,age:0};
      }else if(foreground&&!night&&!barkShift&&!barkOffset&&weatherWood!==null){
        const index=weatherWood;weatherWood=null;reachWood(index);
      }else if(foreground&&!night&&peckerShelter&&!barkShift&&!peckerMove&&!peckerPack&&pecker.sleep<.1){
        barkShift={from:barkOffset,to:-.89,age:0};peckerShelter=false;peckerRoutineAt=routineTime+idleDelay(8);
      }else if (!night && !barkShift && !barkOffset && !peckerMove && !peckerPack && routineTime >= peckerRoutineAt && pecker.sleep < .18) {
        reachWood(1 - pecker.site, true);
      }
    }
    if(!foreground&&squirrelMove&&(cacheJob||weather==='snow'))squirrelMove.at+=dt;
    if(!foreground&&(foxMove?.print||foxMove?.returning))foxMove.at+=dt;
    squirrel.time = pecker.time = fox.time = time;
    stepSquirrel(dt, active);
    stepPecker(dt);
    stepFox(dt);
    advancePaws(dt);
  }

  setPeckerTarget(0);
  return {
    squirrel, pecker, fox, litter, get time() { return time; },
    step, setNight, tapSquirrel, tapRoot, tapSquirrelPerch, tapPecker, tapWood, tapFox, tapLitter,
    setWeather,cacheStory,cachePoint,sniffPrint,reserveTrail,get coneStored(){return coneStored},get cachePhase(){return cacheJob?.phase??null},
    onRainContact(fn){rainContact=fn;},foreground(value){foreground=value},
    cancelWeather(){foxReserved=false;if(foxMove?.print)leavePrint();if(cacheJob)cacheJob.notify=false;}
  };
}
