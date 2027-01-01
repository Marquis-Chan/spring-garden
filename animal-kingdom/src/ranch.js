import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {worldSurfaceHeight} from './world-landscape.js';
import {makeRanchActor} from './ranch-actors.js';
import {ranchShelter} from './ranch-state.js';
import {barnFront as barnSite} from './ranch-barn.js';

export const ranchOrigin={x:6.5,z:-12};
const level=(x,z)=>worldSurfaceHeight(ranchOrigin.x+x,ranchOrigin.z+z);
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
function gutterOutlet(roof,slope){
 const {x,z,w,d,h}=roof,side=x<0?-1:1;
 return V(x+side*(w/2+.15),level(x,z)+h-slope-.101-w*.007,z+d/2+.052);
}
export const ranchGrainGutter=gutterOutlet(ranchShelter.grainRoof,.13).add(V(ranchOrigin.x,0,ranchOrigin.z));
const Y=V(0,1,0), ball=new T.SphereGeometry(1,12,8), box=new T.BoxGeometry();
const timber=new T.CylinderGeometry(1,1.05,1,8), pebble=new T.IcosahedronGeometry(1,1);
const palette=new Map();
function paint(color){
 if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({color,roughness:.9}));
 return palette.get(color);
}
function mesh(parent,geometry,color,x,y,z,w=1,h=1,d=1){
 const m=new T.Mesh(geometry,paint(color));m.position.set(x,y,z);m.scale.set(w,h,d);
 m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function bar(parent,a,b,w,d,color,geo=box){
 const axis=V().subVectors(b,a),p=a.clone().lerp(b,.5);
 const beam=mesh(parent,geo,color,p.x,p.y,p.z,w,axis.length(),d);
 beam.quaternion.setFromUnitVectors(Y,axis.normalize());return beam;
}
// 静止的建筑、围栏和花草共用一次绘制，保留每块木板的颜色与受光面。
function bake(parent){
 parent.updateWorldMatrix(true,true);
 const inv=parent.matrixWorld.clone().invert(),pieces=[];
 parent.traverse(m=>{
  if(!m.isMesh)return;
  const geometry=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
  geometry.deleteAttribute('uv');
  geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));
  const rgb=new Float32Array(geometry.attributes.position.count*3),c=m.material.color;
  for(let i=0;i<rgb.length;i+=3){rgb[i]=c.r;rgb[i+1]=c.g;rgb[i+2]=c.b;}
  geometry.setAttribute('color',new T.BufferAttribute(rgb,3));pieces.push(geometry);
 });
 parent.clear();const m=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,roughness:.9}));
 m.castShadow=m.receiveShadow=true;parent.add(m);pieces.forEach(g=>g.dispose());
}
// 谷仓保持原来的方位和绿屋顶。门洞、轨道、天气落点使用同一组本地坐标。
const along=Math.sin(barnSite.yaw),forward=Math.cos(barnSite.yaw);
const localX=(x,z)=>forward*(x-barnSite.x)-along*(z-barnSite.z);
const localZ=(x,z)=>along*(x-barnSite.x)+forward*(z-barnSite.z);

