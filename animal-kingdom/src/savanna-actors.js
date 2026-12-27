import {savannaWaterArc} from './savanna-state.js';
import {forwardStep} from './state.js';

export function group(T, parent, name, position = [0, 0, 0]) {
  const item = new T.Group();
  item.name = name;
  item.position.set(...position);
  parent?.add(item);
  return item;
}

export function clay(T, color, roughness = 0.69, vertexColors = false) {
  return new T.MeshStandardMaterial({ color, roughness, vertexColors });
}

export function mesh(T, parent, name, geometry, material, position, scale) {
  const item = new T.Mesh(geometry, material);
  item.name = name;
  if (position) item.position.set(...position);
  if (scale) item.scale.set(...scale);
  item.receiveShadow = item.castShadow = true;
  parent.add(item);
  return item;
}

export function tube(T, parent, name, points, radius, material, rows = 12) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  return mesh(T, parent, name, new T.TubeGeometry(curve, rows, radius, 7, false), material);
}

function ringFaces(rows, sides) {
  const faces = [];
  for (let row = 0; row < rows - 1; row++) {
    for (let i = 0; i < sides; i++) {
      const a = row * sides + i;
      const b = row * sides + (i + 1) % sides;
      faces.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  const back = rows * sides;
  const last = back - sides;
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    faces.push(back, i, j, back + 1, last + j, last + i);
  }
  return faces;
}

export function closedShape(T, rings, sides, paint) {
  const points = [];
  const colors = [];
  const colorAt = (x, y, z, angle) => {
    if (!paint) return;
    const color = paint(x, y, z, angle);
    colors.push(color.r, color.g, color.b);
  };
  for (const [z, y, rx, ry, x = 0] of rings) {
    for (let i = 0; i < sides; i++) {
      const theta = i * Math.PI * 2 / sides;
      const vx = x + rx * Math.sin(theta);
      const vy = y + ry * Math.cos(theta);
      points.push(vx, vy, z);
      colorAt(vx, vy, z, theta);
    }
  }
  const [z0, y0, , , x0 = 0] = rings[0];
  const [z1, y1, , , x1 = 0] = rings.at(-1);
  points.push(x0, y0, z0 - 0.001, x1, y1, z1 + 0.001);
  colorAt(x0, y0, z0, 0);
  colorAt(x1, y1, z1, 0);
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  if (paint) shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  shape.setIndex(ringFaces(rings.length, sides));
  shape.computeVertexNormals();
  return shape;
}

function denseRings(T, rings) {
  return rings.flatMap((ring, i) => {
    const next = rings[i + 1];
    if (!next) return [ring];
    return [ring, ring.map((value, j) => T.MathUtils.lerp(value, next[j], 1 / 3)),
      ring.map((value, j) => T.MathUtils.lerp(value, next[j], 2 / 3))];
  });
}

export function paintSphere(T, paint, width = 28, height = 18) {
  const shape = new T.SphereGeometry(1, width, height);
  const vertices = shape.attributes.position;
  const colors = [];
  for (let i = 0; i < vertices.count; i++) {
    const color = paint(vertices.getX(i), vertices.getY(i), vertices.getZ(i));
    colors.push(color.r, color.g, color.b);
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return shape;
}

// 鼻子和长颈沿各自的中心线弯曲，涂色固定在截面上。
function bendable(T, root, name, material, knots, radius, paint, rows = 27, sides = 20) {
  const points = knots.map(p => new T.Vector3(...p));
  const path = new T.CatmullRomCurve3(points, false, 'catmullrom', 0.40);
  const position = new T.BufferAttribute(new Float32Array((rows * sides + 2) * 3), 3);
  position.setUsage(T.DynamicDrawUsage);
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', position);
  shape.setIndex(ringFaces(rows, sides));
  if (paint) {
    const colors = [];
    for (let i = 0; i < rows * sides + 2; i++) {
      const t = i >= rows * sides ? i - rows * sides : Math.floor(i / sides) / (rows - 1);
      const color = paint(t, (i % sides) * Math.PI * 2 / sides);
      colors.push(color.r, color.g, color.b);
    }
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  }
  const item = mesh(T, root, name, shape, material);
  item.frustumCulled = false;
  const center = new T.Vector3();
  const forward = new T.Vector3();
  const across = new T.Vector3();
  const normal = new T.Vector3();
  const p = new T.Vector3();
  const worldX = new T.Vector3(1, 0, 0);
  const worldZ = new T.Vector3(0, 0, 1);
  const ring = Array.from({ length: sides }, (_, i) => {
    const a = i * Math.PI * 2 / sides;
    return [Math.sin(a), Math.cos(a)];
  });

  function update() {
    for (let row = 0; row < rows; row++) {
      const t = row / (rows - 1);
      path.getPoint(t, center);
      path.getTangent(t, forward);
      normal.crossVectors(forward, Math.abs(forward.x) > 0.95 ? worldZ : worldX).normalize();
      across.crossVectors(normal, forward).normalize();
      const [rx, ry] = radius(t);
      for (const [i, [sine, cosine]] of ring.entries()) {
        p.copy(center).addScaledVector(across, rx * sine).addScaledVector(normal, ry * cosine);
        position.setXYZ(row * sides + i, p.x, p.y, p.z);
      }
    }
    position.setXYZ(rows * sides, ...points[0].toArray());
    position.setXYZ(rows * sides + 1, ...points.at(-1).toArray());
    position.needsUpdate = true;
    shape.computeVertexNormals();
  }

  update();
  shape.attributes.normal.setUsage(T.DynamicDrawUsage);
  return { points, update };
}

// 把眼窝附近的头部三角面投影到眼睛的局部坐标，按弧面贴合。
// 初始化时只取一次附近的三角形，眨眼时会重新沿脸颊收拢，不把眼睛压进脸里。
function eyeSurface(T, socket, face, rx, ry, depth) {
  const cuts = [];
  socket.updateWorldMatrix(true, false);
  const inverse = socket.matrixWorld.clone().invert();
  for (const part of [face].flat()) {
    if (!part) continue;
    part.updateWorldMatrix(true, false);
    const transform = inverse.clone().multiply(part.matrixWorld);
    const { index, attributes: { position } } = part.geometry;
    const vertices = Array.from({length:position.count}, (_,i) =>
      new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(transform));
    const vertex = i => vertices[index ? index.getX(i) : i];
    for (let i=0; i<(index?.count ?? position.count); i+=3) {
      const a=vertex(i), b=vertex(i+1), c=vertex(i+2);
      const left=Math.min(a.x,b.x,c.x), right=Math.max(a.x,b.x,c.x);
      const low=Math.min(a.y,b.y,c.y), high=Math.max(a.y,b.y,c.y);
      if (left>rx || right<-rx || low>ry || high<-ry) continue;
      const u=b.clone().sub(a), v=c.clone().sub(a), det=u.x*v.y-u.y*v.x;
      if (Math.abs(det)>1e-11) cuts.push({a,u,v,det,left,right,low,high});
    }
  }
  return (x,y) => {
    let z=-Infinity;
    for (const t of cuts) {
      if (x<t.left || x>t.right || y<t.low || y>t.high) continue;
      const dx=x-t.a.x, dy=y-t.a.y;
      const p=(dx*t.v.y-dy*t.v.x)/t.det, q=(t.u.x*dy-t.u.y*dx)/t.det;
      if (p>=-1e-6 && q>=-1e-6 && p+q<=1.000001) z=Math.max(z,t.a.z+p*t.u.z+q*t.v.z);
    }
    return Number.isFinite(z) ? z : depth;
  };
}

export function eye(T, parent, name, sphere, position, yaw, iris, pupil, white,
  {rx=.060, ry=.055, depth=.018, tilt=-.20, face, ring, slit=1}={}) {
  const socket = group(T, parent, name, position);
  socket.rotation.set(tilt, yaw, 0);
  const aperture = group(T, socket, name + ' aperture');
  const surface = eyeSurface(T, socket, face, rx, ry, depth);
  const s=T.MathUtils.smoothstep, width=Math.min(rx,ry);
  const geo=new T.BufferGeometry(), base=[], indices=[], colors=[];
  const dark=pupil.color.clone().lerp(new T.Color('#24151d'),.60), color=new T.Color();
  // 虹膜下沿透暖色，上缘较深。瞳孔和反光一起轻微转向，眼圈留在原位。
  const rings=8, sides=24;
  for (let r=0;r<=rings;r++) for (let j=0;j<sides;j++) {
    const a=2*Math.PI*j/sides, radius=r/rings;
    const x=radius*Math.cos(a), y=radius*Math.sin(a);
    base.push([x,y,1-s(radius,.49,1)]);
    color.copy(dark).lerp(iris.color,s(Math.hypot(x/slit,y-.13),.56,.91)*(.82-.61*s(y,-.55,.33)))
      .lerp(dark,s(radius,.83,1));
    if (ring) color.lerp(ring,s(radius,.76,.89));
    colors.push(color.r,color.g,color.b);
    if (r<rings) {
      const i=r*sides+j, k=r*sides+(j+1)%sides;
      indices.push(i,i+sides,k,k,i+sides,k+sides);
    }
  }
  const points=new T.Float32BufferAttribute(new Float32Array(base.length*3),3);
  geo.setAttribute('position',points);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  const lens=mesh(T,aperture,'Warm iris rim',geo,clay(T,'#fff',.40,true));
  lens.castShadow=false;
  if (iris.emissive) lens.material.emissive.copy(iris.emissive);
  const point=new T.Vector3();
  const shine=new T.MeshBasicMaterial({color:white.color.clone().lerp(new T.Color('#fffaf0'),.77)});
  const glints=[[-.24,.38,.226],[.34,-.19,.096]].map(([x,y,r],i)=>{
    const d=width*r;
    const light=mesh(T,aperture,i?'Lower glimmer':'Soft pinpoint of light',sphere,shine,[0,0,0],[d,d,d*.54]);
    light.castShadow=false;
    return {x,y,light};
  });
  const lid=Array.from({length:9},(_,i)=>{
    const u=(i-4)/4, x=u*rx*.89, y=ry*(.36*u*u-.24);
    return [x,y,surface(x,y)+width*.072];
  });
  const fold=tube(T,socket,name+' folded lid',lid,width*.119,pupil,10);
  fold.castShadow=false;
  let lastOpen,lastX,lastY;
  function setEye(blink,sleep=0,gazeX=0,gazeY=0) {
    const open=Math.round(T.MathUtils.clamp(blink*(1-sleep),0,1)*40)/40;
    aperture.visible=open>.16;
    fold.visible=!aperture.visible;
    if (!aperture.visible) return;
    // 猫头鹰回应时金色虹膜稍亮，其他动物的虹膜没有自发光。
    lens.material.emissiveIntensity=(iris.emissiveIntensity??0)*.16;
    const dx=Math.round(T.MathUtils.clamp(gazeX,-1,1)*12)*.016;
    const dy=Math.round(T.MathUtils.clamp(gazeY,-1,1)*12)*.014;
    if (open===lastOpen && dx===lastX && dy===lastY) return;
    lastOpen=open; lastX=dx; lastY=dy;
    function place(node,x,y,offset=0) {
      const z=surface(x*rx,y*ry*open)+width*.078+depth*(1-x*x-y*y)*open+offset;
      node.set(x*rx,y*ry*open,z);
    }
    base.forEach(([x,y,w],i)=>{
      place(point,x+dx*w,y+dy*w);
      points.setXYZ(i,point.x,point.y,point.z);
    });
    points.needsUpdate=true;
    geo.computeVertexNormals();
    for (const {x,y,light} of glints) {
      light.visible=open>.50;
      place(light.position,x+dx,y+dy,width*.038);
    }
  }
  setEye(1);
  return setEye;
}

export function blink(time, period) {
  const phase = time % period;
  return phase > period - 0.17 ? 1 - 0.94 * Math.sin(Math.PI * (phase - period + 0.17) / 0.17) : 1;
}

export function legPart(T, paint) {
  const count = paint ? 17 : 8;
  const rings = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const radius = 0.47 + 0.56 * Math.sin(Math.PI * t) ** 0.52 - 0.12 * t;
    return [-0.12 + t * 1.25, 0, radius, radius * 0.91];
  });
  return closedShape(T, rings, 18, paint);
}

