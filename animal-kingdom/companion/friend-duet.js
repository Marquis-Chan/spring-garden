import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makePrize} from './friend-props.js';

const {smoothstep:S,lerp,clamp}=T.MathUtils;
const {sin,cos,PI}=Math;
const vec=()=>new T.Vector3();
const windowed=(t,a,b,c,d)=>S(t,a,b)*(1-S(t,c,d));

// 羽轴、细羽枝、眼斑和叶尖小花合成各自的网格，旋转时有真实厚度。
function keepsake(blue){
 const model=blue?new T.Group():makePrize('leaf');
 const pieces=[];
 function bead(rgb,x,y,z,w,h,d,angle=0){
  const geo=new T.SphereGeometry(1,12,9).scale(w,h,d).rotateZ(angle).translate(x,y,z);
  const v=geo.attributes.position,c=new T.Color(rgb),buf=new Float32Array(v.count*3);
  for(let i=0;i<v.count;i++)c.toArray(buf,i*3);
  geo.setAttribute('color',new T.BufferAttribute(buf,3));
  pieces.push(geo);
 }
 if(blue){
  bead(0xffdc88,-.007,-.065,-.003,.011,.228,.012,-.081);
  for(const side of [-1,1]){
   for(let i=0;i<11;i++){
    const t=i/10,h=.035+.042*sin(t*2.65),x=.019+sin(t*2.16)*.067;
    bead(i%2?0x119a95:0x4ac8ad,.020*t-.012+side*x*.55,-.187+.366*t,.001,.019,h,.013,-side*(.67-.19*t));
   }
  }
  bead(0x028174,.011,.137,.004,.119,.152,.022,-.10);
  bead(0xffc260,.012,.145,.023,.098,.115,.019,-.103);
  bead(0x60eee4,.012,.149,.036,.081,.097,.019);
  bead(0x1569ba,.011,.165,.047,.060,.071,.018);
  bead(0x233767,.009,.172,.059,.037,.043,.015);
  bead(0xfff5da,-.004,.192,.071,.011,.012,.009);
 }else{
  for(let i=0;i<5;i++){
   const a=2*PI*i/5;
   bead(0xffce42,.047*sin(a)-.013,.047*cos(a)+.036,.037,.034,.048,.024,-a);
  }
  bead(0xfff0aa,-.013,.036,.059,.034,.035,.022);
 }
 const geo=mergeGeometries(pieces);
 for(const part of pieces)part.dispose();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,emissive:blue?0x0b343d:0x473308,emissiveIntensity:.28});
 model.add(new T.Mesh(geo,mat));model.name=blue?'邀请的小眼斑羽':'夹着雏菊的嫩叶';
 return model;
}

// 一只会收拢翅膀的暖色萤火虫。夜里从掌心飞向睡着的朋友，清晨再回来。
function lantern(){
 const root=new T.Group(),sphere=new T.SphereGeometry(1,12,9);
 const dot=(parent,c,x,y,z,r,h=r,d=r,opacity=1)=>{
  const m=new T.Mesh(sphere,new T.MeshBasicMaterial({color:c,transparent:opacity<1,opacity,depthWrite:opacity===1}));
  m.position.set(x,y,z);m.scale.set(r,h,d);parent.add(m);return m;
 };
 const belly=dot(root,0xffed84,0,-.029,0,.047,.062,.046);
 const haze=dot(root,0xffe876,0,-.03,0,.108,.112,.1,.20);
 dot(root,0xffdf73,0,-.031,0,.159,.166,.145,.074);
 dot(root,0x5a4027,0,.033,0,.032);
 const wings=[-1,1].map(s=>{
  const a=new T.Group();root.add(a);
  dot(a,0xfffbd0,s*.043,.035,0,.036,.063,.012,.76).rotation.z=-s*.84;
  return a;
 });
 return {root,pose(t,k,quiet){
  const f=quiet?0:k*.79*sin(26*t);
  wings[0].rotation.z=-.69+f;wings[1].rotation.z=.69-f;
  haze.scale.setScalar(quiet?.105:.104+.015*sin(4*t));
  belly.scale.x=.046+(quiet?0:.005*sin(4*t));
 }};
}

