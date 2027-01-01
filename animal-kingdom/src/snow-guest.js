import * as T from 'three';
import {clamp,ease} from './state.js';

// 只算真正抵达的新地点。雪季第一次在一两站内遇见，此后至少隔一站，至多隔两站。
export function snowVisits(random=Math.random){
 let left=null,place=null;
 function reset(){left=null;place=null;}
 function enter(from,to,weather){
  if(weather!=='snow'){reset();return null;}
  if(from===to)return place;
  place=null;
  if(to==='overview')return null;
  if(left===null)left=Math.floor(random()*2);
  if(left>0){left--;return null;}
  left=1+Math.floor(random()*2);
  place=to;
  return place;
 }
 return {enter,reset};
}

const palettes=[
 ['#d93836','#f9c35e','#14827f'],
 ['#bd2841','#fff0bf','#305c96'],
 ['#ed4940','#ffdb83','#883f77']
];

// 沿弯下来的帽尖逐圈收口。褶裥越靠近帽檐越明显，侧面仍有圆鼓的厚度。
function santaCap(){
 const profile=[
  [0,.01,.413,0],[0,.14,.415,0],[-.028,.27,.356,.14],
  [-.075,.39,.293,.32],[-.145,.48,.218,.65],[-.241,.529,.148,1.10],
  [-.347,.537,.105,1.63],[-.439,.50,.081,2.16],[-.504,.427,.054,2.68],
  [-.526,.337,.021,3.06],[-.526,.324,0,Math.PI]
 ];
 const shape=new T.BufferGeometry(),positions=[],faces=[],n=36;
 for(const [row,[x,y,r,tilt]] of profile.entries()){
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n,fold=r*(1+.033*Math.cos(6*a-row*.21));
   positions.push(x+fold*Math.cos(a)*Math.cos(tilt),y+fold*Math.cos(a)*Math.sin(tilt),fold*Math.sin(a)*.94);
   if(!row)continue;
   const j=(row-1)*n+i,k=(row-1)*n+(i+1)%n;
   faces.push(j,j+n,k,k,j+n,k+n);
  }
 }
 shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 shape.setIndex(faces);shape.computeVertexNormals();
 return shape;
}

function buildGuest(){
 const root=new T.Group(),sphere=new T.SphereGeometry(1,20,14),materials=new Map();
 root.name='雪地里的小客人';
 function group(parent,x,y,z){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
 }
 function make(parent,geometry,color,x,y,z){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color:color.startsWith('#')?color:'#ffffff',roughness:.86}));
  const m=new T.Mesh(geometry,materials.get(color));parent.add(m);m.position.set(x,y,z);return m;
 }
 function ball(parent,c,x,y,z,a,b=a,d=a){
  const m=make(parent,sphere,c,x,y,z);m.scale.set(a,b,d);return m;
 }
 const white='#f3faff',dark='#3b3133',fruit='#ed7623';
 const snow=group(root,0,0,0),body=group(root,0,.20,0),head=group(body,0,1.04,0);
 // 前景雪坡从画幅下沿长出来，雪人底部被一小层积雪包住。
 ball(snow,'#d7ebfa',-.20,-.16,0,1.52,.48,.56);
 ball(snow,'#eaf4fc',.51,-.11,.16,.95,.37,.56);
 ball(snow,'#b4cfde',0,.266,.34,.61,.054,.38);
 ball(body,white,0,.45,0,.53,.53,.49);
 ball(snow,white,-.36,.202,.49,.39,.093,.16);
 ball(snow,'#f6fcff',.41,.207,.48,.32,.089,.14);
 ball(head,white,0,.043,0,.46,.423,.428);
 const eyes=[];
 for(const side of [-1,1]){
  const eye=group(head,side*.177,.08,.40);
  eyes.push(eye);
  ball(eye,dark,0,0,0,.041,.054,.033);
  ball(eye,'#ffffff',-.009,.018,.031,.012);
  ball(head,'#ef9a87',side*.278,-.014,.337,.073,.043,.024).rotation.y=side*.59;
 }
 for(let i=-2;i<=2;i++)ball(head,dark,i*.060,-.133+i*i*.012,.39-i*i*.004,.017);
 const nose=make(head,new T.ConeGeometry(.066,.285,14),fruit,0,.005,.54);
 nose.rotation.x=1.46;
 const hat=group(head,0,.25,0),trim='#fff9ed';
 hat.name='圣诞帽';
 make(hat,santaCap(),'cap',0,0,0);
 const brim=make(hat,new T.TorusGeometry(.395,.09,12,40),trim,0,.033,0);
 brim.rotation.x=Math.PI/2;brim.scale.y=.94;
 for(let i=0;i<18;i++){
  const a=i*Math.PI/9;
  ball(hat,trim,.386*Math.cos(a),.035,.363*Math.sin(a),.11,.098,.106);
 }
 const tassel=group(hat,-.526,.314,0);
 tassel.name='白绒球';
 ball(tassel,trim,0,0,0,.131);
 for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7;
  ball(tassel,trim,.075*Math.cos(a),.075*Math.sin(a),.048,.068);
 }
 const scarf=group(body,0,.83,0);
 ball(scarf,'wrap',0,0,0,.47,.126,.445);
 ball(scarf,'rim',0,-.041,0,.458,.031,.438);
 const tail=group(scarf,.23,0,.405);
 ball(tail,'wrap',0,-.17,.02,.092,.264,.069);
 ball(tail,'rim',0,-.31,.031,.088,.032,.071);
 ball(scarf,'wrap',.225,-.022,.402,.128,.116,.10);
 for(let i=0;i<2;i++)ball(body,dark,0,.55-i*.205,.485-i*.004,.046);
 const arms=[];
 for(const side of [-1,1]){
  const arm=group(body,.425*side,.605,0);
  arms.push(arm);
  ball(arm,'#865137',0,.197,0,.043,.252,.038);
  ball(arm,'wrap',0,.45,.008,.122,.158,.111);
  ball(arm,'wrap',-.092*side,.421,.056,.066,.086,.068);
  ball(arm,'rim',0,.335,.01,.121,.044,.105);
 }
 const flakes=Array.from({length:9},(_,i)=>ball(root,white,0,0,0,.023+(i%3)*.012));
 function dress(i){
  const colors=palettes[i];
  ['cap','rim','wrap'].forEach((key,n)=>materials.get(key).color.set(colors[n]));
 }
 return {root,body,arms,eyes,head,hat,tail,flakes,dress};
}

