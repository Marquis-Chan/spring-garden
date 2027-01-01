import * as T from 'three';
import {seeded,evening,paving,projection,halo} from './star-art.js';

const {sin,cos,PI}=Math;
const tile=16;
const colors=['#ffdf65','#78b7ff','#b3e97c','#9095ff','#ffd596'];
export const palette=colors;
export const flat=new T.PlaneGeometry(1,1);

export function makeGarden(scene){
 scene.background=evening();
 const glow=halo(),r=seeded(255);
 const roadMap=paving();
 roadMap.wrapS=T.RepeatWrapping;roadMap.repeat.set(3,1);
 const road=new T.Mesh(flat,new T.MeshBasicMaterial({map:roadMap}));
 road.rotation.x=-PI/2;road.scale.set(tile*3,10,1);road.position.set(0,0,1.12);
 scene.add(road);

 // 四周的树篱、灯和反光随小径循环，所有同类小物件共用几何和绘制批次。
 const layers=[],spotMaps=[projection(4),projection(5),projection(10)];
 const orb=new T.SphereGeometry(1,12,9),box=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.72,1,1,10);
 const matte=new T.MeshStandardMaterial({roughness:.94}),bright=new T.MeshBasicMaterial();
 const additive=map=>new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 const mist=additive(glow);
 const spots=spotMaps.map(additive);
 spots.forEach(m=>{m.opacity=.47;});
 const star=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*PI/5+PI/2,s=i%2?.49:1;
  if(!i)star.moveTo(cos(a)*s,sin(a)*s);else star.lineTo(cos(a)*s,sin(a)*s);
 }
 star.closePath();
 const jewel=new T.ExtrudeGeometry(star,{depth:.15,bevelThickness:.06,bevelSize:.08,bevelSegments:3});
 const tmp=new T.Object3D();
 const batches=new Map();
 function item(geo,material,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  const key=geo.id+':'+material.id;
  if(!batches.has(key))batches.set(key,{geo,material,list:[]});
  tmp.position.set(x,y,z);tmp.scale.set(sx,sy,sz);tmp.rotation.set(rx,ry,rz);
  tmp.updateMatrix();batches.get(key).list.push([tmp.matrix.clone(),new T.Color(color)]);
 }
 const seed=(color,...args)=>item(orb,matte,color,...args);
 const lit=(color,x,y,z,s)=>item(orb,bright,color,x,y,z,s,s,s);
 const shimmer=(color,x,y,z,s)=>item(flat,mist,color,x,y,z,s,s,1,-.46);
 const leaf=(color,x,y,z,h,a,b)=>seed(color,x,y,z,.05,h,.04,b,0,a);
 const pick=list=>list[Math.floor(r()*list.length)];
 const greens=['#226459','#358367','#428a68','#2a766b','#296b6e'];
 // 道路后方错落的果树，留出看月亮的间隙。
 for(const x of [-6.97,-5.82,-2.45,4.55,5.48]){
  const z=-5.05-r()*.62,h=.85+r()*1.32;
  item(cylinder,matte,'#593f56',x,h/2,z,.145,h,.145,0,0,(r()-.5)*.15);
  for(let i=0;i<9;i++){
   const a=i*2.4,k=.41+r()*.35;
   seed(pick(['#24536a','#294e68','#215764','#2e696e']),x+.66*cos(a),h+.41*sin(a)+.27,z+.44*sin(a*2),k,k*1.27,k);
  }
 }
 for(let i=0;i<23;i++){
  const x=-8+i*16/23,z=-4.86,h=.49+r()*.52;
  seed('#1e5d5e',x,h*.51,z,.58,h,.68);
 }
 for(let i=0;i<16;i++){
  const x=i-7.5;
  item(box,matte,'#797798',x,.055,-3.82,.993,.21,.32);
  item(box,matte,'#84859f',x,.155,-3.82,.992,.055,.33);
  seed('#255e5a',x,.32,-4.32,.85,.54,.52);
  for(let j=0;j<7;j++){
   const height=.36+r()*.31,t=x+r()-.5;
   seed(pick(greens),t,height,-4.22+r()*.22,.37,.27+r()*.16,.34);
   for(let k=0;k<5;k++)
    leaf(pick(['#438f65','#57a964','#75b76b','#2a875f']),t+r()*.28-.14,height+.255+r()*.15,-3.97,.105+r()*.11,2*r()-1,.52);
  }
  for(let j=0;j<4;j++){
   const t=x+r()-.5,h=.21+.42*r();
   for(let k=-2;k<3;k++)leaf(pick(greens),t+.085*k,h-.16,-3.82,.22+.095*r(),-.45*k,.44);
   if(r()<.29)continue;
   const c=pick(['#ff9476','#ffbdc2','#f6d16d','#d3bdfe','#f2f1dc']);
   for(let p=0;p<5;p++){
    const a=p*PI*.4;
    seed(c,t+.071*sin(a),h+.072*cos(a),-3.75,.049,.074,.046,-.43,0,-a);
   }
   lit('#ffd573',t,h,-3.71,.049);
  }
 }
 // 写意的弯颈星灯，照亮灌木和砖缝。
 for(const x of [-4,4]){
  const z=-3.98;
  item(cylinder,matte,'#345263',x,1.42,z,.076,2.7,.076);
  for(const y of [.93,2.33,2.51])item(cylinder,matte,'#bc8052',x,y,z,.104,.085,.104);
  for(let j=0;j<10;j++){
   const a=j*.31;
   seed('#3b5a68',x+.325*(1-cos(a)),2.62+.33*sin(a),z,.052,.11,.052,0,0,-a);
  }
  const dx=x+.652,dy=2.26;
  item(cylinder,matte,'#dda36b',dx,dy+.36,z,.025,.26,.025);
  item(jewel,bright,'#ffd176',dx,dy,z,.29,.29,.32,-.25,0,.06);
  item(jewel,bright,'#fff9bf',dx,dy,z+.06,.235,.235,.26,-.25,0,.06);
  shimmer('#ffb551',dx,dy,z+.1,1.97);
  shimmer('#ffd66c',dx,dy,z+.1,.92);
  for(let j=0;j<18;j++){
   const u=j/18,px=x+u*8,py=2.39-1.035*sin(PI*u),pz=z-.34;
   seed('#4d525c',px,py,pz,.249,.011,.012,0,0,-.378*cos(PI*u));
   if(j===0)continue;
   lit('#ffe498',px,py-.04,pz,.04);
   shimmer('#ffae43',px,py-.045,pz+.07,.47);
  }
 }
 // 靠近脚边的星斑稀一些，投影都在石砖平面内。
 for(let j=0;j<5;j++)for(let i=0;i<18;i++){
  const x=(i+.35+.36*(j%2)+r()*.34)*tile/18-8,z=[-3.22,-2.11,2.2,3.14,4.16][j]+.5*(r()-.5);
  const s=.28+.72*r()**1.48;
  if(r()<.14)continue;
  item(flat,spots[(i+2*j)%3],pick(colors),x,.008,z,s,s*1.29,1,-PI/2,0,r()*2);
 }
 // 前景只在下缘，保留全队的脚和影子。
 for(let i=0;i<51;i++){
  const x=r()*16-8,z=5.25+.69*r()+.39*cos(1.17*x);
  seed(pick(['#174858','#1c5356','#1e525e']),x,.05,z,.65,.356,.48);
  for(let k=-2;k<3;k++)leaf(pick(['#246a6e','#267c70','#357a76']),x+.087*k,.24,z,.18+r()*.3,-.41*k,.2);
  if(i%4===0){
   lit('#ffd790',x,.39,z,.038);shimmer('#ffb646',x,.39,z+.04,.53);
  }
 }
 // 只复制静态批次，不在每一跳重建树木、材质和贴图。
 const block=new T.Group();
 for(const {geo,material,list} of batches.values()){
  const mesh=new T.InstancedMesh(geo,material,list.length);
  list.forEach(([matrix,color],index)=>{mesh.setMatrixAt(index,matrix);mesh.setColorAt(index,color);});
  block.add(mesh);
 }
 for(let i=-1;i<=1;i++){const layer=i===0?block:block.clone();layers.push(layer);scene.add(layer);}
 const dots=new T.InstancedMesh(flat,mist,40);
 for(let i=0;i<40;i++)dots.setColorAt(i,new T.Color('#ffe77d'));
 dots.frustumCulled=false;scene.add(dots);
 return {glow,tick(x,time,quiet){
  const segment=tile*Math.round(x/tile);
  road.position.x=segment;
  layers.forEach((o,i)=>{o.position.x=segment+(i-1)*tile;});
  for(let i=0;i<40;i++){
   const t=quiet?1:time*.87+i;
   const px=((i*7.731-x+12)%24+24)%24-12+x;
   tmp.position.set(px+.17*sin(t),.39+1.13*(i%6)/6+.18*sin(t*1.23),-3.16-.57*sin(i*5.2));
   tmp.rotation.set(-.46,0,0);tmp.scale.setScalar(.08+.12*(.5+.5*sin(3*t)));
   tmp.updateMatrix();dots.setMatrixAt(i,tmp.matrix);

  }
  dots.instanceMatrix.needsUpdate=true;
 }};
}
