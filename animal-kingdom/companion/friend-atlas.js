import * as T from 'three';

const {clamp,smoothstep:S,lerp}=T.MathUtils;

// 以画布底边为基准。界面命中、路牌避让、3D 鞋底使用同一个坐标系。
export function guideLayout({width,playTop,playHeight}){
 const h=Math.min(clamp(playHeight*.274,94,205),width*.285,playHeight*.47);
 const x=Math.round(h*.59),foot=playTop+playHeight-.155*h;
 return {x,foot,h,unit:h/2.72,screen:{x,y:foot-.56*h}};
}
export function guideHit(layout,x,y){
 const {x:cx,foot,h}=layout,u=(x-cx)/h,v=(foot-y)/h;
 return (u/.34)**2+((v-.69)/.38)**2<1||Math.abs(u)<.30&&v>-.05&&v<.52||
  (u-.38)**2+(v-.58)**2<.031;
}
// 路牌保留原地点的指向，只有进入人物轮廓时才推到较近的一边。
export function clearGuide({x,foot,h},px,py){
 const right=x+.48*h+25,top=foot-h-25;
 if(px<right&&py>top){
  if(right-px<py-top)px=right;else py=top;
 }
 return {x:px,y:py};
}

// 选择地图上能看见的地点，先找离中心近的。再回来时换一家，拖动地图即可换一组。
export function chooseStop(stops,seen,{width,playHeight,playTop}){
 const score=p=>Math.hypot(p.x-width/2,p.y-playTop-playHeight/2);
 const order=[...stops].sort((a,b)=>score(a)-score(b));
 return order.find(p=>!seen.includes(p.name))??order.find(p=>p.name!==seen.at(-1))??order[0];
}

function makeBank(){
 const root=new T.Group(),geo=new T.SphereGeometry(1,16,10);
 function oval(x,y,z,w,h,d,color){
  const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.92}));
  obj.position.set(x,y,z);obj.scale.set(w,h,d);root.add(obj);return obj;
 }
 // 前景草坡从画面下沿伸出来，拖到水面时也有支撑。
 oval(-.55,-.59,-.21,2.44,.60,1.33,0x9bc34e);
 oval(.55,-.84,.09,1.9,.62,1.22,0x70ab4c);
 for(const [x,y,r] of [[-.88,-.05,.105],[.91,-.17,.13],[1.25,-.25,.077]]){
  for(const s of [-1,1])oval(x+s*r*.91,y,.48,r*.55,r*1.60,r*.43,s<0?0x578f3f:0x7aa736).rotation.z=-s*.72;
  for(let i=0;i<5;i++){
   const a=i*2*Math.PI/5;
   oval(x+Math.sin(a)*r*.78,y+r*1.74+Math.cos(a)*r*.78,.52,r*.54,r*.74,r*.37,0xfffae1).rotation.z=-a;
  }
  oval(x,y+r*1.74,.56,r*.57,r*.57,r*.45,0xffbb27);
 }
 const shade=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x354823,transparent:true,opacity:.28,depthWrite:false}));
 shade.rotation.x=-Math.PI/2;shade.scale.set(.56,.31,1);shade.position.set(.03,.025,.06);root.add(shade);
 return root;
}

function shootingStar(layer){
 const shape=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,r=i%2?.52:1;
  shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
 }
 shape.closePath();
 const geo=new T.ShapeGeometry(shape),pieces=[];
 for(let i=0;i<7;i++){
  const star=new T.Mesh(geo,new T.MeshBasicMaterial({color:i?0xfff2a5:0xffcc42,toneMapped:false,depthTest:false,depthWrite:false,transparent:true}));
  star.renderOrder=20-i;layer.add(star);pieces.push(star);
 }
 const inner=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xfffbd5,toneMapped:false,transparent:true,depthTest:false,depthWrite:false}));
 inner.scale.setScalar(.67);inner.renderOrder=21;pieces[0].add(inner);
 return pieces;
}