// 牧场里的模型会整群进屋。先选不重复的朋友，下雪时只去窗前，
// 直到小狗实际出门巡逻才让其中一只去陪它，不去追已经藏在谷仓里的骨架。
function ranchGuests(world){
 const ranch=world.ranch;
 const height={cow:.51,lamb:.41,hen:.41,rooster:.46,chick:.35,dog:.47};
 const animals=ranch.animals.map(a=>({who:'ranch-'+a.kind+'-'+a.index,actor:a,locate(out){
  out.copy(world.ranchAt(a.kind,a.index));out.y+=height[a.kind];
 }}));
 const dog=animals.find(h=>h.actor.kind==='dog');
 const windows=[-1,1].map(side=>({who:side<0?'barn-left':'barn-right',
  locate(out){
   // 两颗光点落在木板的深色背景前，不和明亮的窗棂连成一片。
   out.copy(world.ranchLamp(side));out.x+=side*.18;out.y+=.075-side*.025;
  }
 }));
 function assign(visits){
  const patrol=visits.find(v=>v.host===dog)??visits[0];
  // 近左窗的去左窗，避免一起改变目标时迎面撞上。
  const ordered=visits.slice().sort((a,b)=>a.host.actor.x-b.host.actor.x);
  ordered.forEach((v,i)=>{
   v.window=windows[ordered.length===1&&v.host.actor.x>0?1:i];
   v.patrol=v===patrol;
   v.end=vec();
  });
 }
 // 小狗刚离开室内时模型已经显示，但头还在门洞里。等门合上再飞过去。
 const patrol=()=>ranch.roomsOpen&&!ranch.snowRest&&!ranch.door&&!dog.actor.inside&&!dog.actor.sheltered&&dog.actor.sleep<.18;
 function locate(v,out,time,up){
  const target=ranch.snowRest||ranch.roomsOpen||v.host.actor.inside?
   (v.patrol&&patrol()?dog:v.window):v.host;
  target.locate(out);
  if(v.target&&target!==v.target){
   // 飞到半路切换雪天，从现在的位置转向。灯已经熄灭时直接从新位置亮起。
   v.turnAt=time;v.from=v.end.clone();
   v.duration=v.size<.15?0:clamp(v.from.distanceTo(out)*.19,.83,2.12);
  }
  v.target=target;
  if(v.duration&&time<v.turnAt+v.duration){
   const p=S(time-v.turnAt,0,v.duration);
   out.lerp(v.from,1-p).addScaledVector(up,.33*sin(PI*p));
  }
  v.end.copy(out);
 }
 return {animals,assign,locate,patrol};
}

