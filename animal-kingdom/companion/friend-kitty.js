import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// 只在同行版构建中接入。脚印、点按中心、休息阴影始终读取同一只猫的坐标。
// 小猫半途收到捉迷藏邀请，先从花丛右边跑过去，回程仍用原游戏记录的脚印。
export const patches={
 'orchard-state.js':[
  // 空出猫掌和小朋友之间的草地。花朵、蝴蝶的降落点和点击区共用同一坐标。
  ['{ x: 1.34, y: .76, z: 7.23 }, { x: 1.52, y: .76, z: 8.15 }',
   '{ x: 1.22, y: .76, z: 7.23 }, { x: -.23, y: .76, z: 9.94 }'],
  ['butterflyShelter: {x:1.58,y:.92,z:7.30}', 'butterflyShelter: {x:1.38,y:.92,z:7.22}'],
  ["const age = time - catCallAt;",`if(cat.followFriend?.(dt,night,sleepStep,time-catCallAt)){
      catRoutine.speed=0;catGlance=null;
      catToy.step(dt);return;
    }
    const age = time - catCallAt;`]
 ],
 'cat-hide.js':[
  ['path=[flank,back,','path=[...(cat.returnTrail?.()??[]),flank,back,']
 ],
 'orchard-actors.js':[
  ['const pawX=leading?toyPawX:', 'const pawX=toySide===0?sign*toyPawX:leading?toyPawX:']
 ]
};

const {smoothstep:s,lerp,clamp}=T.MathUtils;
const {abs,cos,sin,atan2,PI,hypot,min,max}=Math;
const V=(...p)=>new T.Vector3(...p);
const blend=(from,to,dt,k=9)=>lerp(from,to,1-Math.exp(-dt*k));
const pulse=(age,start,crest,end)=>s(age,start,crest)*(1-s(age,crest,end));
const delta=(to,from)=>atan2(sin(to-from),cos(to-from));
const yarnRadius=.188;

// 横屏滚到右脚旁，竖屏停在前方一步，避开前排的花。
export function yarnTarget(out,actor){
 const {x,z}=actor.root.position;
 return z>10?out.set(x+.35,0,z-.56):out.set(x+.89,0,z+.06);
}

function mesh(geo,color){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.83}));
 m.receiveShadow=m.castShadow=true;return m;
}

// 分三束顺着球面卷绕，每束并为一个网格，转动时纹理随接地点一起走。
function makeYarn(){
 const ball=new T.Group();ball.name='小猫的覆盆子毛线球';
 ball.add(mesh(new T.SphereGeometry(.173,26,18),'#ab3551'));
 for(const [i,color] of ['#e54c66','#ff8590','#ffd6a3'].entries()){
  const wraps=[];
  for(let j=-3;j<=3;j++){
   const radius=.171+i*.003,offset=j*.029;
   const g=new T.TorusGeometry(Math.sqrt(radius**2-offset**2),.012,6,36);
   g.translate(0,0,offset);
   g.rotateY(.87+i*.15);g.rotateX(.51+i*1.13);g.rotateZ(-.18+i*1.9);
   wraps.push(g);
  }
  ball.add(mesh(mergeGeometries(wraps),color));
  for(const g of wraps)g.dispose();
 }
 return ball;
}

