function rig(T, parent, name, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.name = name;
  node.position.set(x, y, z);
  parent?.add(node);
  return node;
}

function clay(T, color, roughness = 0.64, vertexColors = false) {
  return new T.MeshStandardMaterial({ color, roughness, vertexColors });
}

function mesh(T, parent, name, geometry, material, center, scale) {
  const shape = new T.Mesh(geometry, material);
  shape.name = name;
  if (center) shape.position.set(...center);
  if (scale) shape.scale.set(...scale);
  shape.castShadow = true;
  shape.receiveShadow = true;
  parent.add(shape);
  return shape;
}

// 截面按局部 Z 排列，闭合端面让耳尖、羽尖也能随场景受光。
function sculpt(T, rings, sides, paint) {
  const positions = [];
  const indices = [];
  const colors = [];

  function vertex(x, y, z) {
    positions.push(x, y, z);
    if (paint) {
      const color = paint(x, y, z);
      colors.push(color.r, color.g, color.b);
    }
  }

  for (const [z, x, y, width, height] of rings) {
    for (let i = 0; i < sides; i++) {
      const angle = i * 2 * Math.PI / sides;
      vertex(x + width * Math.sin(angle), y + height * Math.cos(angle), z);
    }
  }

  const rear = positions.length / 3;
  const front = rear + 1;
  const last = (rings.length - 1) * sides;
  const [rearZ, rearX, rearY] = rings[0];
  const [frontZ, frontX, frontY] = rings.at(-1);
  vertex(rearX, rearY, rearZ - 0.001);
  vertex(frontX, frontY, frontZ + 0.001);

  for (let row = 0; row < rings.length - 1; row++) {
    for (let i = 0; i < sides; i++) {
      const a = row * sides + i;
      const b = row * sides + (i + 1) % sides;
      indices.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    indices.push(rear, i, next, front, last + next, last + i);
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  if (paint) geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function cord(T, parent, name, points, radius, material, segments = 8) {
  const path = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)));
  return mesh(T, parent, name, new T.TubeGeometry(path, segments, radius, 6, false), material);
}