function barn(parent,ranch){
 const {x,z,yaw,doorX:mid,doorZ,half,height}=barnSite,base=level(x,z);
 const b=group(parent,x,base,z);b.rotation.y=yaw;b.name='牧场红谷仓';
 const exterior=group(b),interior=group(b),doors=group(b);
 doors.name='谷仓双扇推拉门';
 // 顺着门框挖空前墙，门口没有完整的红色实体挡板。室内沿两侧放草垛，中央留给队列。
 const left=mid-half,right=mid+half;
 const outline=[[-1.36,-.055],[left,-.055],[left,height],[right,height],[right,-.055],
  [1.36,-.055],[1.36,1.40],[.95,2.12],[0,2.56],[-.95,2.12],[-1.36,1.40]];
 const shape=new T.Shape(outline.map(([px,py])=>new T.Vector2(px,py)));
 mesh(exterior,new T.ExtrudeGeometry(shape,{depth:.072,bevelEnabled:false}),'#b95e4c',0,0,.79);
 const cream='#f1dab1',shadow='#914d40';
 for(let i=0;i<17;i++){
  const px=-1.31+.164*i,ax=Math.abs(px);
  const top=ax<.95?2.55-.44*ax/.95:2.11-.72*(ax-.95)/.41;
  const bottom=px>left-.01&&px<right+.01?height:0;
  mesh(exterior,box,i%3===0?'#c5775c':shadow,px,(top+bottom)*.5,.87,.014,top-bottom,.025);
 }
 const leaves=[];
 for(const side of [-1,1]){
  const points=[[1.48,1.34],[1.00,2.18],[0,2.65]];
  for(let i=0;i<2;i++){
   const [x,y]=points[i],[xx,yy]=points[i+1];
   const angle=Math.atan2(yy-y,(xx-x)*side);
   const p=mesh(exterior,box,i===0?'#557773':'#64827e',(x+xx)*side/2,(y+yy)/2,0,Math.hypot(xx-x,yy-y)+.055,.082,2.03);p.rotation.z=angle;
   const edge=mesh(exterior,box,cream,p.position.x,p.position.y-.024,1.025,p.scale.x,.092,.069);edge.rotation.z=angle;
   for(const z of [-.88,-.47,-.06,.35,.76]){const rib=mesh(exterior,box,'#6f8d83',p.position.x,p.position.y+.052,z,p.scale.x,.02,.022);rib.rotation.z=angle;}
  }
  mesh(exterior,box,'#ac5142',side*1.306,.69,-.02,.108,1.48,1.72);
  mesh(exterior,box,cream,side*1.32,.70,.89,.07,1.40,.042);
  mesh(exterior,box,cream,mid+side*(half+.032),height*.5,.87,.063,height,.054);
  mesh(interior,box,'#79472e',side*1.19,.58,-.01,.09,1.25,1.61);
  for(let i=0;i<2;i++){
   const px=mid+side*(.812+i*.034),py=.14+i*.219;
   mesh(interior,box,i%2?'#c7944d':'#ba7f36',px,py,-.49,.40,.206,.51);
   for(const off of [-.116,.116])mesh(interior,box,'#8e532c',px+off,py,-.49,.035,.214,.52);
  }
  const panel=group(doors,0,0,doorZ+.015);
  panel.name=side===-1?'左门':'右门';
  mesh(panel,box,'#a45443',0,height*.5,0,half-.006,height-.01,.042);
  for(const offset of [-.18,0,.18])mesh(panel,box,shadow,offset,height*.5,.023,.011,height-.04,.009);
  for(const edge of [-1,1])mesh(panel,box,cream,edge*(half/2-.035),height*.5,.032,.054,height-.042,.035);
  bar(panel,V(-side*.3,.10,.038),V(side*.3,height-.10,.038),.057,.037,cream);
  for(const py of [.086,height-.086])mesh(panel,box,cream,0,py,.037,half-.042,.055,.036);
  mesh(panel,box,'#624431',-side*.236,.78,.055,.072,.18,.02);
  mesh(panel,ball,'#e1ad58',-side*.236,.78,.079,.032,.045,.021);
  bake(panel);leaves.push({side,panel});
 }
 mesh(exterior,box,cream,mid,height+.045,.925,1.65,.09,.105);
 const wy=1.97;
 mesh(exterior,box,'#5a5348',0,wy,.902,.43,.43,.049);
 for(const s of [-1,1]){
  mesh(exterior,box,cream,s*.244,wy,.94,.044,.52,.05);
  mesh(exterior,box,cream,0,wy+s*.244,.94,.53,.044,.05);
 }
 mesh(exterior,box,cream,0,wy,.96,.029,.45,.036);
 mesh(exterior,box,cream,0,wy,.96,.45,.03,.036);
 mesh(interior,box,'#442921',0,.81,-.863,2.63,1.8,.058);
 for(let i=-4;i<=4;i++)mesh(interior,box,'#573123',i*.245,.78,-.829,.022,1.65,.018);
 // 室内木地板贴合当地草地的坡度，门槛不另加台阶，鸡仔也可以沿原步态走过。
 const floor=new T.BoxGeometry(2.42,.058,1.74,10,1,9),vertices=floor.attributes.position;
 for(let j=0;j<vertices.count;j++){
  const px=vertices.getX(j),pz=vertices.getZ(j)+.03;
  const dy=level(x+forward*px+along*pz,z-along*px+forward*pz)-base;
  vertices.setY(j,vertices.getY(j)+dy);
 }
 mesh(interior,floor,'#794729',0,-.022,.03);
 bake(exterior);bake(interior);
 interior.children[0].material.emissive.set('#321909');
 // 玻璃和门缝独立受室内光照，屋面仍走原有的日夜、积雪和雨水着色。
 const pane=mesh(b,box,'#d0a877',0,wy,.938,.425,.425,.014);
 pane.material=pane.material.clone();pane.name='谷仓小窗';
 const seam=mesh(b,box,'#ffce7d',mid,.784,doorZ+.062,.024,1.51,.012);
 seam.material=new T.MeshBasicMaterial({color:'#ffc467',transparent:true,depthWrite:false});
 seam.castShadow=false;seam.name='门缝暖光';
 const anchor=group(b,mid,height/2,doorZ);
 function update(){
  const open=T.MathUtils.clamp(ranch.door??0,0,1);
  for(const {side,panel} of leaves){
   panel.position.x=mid+side*(half/2+(half+.043)*open);
   // 先让门板略微离开外墙，打开到两侧时，上角不会切入低垂的屋檐。
   panel.position.z=doorZ+.015+.165*T.MathUtils.smoothstep(open,0,.47);
  }
  const inside=(ranch.insideCount??0)/ranch.animals.length;
  const warmth=Math.min(1,inside*1.5)*(1-.55*open);
  pane.material.emissive.set('#ffac4b').multiplyScalar(warmth*1.65);
  seam.visible=warmth>0&&open<.02;
  seam.material.opacity=warmth*Math.max(0,1-open/.02);
 }
 function snowSurface(wx,wz){
  const lx=Math.abs(localX(wx-ranchOrigin.x,wz-ranchOrigin.z));
  const lz=Math.abs(localZ(wx-ranchOrigin.x,wz-ranchOrigin.z));
  if(lx>1.50||lz>1.02)return;
  return base+(lx>1?2.18-(lx-1)*.84/.48:2.65-lx*.47)+.05;
 }
 return {kind:'ranch-room',index:0,node:doors,anchor,width:.97,height:.91,
  get open(){return ranch.roomsOpen;},update,snowSurface,
  lamp:side=>b.localToWorld(V(side*.29,wy+side*.070,1.11))};
}