export function makeLeg(T, root, name, geometry, skin, shoe, sole, scale) {
  const upper = mesh(T, root, name + ' upper leg', geometry, skin);
  const lower = mesh(T, root, name + ' lower leg', geometry, skin);
  const foot = group(T, root, name + ' ' + sole);
  const [width, height, depth] = scale;
  const pad = mesh(T, foot, 'Rounded ' + sole, new T.CylinderGeometry(0.80, 1, 1, 18),
    shoe, [0, height * 0.5, 0.016], [width, height, depth]);
  const direction = new T.Vector3();
  const forward = new T.Vector3(0, 0, 1);
  const start = new T.Vector3();
  const knee = new T.Vector3();
  const end = new T.Vector3();

  function connect(part, a, b, radius, depth) {
    direction.subVectors(b, a);
    part.position.copy(a);
    part.scale.set(radius, depth, direction.length());
    part.quaternion.setFromUnitVectors(forward, direction.normalize());
  }

  function place(a, b, c, upperWidth, lowerWidth, pitch = 0, yaw = 0) {
    start.set(...a);
    knee.set(...b);
    end.set(c[0], c[1] + height * 0.84, c[2]);
    connect(upper, start, knee, upperWidth, upperWidth * 1.12);
    connect(lower, knee, end, lowerWidth, lowerWidth);
    foot.position.set(...c);
    foot.rotation.set(pitch, yaw, 0);
  }
  return { foot, pad, place };
}

function footfall(stride, offset, support) {
  const phase = stride / (2 * Math.PI) + offset;
  const cycle = phase - Math.floor(phase);
  const swing = Math.max(0, (cycle - support) / (1 - support));
  const blend = swing * swing * (3 - 2 * swing);
  // 支撑期脚在世界坐标里尽量保持原位，摆动期弧线抬脚前送。
  return {
    travel: cycle < support ? 1 - 2 * cycle / support : 2 * blend - 1,
    lift: Math.sin(Math.PI * swing),
  };
}