// 头部按高度切片。眼面、闭眼弧和脸颊沿同一张曲面生长，侧面看不会凸成眼球。
function rabbitPortrait(T, head, fur, tones) {
  const { brown, toast, cream, innerEar, lining } = tones;
  const s = T.MathUtils.smoothstep;
  const { sin, cos, PI, abs, sqrt, max } = Math;
  const color = new T.Color(), blush = new T.Color('#f48c7a');
  const ivory = new T.Color(lining).lerp(new T.Color('#fff5dc'), .7);
  const face = new T.CatmullRomCurve3([
    [-.244,.006,.012],[-.224,.129,.109],[-.181,.242,.182],
    [-.115,.313,.226],[-.048,.334,.247],[.022,.324,.25],
    [.106,.301,.238],[.183,.262,.202],[.245,.186,.144],
    [.279,.101,.081],[.293,.007,.007]
  ].map(([y,x,z])=>new T.Vector3(x,y,z)),false,'centripetal').getPoints(44)
    .map(({x,y,z})=>[y,0,.004+.055*s(y,-.14,.29),x,z]);
  function surface(x,y) {
    let i=1;
    while (i<face.length-1 && y>face[i][0]) i++;
    const a=face[i-1],b=face[i],k=(y-a[0])/(b[0]-a[0]);
    const interp=j=>a[j]+(b[j]-a[j])*k;
    return interp(4)*sqrt(max(0,1-(x/interp(3))**2))-interp(2);
  }
  const headGeometry=sculpt(T,face,64,(x,depth,y)=>{
    const front=s(-depth,.02,.176),side=abs(x);
    const bridge=.018+.111*(1-s(y,-.131,.126));
    const blaze=(1-s(abs(x+.01*sin(y*16)),bridge*.33,bridge+.022))*(1-s(y,-.007,.205));
    const chin=1-s(y,-.22,-.05);
    const cheek=Math.exp(-(((side-.202)/.061)**2+((y+.075)/.038)**2));
    return color.copy(toast).lerp(brown,s(y,-.028,.284)*.86)
      .lerp(cream,max(.87*chin,.85*front*blaze))
      .lerp(blush,cheek*front*.78);
  }).rotateX(-PI/2);
  mesh(T,head,'Soft sculpted face',headGeometry,fur);

  const lip=clay(T,'#723d36',.74);
  const nose=clay(T,'#af5955',.57);
  const muzzle=rig(T,head,'Rabbit muzzle',0,-.047,.237);
  const mouth=rig(T,muzzle,'Rabbit bite point',0,-.016,.055);
  const patch=clay(T,ivory,.83);
  const noseGeometry=sculpt(T,[
    [-.014,0,.003,.025,.01],[.012,0,.006,.045,.028],
    [.036,0,.006,.041,.024],[.054,0,.006,.028,.017],[.058,0,.005,.005,.004]
  ],24);
  const noseVerts=noseGeometry.attributes.position;
  for(let i=0;i<noseVerts.count;i++){
    noseVerts.setX(i,noseVerts.getX(i)*(.56+.5*s(noseVerts.getY(i),-.022,.012)));
  }
  noseGeometry.computeVertexNormals();
  mesh(T,muzzle,'Rabbit nose',noseGeometry,nose,[0,-.002,.014]);
  cord(T,muzzle,'Short mouth crease',[[0,-.013,.065],[0,-.029,.066],[0,-.046,.063]],.0055,lip);
  const whiskers=clay(T,'#ffeed0',.85);
  for(const side of [-1,1]){
    mesh(T,muzzle,(side<0?'Left':'Right')+' cream cheek',new T.SphereGeometry(1,26,16),patch,
      [side*.071,-.043,-.009],[.109,.079,.067]);
    cord(T,muzzle,'Smile',[[0,-.04,.064],[side*.022,-.057,.062],[side*.055,-.06,.058],
      [side*.081,-.049,.059]],.006,lip,10);
    for(const angle of [-1,1]){
      const strand=cord(T,muzzle,'Fine whisker',[
        [side*.126,-.035+angle*.012,.045],[side*.207,-.025+angle*.024,.038],
        [side*.278,-.024+angle*.043,.021]],.0028,whiskers);
      strand.castShadow=false;
    }
  }

  const gloss=new T.MeshStandardMaterial({vertexColors:true,roughness:.34});
  const gleam=new T.MeshBasicMaterial({color:'#fffcf0'});
  const ink=clay(T,'#492423',.72);
  const dark=new T.Color('#23151d'), amber=new T.Color('#aa572e'), rim=new T.Color('#46232a');
  const glintShape=new T.SphereGeometry(1,14,10);
  function makeEye(sign) {
    const name=sign<0?'Left':'Right',cx=sign*.162,cy=.018,rx=.063,ry=.076;
    const socket=rig(T,head,name+' rabbit eye',cx,cy,surface(cx,cy));
    const eye=rig(T,socket,name+' blinking eye');
    const rings=12,sides=36,geo=new T.BufferGeometry();
    const points=[],indices=[],colors=[];
    // 用暖色的下虹膜和柔和的上眼线留住小尺寸下的神情。
    for(let i=0;i<=rings;i++)for(let j=0;j<sides;j++){
      const a=PI*2*j/sides,r=i/rings,dx=rx*r*sin(a),dy=ry*r*cos(a);
      points.push([dx,dy,.005+.018*(1-r*r)]);
      const iris=s(Math.hypot(dx/rx,(dy-.011)/ry),.50,.89);
      color.copy(dark).lerp(amber,iris*(1-s(dy,-.052,.035))).lerp(rim,s(r,.84,1));
      colors.push(color.r,color.g,color.b);
      if(i<rings){
        const b=i*sides+j,d=i*sides+(j+1)%sides;
        indices.push(b,d,b+sides,d,d+sides,b+sides);
      }
    }
    const pos=new T.Float32BufferAttribute(new Float32Array(points.length*3),3);
    geo.setIndex(indices);geo.setAttribute('position',pos);
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const lens=mesh(T,eye,'Gloss dark eye',geo,gloss);
    lens.frustumCulled=false;
    const highlights=[[-.018,.032,.016],[.021,-.019,.006]].map(([x,y,size])=>({
      x,y,light:mesh(T,eye,'Eye glint',glintShape,gleam,[0,0,0],[size,size,size*.64])
    }));
    const lids=Array.from({length:9},(_,i)=>{
      const x=(i-4)*.015,y=.021*(x/.06)**2-.016;
      return [x,y,surface(cx+x,cy+y)-socket.position.z+.005];
    });
    const closed=cord(T,socket,'Sculpted eyelid',lids,.0084,ink,12);
    let last=-1;
    return (openness,gaze,lift)=>{
      const open=Math.round(openness*48)/48;
      eye.visible=open>.16;
      closed.visible=!eye.visible;
      if(!eye.visible)return;
      if(last!==open){
        points.forEach(([x,y,z],i)=>{
          const dy=y*open;
          pos.setXYZ(i,x,dy,surface(cx+x,cy+dy)-socket.position.z+z*open);
        });
        pos.needsUpdate=true;geo.computeVertexNormals();last=open;
      }
      highlights.forEach(({x,y,light})=>{
        const dx=x+.008*gaze,dy=y+.006*lift;
        light.visible=open>.53;
        light.position.set(dx,dy*open,surface(cx+dx,cy+dy*open)-socket.position.z+
          (.006+.018*(1-(dx/rx)**2-(dy/ry)**2))*open);
      });
    };
  }

  // 一体的杯形耳廓，粉色绒面沿着耳根变浅。耳尖有一点回弯。
  const pink=new T.Color(innerEar).lerp(new T.Color('#fc8d80'),.64);
  const auricle=Array.from({length:31},(_,i)=>{
    const t=i/30,v=sin(PI*t)**.5;
    return [-.055+.577*t,.042*sin(t*2.6),.025*t+.065*t*t*t,
      .008+v*(.084+.033*t),.008+v*.047];
  });
  const shell=sculpt(T,auricle,32,(x,z,y)=>{
    const t=(y+.055)/.577;
    const side=abs(x-.042*sin(t*2.6));
    const mask=s(t,.16,.34)*(1-s(t,.84,.972))*(1-s(side,.046,.071))*(1-s(z-.025*t-.065*t**3,-.028,-.012));
    return color.copy(toast).lerp(brown,t*.87).lerp(cream,.24*(1-s(side,.07,.11)))
      .lerp(pink,mask);
  });
  const earVerts=shell.attributes.position;
  for(let i=0;i<earVerts.count;i++){
    const y=earVerts.getZ(i),t=(y+.055)/.577,x=earVerts.getX(i),z=earVerts.getY(i);
    const inner=(1-s(abs(x-.042*sin(t*2.6)),.015,.085))*(1-s(z-.025*t-.065*t**3,-.032,-.01));
    earVerts.setY(i,z+.035*inner*sin(PI*t));
  }
  shell.computeVertexNormals();shell.rotateX(-PI/2);
  function sideParts(sign,name){
    const ear=rig(T,head,name+' ear',sign*.123,.196,-.071);
    mesh(T,ear,name+' ear shell',shell,fur).scale.x=sign;
    ear.scale.y=sign<0?.956:1;
    return {ear,look:makeEye(sign)};
  }
  return {muzzle,mouth,sideParts};
}