// 从门槛到内室逐渐背光，在后墙裁掉看不见的部分。材质仅在牧场内复制，果园柯基不受影响。
function doorwayShade(root){
 const depth={value:0},materials=new Map();
 const plane={value:new T.Vector3(along,forward,-(barnSite.x+ranchOrigin.x)*along-(barnSite.z+ranchOrigin.z)*forward)};
 root.traverse(n=>{
  if(!n.isMesh||!n.material.isMeshStandardMaterial)return;
  if(!materials.has(n.material)){
   const mat=n.material.clone();
   mat.customProgramCacheKey=()=> 'ranch-doorway-v1';
   mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{barnPlane:plane,barnDepth:depth});
    shader.vertexShader='uniform vec3 barnPlane;varying float barnZ;\n'+shader.vertexShader.replace(
     '#include <project_vertex>','#include <project_vertex>\nbarnZ=dot(barnPlane,vec3((modelMatrix*vec4(transformed,1.)).xz,1.));');
    shader.fragmentShader='uniform float barnDepth;varying float barnZ;\n'+shader.fragmentShader.replace(
     '#include <opaque_fragment>','if(barnDepth>0.){if(barnZ<-.82)discard;float dark=max(1.-smoothstep(-.38,1.,barnZ),smoothstep(.70,1.,barnDepth)); outgoingLight=mix(outgoingLight,vec3(.066,.024,.012),dark);}\n#include <opaque_fragment>');
   };
   materials.set(n.material,mat);
  }
  n.material=materials.get(n.material);
 });
 return a=>{
  const x=localX(a.x,a.z),z=localZ(a.x,a.z);
  const start=barnSite.doorZ+1.33;
  depth.value=Math.abs(x-barnSite.doorX)<barnSite.half?T.MathUtils.clamp((start-z)/(1.33+barnSite.depth),0,1):0;
 };
}
// 棚沿只由后柱支起，把牛羊的脸、鸡仔的前排和喂食的手势留在开敞一侧。
function rainEave(parent,roof,panels,grain=false){
 const {x,z,w,d,h}=roof,base=level(x,z),back=z-d/2,front=z+d/2,slope=grain?.13:.19;
 const cloth=grain?'#b39564':'#78978c',edge=grain?'#9e8156':'#577d74';
 for(const side of [-1,1]){
  // 谷棚左边悬挑，给奶牛伸向干草的头颈留出空位。
  const px=grain&&side===-1?x:x+side*(w/2-.10),floor=level(px,back+.06);
  mesh(parent,timber,'#a48260',px,(floor+base+h+slope)/2,back+.06,.075,base+h+slope-floor,.075);
  bar(parent,V(px,base+h-.27,back+.06),V(px,base+h,front-.22),.046,.046,'#a48260',timber);
 }
 const depth=Math.hypot(d,2*slope),angle=Math.atan2(2*slope,d);
 // 透光的棚板留在独立材质上，斜看谷棚仍能认出后排的牛脸和前面的鸡冠。
 const fabric=new T.Mesh(box,new T.MeshStandardMaterial({color:grain?'#dbc9a0':'#b8ccc0',roughness:.54,
  transparent:true,opacity:grain?.18:.32,depthWrite:false}));
 fabric.name='透光防雨棚板';fabric.position.set(x,base+h,z);fabric.scale.set(w,.032,depth);
 fabric.rotation.x=angle;panels.add(fabric);
 for(const rail of [-1,1]){
  const trim=mesh(parent,box,cloth,x+rail*w/2,base+h,z,.036,.045,depth);trim.rotation.x=angle;
 }
 mesh(parent,box,cloth,x,base+h+slope,back,w,.035,.047);
 const count=grain?3:6;
 for(let i=0;i<=count;i++){
  const px=x-w/2+i*w/count;
  const seam=mesh(parent,box,grain?'#c6ad7d':'#92a99a',px,base+h+.024,z,.021,.014,depth);
  seam.rotation.x=angle;
 }
 // 半圆集水槽随屋檐略向外斜，弯头把水送到栏外的卵石，干垫前不设立柱。
 const side=x<0?-1:1,left=x-w/2,right=x+w/2;
 const gutterY=px=>base+h-slope-.017-side*(px-x)*.014;
 bar(parent,V(left,gutterY(left),front),V(right,gutterY(right),front),.054,.061,edge,timber);
 const end=x+side*w/2,tip=gutterOutlet(roof,slope);
 bar(parent,V(end,gutterY(end),front),tip,.051,.055,edge,timber);
 return tip;
}
function fence(parent,a,b,count){
 const posts=[];
 for(let n=0;n<=count;n++){
  const u=n/count,x=T.MathUtils.lerp(a[0],b[0],u),z=T.MathUtils.lerp(a[1],b[1],u);
  const y=level(x,z),height=.65+.04*Math.sin(n*5+x);
  mesh(parent,box,'#ac9470',x,y+height/2,z,.11,height,.115);
  mesh(parent,ball,'#c1a981',x,y+height,z,.063,.042,.067);posts.push(V(x,y,z));
 }
 for(let n=1;n<posts.length;n++)for(const h of [.24,.47]){
  const a=posts[n-1].clone(),b=posts[n].clone();a.y+=h;b.y+=h-.012;
  bar(parent,a,b,.084,.060,'#c9b289');
 }
}
function poplar(root,x,z,s,seed){
 const p=group(root,x,level(x,z),z);p.scale.setScalar(s);
 mesh(p,timber,'#847858',0,.57,0,.10,1.14,.09);
 for(const [dx,dy,dz,w,h,c] of [[0,1.44,0,.42,1.18,'#6e8e66'],[-.19,1.64,.07,.34,.88,'#779b6b'],[.14,1.86,0,.33,.84,'#86a46e'],[.03,2.13,.06,.26,.66,'#a2b47a']]){
  const leaf=mesh(p,pebble,c,dx,dy,dz,w,h,w*.89);leaf.rotation.y=seed+dx;
 }
}
// 篱笆后的牧草沿坡成行，坡缘平顺地回到大地图的地面。
function fields(root){
 const pos=[],color=[],idx=[],shade=new T.Color(),base=new T.Color('#a6b478'),wheat=new T.Color('#d5ba77'),sage=new T.Color('#779765');
 const cols=78,rows=30;
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows,x=-6.0+12.8*u,z=-8.1+4.6*v;
  const rim=Math.sin(Math.PI*u)**.75*Math.sin(Math.PI*v)**.82;
  const ridge=rim*(.48+.68*Math.exp(-((x-1.7)**2)/7.8))*(1.30-.32*v);
  const curve=x*.66+.52*Math.sin(z*.81)+.34*z,strip=.5+.5*Math.cos(curve*3.75);
  shade.copy(base).lerp(sage,.12+.78*strip).lerp(wheat,(.16+.47*(1-strip))*T.MathUtils.smoothstep(x,-2,3)).multiplyScalar(.98+.028*Math.sin(z*4.2+x*1.8));
  // 农田坡面在原来封闭的仓内也有高度，留出平整的过门通道。
  const rise=T.MathUtils.smoothstep(Math.max(Math.abs(localX(x,z))/1.52,Math.abs(localZ(x,z))/1.08),1,1.36);
  pos.push(x,level(x,z)+(.018+ridge)*rise,z);
  color.push(shade.r,shade.g,shade.b,1-T.MathUtils.smoothstep(Math.hypot((u-.50)/.50,(v-.51)/.49),.60,1));
  if(i<cols&&j<rows){const k=j*(cols+1)+i;idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,4));g.setIndex(idx);g.computeVertexNormals();
 const field=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:1}));
 field.receiveShadow=true;root.add(field);
}
function borders(root,back){
 fence(root,[-5.19,-2.91],[-5.16,1.55],3);
 fence(back,[-.98,-3.28],[5.11,-3.30],5);
 fence(root,[5.13,-3.3],[5.22,.07],3);
 for(const [x,z,s] of [[-4.51,-4.69,1.04],[-4.86,-4.19,.76],[3.38,-4.45,.93],[3.92,-4.68,1.13],[4.43,-4.42,.80]])poplar(back,x,z,s,x*7);
 for(const [j,[x,z]] of [[-4.85,1.51],[4.87,-1.83],[3.92,-3.10],[-4.65,-2.85],[5.12,2.14],[-5.36,3.46]].entries()){
  const y=level(x,z),plants=z< -2.6?back:root;
  for(let i=0;i<12;i++){
   const a=i*2.40,rad=.28*Math.sqrt(i/12),dx=rad*Math.cos(a),dz=rad*Math.sin(a);
   const blade=mesh(plants,ball,i%2?'#809656':'#90a665',x+dx,y+.067,z+dz,.027,.11,.022);blade.rotation.z=.41*Math.sin(a);
   if(i%3)continue;
   for(let k=0;k<5;k++){const ang=k*1.257;mesh(plants,ball,j%2?'#f5d18a':'#f5e6cb',x+dx+.031*Math.cos(ang),y+.146,z+dz+.031*Math.sin(ang),.026,.014,.022);}
   mesh(plants,ball,'#d5a04e',x+dx,y+.16,z+dz,.024,.014,.023);
  }
 }
}
// 篱边的三叶草和低矮草丛逐渐变稀，给场中央的小脚、谷粒留出空间。
function meadowFringe(root){
 for(let i=0;i<87;i++){
  const side=i%2?1:-1,t=(i*.61803398875)%1,q=(i*.41421356)%1;
  const x=i<53?side*(4.37+q*.95):-4.9+9.8*t;
  const z=i<53?-3.2+7.5*t:3.85+q*.95+.17*Math.sin(x);
  const y=level(x,z);
  for(let j=0;j<3;j++){
   const a=i*2.4+j*2.094,dx=.031*Math.cos(a),dz=.031*Math.sin(a),h=.045+.036*q;
   const blade=mesh(root,ball,i%4?'#829b6b':'#97a76c',x+dx,y+h*.57,z+dz,.012+.014*q,h,.010);
   blade.rotation.z=.48*Math.cos(a);blade.rotation.x=.51*Math.sin(a);
  }
  if(i%4===0)for(let j=0;j<3;j++){
   const a=i+j*2.094;
   const leaf=mesh(root,ball,'#789768',x+.029*Math.cos(a),y+.035,z+.029*Math.sin(a),.034,.009,.025);leaf.rotation.y=-a;
  }
 }
}
function makeHay(r,p){
 const parent=group(r,p.x,level(p.x,p.z),p.z),hay=group(parent);
 // 草料直接堆在地上，牛从两侧够到嫩草。束带只留给后墙旁的储备草捆。
 for(let i=0;i<56;i++){
  const a=i*2.4,rad=Math.sqrt(i/56),x=.47*rad*Math.cos(a),z=.32*rad*Math.sin(a);
  const y=.046+.075*(1-rad),len=.08+.13*(1-rad*.6);
  const dir=.8+.48*Math.sin(a),stem=mesh(hay,timber,['#ac9c51','#d5b967','#c9ae5d','#b3bb70'][i%4],x,y,z,.010,2*len,.011);
  stem.quaternion.setFromUnitVectors(Y,V(Math.sin(dir),.13*Math.sin(a),Math.cos(dir)).normalize());
  if(i%2===0){
   const blade=mesh(hay,ball,i%4?'#afba65':'#c0bd76',x+.018,y+.007,z,.016,.011,len*1.14);
   blade.rotation.set(.16,dir,.09*Math.cos(a));
  }
 }
 bake(hay);
 return {root:parent,tick:()=>{hay.scale.y=.48+.52*p.amount+.12*p.pulse;hay.rotation.z=.04*p.pulse;}};
}
function makeGrain(r,p){
 const root=group(r,p.x,level(p.x,p.z),p.z),sack=group(root);
 mesh(sack,ball,'#c19c71',0,.12,0,.185,.15,.149);
 mesh(sack,timber,'#d1b485',-.026,.237,.01,.145,.065,.115);
 mesh(sack,ball,'#866644',-.026,.269,.01,.128,.014,.097);
 for(let i=0;i<21;i++){
  const a=i*2.4,d=.10*Math.sqrt(i/21);
  mesh(sack,ball,i%2?'#e6bd63':'#ecd591',-.024+d*Math.cos(a),.279-d*.11,.01+d*.79*Math.sin(a),.027,.019,.02);
 }
 bar(sack,V(.061,.26,-.036),V(.16,.44,-.067),.025,.02,'#966c45',timber);
 bake(sack);
 const seeds=[...p.seeds,...(p.henSeed?[p.henSeed]:[])],kernels=[],falling=[];
 for(const seed of seeds){
  const cluster=group(r,seed.x,level(seed.x,seed.z)+.025,seed.z);
  for(let i=0;i<7;i++){
   const a=i*2.4,rad=.10*Math.sqrt(i/7);
   mesh(cluster,ball,i%2?'#e1b652':'#edcc78',rad*Math.cos(a),.01+.004*i,rad*Math.sin(a),.033,.021,.028);
  }
  bake(cluster);kernels.push(cluster);
  falling.push(mesh(r,ball,'#edc767',0,0,0,.034,.024,.035));
 }
 return {root,tick:()=>{
  sack.rotation.z=-.12-.25*p.pulse;
  const t=1-p.pulse;
  seeds.forEach((seed,i)=>{
   const kernel=kernels[i],n=seed.amount;kernel.visible=n>.02;kernel.scale.setScalar(.30+.70*n);
   kernel.position.set(seed.x,level(seed.x,seed.z)+.025,seed.z);
   const k=falling[i];k.visible=p.pulse>.01;
   if(k.visible)k.position.set(p.x+(seed.x-p.x)*t,level(seed.x,seed.z)+.03+.23*(1-t)+.42*Math.sin(t*Math.PI),p.z+(seed.z-p.z)*t);
  });
 }};
}