export function makeElephant(T) {
  const root = group(T, null, 'Savanna elephant');
  const body = group(T, root, 'Elephant barrel', [0, 1.140, -0.22]);
  const head = group(T, root, 'Elephant head', [0, 1.475, 0.516]);
  const nozzle = group(T, root, 'Elephant trunk nozzle');
  const small = new T.SphereGeometry(1, 14, 10);
  const hide = clay(T, '#93929c', 0.73);
  const side = clay(T, '#9b99a0', 0.74);
  const nail = clay(T, '#b7afb1', 0.72);
  const lip = clay(T, '#73707a', 0.70);
  const noseDark = clay(T, '#54525e', 0.73);
  const ivory = clay(T, '#f4e7cc');
  const iris = clay(T, '#81725d', 0.62);
  const pupil = clay(T, '#45404a', 0.43);
  const white = clay(T, '#fff0d7', 0.46);
  const mixed = clay(T, '#ffffff', 0.73, true);
  const top = new T.Color('#8c8797');
  const bottom = new T.Color('#b3a9a7');
  const soft = new T.Color('#9798a4');
  const color = new T.Color();
  const s = T.MathUtils.smoothstep;
  const skinPaint = (x,y,z)=>color.copy(bottom).lerp(top,s(y,-.67,.69)).lerp(soft,s(Math.abs(x),.20,.49)*.55);
  mesh(T,body,'Elephant shoulders and barrel',closedShape(T,[
    [-.90,.018,.019,.025],[-.86,.022,.203,.205],[-.72,.026,.391,.398],
    [-.51,.014,.509,.510],[-.26,.005,.572,.574],[-.02,-.004,.591,.590],
    [.17,.019,.575,.588],[.35,.049,.539,.556],[.51,.075,.495,.495],
    [.66,.088,.427,.423],[.79,.081,.311,.340],[.88,.073,.157,.192],[.91,.071,.028,.037]
  ],40,skinPaint),mixed);
  const face=mesh(T,head,'Broad forehead and cheeks',closedShape(T,[
    [-.414,.037,.016,.022],[-.386,.036,.179,.177],[-.308,.045,.318,.295],
    [-.185,.037,.414,.387],[-.039,.024,.455,.429],[.087,.017,.442,.422],
    [.201,.009,.402,.373],[.283,-.015,.335,.319],[.342,-.040,.262,.251],
    [.392,-.076,.179,.184],[.432,-.102,.098,.108],[.45,-.114,.022,.029]
  ],40,skinPaint),mixed);
  const jaw = group(T, head, 'Elephant jaw', [0, -0.215, 0.103]);
  mesh(T, jaw, 'Elephant lower lip', small, lip, [0, -0.048, 0.109], [0.198, 0.092, 0.154]);

  const ears = [];
  const eyes = [];
  const legs = [];
  const pillar = closedShape(T, [
    [0.002, -0.012, 0.116, 0.158], [0.017, -0.010, 0.177, 0.204],
    [0.066, -0.009, 0.193, 0.217], [0.142, 0.005, 0.183, 0.193],
    [0.261, 0.020, 0.158, 0.157], [0.404, 0.023, 0.159, 0.155],
    [0.562, 0.030, 0.176, 0.169], [0.702, 0.036, 0.197, 0.194],
    [0.842, 0.042, 0.190, 0.213], [0.949, 0.052, 0.132, 0.158],
    [0.985, 0.056, 0.031, 0.048],
  ], 24).rotateX(-Math.PI / 2);
  const earOuter = closedShape(T, [
    [-0.503, 0.017, 0.036, 0.016, 0.064], [-0.435, 0.014, 0.201, 0.056, 0.106],
    [-0.299, 0.004, 0.330, 0.076, 0.154], [-0.133, -0.005, 0.401, 0.079, 0.181],
    [0.059, -0.007, 0.438, 0.075, 0.175], [0.221, -0.004, 0.386, 0.071, 0.137],
    [0.356, -0.006, 0.256, 0.054, 0.099], [0.426, -0.012, 0.107, 0.038, 0.041],
    [0.455, -0.018, 0.015, 0.011, 0.019],
  ],32,(x,y,z)=>color.copy(top).lerp(bottom,.22+.56*s(-y,-.01,.081)).lerp(soft,.29)).rotateX(-Math.PI / 2);
  const earSurface=earOuter.attributes.position;
  for(let i=0;i<earSurface.count;i++){
    const x=earSurface.getX(i),y=earSurface.getY(i),z=earSurface.getZ(i);
    const outer=s(x,.14,.56);
    earSurface.setXYZ(i,x*(1-.16*s(-y,.05,.46)),y*(1+.14*s(-y,.05,.43)),
      z-.14*outer+.037*outer*Math.sin(10*y+3*x));
  }
  earOuter.computeVertexNormals();
  const tusk = closedShape(T, [
    [-0.029, 0, 0.044, 0.055], [0.023, 0, 0.060, 0.058],
    [0.100, 0.018, 0.051, 0.048, 0.012], [0.171, 0.047, 0.037, 0.034, 0.022],
    [0.218, 0.079, 0.016, 0.017, 0.031], [0.241, 0.096, 0.004, 0.004, 0.040],
  ], 16);

  for (const sign of [-1, 1]) {
    const label = sign < 0 ? 'Left' : 'Right';
    const ear = group(T, head, label + ' elephant ear', [sign * 0.351, -0.014, -0.079]);
    mesh(T, ear, 'Curved elephant ear', earOuter, mixed).scale.x = sign;
    ears.push({ sign, ear });

    eyes.push(eye(T, head, label + ' elephant eye', small, [sign * .287, .088, .294],
      sign * 0.78, iris, pupil, white, {face,rx:.092,ry:.101,depth:.024}));
    const tooth = mesh(T, head, label + ' small ivory tusk', tusk, ivory,
      [sign * 0.234, -0.201, 0.223]);
    tooth.scale.x = sign;
    tooth.rotation.y = sign * 0.24;
    tooth.rotation.x = 0.27;
    for (const front of [true, false]) {
      const z = front ? 0.348 : -0.754;
      const x = sign * (front ? 0.315 : 0.350);
      const foot = group(T, root, label + (front ? ' front' : ' rear') + ' elephant foot', [x, 0, z]);
      foot.rotation.y = sign * 0.06;
      const post = mesh(T, foot, 'Continuous elephant pillar leg', pillar, hide);
      post.matrixAutoUpdate = false;
      legs.push({ sign, front, foot, post, z });
      for (const n of [-1, 0, 1]) {
        mesh(T, foot, 'Elephant toenail', small, nail, [n * 0.084, 0.040, 0.213 - Math.abs(n) * 0.021],
          [0.032, 0.029, 0.022]);
      }
    }
  }

  const tail = group(T, body, 'Elephant tail', [0, -0.008, -0.760]);
  tube(T, tail, 'Hanging elephant tail', [[0, 0.01, -0.015], [0.014, -0.136, -0.119],
    [0.048, -0.314, -0.159], [0.066, -0.516, -0.170]], 0.026, hide);
  mesh(T, tail, 'Flat tail brush', small, noseDark, [0.065, -0.509, -0.170], [0.043, 0.092, 0.038]);

  const rest = [[0, 1.559, 0.667], [0, 1.206, 1.055], [0, 0.770, 1.249],
    [0, 0.357, 1.352], [0, 0.360, 1.526]];
  const low = [[0, 1.559, 0.667], [0, 1.182, 1.059], [0, 0.731, 1.185],
    [0, 0.272, 1.236], [0, 0.055, 1.220]];
  const held = [[0, 1.588, 0.670], [0, 1.399, 1.104], [0, 1.527, 1.375],
    [0, 1.837, 1.588], [0, 1.880, 1.827]];
  const trunk = bendable(T, root, 'Continuous flexible trunk', mixed, rest, t => {
    const r = 0.213 - 0.146 * t ** 0.77 + Math.sin(t * 56) * 0.005 * s(t, 0.18, 0.82);
    return [r * 0.94, r];
  }, (t, angle) => color.copy(soft).lerp(top, s(t, 0.055, 0.94) * 0.29)
    .lerp(bottom, (1 - Math.cos(angle)) * 0.18), 34, 22);
  mesh(T, nozzle, 'Soft trunk rim', new T.TorusGeometry(0.048, 0.015, 8, 18), side);
  mesh(T, nozzle, 'Dark trunk opening', small, noseDark, [0, 0, 0.003], [0.038, 0.035, 0.010]);
  const normal = new T.Vector3(0, 0, 1);
  const tangent = new T.Vector3();

  function pose({ time = 0, stride = 0, gait = 0, scoop = 0, lift = 0, spray = 0, look = 0, call = 0,
    listen = 0, sniff = 0, sniffSide = 0,aimX=0,aimY=.34,aimZ=2.12 } = {}) {
    const rising = Math.max(lift, spray);
    const sip = scoop * (1 - rising);
    const smelling=sniff*(1-scoop)*(1-rising);
    const sway = Math.sin(time * 1.86);
    const walk = gait * (1 - Math.max(scoop, rising));
    const bob = Math.sin(stride * 2) * walk * 0.023;
    const weight = Math.sin(stride) * walk;
    body.position.y = 1.140 + sway * 0.008 + bob;
    body.rotation.z = weight * 0.036;
    head.position.y = 1.475 + rising * 0.029 + call * 0.018 + bob * 0.64;
    head.rotation.z = weight * 0.023;
    jaw.rotation.x = call * 0.31;
    tail.rotation.y = Math.sin(time * 1.12) * 0.21;
    for (const { sign, ear } of ears) {
      ear.rotation.set(-0.06-listen*.16, sign * (0.16 + sway * 0.052 + call * 0.10 + rising * 0.09 + listen*.45),
        sign * (-0.12 + look * 0.042 + listen*.27));
    }
    for (const setEye of eyes) setEye(blink(time + 0.8, 5.4),0,sniffSide*smelling+look*.6,rising-sip);
    for (const { sign, front, foot, post, z } of legs) {
      const { travel, lift: stepUp } = footfall(stride, (sign > 0 ? 0.5 : 0) - (front ? 0.24 : 0), 0.70);
      const slide = travel * walk * 0.263;
      const raised = stepUp * walk * 0.117;
      foot.position.y = raised;
      foot.position.z = z + slide;
      // 柱腿顶端贴着肩或髋，底端和趾甲平移，承重的脚底不被转进地面。
      const topY = 0.985 + bob - raised;
      const topSide = Math.sin(foot.rotation.y) * slide;
      const topBack = -Math.cos(foot.rotation.y) * slide;
      post.matrix.set(1, topSide / 0.985, 0, 0, 0, topY / 0.985, 0, 0,
        0, topBack / 0.985, 1, 0, 0, 0, 0, 1);
      post.matrixWorldNeedsUpdate = true;
    }

    for (const [i, p] of trunk.points.entries()) {
      const t = i / (trunk.points.length - 1);
      const [x, y, z] = rest[i];
      const swayX = (look * 0.21 + sway * 0.026 + weight * 0.048) * t * (1 - sip) * (1 - spray * 0.75);
      // 先听见蹄声再卷鼻朝向声源，四足仍落在原地。
      p.set(x + swayX + smelling*sniffSide*t*t*.83+look*.38*rising*t*t,
        T.MathUtils.lerp(y, low[i][1], sip) * (1 - rising) + held[i][1] * rising + call * 0.025 * (1 - sip) + bob * 0.64 + smelling*t*t*.97,
        T.MathUtils.lerp(T.MathUtils.lerp(z, low[i][2], sip), held[i][2], rising) + smelling*Math.sin(t*Math.PI*1.4)*.22);
    }
    if(rising>0){
      // 鼻孔朝真实水弧的出射切线，末端一节和鼻孔共用同一方向。
      const tip=trunk.points.at(-1);
      tangent.set(aimX-tip.x,aimY-tip.y+Math.PI*savannaWaterArc.height,aimZ-tip.z).normalize();
      const guide=trunk.points.at(-2);
      const length=guide.distanceTo(tip);
      guide.lerp(tangent.multiplyScalar(-length).add(tip),rising);
    }
    trunk.update();
    nozzle.position.copy(trunk.points.at(-1));
    tangent.subVectors(trunk.points.at(-1), trunk.points.at(-2)).normalize();
    nozzle.quaternion.setFromUnitVectors(normal, tangent);
  }

  pose();
  return { root, pose, nozzle };
}

