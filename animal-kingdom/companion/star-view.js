import * as T from 'three';
import {makeStarTeam} from './star-jump-actors.js';
import {makeGarden,flat,palette} from './star-garden.js';
import {halo,projection,roundRipple} from './star-art.js';
import {ease,lane,spacing,tossTimes} from './star-walk.js';

const {sin,cos,PI}=Math;
const tint=n=>palette[((n+2*Math.floor(n/6))%5+5)%5];
function plane(scene,map,order,additive=true){
 const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,
  blending:additive?T.AdditiveBlending:T.NormalBlending});
 const mesh=new T.Mesh(flat,material);
 mesh.renderOrder=order;mesh.rotation.x=-PI/2;
 scene.add(mesh);return mesh;
}
function show(mesh,x,y,z,w,h,color,strength,angle=0){
 mesh.visible=strength>.001;
 if(!mesh.visible)return;
 mesh.position.set(x,y,z);mesh.scale.set(w,h,1);mesh.rotation.z=angle;
 mesh.material.color.set(color);mesh.material.opacity=strength;
}

// 每颗星和伙伴、小伙伴使用同一落点，光圈、脚印和音符在触地的同一帧触发。
export function makeStarView(){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,3.4,-3.4,.1,90);
 const garden=makeGarden(scene);
 const key=new T.DirectionalLight('#ffeed6',2.33);key.position.set(-4,6,4);
 const rim=new T.DirectionalLight('#ffdaae',2.64);rim.position.set(1,3,-5);
 const fill=new T.DirectionalLight('#adcaff',.91);fill.position.set(4,1.5,2);
 scene.add(key,rim,fill,new T.HemisphereLight('#fff4f1','#ddb1e3',1.58));
 const starMap=projection(5,true),shadowMap=halo(true),ripple=roundRipple(),spark=projection(4);
 const actors=makeStarTeam();
 const feet=actors.map(({root})=>{
  scene.add(root);
  return {shadow:plane(scene,shadowMap,6,false),contact:plane(scene,shadowMap,7,false),ring:plane(scene,ripple,4)};
 });
 const route=Array.from({length:17},()=>({
  mark:plane(scene,starMap,2),pool:plane(scene,garden.glow,1),
  sparks:Array.from({length:3},()=>plane(scene,spark,3))
 }));
 const flashes=Array.from({length:4},()=>({time:-9,n:0}));
 function hit(i,n,t){flashes[i]={time:t,n};}
 function reset(){for(const f of flashes)f.time=-9;}
 // 使用一组实例做星屑。动画结束时丢弃本帧的实例，不创建计时器和残留粒子。
 const flecks=new T.InstancedMesh(flat,new T.MeshBasicMaterial({map:spark,transparent:true,
   blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),164);
 flecks.frustumCulled=false;flecks.renderOrder=9;scene.add(flecks);
 const p=new T.Object3D(),c=new T.Color();
 function sparkle(x,y,z,size,tone,alpha,rot=0){
  if(alpha<=0||size<=0)return;
  p.position.set(x,y,z);p.scale.setScalar(size);p.rotation.set(-.46,0,rot);p.updateMatrix();
  const index=flecks.count++;
  flecks.setMatrixAt(index,p.matrix);flecks.setColorAt(index,c.set(tone).multiplyScalar(alpha));
 }
 const nightHaze=plane(scene,halo(true),8,false);
 nightHaze.rotation.x=-.462;
 const relayStar=plane(scene,starMap,10),aPoint=new T.Vector3(),bPoint=new T.Vector3();
 relayStar.rotation.x=-.462;
 // 用鼻尖和爪尖的当帧世界坐标取弧线两端，星星跟着动物呼吸、抬头、落爪。
 function drawRelay(pass){
  relayStar.visible=false;
  if(!pass)return;
  const {age,strength}=pass;
  const from=age<tossTimes[2]?3:2,to=from-1;
  const u=Math.min(1,Math.max(0,(age-tossTimes[from])/(tossTimes[to]-tossTimes[from])));
  actors[from].point.getWorldPosition(aPoint);
  actors[to].point.getWorldPosition(bPoint);
  // 光点从小伙伴面前低低弹一次再上升，不能从猫眼或兔耳上穿过。
  const arc=4*u*(1-u),height=aPoint.y,low=.747;
  aPoint.lerp(bPoint,u);
  if(u<low){
   const k=u/low;
   aPoint.y=height+(.176-height)*k+.61*4*k*(1-k);
  }else{
   const k=(u-low)/(1-low);
   aPoint.y=.176+(bPoint.y-.176)*(1-(1-k)**1.44);
  }
  aPoint.z+=.62*arc;
  const size=.313+.105*arc;
  show(relayStar,aPoint.x,aPoint.y,aPoint.z,size,size,'#ffcf38',strength,age*2.4);
  if(age>2.15){
   const t=ease((age-2.15)/.51);
   for(let j=0;j<7;j++){
    const angle=j*PI*2/7;
    sparkle(aPoint.x+.48*t*cos(angle),aPoint.y+.42*t*sin(angle),aPoint.z,.144,'#ffe589',1-t,angle);
   }
  }
 }
 function partyLight(party,quiet){
  nightHaze.visible=false;
  if(!party||party.age>2.54)return;
  const {step,age}=party;
  const glow=ease(age/.43)*(1-ease((age-1.44)/1.1)),x=step*spacing-3.09;
  const shape=step%18;
  show(nightHaze,x,2.72,-1,3.6,3.6,'white',glow*.89);
  if(shape===0){
   for(let j=0;j<49;j++){
    const a=j*PI*2/49,k=quiet?1:ease((age-.003*j)/.48);
    const y=13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a);
    sparkle(x+.88*sin(a)**3*k,2.81+.051*y*k,-.82,.185+.04*sin(a*2+age*4),
     j%3?'#ff94b9':'#ffdfb1',glow,age+j);
   }
   return;
  }
  if(shape===12){
   // 胡萝卜的尖头朝下，三簇绿色小叶子从顶部一起长出。
   for(let j=0;j<32;j++){
    const a=j*PI/16,k=quiet?1:ease((age-.003*j)/.44);
    const y=cos(a)*.65,dx=sin(a)*(.392+.225*cos(a));
    sparkle(x+(dx+y*.37)*k,2.53+(y-dx*.37)*k,-.82,.204,'#ffb151',glow,a+age);
   }
   for(let i=-1;i<=1;i++)for(let j=0;j<6;j++){
    const a=j*.088*ease((age-.16)/.4),angle=i*.81+.35;
    sparkle(x+.272+sin(angle)*a,3.15+cos(angle)*a,-.82,.21,'#b3ff8b',glow,j+age);
   }
   for(const i of [-1,1])sparkle(x+i*.146,2.62-i*.055,-.82,.199,'#fffadb',glow);
   return;
  }
  // 由点点星光画一个兔子脸，两耳略向外张开，留在跟队伙伴的上方。
  for(let j=0;j<48;j++){
   const t=(j%12)/11,side=j<12?-1:1,a=t*PI*1.54-.77*PI;
   const ear=j<24;
   const angle=-.81*PI+(j-24)/23*1.62*PI;
   const dx=ear?side*(.31+.13*sin(a)+.091*cos(a)):.63*sin(angle);
   const dy=ear?.712+.39*cos(a):-.475*cos(angle);
   const k=quiet?1:ease((age-.003*j)/.51);
   sparkle(x+dx*k,2.47+dy*k-.34*(1-k),-.82,.154+.057*sin(j*6.4+5*age),
    '#ffe480',glow,age+j);
  }
  for(const side of [-1,1]){
   sparkle(x+side*.211,2.48,-.82,.24,'#fff9e2',glow);
   sparkle(x+side*.321,2.345,-.82,.186,'#ff9d96',glow);
  }
  sparkle(x,2.365,-.82,.187,'#ffcc8e',glow,.72);
 }
 function tick(walk,width,height,quiet){
  const t=walk.time,at=walk.camera(),ratio=width/height;
  const w=Math.max(11.64,6.38*ratio),h=w/ratio,angle=.462;
  const x=at-1.55,y=.666*h-.5*h;
  camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;
  camera.updateProjectionMatrix();
  camera.position.set(x,y/cos(angle)+sin(angle)*26,cos(angle)*26);
  camera.rotation.x=-angle;
  garden.tick(x,t,quiet);
  for(let k=0;k<route.length;k++){
   const n=Math.floor(at/spacing)+k-9,spot=route[k],z=lane(n),px=n*spacing;
   const next=n===walk.steps+1,major=n%6===0&&n>0;
   const breathing=quiet?0:.5+.5*sin(t*3.64);
   const strength=next?.79+.11*breathing:n===walk.steps?.78:n<walk.steps?.56:.46;
   const diameter=next?(major?2.88:2.58)+breathing*.14:n===walk.steps?2.15:1.81;
   const color=major?'#ffb938':next?'#ffce44':tint(n);
   const turn=.11*sin(n*1.29);
   show(spot.pool,px,.012,z,diameter*1.31,diameter*1.78,color,strength*(next?.56:.4));
   show(spot.mark,px,.015,z,diameter,diameter*1.54,color,strength,turn);
   spot.sparks.forEach((s,j)=>{
    const a=j*PI*.67+t*.41,r=.86+.09*sin(2*t+j);
    show(s,px+r*cos(a),.024,z+r*1.36*sin(a),.19,.28,'#fffecd',next&&!quiet?.62+.35*cos(t*6+j*2.07):0,a);
   });
  }
  flecks.count=0;
  for(let i=0;i<4;i++){
   const m=walk.sample(i),actor=actors[i],f=feet[i],a=flashes[i],age=t-a.time;
   const root=actor.root,arc=4*m.u*(1-m.u);
   root.visible=m.show>0;
   if(root.visible){
    root.position.set(m.x,0,m.z);
    actor.pose(m);
   }
   const s=[1.79,1.39,1.61,1.76][i]*m.show*(1-.18*arc);
   show(f.shadow,m.x,.036,m.z,s,s*.72,'white',m.show*(.75-.46*arc));
   show(f.contact,m.x,.039,m.z+.035,s*.61,s*.4,'white',m.show*(.82-.81*arc));
   const d=ease(age/.59),px=a.n*spacing,pz=lane(a.n),color=a.n%6===0?'#ffe994':tint(a.n);
   const size=(i?.72:1)*(1.14+2.19*d);
   show(f.ring,px,.03,pz,size,size*1.39,color,(1-d)*(i?.48:.79));
   if(age>.78)continue;
   for(let j=0;j<(quiet?3:i?5:13);j++){
    const angle=j*2.4,u=Math.min(1,age/(.55+.044*(j%6)));
    const speed=(i?.68:1)*(.38+u*.82),a=4*u*(1-u);
    sparkle(px+cos(angle)*speed,.064+a*(i?.42:.78)*(.64+.36*sin(angle*2.8)),pz+sin(angle)*speed,
     (.138+.115*(j%2))*(1-u*.48),j%2?color:'#fffbd1',1-u*u,j+t*1.6);
   }
  }
  partyLight(walk.party,quiet);
  drawRelay(walk.relay());
  flecks.instanceMatrix.needsUpdate=true;if(flecks.instanceColor)flecks.instanceColor.needsUpdate=true;
 }
 return {scene,camera,tick,hit,reset};
}