// 每次拜访只抽一次。两只错开半拍，各有各的目的地，天亮沿原路回到掌心。
function makeFireflies({scene,camera,asia,peacock,rainforest,sloth,orchard,family,world,random=Math.random}){
 const bugs=[lantern(),lantern()];
 for(const {root} of bugs){root.name='晚安小萤火';root.visible=false;scene.add(root);}
 const up=vec(),side=vec(),front=vec(),source=vec(),end=vec(),tmp=vec();
 const crown=peacock.root.getObjectByName('Upright crown quills');
 // 树上的朋友读实时骨架，草地和池塘则跟随各自动物的世界坐标。
 const at=(who,actor,height,offset=0)=>({who,locate(out){
  out.set(actor.x,actor.y+height,actor.z+offset);
 }});
 // 牧场也有一只柯基，同名骨骼必须从本场景的动物身上找。
 const head=(who,model,name,height,actor,fallback)=>{
  const joint=scene.children.find(c=>c.name===model)?.getObjectByName(name);
  return joint?{who,locate(out){joint.getWorldPosition(out);out.y+=height;}}:at(who,actor,fallback);
 };
 const hosts={
  asia:[{who:'peacock',locate(out){crown.localToWorld(out.set(0,.325,-.01));}},
    head('tiger','Bengal tiger','Tiger head',.42,asia.tiger,1.22),
    head('bear','亚洲黑熊','熊头',.45,asia.bear,1.35)],
  rainforest:[{who:'sloth',locate(out){sloth.fixedGrip[1].getWorldPosition(out);out.y+=.24;out.x-=.04;}},
    head('toucan','大巨嘴鸟','头和喙',.31,rainforest.toucan,.71),
    at('monkey',rainforest.monkey,.91)]
 };
 if(orchard&&family)hosts.orchard=[head('dog','Orchard corgi','Dog head',.43,orchard.dog,.93),
  ...family.rabbits.map((r,i)=>at('rabbit-'+i,r,1.05*r.scale+.13))];
 if(world?.pondYoung)hosts.pond=[at('frog',world.pond.frog,1.02),
  ...world.pondYoung.ducks.map((d,i)=>at('duck-'+i,d,i?.59:.67))];
 const ranch=world?.ranch&&ranchGuests(world);
 if(ranch)hosts.ranch=ranch.animals;
 let mode='',visits=[],night=false,changed=0,next=Infinity,snow=false,patrol=false;
 function hide(){for(const {root} of bugs)root.visible=false;}
 function reset(){hide();night=false;visits=[];mode='';next=Infinity;}
 function tick(ctx){
  hide();
  if(!hosts[ctx.mode]||ctx.travel){reset();return;}
  if(mode!==ctx.mode){reset();mode=ctx.mode;}
  const {actor,time,quiet}=ctx;
  const dark=Boolean(ctx.nightGoal);
  // 在牧场久留，隔约半分钟再来。若已错过本轮，换雪或停雪时不必再等整轮。
  if(mode==='ranch'&&dark&&night&&(snow!==world.ranch.snowRest||patrol!==ranch.patrol())){
   snow=world.ranch.snowRest;patrol=ranch.patrol();
   if(time-changed>4.7)next=Math.min(next,Math.max(time,changed+10.5));
  }
  if(dark!==night||dark&&time>=next){
   night=dark;changed=time;
   if(night){
    let pool=hosts[mode].filter(h=>h.who!=='frog'||world.pond.frogTouchable);
    const count=Math.min(pool.length,random()<.5?1:2);
    visits=Array.from({length:count},(_,i)=>{
     const host=pool.splice(Math.floor(random()*pool.length),1)[0];
     // 牧场小鸡数量多。抽中一只小鸡后，另一只萤火去找不同种类的朋友。
     if(mode==='ranch'&&i+1<count){
      const others=pool.filter(h=>h.actor.kind!==host.actor.kind);
      if(others.length)pool=others;
     }
     return {host,delay:1.08+.18*random()+.52*i,span:2.02+.28*random(),p:0,size:0};
    });
    if(mode==='ranch'){
     ranch.assign(visits);snow=world.ranch.snowRest;patrol=ranch.patrol();next=time+25+9*random();
    }
   }else for(const v of visits){v.turn=v.p;v.turnSize=v.size;}
  }
  const age=time-changed;
  if(!visits.length||(!night&&age>3.35)||(night&&age>8.45))return;
  if(!night&&ctx.phase!=='morning'){visits=[];return;}
  side.set(1,0,0).applyQuaternion(camera.quaternion);
  up.set(0,1,0).applyQuaternion(camera.quaternion);
  front.set(0,0,1).applyQuaternion(camera.quaternion);
  actor.hands[0].getWorldPosition(source);actor.hands[1].getWorldPosition(tmp);
  source.lerp(tmp,.5).addScaledVector(front,.18).addScaledVector(up,.11);
  for(const [i,v] of visits.entries()){
   const bug=bugs[i],root=bug.root;
   // 中途改下雪，青蛙已经回到岸洞。不要让萤火停在空处或突然换到另一只鸭子。
   if(v.host.who==='frog'&&!world.pond.frogTouchable)v.gone=true;
   if(v.gone)continue;
   if(night){
    const t=age-v.delay;
    v.p=S(t,.28,v.span+.28);
    v.size=windowed(t,0,.36,5.3,6.46);
   }else{
    if(!v.turn)continue;
    const t=age-.34*i;
    v.p=v.turn*(1-S(t,.18,2.64));
    v.size=lerp(v.turnSize,1,S(t,0,.28))*(1-S(t,2.59,2.98));
   }
   if(v.size<=.001)continue;
   if(mode==='ranch')ranch.locate(v,end,time,up);
   else v.host.locate(end);
   const p=v.p,k=sin(PI*p);
   const direction=mode==='orchard'?1:-1;
   // 掌心先向外绕开脸颊。第二只走低弧，接近小伙伴后只轻轻浮动。
   const rise=(quiet?.14:i?.17:.47)+(mode==='ranch'?.37:0);
   root.position.lerpVectors(source,end,S(p,.14,1));
   root.position.addScaledVector(side,direction*k*(i?.73:.97));
   root.position.addScaledVector(up,k*k*rise+(quiet?0:p*.045*sin(3.2*time+i*2)));
   root.position.addScaledVector(front,mode==='ranch'?1.12*k+.19*p:.22*k+.075*p);
   root.quaternion.copy(camera.quaternion);
   root.rotateZ(direction*k*(night?-.52:.52));
   root.scale.setScalar(v.size*(1.20+.28*k));
   root.visible=true;bug.pose(time+i*.57,k,quiet);
  }
 }
 function inspect(){
  return visits.flatMap((v,i)=>bugs[i].root.visible?[{who:(v.target??v.host).who,position:bugs[i].root.position.toArray()}]:[]);
 }
 return {tick,hide,reset,inspect};
}

