import * as T from 'three';
import {clamp,ease,mix} from './state.js';

const tau = Math.PI * 2;
const hinge = -.049, tip = .159;
const bend = x => .077 * (x / .17) ** 2 - .038;
const biteX = eaten => mix(tip, hinge, eaten);
const yellow = new T.Color('#ffbc32'), sunlight = new T.Color('#ffe163');
const clay = (color, extra) => new T.MeshStandardMaterial({color,roughness:.74,...extra});
const skin = clay('#ffffff',{vertexColors:true,side:T.DoubleSide});
const cream = clay('#fff1c6'), stem = clay('#976438');
const cap = new T.SphereGeometry(1,10,8);

// 用同一条卷曲轨迹算果皮横截面与捏着梗的手指。根部先弯成弧，尾段顺着切线垂下。
function fold(out, u, part, peel) {
  const opening = ease((peel - part*.14)/.72);
  const angle = .12 + part * tau / 3;
  const arc = Math.min(u/.58, 1);
  const theta = opening * 2.62 * arc;
  const s = Math.sin(theta), c = Math.cos(theta);
  const length = tip - hinge;
  const radius = length * .58 / (opening * 2.62 || 1);
  const tail = length * Math.max(0, u-.58);
  out.x = opening ? hinge + radius*s + tail*c : hinge + length*u;
  out.r = radius*(1-c) + tail*s;
  out.y = bend(hinge + length*u*(1-opening));
  out.cos = Math.cos(angle);
  out.sin = Math.sin(angle);
  out.turn = s;
  out.tilt = c;
}

// 初始姿态也用于摘下那一帧，避免从树梗或地面瞬移到竖直状态。
function restingRotation(q, angles, id, phase, spin=0) {
  if (id<2) angles.set(.18, id*.35, -.23, 'XYZ');
  else {
    const lay = phase==='ground' ? 1.48 : phase==='drop' ? .10-1.38*spin/tau : .10;
    angles.set(lay,.39, spin+(phase==='branch'?.44:.10),'YXZ');
  }
  return q.setFromEuler(angles);
}

export function makeBananaGrip(root, scale, ground, hand, support, palm) {
  const holder = new T.Group();
  holder.name = 'Banana in monkey hands';
  root.add(holder);
  const angles = new T.Euler(), start = new T.Quaternion(), tilt = new T.Quaternion();
  const point = new T.Vector3(), direction = new T.Vector3(), edge = {};
  function pose(snack, yaw, mouth, gather, reach, reachPoint, id) {
    const {lift=0,pinch=0,peel=0,bitten=0,lower=0} = snack || {};
    const size = (1 + .12*lift) * Math.max(.001, 1 - ease((lower-.22)/.59));
    holder.scale.setScalar(size/scale);
    restingRotation(start,angles,id,ground?'ground':'branch');
    start.premultiply(tilt.setFromEuler(angles.set(0,-yaw,0)));
    tilt.setFromEuler(angles.set(-.54*gather,.02,1.61 + .08*peel));
    holder.quaternion.copy(start).slerp(tilt,lift);
    const x = biteX(bitten);
    point.set(x,bend(x),0).applyQuaternion(holder.quaternion).multiplyScalar(1.12/scale);
    point.subVectors(mouth,point);
    point.z += .010;
    direction.set(.083,ground?.36:.40,.455).lerp(point,gather);
    holder.position.copy(reachPoint).lerp(direction,lift).lerp(hand.position,lower);
    holder.position.y += .045*lower;
    // 右手沿果皮外侧滑到根部。手掌和指尖按弯香蕉的切线转动，不从中间穿过。
    const grip = -.106 * lift;
    const slope = Math.atan(2*.077*grip/.17**2);
    const weight = snack ? 1-ease((lower-.71)/.29) : reach;
    tilt.setFromEuler(angles.set(ground ? Math.PI/2*(1-lift) : 0,0,-Math.PI+slope))
      .premultiply(holder.quaternion);
    point.set(grip,bend(grip),0).multiplyScalar(size/scale).applyQuaternion(holder.quaternion);
    const gap = .054 + .006*(1-lift);
    direction.set(0,gap*size/scale + (snack ? .033*lower : .33*(1-reach)),0).applyQuaternion(tilt);
    point.add(direction).add(holder.position);
    palm.position.lerp(point,weight);
    if (ground && !snack) palm.position.y += .078 * Math.sin(Math.PI * Math.sqrt(reach));
    palm.quaternion.slerp(tilt,weight);
    if (snack) hand.position.copy(holder.position);
    // 左手顺着第一瓣向外拉，不整只手盖在果肉上。
    if (!pinch) return;
    fold(edge,1,0,peel);
    point.set(edge.x+.016*(1-peel),edge.y+(edge.r+.018)*edge.cos,(edge.r+.018)*edge.sin)
      .applyQuaternion(holder.quaternion).multiplyScalar(1.12/scale).add(holder.position);
    support.position.lerp(point,pinch);
    support.position.x -= .16 * Math.sin(pinch*Math.PI);
    support.rotation.set(mix(support.rotation.x,-.12,pinch),mix(support.rotation.y,0,pinch),
      mix(support.rotation.z,1.45+.28*peel,pinch));
  }
  return {holder,pose};
}