export function makeRabbit(T, { back = '#ad7d60', middle = '#d5b28d', belly = '#f5e4c7',
  leg = '#cfa782', legShade = '#bd8d6c', lining = '#f1debf', innerEar = '#dca69a' } = {}) {
  const root = rig(T, null, 'Meadow rabbit');
  const body = rig(T, root, 'Rabbit torso', 0, 0.443, -0.082);
  const head = rig(T, body, 'Rabbit head', 0, 0.251, 0.243);
  const tail = rig(T, body, 'Cotton tail', 0, -0.020, -0.324);
  const sphere = new T.SphereGeometry(1, 20, 14);
  const fur = clay(T, '#ffffff', 0.74, true);
  const tan = clay(T, leg, 0.74);
  const flank = clay(T, legShade, 0.76);
  const fleece = clay(T, lining, 0.78);
  const faceLine = clay(T, '#af8978', 0.77);
  const brown = new T.Color(back);
  const toast = new T.Color(middle);
  const cream = new T.Color(belly);
  const color = new T.Color();
  const s = T.MathUtils.smoothstep;

  function torsoPaint(x, y, z) {
    const chest = s(z, .044, .253) * (1 - s(Math.abs(x), .14, .245));
    return color.copy(brown).lerp(toast, 1 - s(y, 0.03, 0.27))
      .lerp(cream, Math.max((1 - s(y, -.225, -.058)) * .88, chest * .91));
  }

  mesh(T, body, 'Rounded shoulders and haunch', sculpt(T, [
    [-0.402, 0, -0.042, 0.019, 0.027], [-0.377, 0, -0.030, 0.127, 0.133],
    [-0.318, 0, -0.018, 0.239, 0.218], [-0.226, 0, 0.004, 0.303, 0.269],
    [-0.108, 0, 0.006, 0.316, 0.283], [0.018, 0, 0.004, 0.289, 0.265],
    [.124,0,.002,.271,.266],[.222,0,.012,.247,.248],
    [.29,0,.031,.208,.216],[.356,0,.057,.161,.174],
    [.394,0,.071,.113,.115],[.417,0,.069,.052,.058],[.424,0,.07,.008,.012],
  ], 28, torsoPaint), fur);
  const { muzzle, mouth, sideParts } = rabbitPortrait(T, head, fur, { brown, toast, cream, innerEar, lining });
  mesh(T, tail, 'Tail base', sphere, tan, [0, 0.017, -0.040], [0.120, 0.106, 0.124]);
  mesh(T, tail, 'Cream tail tip', sphere, fleece, [0, .057, -.101], [.123, .117, .123]);

  const armProfile = [[.032,.038],[.064,.068],[.08,.084],[.089,.093],
    [.095,.097],[.092,.094],[.087,.092],[.081,.086],[.077,.077],
    [.077,.066],[.079,.063],[.081,.055],[.081,.05],
    [.077,.048],[.067,.041],[.052,.033],[.009,.007]];
  const armSides = 16;
  const legs = [];
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'Left' : 'Right';
    const { ear, look } = sideParts(sign, side);

    const armGeometry = sculpt(T, armProfile.map(([width, height], index) =>
      [index / (armProfile.length - 1), 0, 0, width, height]), armSides,
      (x,y,z)=>color.copy(toast).lerp(cream,.36+.64*s(z,.52,.82)));
    armGeometry.attributes.position.setUsage(T.DynamicDrawUsage);
    armGeometry.attributes.normal.setUsage(T.DynamicDrawUsage);
    armGeometry.boundingSphere = new T.Sphere(new T.Vector3(sign * 0.18, 0.26, 0.36), 0.64);
    const arm = mesh(T, root, side + ' foreleg', armGeometry, fur);
    const thigh = mesh(T, root, side + ' haunch', sphere, flank);
    const calf = mesh(T, root, side + ' hind shin', sphere, flank);
    const forepaw = rig(T, root, side + ' fore paw');
    const hindpaw = rig(T, root, side + ' hind paw');
    mesh(T, hindpaw, 'Long hind paw', sphere, fleece, [0, .008, .045], [.096, .047, .154]);
    for (const toe of [-1, 1]) {
      const start = toe * 0.022;
      cord(T, forepaw, 'Forepaw seam', [
        [start, .021, .123], [start, .032, .111], [start, .038, .094],
      ], 0.0026, faceLine, 4);
    }
    const upper = new T.Vector3();
    const joint = new T.Vector3();
    const hand = new T.Vector3();
    const curve = new T.CatmullRomCurve3([upper, joint, new T.Vector3(), new T.Vector3(), new T.Vector3()], false, 'centripetal');
    legs.push({ sign, ear, look, arm, thigh, calf, forepaw, hindpaw, upper, joint, hand, curve,
      hip: new T.Vector3(), knee: new T.Vector3(), heel: new T.Vector3() });
  }

  const direction = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  const unitX = new T.Vector3(1, 0, 0);
  const across = new T.Vector3();
  const around = new T.Vector3();
  const center = new T.Vector3();
  const sample = new T.Vector3();

  // 从肩膀一直蒙皮到趾尖，脚腕、白袜和趾缝共用同一只爪子的朝向。
  function bendArm(arm, curve, paw) {
    const points = arm.geometry.attributes.position;
    const [upper,,wrist,ball,toe] = curve.points;
    wrist.set(0,.068,-.019).applyQuaternion(paw.quaternion).add(paw.position);
    ball.set(0,.003,.036).applyQuaternion(paw.quaternion).add(paw.position);
    toe.set(0,-.007,.143).applyQuaternion(paw.quaternion).add(paw.position);
    for (const [row, [width, height]] of armProfile.entries()) {
      const t = row / (armProfile.length - 1);
      curve.getPoint(t, center);
      curve.getTangent(t, direction);
      around.crossVectors(direction, unitX).normalize();
      across.crossVectors(around, direction).normalize();
      for (let i = 0; i < armSides; i++) {
        const angle = i * 2 * Math.PI / armSides;
        sample.copy(center).addScaledVector(across, Math.sin(angle) * width)
          .addScaledVector(around, Math.cos(angle) * height);
        points.setXYZ(row * armSides + i, sample.x, sample.y, sample.z);
      }
    }
    points.setXYZ(points.count - 2, upper.x, upper.y, upper.z);
    points.setXYZ(points.count - 1, toe.x, toe.y, toe.z);
    points.needsUpdate = true;
    arm.geometry.computeVertexNormals();
  }

  function bone(shape, a, b, width, depth) {
    direction.subVectors(b, a);
    shape.position.copy(a).lerp(b, 0.51);
    shape.scale.set(width, direction.length() * 0.58 + 0.022, depth);
    shape.quaternion.setFromUnitVectors(up, direction.normalize());
  }

  const targetMouth = new T.Vector3(), currentMouth = new T.Vector3();
  function pose({ time = 0, index = 0, crouch = 0, air = 0, land = 0, peek = 0, listen = 0, sleep = 0,
    lean = 0, nibble = 0, watch = 0, biteX = 0, biteY = 0, biteZ = 0,weatherTrail=false } = {}) {
    root.userData.weatherTrail=weatherTrail;
    peek *= 1 - sleep;
    const squash = crouch * 0.128 + land * 0.092 + sleep * 0.158;
    const lift = air * 0.049;
    const breath = Math.sin(time * (3.2 - sleep * 1.2)) * (0.008-.005*sleep);
    const twitch = Math.sin(time * 13) * (0.004 + 0.008 * peek) * (1 - sleep);
    const attentive = Math.abs(listen) * (1 - sleep) * (1 - air);
    const settle = (1 - air) * (1 - sleep) * (1 - crouch) * (1 - land);
    body.position.set(0, .443 - .042 * settle - squash + lift + breath * (1 - air) * (1 - crouch), -.082 - crouch * .053);
    body.scale.set(1 + crouch * 0.066 + land * 0.1, 1 - 0.10 * crouch - 0.07 * land, 1 + air * 0.28);
    body.rotation.x = -air * 0.11 + crouch * 0.17 + land * 0.13 + lean * .18;
    const curious = (1-sleep)*(1-air)*(1-crouch)*(1-nibble);
    const tilt = .066*Math.sin(time*1.79 + .6)*curious;
    head.position.set(0, .271 + peek*.066 + attentive*.085 - sleep*.169 - lean*.042,
      .236 + peek*.056 + lean*.105 + sleep*.043);
    head.rotation.set(-.133 - peek*.13 - attentive*.16 + land*.17 + sleep*.24 + lean*.23,
      listen*-.34 + .088*Math.sin(time*1.27)*curious, listen*.13 - watch*.14 + tilt);
    muzzle.position.z = .237 + twitch*.51;
    tail.rotation.x = air*.39 - crouch*.16 + .14*curious*Math.sin(time*6.2);
    const blink = (time + index * 1.73) % 5.6;
    const openness = (1 - s(sleep,.13,.91)) * (1 - s(blink,5.35,5.46) + s(blink,5.48,5.6));

    for (const leg of legs) {
      const { sign, ear, look, upper, joint, hand, hip, knee, heel } = leg;
      // 先转一只耳朵，另一只稍后才跟上。熟睡时只保留呼吸。
      const flick = Math.max(0,Math.cos(time*2.1 + sign*.45))**10 * curious;
      const tip = sign === 1 ? .235 : 0;
      ear.rotation.set(-.025 - air*.89 - crouch*.30 + attentive*.22 - flick*.18 - sleep*1.39 - watch*.20,
        sign*(.19+listen*.27) + .12*flick,
        sign*(-.145-tip+listen*sign*.18-sleep*.3-.22*flick) + .046*Math.sin(time*3.1)*curious);
      look(openness,-listen+tilt*4,peek-lean);

      upper.set(sign * .109, .465 - .04*settle - squash + lift, .097 + air * .114);
      joint.set(sign * (.15 + .058 * air), .255 - squash * .51 + air * .109, .202 + air * .241);
      hand.set(sign * (.124 + .077 * air), .052 + air * .237, .301 + sign * .016 + air * .268 + lean * .045);
      hip.set(sign * .176, .362 + .128*settle - squash + lift, -.249 - air*.022 - crouch*.034);
      knee.set(sign * (0.25 + 0.035 * crouch - 0.027 * air), 0.172 - squash * 0.32 + air * 0.116, -0.064 - air * 0.450);
      heel.set(sign * (0.253 + crouch * 0.037 - air * 0.047), 0.040 + air * 0.236, -0.294 - air * 0.400);

      bone(leg.thigh, hip, knee, .15 + .024*settle - air*.032, .161 + .039*settle - air*.023);
      bone(leg.calf, knee, heel, 0.081, 0.077);
      // 踝部被脚掌包裹，压低身体时不能让小腿下缘穿过地面。
      leg.calf.position.y += .006 + .005 * sleep + .003 * crouch + .002 * land;
      leg.forepaw.position.copy(hand);
      leg.forepaw.rotation.set(air * 0.19, sign * (0.14 - air * 0.057), 0);
      bendArm(leg.arm, leg.curve, leg.forepaw);
      leg.hindpaw.position.copy(heel);
      leg.hindpaw.rotation.set(air * -0.24, sign * (0.247 + air * 2.25), 0);
    }
    if (nibble > 0) {
      // 用同一个真实吻尖对齐萝卜，嘴部、眼睛和头部一起送过去。
      root.updateWorldMatrix(true, true);
      targetMouth.set(biteX, biteY + Math.sin(time * 21) * .004, biteZ);
      root.localToWorld(targetMouth);
      body.worldToLocal(targetMouth);
      mouth.getWorldPosition(currentMouth);
      body.worldToLocal(currentMouth);
      head.position.addScaledVector(targetMouth.sub(currentMouth), nibble);
    }
  }

  pose();
  return { root, pose, mouth };
}