export function makeAtlasFriend({actor,style,pins,env,openView,audio}){
 const layer=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,40);
 const sky=new T.HemisphereLight(0xfff1da,0xb7c58f,1.8),key=new T.DirectionalLight(0xffebce,2.48);
 key.position.set(-3.5,7,5);
 const fill=new T.DirectionalLight(0xfff7e7,.78);fill.position.set(4,3,-3);
 const front=new T.Group(),owner=actor.root.parent;
 front.add(makeBank());layer.add(front,sky,key,fill);
 camera.position.set(0,3.1,14);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const stars=shootingStar(layer),palm=new T.Vector3(),seen=[];
 let journey=null,selected=null,hover=0,arrived=null,shown=false,leave=0,returning=false;
 function stop(){
  if(selected)selected.firstElementChild.style.boxShadow='';
  selected=null;journey=null;
 }
 function candidates(){
  return pins.filter(p=>!p.button.hidden).map(({name,button})=>({name,button,x:parseFloat(button.style.left),y:parseFloat(button.style.top)}));
 }
 function invite(){
  const e=env();
  if(!shown||journey||e.travel||e.mode!=='overview'||e.holding||document.hidden)return;
  const target=chooseStop(candidates(),seen,e);
  if(!target)return;
  audio.wake();audio.effect('starC');
  journey={...target,at:e.time};
 }
 function tick(dt,holding){
  const e=env(),active=e.mode==='overview'&&!e.travel;
  if(!active){
   stop();
   if(!shown)return;
   leave+=dt;
   if(e.travel&&!e.quiet&&leave<.26){front.position.y=-3.1*S(leave,0,.26);return;}
   // 与果园共用同一个模型实例。镜头到位前先交还，避免出现两个小女孩。
   owner.add(actor.root);shown=false;hover=0;return;
  }
  const {foot,x,unit}=guideLayout(e);
  if(!shown){
   front.add(actor.root);actor.root.visible=true;actor.root.scale.setScalar(1);
   actor.root.position.set(0,.015,0);actor.root.rotation.set(0,.21,0);
   returning=arrived!==null;arrived=e.time;shown=true;
  }
  leave=0;
  camera.left=-x/unit;camera.right=(e.width-x)/unit;
  camera.top=(foot-e.playTop)/unit;camera.bottom=camera.top-e.playHeight/unit;
  camera.updateProjectionMatrix();
  sky.intensity=(1.93-e.night*.65)*(1-e.shade*.26);
  key.intensity=(2.6-e.night*1.46)*(1-e.shade*.52-e.weatherRain*.22);
  fill.intensity=.65+e.night*.5;
  sky.color.set(0xfff3df).lerp(moon,e.night);
  const near=e.mapHover&&!e.holding&&!e.quiet;
  const waiting=journey||holding||near;
  hover=lerp(hover,waiting?1:0,1-Math.exp(-10*dt));
  const age=e.time-arrived,t=journey?e.time-journey.at:0;
  const wave=e.quiet?0:Math.max(hover,1-S(age,.63,1.41),.75*Math.max(0,Math.sin((age%9-6.4)*2.35))*(age%9>6.4?1:0));
  // 只在从近景回到地图时做轻微起身，首次打开便能看见她的全身。
  front.position.y=returning&&!e.quiet?-.19*(1-S(age,0,.34)):0;
  actor.root.rotation.y=.20+.28*S(t,.11,.59);
  actor.pose({time:e.quiet?1:e.time,wave,joy:.34+.55*hover,look:journey?.85:near?-.47:-.16});
  const target=journey||(waiting?chooseStop(candidates(),seen,e):null);
  if(selected!==(target?.button??null)){
   if(selected)selected.firstElementChild.style.boxShadow='';
   selected=target?.button??null;
   if(selected)selected.firstElementChild.style.boxShadow='0 0 0 4px #ffe078,0 0 15px #fff5af';
  }
  if(!journey)return;
  // 连点女孩沿用第一颗星。拖动、点别处或打开菜单时取消邀请，避免抢走地图。
  if((e.holding&&!e.mapPress)||document.hidden||document.querySelector('dialog[open]')||journey.button.hidden){stop();return;}
  journey.x=parseFloat(journey.button.style.left);journey.y=parseFloat(journey.button.style.top);
  if(!e.holding&&t>=(e.quiet?.14:.89)){
   const name=journey.name;
   if(!candidates().some(p=>!seen.includes(p.name)))seen.length=0;
   seen.push(name);
   stop();openView(name);
  }
 }
 const moon=new T.Color(0xb7ceff);
 function render(renderer){
  if(!shown)return;
  const e=env(),{unit,h,x,foot}=guideLayout(e);
  actor.hand.getWorldPosition(palm).project(camera);
  const sx=(palm.x+1)*e.width/2,sy=e.playTop+(1-palm.y)*e.playHeight/2-h*.087;
  const t=journey?S(e.time-journey.at,.14,.78):0;
  for(const [i,m] of stars.entries()){
   const u=t-.046*i;
   m.visible=!leave&&!e.quiet&&(journey||hover>.035)&&u>=0;
   if(!m.visible)continue;
   const r=(i?.038*(1-i/8):.101)*h*(journey?1:hover);
   const px=lerp(sx,journey?.x??sx,u),py=lerp(sy,journey?.y??sy,u)-Math.sin(Math.PI*u)*Math.min(e.playHeight*.18,95);
   m.position.set((px-x)/unit,(foot-py)/unit,0).applyQuaternion(camera.quaternion);
   m.quaternion.copy(camera.quaternion);m.rotateZ(.17+u*1.26);
   m.scale.setScalar(r/unit);
  }
  // 同一个 WebGL 上下文内绘制前景，保留底图颜色，结束后恢复主场景配置。
  const clear=renderer.autoClear;
  try{renderer.autoClear=false;renderer.clearDepth();renderer.render(layer,camera);}
  finally{renderer.autoClear=clear;}
 }
 function inspect(){
  if(!shown)return null;
  const {screen,h}=guideLayout(env());
  return {screen,h,style,destination:journey?.name??null,hover};
 }
 return {tick,render,invite,stop,inspect,
  hit:(x,y)=>shown&&guideHit(guideLayout(env()),x,y),
  clock:()=>{const {screen,h}=guideLayout(env());return {x:screen.x,y:screen.y-h*.42};},
  clearPin:(x,y)=>clearGuide(guideLayout(env()),x,y)};
}