// 三片皮合拢时是完整弯香蕉，展开时沿各自横截面向外翻。只写已有顶点，静止的果子不重算。
export function makeBanana(root) {
  const mesh = new T.Group();
  mesh.name = 'Ripe banana';
  root.add(mesh);
  const angles = new T.Euler(), edge = {}, shade = new T.Color();
  function add(name, shape, mat) {
    const part = new T.Mesh(shape,mat);
    part.name = name;
    part.castShadow = part.receiveShadow = true;
    mesh.add(part);
    return part;
  }
  function surface(name, rows, cols, mat, outside) {
    const geo = new T.BufferGeometry(), indices = [];
    const points = new T.BufferAttribute(new Float32Array(3*(rows+1)*(cols+1)),3);
    geo.setAttribute('position',points.setUsage(T.DynamicDrawUsage));
    for(let i=0;i<rows;i++) for(let j=0;j<cols;j++) {
      const a=i*(cols+1)+j, b=a+cols+1;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
    geo.setIndex(indices);
    if (outside) {
      const colors = new T.BufferAttribute(new Float32Array(points.count*3),3);
      for(let i=0;i<points.count;i++) {
        const fraction = i%(cols+1)/cols;
        shade.copy(yellow).lerp(sunlight,Math.sin(fraction*Math.PI)**.62);
        colors.setXYZ(i,shade.r,shade.g,shade.b);
      }
      geo.setAttribute('color',colors);
    }
    geo.boundingSphere = new T.Sphere(new T.Vector3(),.34);
    const part = add(name,geo,mat);
    return {part,points,finish(){points.needsUpdate=true;geo.computeVertexNormals();}};
  }
  const stripes = [0,1,2].map(i=>surface('Golden peel '+i,24,8,skin,true));
  const core = surface('Banana flesh',16,16,cream);
  const stalk = add('Banana stalk',cap,stem);
  stalk.scale.set(.023,.019,.018);
  const bud = add('Banana blossom end',cap,stem);
  bud.position.set(-.178,bend(-.178),0);
  bud.scale.set(.009,.016,.015);
  function open(peel) {
    for (let part=0;part<3;part++) {
      const strip = stripes[part];
      for (let i=0;i<=24;i++) {
        const u = (i-9)/15;
        fold(edge,Math.max(0,u),part,peel);
        if (u<0) {
          edge.x=mix(-.176,hinge,i/9);
          edge.y=bend(edge.x);
        }
        const radius = .054 * Math.sqrt(1 - .98 * (Math.abs(i-12)/12)**6);
        for (let j=0;j<=8;j++) {
          const angle = (j/8-.5) * tau / 3;
          const radial = radius * Math.cos(angle);
          const across = radius * Math.sin(angle);
          const r = edge.r + radial * edge.tilt;
          strip.points.setXYZ(i*9+j,edge.x-radial*edge.turn,
            edge.y+r*edge.cos-across*edge.sin,r*edge.sin+across*edge.cos);
        }
      }
      strip.finish();
      if(part===0) stalk.position.set(edge.x,edge.y+edge.r*edge.cos,edge.r*edge.sin);
    }
  }
  function bite(eaten) {
    const end = biteX(eaten);
    core.part.visible = eaten<1;
    for(let i=0;i<=16;i++) {
      const x = mix(hinge,end,i/16);
      const r = .040 * Math.sqrt(1 - (i/16)**(eaten>0?18:7));
      for(let j=0;j<=16;j++) {
        const a = j*tau/16;
        core.points.setXYZ(i*17+j,x,bend(x)+r*Math.cos(a),r*Math.sin(a));
      }
    }
    core.finish();
  }
  let lastPeel = -1, lastBite = -1;
  function tick(data, actor, rig) {
    mesh.visible = data.phase !== 'spent';
    if (!mesh.visible) return;
    const snack = actor.snack?.id===data.id ? actor.snack : null;
    if (snack && rig) {
      const pivot = rig.bananaHolder;
      pivot.getWorldPosition(mesh.position);
      pivot.getWorldQuaternion(mesh.quaternion);
      pivot.getWorldScale(mesh.scale);
    } else {
      mesh.position.copy(data);
      mesh.scale.setScalar(1);
      restingRotation(mesh.quaternion,angles,data.id,data.phase,data.rotation);
    }
    const peel = snack?.peel ?? 0, eaten = snack?.bitten ?? 0;
    if (lastPeel!==peel) {open(peel);lastPeel=peel;}
    if (lastBite!==eaten) {bite(eaten);lastBite=eaten;}
  }
  return {mesh,tick};
}