// 雪人站在镜头前的雪堆上，不进入动物的寻路和水面。出现前只选一次留白较多的一侧。
export function makeSnowGuest(scene,random=Math.random){
 const visits=snowVisits(random),model=buildGuest(),{root,body,eyes,arms,head,hat,tail,flakes}=model;
 const unit=new T.Vector3();
 scene.add(root);root.visible=false;
 let location=null,age=0,wave=0,side=0,screen=null,visitsTapped=0,coat=-1;
 function reset(){
  visits.reset();location=null;root.visible=false;screen=null;
 }
 function enter(from,to,kind){
  if(from===to)return;
  location=visits.enter(from,to,kind);root.visible=false;screen=null;side=0;
  if(!location)return;
  age=0;wave=0;visitsTapped=0;
  coat=coat<0?Math.floor(random()*3):(coat+1+Math.floor(random()*2))%3;
  model.dress(coat);
 }
 function greet(){
  if(!root.visible)return false;
  if(wave<.26&&visitsTapped)return false;
  wave=0;visitsTapped++;return true;
 }
 function tick(dt,camera,readTargets,width,top,height,reduced){
  if(!location)return;
  const size=Math.min(height*.092,width*.105);
  const anchor=s=>s<0?1.32*size:width-1.32*size;
  const y=top+height-size*1.10;
  if(!side){
   const targets=readTargets();
   const room=s=>targets.reduce((best,t)=>{
    const dx=Math.max(0,Math.abs(anchor(s)-t.screen.x)-t.w);
    const dy=Math.max(0,Math.abs(y-t.screen.y)-t.h);
    return Math.min(best,Math.hypot(dx,dy));
   },Infinity);
   const left=room(-1),right=room(1);
   side=Math.abs(left-right)<size*.12?(random()<.5?-1:1):(left>right?-1:1);
  }
  // 使用相机本地坐标摆放，缩放窗口后雪球、帽子和可点区域保持一致。
  const scale=size*(camera.top-camera.bottom)/height,x=anchor(side);
  unit.set((x/width-.5)*(camera.right-camera.left),camera.bottom,-scale*2.2-.25);
  root.position.copy(unit.applyMatrix4(camera.matrixWorld));root.quaternion.copy(camera.quaternion);
  root.scale.setScalar(scale);root.visible=true;
  age+=dt;wave+=dt;
  const up=reduced?1:ease(age/.47),beat=clamp(wave/1.28);
  const joy=Math.sin(beat*Math.PI),bounce=reduced?0:joy;
  const lift=visitsTapped?bounce*.12:0;
  body.position.y=.20+lift-(1-up)*1.95;
  body.rotation.y=-side*.34;body.rotation.x=.09;
  body.rotation.z=-side*(.04+bounce*.10);
  head.rotation.z=-side*(.035+.14*joy);
  hat.scale.x=side;hat.rotation.z=side*(.07+.048*bounce);hat.position.y=.25+.022*bounce;
  tail.rotation.z=.41+.23*bounce;
  eyes.forEach(eye=>eye.scale.y=1-.87*ease((joy-.75)*4));
  for(let i=0;i<2;i++){
   const dir=i?1:-1,active=dir===-side||visitsTapped%2===1;
   arms[i].rotation.z=-dir*(1.33-(active?.98:.33)*joy+(active?.43:0)*bounce*Math.sin(beat*Math.PI*6));
  }
  const spray=clamp(wave/.86);
  for(let i=0;i<flakes.length;i++){
   const f=flakes[i],dir=i%2?-1:1;
   f.visible=!reduced&&visitsTapped>0&&spray<1;
   if(!f.visible)continue;
   f.position.set(dir*(.30+(.36+i*.13)*spray),.41+Math.sin(Math.PI*spray)*(.46+i*.13)-.30*spray,.56);
   f.scale.setScalar((.032+i%3*.015)*Math.sin(Math.PI*spray));
  }
  screen={x,y:Math.min(top+height-.24*size,y-size*(lift+.105)+size*(1-up)*1.9)};
  return {kind:'snow-guest',screen,w:Math.max(24,size*.82),h:Math.max(31,size*1.12),show:true};
 }
 return {root,body,reset,enter,greet,tick,inspect:()=>({location,visible:root.visible,screen,coat,waves:visitsTapped})};
}