// 被子直接挂在猫背骨架下。一片微弯的阔叶避开脸颊、后脚和尾根，随呼吸起伏。
function makeLeaf(){
 const branch=new T.Group();branch.name='晚安小叶被';
 const post=(u,v)=>{
  const k=Math.sin(PI*u)**.49;
  const x=.29*v*k;
  const h=.247-.016*u+.023*sin(PI*u)-.17*(x/.29)**2;
  return V(x+.012*sin(u*PI*2),h,-.51+.66*u);
 };
 const pos=[],color=[],index=[];
 const green=new T.Color('#69af61'),gold=new T.Color('#c8e982');
 for(let j=0;j<=24;j++)for(let i=0;i<=14;i++){
  const u=j/24,v=(i-7)/7;
  pos.push(...post(u,v).toArray());
  color.push(...green.clone().lerp(gold,.75*u+.17*(1-abs(v))).toArray());
  if(i>0&&j>0){
   const b=j*15+i;
   index.push(b-16,b-1,b,b-16,b,b-15);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setIndex(index);geo.computeVertexNormals();
 const leaf=mesh(geo,'white');leaf.material.vertexColors=true;leaf.material.side=T.DoubleSide;branch.add(leaf);
 const ribs=[];
 function rib(from,to,side,r){
  const path=Array.from({length:12},(_,i)=>post(lerp(from,to,i/11),side*i/11));
  ribs.push(new T.TubeGeometry(new T.CatmullRomCurve3(path),16,r,5));
 }
 rib(.01,.99,0,.008);
 for(const sign of [-1,1])for(const u of [.12,.32,.52,.72])rib(u,u+.13,sign*.88,.005);
 branch.add(mesh(mergeGeometries(ribs),'#d6ec8a'));
 for(const g of ribs)g.dispose();
 branch.visible=false;return branch;
}

// 两条路线共用花丛右侧的空地。竖屏还需绕开画面下方的虞美人和小兔子的跑道。
const beds=[{x:2.57,z:6.56},{x:2.43,z:8.47},{x:1.48,z:9.16},{x:1.28,z:10.96},{x:2.09,z:12.25}];

export function makeKitty({scene,cat,orchard,groundHeight}){
 const state=orchard.cat,root=cat.root,body=root.getObjectByName('Cat body');
 const ball=makeYarn(),leaf=makeLeaf(),previous=V(),axis=V(),start=V(),goal=V();
 body.add(leaf);scene.add(ball);ball.visible=false;
 const whiskers=cat.head.children.filter(m=>m.name==='Splayed whisker')
  .map(m=>({m,base:m.geometry.parameters.path.getPointAt(0)})).filter(w=>w.base.x<0);
 const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x4d361e,transparent:true,opacity:.24,depthWrite:false}));
 shadow.rotation.x=-PI/2;shadow.visible=false;scene.add(shadow);
 let path=0,bed=0,play=false,route=null,arrived=false,nap=0,awakeAt=-1,stretch=0,fold=0;
 let cuddle=false,reply=0,lastPhase='idle',rolled=false,launch=0,aimYaw=0;
 const trail=()=>beds.slice(1,Math.ceil(path)).reverse();
 function heading(to){return atan2(to.x-state.x,to.z-state.z);}
 // 按脚下实际弧长推动步幅。中途切回白天可沿走过的路线转身回家，不瞬移。
 function follow(dt,night,sleepStep,callAge){
  const sleeping=night&&cuddle;
  const target=sleeping?bed:0;
  if(!night&&play&&state.sleep<.02&&orchard.toy.phase==='rest'&&!state.friendSpot){
   const change=clamp(delta(aimYaw,state.yaw),-5*dt,5*dt);
   state.yaw+=change;
   state.stride+=abs(change)*1.45;
   state.gait=blend(state.gait,dt?abs(change)/(dt*6):0,dt,11);
   state.lookDown=state.lookUp=state.look=state.paw=state.stretch=state.sleep=0;
   return true;
  }
  if((!sleeping&&path===0)||orchard.toy.phase!=='rest')return false;
  if(!night&&state.sleep>.01)awakeAt=state.time;
  const waking=!night&&awakeAt>=0&&state.time-awakeAt<1.33;
  const allowWalk=state.sleep<=.012&&!waking&&!play&&!state.friendSpot&&callAge>1.35;
  const oldYaw=state.yaw;
  let distance=0;
  if(path!==target&&allowWalk){
   const direction=Math.sign(target-path);
   const i=direction>0?Math.floor(path)+1:Math.ceil(path)-1;
   const dest=beds[i],gap=hypot(state.x-dest.x,state.z-dest.z);
   const turn=delta(heading(dest),oldYaw);
   state.yaw+=clamp(turn,-dt*4.2,dt*4.2);
   distance=min(gap,dt*(direction===1?1.25:1.37)*max(0,cos(turn))**5);
   if(gap-distance<.002){
    state.x=dest.x;state.z=dest.z;path=i;
   }else{
    state.x=lerp(state.x,dest.x,distance/gap);state.z=lerp(state.z,dest.z,distance/gap);
    path=lerp(path,i,distance/gap);
   }
  }
  if(path===target&&allowWalk){
   state.yaw+=clamp(delta(target?-1.06:-.12,state.yaw),-dt*4,dt*4);
  }
  // 清晨刚起身就开始找人时，先留在原地和孩子对望。
  if(!night&&state.friendSpot){
   state.yaw+=clamp(delta(heading(state.friendSpot),oldYaw),-dt*2.65,dt*2.65);
  }
  arrived=sleeping&&path===target&&abs(delta(-1.06,state.yaw))<.06;
  const travel=distance+.107*abs(state.yaw-oldYaw);
  state.stride+=travel*(2*PI/.41);
  state.gait=blend(state.gait,dt?min(1,travel/(dt*1.15)):0,dt,14);
  state.sleep=sleepStep(state.sleep,arrived,dt);
  state.look=blend(state.look,0,dt);
  state.lookDown=blend(state.lookDown,0,dt);
  state.lookUp=blend(state.lookUp,waking?.6:0,dt);
  stretch=waking?pulse(state.time-awakeAt,0,.61,1.30):0;
  state.stretch=max(stretch,night?0:sin(PI*clamp(callAge/1.34,0,1)));
  state.paw=night?0:sin(PI*clamp((callAge-.14)/1.04,0,1));
  return true;
 }
 Object.defineProperties(state,{
  followFriend:{value:follow,configurable:true},returnTrail:{value:trail,configurable:true}
 });

 // 先让前掌正对脚边。离爪瞬间锁定滚动方向，球纹转角等于路程除以半径。
 function yarn(ctx){
  const a=ctx.sessionAge??ctx.age;
  const entry=lastPhase!=='invite'&&lastPhase!=='listen'&&lastPhase!=='answer';
  if(entry){
   route=null;launch=0;ball.quaternion.identity();
  }
  if(ctx.anchor)goal.copy(ctx.anchor);else yarnTarget(goal,ctx.actor);
  const close=path>0;
  // 清晨还没走回去就按小鼓时，猫在平时停球的位置附近。球改放在两者前方，留出翻身余量。
  if(close&&hypot(state.x-goal.x,state.z-goal.z)<1.05){
   goal.x=min(goal.x,state.x-.47);goal.z=state.z+1.12;
  }
  goal.y=0;
  const dist=hypot(state.x-goal.x,state.z-goal.z);
  aimYaw=close?-.26:heading(goal)-Math.asin(.13/max(.66,dist));
  if(route&&route.distanceToSquared(goal)>.0025)route=null;
  if(!route){
   if(!close&&(abs(delta(aimYaw,state.yaw))>.001||state.sleep>.05))return;
   launch=a;
   start.set(.13,0,.655);root.localToWorld(start);
   start.y=0;route=goal.clone();
   previous.copy(start);
  }
  const t=a-launch;
  const roll=clamp((t-.37)/clamp(.83+start.distanceTo(route)*.14,1.06,1.63),0,1);
  const progress=close?1:roll*(2-roll);
  ball.position.lerpVectors(start,route,progress);
  const bounce=ctx.quiet||progress<1?0:.15*ctx.pulse;
  const release=ctx.phase==='invite'?1-s(ctx.age,ctx.inviteLength-.55,ctx.inviteLength):1;
  const scale=s(t,0,.20)*release;
  const height=groundHeight(ball.position.x,ball.position.z)+.006;
  ball.position.y=height+scale*yarnRadius+bounce;
  ball.visible=shadow.visible=scale>.002;
  ball.scale.setScalar(scale);
  axis.set(ball.position.z-previous.z,0,previous.x-ball.position.x);
  const speed=axis.length();
  if(speed>.00001&&!close)ball.rotateOnWorldAxis(axis.normalize(),speed/yarnRadius);
  previous.copy(ball.position);
  shadow.position.copy(ball.position);shadow.position.y=height;
  shadow.scale.setScalar(scale*.19);shadow.material.opacity=.24*(1-bounce*3);
 }

 // 连按时在原地侧躺，爪、耳和尾巴用同一副骨架。沿当前网格求最低点，避免翻身时悬空。
 function flop(amount){
  const angle=2.13*amount;
  root.rotation.order='YXZ';root.rotation.z=angle;
  const dx=sin(angle)*.38;
  root.position.x=state.x+dx*cos(state.yaw);root.position.z=state.z-dx*sin(state.yaw);
  cat.head.rotation.z-=angle*.67;
  cat.head.position.y-=.112*amount;cat.head.position.x+=.054*amount;
  // 贴地侧的胡须从毛囊处弯向脸侧，不能拿须尖撑起整只猫。
  for(const {m,base} of whiskers){
   m.rotation.z=-.62*amount;
   m.position.copy(base).applyQuaternion(m.quaternion).negate().add(base);
  }
  root.updateWorldMatrix(true,true);
  let low=Infinity;
  root.traverseVisible(node=>{
   if(!node.isMesh)return;
   const m=node.matrixWorld.elements,p=node.geometry.attributes.position.array;
   for(let i=0;i<p.length;i+=3)low=min(low,m[1]*p[i]+m[5]*p[i+1]+m[9]*p[i+2]+m[13]);
  });
  root.position.y+=state.y+.004-low;rolled=true;
 }
 function resetRoll(){
  if(rolled){
   for(const {m} of whiskers){m.rotation.z=0;m.position.set(0,0,0);}
   root.rotation.z=0;root.position.set(state.x,state.y,state.z);rolled=false;
  }
 }
 function animate(ctx){
  const {dt,phase,elapsedSinceLastBeat:t=0}=ctx;
  const rolling=ctx.burst&&phase==='answer'&&!ctx.quiet?s(t,.31,.70)*(1-s(t,.96,1.37)):0;
  fold=blend(fold,rolling,dt,32);
  const raised=phase==='answer'?s(ctx.age,0,.14)*(1-s(t,.29,.59)):0;
  reply=blend(reply,raised,dt,36);
  const power=ctx.pulse||0,working=reply*(1-fold);
  const push=route&&phase!=='answer'&&path===0?pulse((ctx.sessionAge??ctx.age)-launch,.02,.37,.66):0;
  const attention=phase==='invite'?pulse(ctx.age,1.82,2.58,4.87):.20;
  cat.pose({...state,voice:ctx.voice||0,
    paw:fold*(.45+.41*sin(ctx.time*22)),look:-(.22+.4*attention)*(1-fold),
    lookUp:attention,lookDown:push,
    toyReach:push,toySide:push>0?1:0,
    toyRear:working*(.65+.15*power),toyBrace:working,
    toyPawX:push>.001?.13:.257-.20*power,
    toyPawY:push>.001?.206:.517+.14*power,
    toyPawZ:push>.001?.445:.445-.033*power});
  if(fold>.002)flop(fold);
 }
 function clear(){
  resetRoll();ball.visible=shadow.visible=leaf.visible=false;
  route=null;play=cuddle=false;lastPhase='idle';reply=fold=nap=0;
 }
 function tick(ctx){
  if(ctx.mode!=='orchard'){clear();return;}
  resetRoll();
  const {phase,actor,nightGoal}=ctx;
  const free=orchard.catHide.phase==='idle'&&orchard.toy.phase==='rest';
  if(nightGoal&&phase==='night'){
   if(lastPhase!=='night'){
    bed=actor.root.position.z>10?4:2;
    cuddle=path>0||state.sleep<.2;
   }
  }else cuddle=false;
  play=!nightGoal&&free&&['invite','listen','answer'].includes(phase);
  nap=nightGoal&&free?s(state.sleep,.55,.95):0;
  // 打盹时仍可看清合上的眼线。
  if(state.sleep>.01)cat.head.rotation.x-=.15*s(state.sleep,.12,.88);
  leaf.visible=nap>.005;
  if(leaf.visible){
   leaf.scale.set(.16+.84*nap,1,nap);
   leaf.position.set(0,.105*(1-nap),-.27*(1-nap));
   leaf.rotation.z=(1-nap)*.26;
  }
  ball.visible=shadow.visible=false;
  if(play){
   yarn(ctx);animate(ctx);
  }else{
   route=null;fold=reply=0;
  }
  lastPhase=play||phase==='night'?phase:'idle';
 }
 const inspect=()=>({ball:ball.visible?ball.position.toArray():null,blanket:nap,
  atBed:arrived&&cuddle,path,roll:fold,paws:reply,stretch});
 return {tick,clear,inspect};
}