export function makeGiraffe(T) {
  const root = group(T, null, 'Savanna giraffe');
  const body = group(T, root, 'Giraffe torso', [0, 1.450, -0.143]);
  const head = group(T, root, 'Giraffe head');
  const mouth = group(T, head, 'Giraffe muzzle contact', [0, -0.109, 0.328]);
  const jaw = group(T, head, 'Giraffe chewing jaw', [0, -0.048, 0.039]);
  const tail = group(T, body, 'Giraffe tail', [0, -0.053, -0.628]);
  const medium = new T.SphereGeometry(1, 22, 16);
  const detail = new T.SphereGeometry(1, 14, 10);
  const painted = clay(T, '#ffffff', 0.77, true);
  const gold = clay(T, '#cf994f', 0.74);
  const sand = clay(T, '#e3b777', 0.76);
  const nose = clay(T, '#bd8e68', 0.65);
  const crease = clay(T, '#8f6850', 0.66);
  const mane = clay(T, '#79634c', 0.79);
  const hoof = clay(T, '#78624f', 0.75);
  const pupil = clay(T, '#534039', 0.40);
  const white = clay(T, '#fff1cf', 0.45);
  const earRose = clay(T, '#d5a485', 0.76);
  const hide = new T.Color('#efc277');
  const pale = new T.Color('#f5d99f');
  const ochre = new T.Color('#a77943');
  const patch = new T.Color('#a66f44');
  const color = new T.Color();
  const s = T.MathUtils.smoothstep;
  const fract = x => x - Math.floor(x);

  function pattern(u, v) {
    const warpedV=v+.065*Math.sin(u*4.8);
    const a=fract(u+Math.floor(warpedV)*.48+.045*Math.sin(v*5.3))-.5;
    const b=fract(warpedV)-.5;
    const edge=(Math.abs(a)**3.2+Math.abs(b)**3.2)**(1/3.2);
    return 1-s(edge,.31,.44);
  }

  function coat(x, y, z, theta) {
    const shade = s(y, -0.65, 0.83);
    const bands = pattern(theta / (Math.PI * 2) * 7, z * 3.4 + y * 0.28);
    return color.copy(pale).lerp(hide, shade * 0.63)
      .lerp(patch, bands * (0.64 + shade * 0.28));
  }

  const barrel = closedShape(T, denseRings(T, [
    [-0.729, -0.025, 0.014, 0.019], [-0.683, -0.030, 0.142, 0.163],
    [-0.564, -0.021, 0.284, 0.279], [-0.421, 0.001, 0.343, 0.315],
    [-0.252, 0.024, 0.351, 0.329], [-0.067, 0.053, 0.349, 0.345],
    [0.128, 0.078, 0.336, 0.368], [0.306, 0.102, 0.322, 0.369],
    [0.456, 0.113, 0.278, 0.330], [0.561, 0.134, 0.173, 0.231],
    [0.621, 0.153, 0.068, 0.089], [0.648, 0.162, 0.017, 0.021],
  ]), 48, coat);
  mesh(T, body, 'Patchwork giraffe torso', barrel, painted);
  const face = paintSphere(T, (x, y, z) => {
    const shortPatch = pattern(Math.atan2(x, y) * 0.64, z * 2.8) * s(y, -0.26, 0.36);
    return color.copy(pale).lerp(hide, s(y, -0.267, 0.835) * 0.66)
      .lerp(ochre, shortPatch * (1 - s(z, 0.08, 0.72)) * 0.72);
  });
  const brow=mesh(T, head, 'Giraffe eye ridge and brow', face, painted, [0, 0.014, -0.057], [0.225, 0.219, 0.270]);
  const bridge=mesh(T, head, 'Long giraffe muzzle', medium, sand, [0, -0.072, 0.148], [0.165, 0.139, 0.218]);
  mesh(T, head, 'Soft giraffe nose', detail, nose, [0, -0.065, 0.290], [0.128, 0.086, 0.083]);
  mesh(T, jaw, 'Rounded lower muzzle', medium, sand, [0, -0.069, 0.139], [0.136, 0.066, 0.181]);
  tube(T, jaw, 'Lip line', [[-0.108, -0.063, 0.218], [-0.063, -0.073, 0.268],
    [0, -0.078, 0.290], [0.063, -0.073, 0.268], [0.108, -0.063, 0.218]], 0.0046, crease, 14);
  const eyes = [];
  const ears = [];
  const legs = [];
  const stripedLeg = legPart(T, (x, y, z) => color.copy(hide)
    .lerp(patch, pattern(Math.atan2(x, y) / (Math.PI * 2) * 5, z * 4.2) * (1 - s(z, 0.64, 1.03)) * 0.76)
    .lerp(pale, s(z, 0.60, 1.10) * 0.81));

  for (const sign of [-1, 1]) {
    const label = sign < 0 ? 'Left' : 'Right';
    eyes.push(eye(T, head, label + ' giraffe eye', detail, [sign * .163, .063, .110],
      sign * .91, gold, pupil, white, {face:[brow,bridge],rx:.061,ry:.062,depth:.016}));
    mesh(T, head, label + ' giraffe nostril', detail, crease,
      [sign * 0.067, -0.034, 0.351], [0.018, 0.012, 0.008]);
    const ear = group(T, head, label + ' giraffe ear', [sign * 0.145, 0.136, -0.129]);
    const outer = mesh(T, ear, 'Curved giraffe ear', detail, gold, [sign * 0.097, 0.056, 0],
      [0.140, 0.066, 0.037]);
    const lining = mesh(T, ear, 'Giraffe ear lining', detail, earRose, [sign * 0.104, 0.059, 0.028],
      [0.095, 0.041, 0.018]);
    outer.rotation.z = lining.rotation.z = sign * 0.52;
    ears.push({ sign, ear });
    tube(T, head, label + ' fur-covered horn', [
      [sign * 0.072, 0.154, -0.120], [sign * 0.083, 0.254, -0.132],
      [sign * 0.094, 0.341, -0.147]], 0.024, gold, 9);
    mesh(T, head, 'Brown horn tuft', detail, mane, [sign * 0.096, 0.345, -0.149], [0.040, 0.045, 0.042]);
    for (const front of [true, false]) {
      const x = sign * (front ? 0.206 : 0.199);
      const z = front ? 0.291 : -0.627;
      const y = front ? 1.400 : 1.320;
      const leg = makeLeg(T, root, label + (front ? ' front' : ' rear') + ' giraffe',
        stripedLeg, painted, hoof, 'hoof', [0.111, 0.101, 0.131]);
      legs.push({ sign, front, leg, x, y, z });
    }
  }

  tube(T, tail, 'Fine giraffe tail', [[0, 0, -0.014], [0, -0.153, -0.105],
    [0.041, -0.436, -0.172], [0.070, -0.704, -0.171]], 0.026, gold);
  mesh(T, tail, 'Dark giraffe tail brush', detail, mane,
    [0.071, -0.698, -0.171], [0.040, 0.122, 0.042]);

  const neck = bendable(T, root, 'Continuous giraffe neck', painted,
    [[0, 1.489, 0.315], [0, 1.916, 0.489], [0, 2.460, 0.524], [0, 2.918, 0.596]], t => {
      const r = 0.245 - t * 0.121 - 0.022 * Math.sin(t * Math.PI);
      return [r * 0.83, r];
    }, (t, azimuth) => {
      const patches = pattern(azimuth / (Math.PI * 2) * 5, t * 6.6);
      const back = s(Math.cos(azimuth), 0.77, 0.98) * s(t, 0.13, 0.30) * (1 - s(t, 0.87, 0.98));
      return color.copy(pale).lerp(hide, 0.42 + t * 0.20).lerp(patch, patches * 0.91).lerp(ochre, back * 0.67);
    }, 49, 36);
  const target = new T.Vector3();
  const offset = new T.Vector3();
  const contact = new T.Vector3();
  const headMount = new T.Vector3(0, -0.093, -0.141);

  function pose({ x: worldX = 0, y: worldY = 0, z: worldZ = 0, yaw = 0, feet,
    time = 0, stride = 0, gait = 0, browse = 0, chew = 0, reachX = 0, reachY = 2.68, reachZ = 1.02 } = {}) {
    const reach = s(browse, 0, 1);
    const breathe = Math.sin(time * 2.75) * 0.006;
    const walk = gait * (1 - Math.max(reach, chew));
    const rock = walk * Math.sin(stride);
    const rise = walk * Math.sin(stride * 2) * 0.038;
    body.position.y = 1.450 + breathe + rise;
    body.rotation.z = -rock * 0.033;
    tail.rotation.y = Math.sin(time * 2.02) * 0.24 + rock * 0.15;
    head.rotation.set(.017 + reach*(.045+(2.95-reachY)*.23) + rise*.7,
      Math.atan2(reachX, Math.max(.75,reachZ)) * reach * .87, reach * reachX * -.055 + rock * .023);
    target.set(reachX * reach + rock * 0.045, T.MathUtils.lerp(2.894 + breathe + rise * 1.21, reachY, reach),
      T.MathUtils.lerp(1.033, reachZ, reach));
    // 从目标叶簇反算头的位置，吻节点在够叶时精确落到叶面。
    offset.copy(mouth.position).applyEuler(head.rotation);
    head.position.copy(target).sub(offset);
    contact.copy(headMount).applyEuler(head.rotation).add(head.position);
    neck.points[0].set(0, 1.535 + breathe + rise, 0.126);
    // 每个颈段沿肩与枕骨之间的线逐渐伸向叶子。平顺分配弯度，不让靠头的一段反折回胸前。
    neck.points[1].copy(neck.points[0]).lerp(contact,.34);neck.points[1].z+=.074;
    neck.points[2].copy(neck.points[0]).lerp(contact,.68);neck.points[2].z+=.059;
    neck.points[3].copy(contact);
    neck.update();

    jaw.rotation.x = chew * 0.17;
    jaw.rotation.y = Math.sin(time * 13.7) * chew * 0.051;
    for (const { sign, ear } of ears) {
      ear.rotation.z = sign * (Math.sin(time * 2.9 + sign) * 0.069 - reach * 0.045);
    }
    for (const setEye of eyes) setEye(blink(time + 0.31, 5.1),0,reach*reachX,reach*.68);
    const c = Math.cos(yaw);
    const sn = Math.sin(yaw);
    for (const [index, { sign, front, leg, x, y, z }] of legs.entries()) {
      const foot = feet?.[index];
      const dx = foot ? foot.x - worldX : 0;
      const dz = foot ? foot.z - worldZ : 0;
      const soleX = foot ? dx * c - dz * sn : x + sign * 0.016;
      const soleZ = foot ? dx * sn + dz * c : z + (front ? 0.033 : -0.042);
      const liftHoof = foot ? foot.y - worldY : 0;
      // 支撑蹄转成局部坐标后，身体转向也不会拖着鞋底在地上滑动。
      leg.place([x, y + rise - x * rock * 0.033, z],
        [T.MathUtils.lerp(x + sign * 0.009, soleX, .40), 0.673 + liftHoof * 0.48,
          T.MathUtils.lerp(z, soleZ, .52) + (front ? -0.060 : 0.089)],
        [soleX, liftHoof, soleZ], front ? 0.108 : 0.121, 0.063, -liftHoof * 1.15, sign * 0.047);
    }
  }

  pose();
  return { root, pose, mouth, hooves: legs.map(({ leg }) => leg.foot) };
}

