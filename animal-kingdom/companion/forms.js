import * as T from 'three';

export const pi=Math.PI,tau=2*pi,V=(...a)=>new T.Vector3(...a),C=x=>new T.Color(x);
export const {lerp,smoothstep,clamp}=T.MathUtils;
const materials=new Map(),spheres=new Map();
export function clay(hex,rough=.76){
 const key=hex+':'+rough;
 if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:hex||'#ffffff',vertexColors:!hex,roughness:rough}));
 return materials.get(key);
}
export function group(parent,name,x=0,y=0,z=0){
 const node=new T.Group();node.name=name;node.position.set(x,y,z);parent?.add(node);return node;
}
export function mesh(parent,name,geo,color,xyz=[0,0,0]){
 const o=new T.Mesh(geo,color?.isMaterial?color:clay(color));o.name=name;o.position.set(...xyz);
 o.castShadow=o.receiveShadow=true;parent.add(o);return o;
}
export function egg(parent,name,color,x,y,z,rx,ry=rx,rz=rx,detail=18){
 if(!spheres.has(detail))spheres.set(detail,new T.SphereGeometry(1,detail,Math.max(8,detail*.68|0)));
 const node=mesh(parent,name,spheres.get(detail),color,[x,y,z]);
 node.scale.set(rx,ry,rz);return node;
}
export function cord(parent,name,color,r,points,n=16,sides=7){
 return mesh(parent,name,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),n,r,sides,false),color);
}
// 曲面横向沿局部圆周或从左到右，纵向从下到上。缝合圆周法线，背后不留亮线。
export function patch(parent,name,color,n,m,sample,wrap=false){
 const xyz=[],colors=[],indices=[],stride=wrap?n:n+1;
 for(let j=0;j<=m;j++)for(let i=0;i<stride;i++){
  const [x,y,z,c]=sample(i/n,j/m);
  xyz.push(x,y,z);if(c)colors.push(c.r,c.g,c.b);
  if(j<m&&i<n){
   const a=j*stride+i,b=j*stride+(i+1)%stride;
   indices.push(a,b,a+stride,b,b+stride,a+stride);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 if(colors.length)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();
 return mesh(parent,name,g,color);
}
// 剖面依次给出高度、左右半宽、前后半深、前移量和横向偏移。
export function profile(rows,y){
 let i=1;while(i<rows.length-1&&rows[i][0]<y)i++;
 const a=rows[i-1],b=rows[i],pre=rows[i-2]||a,next=rows[i+1]||b;
 const dy=b[0]-a[0],t=clamp((y-a[0])/dy,0,1);
 const out=[];
 for(let j=1;j<=4;j++){
  const start=a[j]||0,end=b[j]||0;
  const d0=(end-(pre[j]||0))*dy/(b[0]-pre[0]),d1=((next[j]||0)-start)*dy/(next[0]-a[0]);
  out.push(lerp(start,end,t*t*(3-2*t))+t*(1-t)*((1-t)*d0-t*d1));
 }
 return out;
}
export function lathe(parent,name,color,rows,deform,n=40,m=36){
 return patch(parent,name,color,n,m,(u,v)=>{
  const y=lerp(rows[0][0],rows.at(-1)[0],v),a=tau*u,[rx,rz,z,x]=profile(rows,y);
  const p=[x+rx*Math.sin(a),y,z+rz*Math.cos(a)];
  return deform?deform(p,a,v):p;
 },true);
}
export function flower(parent,x,y,z,size,petal='#fff6d9',center='#f5a92c',sides=6){
 const p=group(parent,'花朵',x,y,z);p.scale.setScalar(size);
 for(let i=0;i<sides;i++){
  const a=tau*i/sides;
  egg(p,'圆花瓣',petal,.56*Math.sin(a),.56*Math.cos(a),0,.33,.47,.16,10).rotation.z=-a;
 }
 egg(p,'花心',center,0,0,.13,.385,.385,.235,12);
 return p;
}