export function makeBird(T) {
  const root = rig(T, null, 'Woodland songbird');
  const body = rig(T, root, 'Bird chest', 0, 0.314, -0.02);
  const head = rig(T, body, 'Bird head', 0, 0.216, 0.146);
  const tail = rig(T, body, 'Bird tail', 0, -0.020, -0.257);
  const sphere = new T.SphereGeometry(1, 20, 14);
  const detail = new T.SphereGeometry(1, 14, 10);
  const painted = clay(T, '#ffffff', 0.68, true);
  const wingTone = clay(T, '#ffffff', 0.76, true);
  const bill = clay(T, '#d29a56', 0.57);
  const crease = clay(T, '#a97048', 0.76);
  const leg = clay(T, '#a57a57', 0.72);
  const claw = clay(T, '#70523d', 0.75);
  const pupil = clay(T, '#352d26', 0.37);
  const rim = clay(T, '#a57349', 0.57);
  const glint = clay(T, '#fff0d1', 0.46);
  const eyelidSkin = clay(T, '#bb905f', 0.71);
  const eyelidFold = clay(T, '#745746', 0.72);
  const back = new T.Color('#86735b');
  const down = new T.Color('#eee0be');
  const ginger = new T.Color('#d68052');
  const gold = new T.Color('#dfa76a');
  const wingShade = new T.Color('#796653');
  const wingLight = new T.Color('#b39671');
  const featherEdge = new T.Color('#a08669');
  const color = new T.Color();
  const s = T.MathUtils.smoothstep;

  function breastPaint(x, y, z) {
    const belly = 1 - s(y, -0.155, 0.060);
    const bib = s(z, -0.013, 0.175) * s(y, -0.144, -0.056);
    return color.copy(back).lerp(down, belly).lerp(ginger, bib * 0.95);
  }

  function headPaint(x, y, z) {
    const crown = s(y, -0.033, 0.149);
    const cheek = s(z, -0.093, 0.105) * (1 - s(y, -0.04, 0.067));
    return color.copy(gold).lerp(back, crown * 0.92).lerp(ginger, cheek * 0.77);
  }

  function wingPaint(x, y, z) {
    const shade = s(y, -0.079, 0.052) * (1 - 0.37 * s(z, 0.28, 0.54));
    return color.copy(wingShade).lerp(wingLight, shade);
  }

  function featherPaint(x, y, z) {
    return color.copy(wingShade).lerp(featherEdge, s(y, -0.007, 0.022))
      .lerp(wingLight, s(z, 0.109, 0.214) * 0.37);
  }

  mesh(T, body, 'Rounded breast', sculpt(T, [
    [-0.329, 0, -0.008, 0.008, 0.012], [-0.302, 0, -0.004, 0.050, 0.061],
    [-0.246, 0, 0.013, 0.103, 0.115], [-0.174, 0, 0.014, 0.145, 0.151],
    [-0.089, 0, 0.010, 0.172, 0.176], [0.002, 0, 0.001, 0.184, 0.184],
    [0.090, 0, -0.004, 0.173, 0.177], [0.159, 0, 0.001, 0.146, 0.157],
    [0.221, 0, 0.016, 0.103, 0.119], [0.262, 0, 0.032, 0.044, 0.062],
    [0.272, 0, 0.038, 0.008, 0.013],
  ], 28, breastPaint), painted);
  mesh(T, head, 'Rounded bird face', sculpt(T, [
    [-0.165, 0, -0.017, 0.013, 0.015], [-0.147, 0, -0.010, 0.079, 0.087],
    [-0.095, 0, 0.004, 0.123, 0.133], [-0.023, 0, 0.008, 0.151, 0.149],
    [0.047, 0, 0.007, 0.146, 0.140], [0.111, 0, -0.007, 0.123, 0.112],
    [0.156, 0, -0.019, 0.085, 0.078], [0.182, 0, -0.028, 0.043, 0.042],
    [0.192, 0, -0.031, 0.009, 0.015],
  ], 28, headPaint), painted);
  mesh(T, head, 'Short copper bill', sculpt(T, [
    [0.166, 0, -0.032, 0.035, 0.028], [0.188, 0, -0.032, 0.053, 0.033],
    [0.228, 0, -0.038, 0.035, 0.024], [0.273, 0, -0.044, 0.018, 0.013],
    [0.299, 0, -0.048, 0.003, 0.004],
  ], 18), bill);
  rig(T, head, 'Bill tip', 0, -0.048, 0.300);

  const wingGeometry = sculpt(T, [
    [-0.027, 0, 0.002, 0.024, 0.020], [0.045, -0.004, 0.000, 0.100, 0.055],
    [0.136, 0.014, -0.005, 0.124, 0.059], [0.237, 0.045, -0.020, 0.120, 0.050],
    [0.337, 0.080, -0.038, 0.100, 0.038], [0.432, 0.119, -0.057, 0.070, 0.025],
    [0.512, 0.172, -0.074, 0.035, 0.014], [0.540, 0.194, -0.077, 0.008, 0.006],
  ], 24, wingPaint).rotateY(Math.PI / 2);
  const featherGeometry = sculpt(T, [
    [-0.018, 0, 0.001, 0.016, 0.009], [0.036, 0.001, 0.000, 0.039, 0.017],
    [0.084, -0.002, -0.003, 0.041, 0.015], [0.143, -0.008, -0.012, 0.033, 0.012],
    [0.195, -0.017, -0.019, 0.019, 0.008], [0.218, -0.022, -0.024, 0.007, 0.003],
  ], 16, featherPaint);

  const tailTips = [];
  for (const fan of [-1, 0, 1]) {
    const tip = mesh(T, tail, 'Rounded tail feather', featherGeometry, wingTone,
      [fan * 0.039, -Math.abs(fan) * 0.012, -0.030], [1.22, 1.07, 1.44 - Math.abs(fan) * 0.18]);
    tailTips.push({ fan, tip });
  }

  const feet = [];
  const wings = [];
  const eyes = [];
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'Left' : 'Right';
    const eye = rig(T, head, side + ' bird eye', sign * 0.127, 0.024, 0.081);
    eye.rotation.set(-0.26, sign * 1.00, 0);
    const opening = rig(T, eye, side + ' bird eye opening');
    mesh(T, opening, 'Eye socket', detail, rim, [0, 0, 0], [0.048, 0.046, 0.027]);
    const iris = rig(T, opening, side + ' blinking eye', 0, 0.001, 0.015);
    mesh(T, iris, 'Glossy bird eye', sphere, pupil, [0, 0, 0], [0.039, 0.039, 0.022]);
    mesh(T, iris, 'Pin of light', detail, glint, [-0.013, 0.011, 0.020], [0.009, 0.008, 0.005]);
    const closedLid = rig(T, eye, side + ' bird closed eyelid');
    mesh(T, closedLid, 'Resting eyelid', detail, eyelidSkin, [0, 0, 0.003], [0.051, 0.044, 0.024]);
    const fold = cord(T, closedLid, 'Closed eyelid fold', [
      [-0.038, 0.008, 0.021], [-0.020, -0.006, 0.026],
      [0, -0.011, 0.028], [0.020, -0.006, 0.026], [0.038, 0.008, 0.021],
    ], 0.0037, eyelidFold);
    fold.castShadow = false;
    eyes.push({ opening, iris, closedLid });

    cord(T, head, side + ' beak seam', [
      [sign * 0.047, -0.041, 0.190], [sign * 0.034, -0.049, 0.230],
      [sign * 0.015, -0.052, 0.271],
    ], 0.0035, crease);

    const wing = rig(T, body, side + ' wing', sign * 0.138, 0.050, 0.018);
    const fan = rig(T, wing, side + ' feather fan');
    fan.scale.x = sign;
    mesh(T, fan, 'Cambered wing', wingGeometry, wingTone);
    for (let n = 0; n < 5; n++) {
      const feather = mesh(T, fan, 'Overlapping flight feather', featherGeometry, wingTone,
        [0.128 + n * 0.071, 0.004 - n * 0.013, -0.052 - n * 0.023],
        [1.15 - n * 0.057, 1, 1 - n * 0.050]);
      feather.rotation.set(-0.14, 2.85 - n * 0.075, -0.30);
    }
    wings.push({ sign, wing });

    const foot = rig(T, root, side + ' bird foot', sign * 0.092, 0, 0.011);
    cord(T, foot, 'Short bent leg', [[0, 0.208, -0.039], [0.005 * sign, 0.117, -0.023],
      [0.012 * sign, 0.059, -0.019], [0, 0.032, 0.011]], 0.017, leg);
    for (const fan of [-1, 0, 1]) {
      const zTip = 0.088 - Math.abs(fan) * 0.012;
      cord(T, foot, 'Gripping front toe', [
        [0, 0.036, 0.005], [fan * 0.022, 0.021, 0.041],
        [fan * 0.036, 0.008, zTip], [fan * 0.038, -0.022, zTip + 0.012],
      ], 0.009, leg, 9);
      cord(T, foot, 'Curved claw tip', [[fan * 0.038, -0.013, zTip + 0.008],
        [fan * 0.039, -0.026, zTip + 0.011], [fan * 0.037, -0.030, zTip + 0.004]], 0.0052, claw, 5);
    }
    cord(T, foot, 'Opposed back toe', [[0, 0.038, -0.001], [sign * 0.029, 0.019, -0.053],
      [sign * 0.036, -0.009, -0.071], [sign * 0.029, -0.026, -0.068]], 0.009, leg);
    feet.push({ sign, foot });
  }

  function pose({ time = 0, flap = 0, flight = 0, peck = 0, look = 0, sleep = 0,preen=0 } = {}) {
    const open = s(flight, 0.015, 0.48);
    const grounding = 1 - open;
    const dip = peck * grounding;
    // 缩头和呼吸只改变上身，枝面上的脚爪使用同一组接触坐标。
    const resting = s(sleep, 0, 1) * grounding * (1 - peck);
    const attention = grounding * (1 - dip) * (1 - resting) * (1 - Math.min(1, Math.abs(look)));
    const scan = Math.sin(time * 2.08 + .61) * attention;
    const breath = Math.sin(time * 4.7) * 0.005 * (1 - dip) * (1 - resting)
      + Math.sin(time * 2.2) * 0.003 * resting;
    body.position.y = 0.314 - dip * 0.105 + 0.040 * open - 0.023 * resting + breath;
    body.rotation.set(dip * 0.59 - open * 0.13 + resting * 0.11, 0, -open * look * 0.10);
    head.position.set(-resting * 0.029, 0.216 - resting * 0.050, 0.146 - resting * 0.085);
    head.rotation.set(dip * 0.42 + open * 0.099 + resting * 0.48+preen*.34,
      look * 0.36 * (1 - dip * 0.78) * (1 - resting) - resting * 0.85 + .11 * scan+preen*1.06,
      look * 0.13 * grounding * (1 - resting) + resting * 0.16 - .048 * scan);
    tail.rotation.x = 0.15 + open * 0.16 - dip * 0.09 - resting * 0.028 + .028 * scan;

    for (const { fan, tip } of tailTips) {
      tip.rotation.y = Math.PI + fan * (0.139 + open * 0.219);
    }
    for (const { sign, wing } of wings) {
      wing.position.x = sign * (0.115 + open * 0.023 - resting * 0.005);
      wing.rotation.set(open * -0.08, sign * (1.22 - open * 1.10 + resting * 0.055),
        sign * (grounding * -0.26 + open * (flap * 1.08 + 0.11) - resting * 0.065+(sign>0?preen*.24:0)));
    }
    for (const { sign, foot } of feet) {
      foot.position.set(sign * (0.092 - open * 0.024), open * 0.148, 0.011 - open * 0.202);
      foot.rotation.set(-open * 0.81, sign * grounding * 0.07, 0);
    }

    const blink = (time + 1.1) % 4.8;
    const blinkHeight = blink > 4.66 ? 1 - 0.94 * Math.sin(Math.PI * (blink - 4.66) / 0.14) : 1;
    for (const { opening, iris, closedLid } of eyes) {
      opening.scale.y = Math.max(0.012, 1 - resting);
      opening.visible = resting < 0.98;
      iris.scale.y = blinkHeight;
      closedLid.visible = resting > 0.40;
      closedLid.scale.y = 0.48 + 0.52 * s(resting, 0.40, 0.98);
    }
  }

  pose();
  return { root, pose };
}