export function makeZebra(T) {
  const root = group(T, null, 'Savanna zebra');
  const body = group(T, root, 'Zebra barrel', [0, 0.785, -0.086]);
  const neckFrame = group(T, body, 'Zebra shoulder and poll', [0,.068,.288]);
  const head = group(T, neckFrame, 'Zebra head', [0,.648,.057]);
  const jaw = group(T, head, 'Zebra jaw', [0, -0.071, 0.086]);
  const tail = group(T, body, 'Zebra tail', [0, -0.030, -0.665]);
  const sphere = new T.SphereGeometry(1, 22, 16);
  const small = new T.SphereGeometry(1, 14, 10);
  const painted = clay(T, '#ffffff', 0.75, true);
  const ivory = clay(T, '#e9dcc2', 0.75);
  const ink = clay(T, '#534b47', 0.75);
  const muzzle = clay(T, '#6a5955', 0.68);
  const nostril = clay(T, '#443839', 0.63);
  const hoof = clay(T, '#544a44', 0.76);
  const peach = clay(T, '#b28e88', 0.75);
  const iris = clay(T, '#9c7755', 0.62);
  const pupil = clay(T, '#4a3535', 0.40);
  const light = clay(T, '#fff2cf', 0.49);
  const lightHide = new T.Color('#eadfc4');
  const stripe = new T.Color('#49464b');
  const shade = new T.Color('#ae9d8f');
  const color = new T.Color();
  const s = T.MathUtils.smoothstep;

  function stripes(phase, underside) {
    const dark = s(Math.sin(phase), -0.065, 0.47);
    return color.copy(lightHide).lerp(shade, underside * 0.47).lerp(stripe, dark * 0.945);
  }

  const bodyShape = closedShape(T, denseRings(T, [
    [-0.708, -0.035, 0.010, 0.020], [-0.666, -0.027, 0.116, 0.126],
    [-0.570, -0.015, 0.218, 0.211], [-0.428, 0.007, 0.273, 0.246],
    [-0.284, 0.024, 0.290, 0.268], [-0.119, 0.031, 0.289, 0.273],
    [0.072, 0.039, 0.285, 0.277], [0.223, 0.044, 0.264, 0.268],
    [0.363, 0.057, 0.221, 0.239], [0.479, 0.069, 0.172, 0.184],
    [0.550, 0.087, 0.108, 0.124], [0.583, 0.091, 0.020, 0.025],
  ]), 40, (x, y, z) => stripes(z * 42 + Math.sin(y * 11 + z * 3) * 1.56
    + Math.sin(x * 11 - z * 6) * 0.98, 1 - s(y, -0.19, 0.052)));
  mesh(T, body, 'Striped zebra torso', bodyShape, painted);
  const neckShape=closedShape(T,denseRings(T,[
    [-.16,0,.098,.132],[-.08,0,.167,.208],[.06,.008,.194,.228],
    [.19,.017,.177,.211],[.35,.018,.154,.179],[.51,.012,.117,.139],
    [.61,.006,.096,.108],[.679,0,.063,.068]
  ]),40,(x,y,z)=>stripes(z*44+Math.sin(y*9+x*4)*1.32,1-s(z,-.14,.17)));
  const neck=mesh(T,neckFrame,'Striped uphill neck',neckShape,painted);
  neck.rotation.x=-Math.PI/2;
  const headShape = closedShape(T, denseRings(T, [
    [-0.185, 0.002, 0.011, 0.015], [-0.164, 0.018, 0.075, 0.086],
    [-0.125, 0.023, 0.124, 0.122], [-0.073, 0.018, 0.146, 0.138],
    [-0.022, 0.009, 0.151, 0.136], [0.035, -0.018, 0.145, 0.130],
    [0.091, -0.044, 0.132, 0.114], [0.153, -0.070, 0.114, 0.104],
    [0.206, -0.091, 0.103, 0.094], [0.253, -0.107, 0.085, 0.079],
    [0.277, -0.107, 0.052, 0.054], [0.289, -0.108, 0.008, 0.013],
  ]), 72, (x,y,z) => {
    // 鼻梁条纹向额头收拢，眼眶保留浅毛，正脸不会被一整条黑纹横穿。
    const side=Math.abs(x);
    const cheek=stripes(z*52+Math.sin(y*15)*1.12+side*10,.27);
    const ridge=side*93-z*5+.73;
    const brow=s(Math.sin(ridge),-.12,.64);
    const mask=s(z,-.072,-.010)*(1-s(z,.165,.224))*s(y,-.069,.016)*(1-s(side,.065,.112));
    cheek.lerp(lightHide,mask).lerp(stripe,brow*mask*.91);
    const eyeMask=1-s(Math.hypot((z-.083)/.090,(y-.016)/.076),.62,1.04);
    return cheek.lerp(lightHide,.82*eyeMask*s(side,.046,.086));
  });
  const face=mesh(T, head, 'Sculpted striped head', headShape, painted);
  mesh(T, head, 'Round gray muzzle', sphere, muzzle, [0, -0.107, 0.218], [0.103, 0.080, 0.103]);
  mesh(T, jaw, 'Small lower zebra lip', small, ink, [0, -0.085, 0.101], [0.089, 0.056, 0.109]);

  const crest = [[0,.061,-.218],[0,.15,-.216],[0,.24,-.211],[0,.33,-.192],[0,.42,-.170],[0,.51,-.140],[0,.60,-.105],[0,.659,-.063]];
  tube(T, neckFrame, 'Short black crest base', crest, .032, ink, 20);
  crest.forEach(([x, y, z], index) => {
    const tuft = mesh(T, neckFrame, 'Raised crest tuft', small, index % 3 === 0 ? ivory : ink,
      [x,y+.015,z-.030],[.038,.065,.051]);
    tuft.rotation.x=-.43;
  });
  tube(T, tail, 'Hanging zebra tail', [[0, 0, 0], [0.025, -0.079, -0.104],
    [0.064, -0.255, -0.148], [0.069, -0.447, -0.142]], 0.019, ink);
  mesh(T, tail, 'Tail brush', small, ink, [0.067, -0.425, -0.143], [0.045, 0.128, 0.044]);

  const earSkin = closedShape(T, [
    [-0.022, 0, 0.025, 0.024], [0.021, 0, 0.055, 0.031],
    [0.075, -0.003, 0.039, 0.023, 0.012], [0.130, -0.013, 0.023, 0.018, 0.019],
    [0.172, -0.018, 0.006, 0.005, 0.020],
  ], 16).rotateX(-Math.PI / 2);
  const legShape = legPart(T, (x, y, z) =>
    stripes(z * 14.6 + Math.atan2(x,y)*.52 + .40*Math.sin(z*3.9), 0.19)
      .lerp(lightHide,.22+.20*s(z,.72,1.02)));
  const eyes = [];
  const ears = [];
  const legs = [];

  for (const sign of [-1, 1]) {
    const label = sign < 0 ? 'Left' : 'Right';
    const ear = group(T, head, label + ' zebra ear', [sign * 0.095, 0.129, -0.082]);
    mesh(T, ear, 'Sculpted zebra ear', earSkin, ink).scale.x = sign;
    const lining = mesh(T, ear, 'Pale inner ear', small, peach,
      [sign * 0.012, 0.080, 0.022], [0.024, 0.057, 0.013]);
    lining.rotation.z = sign * -0.12;
    ears.push({ sign, ear });
    eyes.push(eye(T, head, label + ' zebra eye', small, [sign * .103, .014, .086],
      sign * .99, iris, pupil, light, {face,rx:.042,ry:.047,depth:.011,tilt:-.41}));
    mesh(T, head, label + ' zebra nostril', small, nostril, [sign * 0.058, -0.085, 0.289],
      [0.020, 0.010, 0.012]);
    for (const front of [true, false]) {
      const leg = makeLeg(T, root, label + (front ? ' front' : ' rear') + ' zebra',
        legShape, painted, hoof, 'hoof', [0.081, 0.084, 0.111]);
      legs.push({ sign, front, leg });
    }
  }

  function pose({ time = 0, stride = 0, gait = 0, listen = 0, notice = 0, sleep = 0, call = 0, shake = 0 } = {}) {
    const rest = s(sleep, 0, 1);
    const moving = gait * (1 - rest);
    const voice = call * (1 - rest);
    const aware = listen * (1 - rest);
    const glance = notice * (1 - rest);
    const sway = Math.sin(stride) * moving;
    body.position.y = 0.785 + Math.sin(time * 3.15) * 0.006 + Math.abs(sway) * 0.016 - rest * 0.032;
    body.rotation.z = sway * 0.023 + shake*.045;
    neckFrame.rotation.set(.54+rest*.28+glance*.16+moving*Math.sin(stride*2)*.04,aware*.13+shake*.065,shake*.07);
    head.rotation.set(-neckFrame.rotation.x+rest*.28-voice*.095+glance*.16+Math.sin(stride*2)*moving*.052,
      aware * 0.40 + rest * 0.125 + shake*.31, aware * 0.12 + shake*.27);
    jaw.rotation.x = voice * 0.39;
    tail.rotation.y = Math.sin(time * 2.28) * (0.13 + moving * 0.18) * (1 - rest) + .46*shake;
    for (const { sign, ear } of ears) {
      ear.rotation.set(-0.025 - rest * 0.19 - glance * 0.13, sign * 0.13 + aware * 0.31,
        sign * (-0.13 + 0.07 * Math.sin(time * 2.2 + sign) * (1 - rest)));
    }
    for (const setEye of eyes) setEye(blink(time + 0.64, 4.9),rest,aware,-glance);

    for (const { sign, front, leg } of legs) {
      const phase = (stride + ((sign < 0) === front ? 0 : Math.PI)) % (Math.PI * 2);
      const lift = Math.max(0, Math.sin(phase)) * moving;
      // 落地半周沿地面反推，和状态机每半周前进的距离相抵。
      const along = forwardStep(phase) * moving;
      const x = sign * (front ? 0.175 : 0.188);
      const z = front ? 0.268 : -0.414;
      leg.place([x, 0.730 - rest * 0.033, z - 0.022],
        [x, 0.361 + lift * 0.081, z + (front ? -0.018 : 0.103) + along * 0.081],
        [x + sign * 0.006, lift * 0.145, z + along * Math.PI / 20],
        front ? 0.103 : 0.128, front ? 0.060 : 0.062, -lift * 0.13, sign * 0.05);
    }
  }

  pose();
  return { root, pose, head };
}