export function makeRanchDiorama(scene,ranch){
 const root=group(scene,ranchOrigin.x,0,ranchOrigin.z);root.name='春日牧场';
 fields(root);
 const landscape=group(root);borders(landscape,landscape);meadowFringe(landscape);
 const room=barn(root,ranch);
 // 只在下雨避雨时支起棚子，晴天让出牛羊和小鸡前面的视野。
 const awnings=group(root),panels=group(root);
 const outlets=ranchShelter.pens.map(roof=>rainEave(awnings,roof,panels));
 rainEave(awnings,ranchShelter.grainRoof,panels,true);
 bake(awnings);
 const outlet=outlets[0],stoneY=level(outlet.x,outlet.z)+.048;
 mesh(landscape,pebble,'#93988a',outlet.x,stoneY-.035,outlet.z,.14,.055,.12);
 bake(landscape);
 const drip=mesh(root,ball,'#a3ccd0',outlet.x,outlet.y,outlet.z,.023,.045,.023);drip.visible=false;drip.castShadow=false;
 const indexedHints={},targets=[],point=V();
 function target(state,node,anchor,width,height,min,body=null){
  const {kind,index=0}=state,key='ranch-'+kind;
  (indexedHints[key]??=[])[index]=node;
  targets.push({kind:key,index,width,height,min,state,anchor,body});
 }
 const sizes={cow:[.67,.64,20],lamb:[.47,.42,17],hen:[.29,.31,15],rooster:[.37,.47,17],chick:[.185,.20,19],dog:[.41,.38,18]};
 const animals=ranch.animals.map(s=>{
  const m=makeRanchActor(s.kind,s.index);root.add(m.root);
  m.shade=doorwayShade(m.root);
  target(s,m.root,m.focus,...sizes[s.kind],m.body);return m;
 });
 const food=group(root);
 const props=ranch.props.map(s=>{
  const m=s.kind==='hay'?makeHay(food,s):makeGrain(food,s);
  target(s,m.root,m.root,s.kind==='hay'?.45:.29,.25,17);return m;
 });
 const rooms=[room];
 indexedHints['ranch-room']=[room.node];
 function tick(voice){
  // 一滴顺着出水弯头落到栏边石上，雨停后不再从空中补出新水珠。
  awnings.visible=panels.visible=ranch.weather==='rain'&&!ranch.roomsOpen;
  food.visible=!ranch.roomsOpen;
  room.update();
  const dripAge=(ranch.time+1.7)%3.4,fall=.54;
  drip.visible=awnings.visible&&dripAge<fall;
  if(drip.visible){
   const t=dripAge/fall;drip.position.y=outlet.y+(stoneY-outlet.y)*t*t;
   drip.scale.set(.022,.025+.030*t,.022);
  }
  ranch.animals.forEach((s,i)=>{
   const m=animals[i];m.root.visible=!s.inside;
   m.root.position.set(s.x,level(s.x,s.z)+s.y,s.z);m.root.rotation.y=s.yaw;
   if(s.inside)return;
   m.shade(s);
   const name=s.kind==='dog'?'dog':'ranch-'+s.kind;
   const pose=voice?{...s,call:voice(name,s.index)}:s;
   m.pose(s.kind==='dog'?{...pose,groundAt:level}:pose);
  });props.forEach(p=>p.tick());
 }
 tick();return {root,indexedHints,targets,rooms,tick,snowSurface:room.snowSurface,lamp:room.lamp,weatherRoofs:panels.children,
  point(target,body=false){return (body?target.body:target.anchor).getWorldPosition(point);}};
}
