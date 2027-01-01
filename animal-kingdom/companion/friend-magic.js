import * as T from 'three';

// 尾羽和袖口都是实物上的锚点。两只小羽毛沿弧线分别抵达左右手，反向飞回原眼斑。
export function featherFlight(scene,eyes){
 const colors=[0x26e6ae,0x53bafa,0xffab32],body=new T.Group();
 scene.add(body);
 const sphere=new T.SphereGeometry(1,14,9);
 const mats=[0xffefab,0x08bc96,0x234278,0xfffbde].map(c=>new T.MeshBasicMaterial({color:c}));
 function dot(parent,x,y,z,w,h,d,m){
  const mesh=new T.Mesh(sphere,mats[m]);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 const drops=[0,1].map(()=>{
  const group=new T.Group(),feather=new T.Group();body.add(group);group.add(feather);
  // 羽轴和两排分开的羽枝。借出的是一抹颜色，不能把圆形眼斑放大成眼球。
  const shaft=dot(feather,0,-.04,0,.009,.22,.009,0);
  shaft.rotation.z=-.09;
  for(const s of [-1,1]){
   for(let i=0;i<8;i++){
    const u=i/7,y=-.119+.30*u,r=.5+.50*Math.sin(Math.PI*u);
    const barb=dot(feather,.09*y+s*.044*r,y,.004,.021,.085*r,.011,i===7?0:1);
    barb.rotation.z=-.12-s*(.84-.45*u);
   }
  }
  dot(feather,.009,.117,.023,.078,.094,.017,0);
  dot(feather,.009,.118,.037,.061,.076,.014,1);
  dot(feather,.009,.133,.046,.036,.047,.013,2);
  const trail=Array.from({length:8},(_,i)=>dot(group,0,0,0,.05,.05,.05,i%2?0:1));
  return {feather,trail};
 });
 const from=new T.Vector3(),to=new T.Vector3(),lift=new T.Vector3();
 function update(actor,index,color,back,progress,camera,quiet){
  body.visible=progress>=0&&progress<=1;
  if(!body.visible)return;
  mats[1].color.set(colors[color]);
  for(const [side,{feather,trail}] of drops.entries()){
   eyes[index].getWorldPosition(from);
   actor.wings[side].getWorldPosition(to);
   const t=T.MathUtils.clamp(progress*1.08-.08*side,0,1);
   // 用镜头上方向弯曲，竖屏也从人物发辫旁经过。
   lift.set(0,1,0).applyQuaternion(camera.quaternion);
   if(back){const x=from.clone();from.copy(to);to.copy(x);}
   function along(node,u){
    node.position.lerpVectors(from,to,u).addScaledVector(lift,Math.sin(u*Math.PI)*(quiet?.27:1.21+side*.52));
    node.position.z+=.12;
   }
   along(feather,t);
   feather.quaternion.copy(camera.quaternion);
   feather.rotateZ((back?1:-1)*(.63+.48*Math.sin(t*5.1)));
   feather.scale.setScalar(.38+Math.sin(t*Math.PI)*.75);
   trail.forEach((p,i)=>{
    const u=t-(i+1)*.042;
    p.visible=!quiet&&u>0;
    if(p.visible){along(p,u);p.scale.setScalar((.044-.0041*i)*Math.min(1,(1-t)*7));}
   });
  }
 }
 body.visible=false;
 return {update,clear(){body.visible=false;}};
}

// 很浅的贴地阴影贴合草坡，抬脚时变小，减少“浮在空中”的感觉。
export function shoeShadow(root,groundHeight){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const c=canvas.getContext('2d'),grad=c.createRadialGradient(48,48,0,48,48,47);
 grad.addColorStop(0,'#fff');grad.addColorStop(.45,'#fff9');grad.addColorStop(1,'#fff0');c.fillStyle=grad;c.fillRect(0,0,96,96);
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1,8,8),new T.MeshBasicMaterial({color:0x423421,map:new T.CanvasTexture(canvas),depthWrite:false,transparent:true}));
 mesh.geometry.rotateX(-Math.PI/2);
 root.add(mesh);
 const a=mesh.geometry.attributes.position;
 let memo='';
 return (x,z,scale,jump)=>{
  mesh.visible=jump<.72;
  mesh.material.opacity=Math.max(0,.33-jump*.46);
  const tag=[x,z,scale].join();
  if(tag===memo)return;
  memo=tag;
  for(let i=0;i<a.count;i++){
   const u=(i%9/8-.5)*scale*1.74,v=(Math.floor(i/9)/8-.5)*scale*.96;
   a.setXYZ(i,u,groundHeight(x+u,z+v)+.011,v);
  }
  a.needsUpdate=true;mesh.position.set(x,0,z);mesh.geometry.computeBoundingSphere();
 };
}