export function makeLion(T) {
  const root = group(T, null, 'Savanna male lion');
  const body = group(T, root, 'Lion torso', [0, 0.655, -0.125]);
  const head = group(T, body, 'Lion head', [0, 0.257, 0.465]);
  const jaw = group(T, head, 'Lion jaw', [0, -0.101, 0.103]);
  const tail = group(T, body, 'Lion tail', [0, 0.068, -0.664]);
  const sphere = new T.SphereGeometry(1, 24, 16);
  const small = new T.SphereGeometry(1, 14, 10);
  const polished = clay(T, '#fff', 0.70, true);
  const golden = clay(T, '#c99b62', 0.70);
  const sand = clay(T, '#e6bf85', 0.71);
  const cream = clay(T, '#edcf9d', 0.72);
  const maneShadow = clay(T, '#86513d', 0.76);
  const blush = clay(T, '#be8b79', 0.76);
  const nose = clay(T, '#74574f', 0.53);
  const mouth = clay(T, '#503433', 0.72);
  const tongue = clay(T, '#bd786d', 0.56);
  const ivory = clay(T, '#eadabd', 0.58);
  const iris = clay(T, '#ae8f52', 0.62);
  const pupil = clay(T, '#514237', 0.43);
  const light = clay(T, '#fff0d2', 0.50);
  const lightFur = new T.Color('#ebc68d');
  const back = new T.Color('#bd8751');
  const maneTop = new T.Color('#a76c4a');
  const maneDeep = new T.Color('#754838');
  const color = new T.Color();
  const s = T.MathUtils.smoothstep;

  const fur = paintSphere(T, (x, y, z) =>
    color.copy(lightFur).lerp(back, s(y, -0.45, 0.85) * 0.78));
  mesh(T, body, 'Continuous lion back and chest',closedShape(T,[
    [-.72,.003,.018,.030],[-.686,.015,.145,.165],[-.60,.027,.253,.25],
    [-.47,.043,.315,.291],[-.31,.032,.328,.303],[-.11,.022,.306,.308],
    [.09,.034,.306,.324],[.24,.055,.334,.35],[.37,.074,.339,.355],
    [.49,.081,.304,.325],[.60,.095,.227,.244],[.68,.11,.093,.131],[.70,.109,.024,.035]
  ],36,(x,y)=>color.copy(lightFur).lerp(back,s(y,-.25,.31)*.82)),polished);
  // 整片鬃毛沿脸侧垂向胸前。起伏和颜色共同描述毛束，嘴巴前方留出空间。
  const ridge=(x,y,z)=>{
    const a=Math.atan2(x,y);
    return Math.cos(10*a+.95*Math.sin(3*a)+z*1.5);
  };
  const maneCore = paintSphere(T, (x, y, z) => color.copy(maneDeep)
    .lerp(maneTop,.21+.58*s(y + z*.22,-.86,.88)+.15*ridge(x,y,z)),80,42);
  const manePoints=maneCore.attributes.position;
  for(let i=0;i<manePoints.count;i++){
    const x=manePoints.getX(i),y=manePoints.getY(i),z=manePoints.getZ(i);
    const curl=ridge(x,y,z),side=1-z*z;
    const fullness=1+.047*side*curl;
    const bib=s(-y,.12,.91);
    manePoints.setXYZ(i,x*.442*fullness*(1-.17*bib),
      y*(.37+.118*bib)*fullness-.014*side,z*.30-.036*bib+.019*curl*side);
  }
  maneCore.computeVertexNormals();
  const maneGroup = group(T, head, 'Lion mane', [0, -0.011, -0.050]);
  mesh(T,maneGroup,'Lion shoulder ruff',maneCore,polished);

  const face=mesh(T, head, 'Broad golden lion face', fur, polished, [0, 0.014, 0.125], [0.263, 0.226, 0.234]);
  const bridge=mesh(T, head, 'Lion bridge of nose', sphere, sand, [0, -0.025, 0.268], [0.170, 0.114, 0.105]);
  mesh(T, head, 'Rounded dark nose', small, nose, [0, -0.045, 0.363], [0.077, 0.042, 0.038]);
  mesh(T, jaw, 'Lion chin', sphere, cream, [0, -0.046, 0.059], [0.149, 0.061, 0.170]);
  const throat = mesh(T, head, 'Warm mouth interior', sphere, mouth);
  const tongueTip = mesh(T, jaw, 'Lion tongue', small, tongue, [0, 0.020, 0.163], [0.061, 0.016, 0.051]);
  const fangShape = closedShape(T, [
    [-0.013, 0, 0.022, 0.022], [0.019, 0, 0.019, 0.019],
    [0.049, 0, 0.010, 0.010], [0.062, 0, 0.003, 0.003],
  ], 12).rotateX(Math.PI / 2);
  const fangs = [];
  const eyes = [];
  const legs = [];
  const geometry = legPart(T);
  let pawContact, podContact;

  for (const sign of [-1, 1]) {
    const label = sign < 0 ? 'Left' : 'Right';
    const ear = group(T, head, label + ' round lion ear', [sign * 0.249, 0.267, 0.024]);
    mesh(T, ear, 'Golden ear rim', small, golden, [0, 0.018, 0], [0.097, 0.090, 0.057]);
    mesh(T, ear, 'Lion inner ear', small, blush, [0, 0.017, 0.048], [0.064, 0.057, 0.022]);
    eyes.push(eye(T, head, label + ' lion eye', small, [sign * .129, .067, .299],
      sign * .52, iris, pupil, light, {face:[face,bridge],rx:.062,ry:.067,depth:.016}));
    mesh(T, head, label + ' pale muzzle pad', sphere, cream, [sign * 0.087, -0.083, 0.323],
      [0.112, 0.069, 0.076]);
    tube(T,head,'Lion mouth corner',[[0,-.072,.378],[sign*.043,-.109,.390],
      [sign*.083,-.122,.390],[sign*.121,-.107,.390]],.0049,mouth);
    for (const [x, y, z] of [[0.104, -0.070, 0.396], [0.142, -0.078, 0.385], [0.119, -0.098, 0.394]]) {
      mesh(T, head, 'Fine muzzle marking', small, nose, [sign * x, y, z], [0.008, 0.007, 0.005]);
    }
    fangs.push(mesh(T, head, 'Rounded upper canine', fangShape, ivory, [sign * 0.100, -0.101, 0.321]));
    for (const front of [true, false]) {
      const leg = makeLeg(T, root, label + (front ? ' front' : ' rear') + ' lion',
        geometry, golden, sand, 'paw', [front ? 0.126 : 0.117, 0.073, front ? 0.160 : 0.147]);
      if (front) {
        if (sign > 0) {
          pawContact = group(T, leg.foot, 'Lion grass contact', [0, .058, .166]);
          podContact = group(T, leg.foot, 'Lion seed pod contact', [0, 0, .055]);
        }
        for (const n of [-1, 0, 1]) {
          mesh(T, leg.foot, 'Small front toe', small, sand, [n * 0.048, 0.035, 0.142],
            [0.039, 0.035, 0.051]);
        }
      }
      legs.push({ sign, front, leg });
    }
  }
  tube(T, tail, 'Curved lion tail', [[0, 0, 0], [0.051, -0.020, -0.171], [0.135, 0.031, -0.320],
    [0.156, 0.126, -0.419], [0.083, 0.189, -0.504]], 0.032, golden);
  mesh(T, tail, 'Lion tail tuft', small, maneShadow, [0.077, 0.191, -0.508],
    [0.061, 0.058, 0.097]).rotation.x = 0.28;

  function pose({ time = 0, stride = 0, gait = 0, roar = 0, stretch = 0,
    attention = 0, paw = 0, pawX = 0, pawY = 0, pawZ = 0, podFocus = 0, podPeek = 0, podReach = false } = {}) {
    const reaching = s(stretch, 0, 1);
    const voice = s(roar, 0, 1);
    const walk = gait * (1 - Math.max(reaching, voice, paw));
    const weight = Math.sin(stride) * walk;
    const rise = Math.sin(stride * 2) * walk * 0.024;
    body.position.set(weight * 0.017, 0.655 - reaching * 0.114 - podFocus * .076 + Math.sin(time * 3.1) * 0.008 + rise,
      -0.125 + reaching * 0.069 + podFocus * .060);
    body.rotation.set(reaching * 0.272 - voice * 0.052 + paw * .082 + podFocus * .13, 0, weight * 0.045 - paw * .063);
    head.position.set(0, 0.257 - reaching * 0.083 + voice * 0.028 - podFocus * .067 + podPeek * .056, 0.465 + reaching * 0.106);
    head.rotation.set(-voice * 0.18 - reaching * 0.11 + attention * .218 + podFocus * .17 - podPeek * .92,
      Math.sin(time * 1.55) * 0.031 * (1 - voice) + attention * .20 + podPeek * .37, -attention * .071 + podPeek * .082);
    maneGroup.rotation.x = 0.04 * reaching - 0.043 * voice;
    jaw.rotation.x = voice * 0.86;
    jaw.position.z = 0.103 + 0.105 * voice;
    // 口腔随下颌打开，下方鬃毛微退，远看也能辨认嘴形。
    throat.position.set(0, -0.134 - voice * 0.089, 0.274 + voice * 0.031);
    throat.scale.set(0.115 + voice * 0.014, 0.022 + voice * 0.091, 0.041);
    maneGroup.position.z=-.050-.030*voice;
    throat.visible = tongueTip.visible = voice > 0.055;
    for (const fang of fangs) fang.visible = voice > 0.091;
    tail.rotation.set(reaching * -0.093, Math.sin(time * 2.21) * (0.175 + reaching * 0.095) - weight * 0.16,
      reaching * -0.08);
    for (const setEye of eyes) setEye(blink(time + 1.4, 5.5)*(1-voice*.26),0,attention+podPeek,podPeek-podFocus);

    for (const { sign, front, leg } of legs) {
      const x = sign * (front ? 0.221 : 0.229);
      const z = front ? 0.368 : -0.480;
      const reach = front ? reaching : 0;
      const { travel, lift } = footfall(stride, (sign > 0 ? 0.5 : 0) - (front ? 0.22 : 0), 0.66);
      const advance = travel * walk * 0.158;
      const lifted = lift * walk * 0.103;
      const brush = front && sign > 0 ? paw : 0;
      const footX = T.MathUtils.lerp(x + sign * reach * 0.031, pawX, brush);
      const footY = T.MathUtils.lerp(lifted, pawY - (podReach ? 0 : .058), brush) + (podReach ? .20 : .10) * Math.sin(Math.PI * brush);
      const footZ = T.MathUtils.lerp(z + (front ? 0.048 : -0.031) + reach * 0.203 + advance, pawZ - (podReach ? .055 : .166), brush);
      leg.place([x + weight * 0.017, (front ? 0.638 : 0.604) - reaching * (front ? 0.205 : 0.077) - podFocus * (front ? .13 : .025) + rise,
        z + reach * 0.091 + (front ? podFocus * .070 : 0)],
        [x + sign * reach * 0.023 + (footX - x) * brush * .45,
          (front ? 0.295 : 0.265) - reach * 0.147 + lifted * 0.48 + footY * brush * .39,
          z + (front ? 0.027 : 0.111) + reach * 0.199 + advance * 0.49 + (footZ - z) * brush * .60],
        [footX, footY, footZ], front ? 0.135 : 0.176, front ? 0.108 : 0.106,
        -lift * walk * 0.27 * (1 - brush), sign * (0.074 + reach * 0.143) * (1 - brush));
    }
  }

  pose();
  return { root, pose, pawContact, podContact };
}