export function makeDuet(deps){
 const {scene,camera,asia,peacock,rainforest,sloth}=deps;
 const feather=keepsake(true),leaf=keepsake(false),fireflies=makeFireflies(deps);
 const crown=peacock.root.getObjectByName('Upright crown quills');
 const root=new T.Group();
 root.name='来自树梢的邀请';root.visible=false;
 root.add(feather,leaf);scene.add(root);
 const end=vec(),side=vec(),up=vec(),front=vec(),tmp=vec(),start=vec();
 const sparks=[];
 const grain=new T.SphereGeometry(1,8,6);
 const gold=new T.MeshBasicMaterial({color:0xffed99}),cream=new T.MeshBasicMaterial({color:0xfffbe6});
 for(let i=0;i<9;i++){
  const g=new T.Mesh(grain,i%3?gold:cream);root.add(g);sparks.push(g);
 }
 // 只有小朋友一口气拍了很多下，才在最后一下给一个短小的惊喜。
 const lights=peacock.fanEyes.map((_,i)=>{
  const m=new T.Mesh(grain,i%3?gold:cream);root.add(m);m.visible=false;return m;
 });
 const petals=Array.from({length:6},(_,i)=>{
  const m=new T.Mesh(grain,i%2?gold:cream);root.add(m);m.visible=false;return m;
 });
 function finale(ctx,blue){
  if(ctx.phase!=='answer'||!ctx.burst||ctx.quiet)return;
  const t=ctx.elapsedSinceLastBeat;
  if(!(t>.19&&t<1.40))return;
  if(blue){
   // 从尾扇中间往两边，依次亮起，始终绑定原来的每根扇羽。
   const mid=(lights.length-1)/2;
   lights.forEach((m,i)=>{
    const a=t-.23-Math.abs(i-mid)*.076;
    if(a<=0||a>=.6)return;
    m.visible=root.visible=true;
    peacock.fanEyes[i].getWorldPosition(m.position);
    m.position.addScaledVector(front,.105);
    m.scale.setScalar(.066*sin(PI*a/.6));
   });
  }else{
   sloth.fixedGrip[1].getWorldPosition(tmp);
   petals.forEach((m,i)=>{
    const a=(t-.24-i*.061)/.80;
    if(a<=0||a>=1)return;
    const size=sin(PI*a);
    m.position.copy(tmp).addScaledVector(side,(i%2?1:-1)*(.43+.125*i+.17*sin(a*5+i)));
    m.position.addScaledVector(up,.22-.88*a).addScaledVector(front,.16);
    m.scale.set(.054*size,.098*size,.027*size);m.visible=root.visible=true;
    m.quaternion.copy(camera.quaternion);m.rotateZ(i+4.6*a);
   });
  }
 }
 let amount=0,launch=-1,flight=1.34,at='',prop=null;
 // 关节先由原游戏摆好，随后微调水平朝向与点头。飞行、落枝及啄食时不接管。
 function danceBird(ctx,inviting,playing,power){
  const bird=asia.peacock,{age,phase,quiet,time}=ctx;
  const awake=1-S(bird.sleep,.01,.94);
  if(bird.flight||bird.land>.01||bird.peck||bird.gait||bird.crouch>.01)return;
  if(phase==='night'||phase==='morning'){
   if(phase==='night'&&bird.perch){
    // 落稳才把颈窝向羽背，轻点一次头。
    const settle=windowed(bird.sleep,.01,.23,.44,1);
    peacock.bill.parent.rotation.x+=.23*settle;
    crown.rotation.x+=.22*settle;
   }else if(phase==='morning'){
    const stretch=windowed(age,.05,.84,2.55,3.48)*awake;
    peacock.bill.parent.rotation.x-=.23*stretch;
    crown.rotation.x-=.31*stretch;
   }
   return;
  }
  if(!playing||bird.perch||bird.sleep>.1)return;
  const wave=inviting?windowed(age,.22,.65,.68,1.12):0;
  const hit=Math.max(wave,power),amp=hit*(quiet?.58:1);
  peacock.pose({...bird,look:lerp(bird.look,.72,S(ctx.sessionAge??age,0,.36)),crouch:.64*amp});
  const fan=peacock.fanSurface;
  const open=S(bird.fan,.66,.99);
  // 羽根保持固定。外圈先合扇，内圈留少许错位，展开时眼斑随羽片一起复位。
  const fold=open*amp*(ctx.burst?.355:.25);
  for(const tip of peacock.fanTips){
   const ray=tip.parent;
   ray.rotation.z*=1-fold;
   ray.rotation.x+=fold*(.22+.09*cos(ray.rotation.z*2.65));
  }
  fan.rotation.y+=amp*open*(.24+.045*sin(time*8));
  peacock.bill.parent.rotation.x+=amp*.29;
  crown.rotation.x+=amp*.34;
 }
 function danceSloth(ctx,inviting,playing,power){
  const animal=rainforest.sloth,{age,phase,quiet}=ctx;
  if(animal.crawl>=0||animal.reach||animal.hold||animal.bring||animal.chew||animal.fruitLean||animal.stretch||animal.sway)return;
  if(phase==='night'){
   const tuck=windowed(animal.sleep,0,.20,.46,1);
   sloth.face.parent.rotation.z-=.23*tuck;
   sloth.face.parent.rotation.x+=.20*tuck;
  }else if(phase==='morning'){
   const stretch=windowed(age,1.62,2.39,2.64,3.45)*(1-S(animal.sleep,.03,.21));
   if(stretch>0)sloth.pose({...animal,stretch,watch:.30*stretch});
  }else if(playing&&animal.sleep<.10&&rainforest.weatherArmFree){
   // 复用原有空爪预留，避免自主移枝或打盹打断回应。另三爪继续锁在树皮上。
   rainforest.holdUmbrella();
   const t=ctx.sessionAge??age,wait=S(t,0,.43);
   const hello=inviting?Math.max(windowed(age,0,.58,.87,1.70),.67*windowed(age,3.46,4.07,4.36,5.04)):0;
   const beat=power*(quiet?.64:1);
   sloth.pose({...animal,stretch:Math.max(hello,.18*wait+.42*beat),sway:.54*beat,watch:.40*wait});
   sloth.face.parent.rotation.z-=.14*beat;
  }
 }

 // 回放慢动作时也要从真实前爪/羽片起飞。起飞后保留出发点，动物挥手不拖动已离开的礼物。
 function present(ctx,blue,inviting,power){
  const {age,time,anchor,actor,quiet}=ctx;
  const gift=blue?feather:leaf;
  const t=ctx.sessionAge??age;
  if(!anchor)return;
  if(launch<0){
   if(inviting&&t<(blue?.48:.56))return;
   if(blue){
    if(asia.peacock.fan<.85||asia.peacock.perch)return;
    const portrait=actor.root.position.z>5;
    peacock.fanEyes[portrait?2:11].getWorldPosition(start);
   }else{
    if(rainforest.sloth.sleep>.15||rainforest.sloth.crawl>=0)return;
    sloth.hand.getWorldPosition(start);
   }
   launch=time;flight=inviting?1.34:.77;
  }
  const p=S(time-launch,0,flight);
  const stay=ctx.inviteLength??7;
  const fade=inviting?1-S(age,stay-.70,stay-.04):1;
  if(fade<=0)return;
  const bow=quiet?.44:1;
  const portrait=blue&&actor.root.position.z>5;
  // 竖屏树林的同伴站在前排，伸掌的高度有所变化。让羽毛始终浮在手指上方。
  end.copy(anchor).addScaledVector(up,portrait?.20:.105).addScaledVector(front,.21);
  // 从小伙伴的侧边落到手附近，避开面颊和旁边的种子石，飞越鹦鹉时走高弧。
  function path(out,u){
   const rise=sin(PI*u);
   out.lerpVectors(start,end,u);
   out.addScaledVector(up,rise*(blue?.38:.87)*bow);
   out.addScaledVector(side,rise*((portrait?-.56:blue?-.19:0)+bow*.086*sin(9*u)));
   out.addScaledVector(front,.23*rise);
  }
  root.visible=gift.visible=true;prop=gift;
  path(gift.position,p);
  gift.position.addScaledVector(up,p*bow*(.04*sin(time*3.55)+.127*power));
  gift.quaternion.copy(camera.quaternion);
  gift.rotateZ((blue?-.34:.33)+bow*(.11*sin(3*time)+.45*sin(p*10)*sin(p*PI)+.36*power));
  gift.rotateY(bow*.41*sin(p*11)*sin(p*PI));
  const size=fade*(.15+.85*S(p,0,.20))*(blue?1.02:1.38);
  gift.scale.setScalar(size*(1+.082*power));
  for(let i=0;i<sparks.length;i++){
   const u=p-(i+1)*.031;
   if(quiet||u<0||p>.997)continue;
   const g=sparks[i];g.visible=true;
   path(g.position,u);
   g.position.addScaledVector(side,.052*sin(i*4.2));
   g.scale.setScalar(.036*(1-i/12)*(1-S(p,.74,1)));
  }
 }
 function hide(){
  root.visible=feather.visible=leaf.visible=false;prop=null;
  for(const m of sparks)m.visible=false;
  for(const m of lights)m.visible=false;
  for(const m of petals)m.visible=false;
 }
 function clear(){
  hide();fireflies.hide();amount=0;launch=-1;at='';
 }
 function tick(ctx){
  const {mode,phase,dt,pulse,nightGoal}=ctx;
  if(at!==mode){clear();at=mode;}
  hide();
  fireflies.tick(ctx);
  if(mode!=='asia'&&mode!=='rainforest')return;
  const blue=mode==='asia',inviting=phase==='invite';
  const playing=!nightGoal&&(inviting||phase==='listen'||phase==='answer');
  const rest=phase==='night'||phase==='morning';
  if(!playing){launch=-1;amount=0;}
  if(!playing&&!rest)return;
  side.set(1,0,0).applyQuaternion(camera.quaternion);
  up.set(0,1,0).applyQuaternion(camera.quaternion);
  front.set(0,0,1).applyQuaternion(camera.quaternion);
  // 树懒比孔雀稍慢，回拍时接住峰值，不把短连按变成一次长挥手。
  const target=phase==='answer'?clamp(pulse||0,0,1):0;
  amount=lerp(amount,target,1-Math.exp(-Math.max(.001,dt)*(blue?42:20)));
  if(blue)danceBird(ctx,inviting,playing,amount);
  else danceSloth(ctx,inviting,playing,amount);
  if(playing){present(ctx,blue,inviting,amount);finale(ctx,blue);}
 }
 function inspect(){
  const lamps=fireflies.inspect();
  return {prop:prop?.position.toArray()??null,firefly:lamps[0]?.position??null,fireflies:lamps,power:amount};
 }
 clear();
 return {tick,inspect,clear,resetNight:fireflies.reset};
}
