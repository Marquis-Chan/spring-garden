import * as T from 'three';

// 礼物抵达后，在发梢外侧飘出浅桃色小心心。与动物自己的回应分开，以免覆盖。
export function makeThanks(scene,camera){
 const path=new T.Shape();
 path.moveTo(0,-.86);
 path.bezierCurveTo(-.22,-.66,-1,-.22,-1,.36);
 path.bezierCurveTo(-1,.94,-.34,1.15,0,.57);
 path.bezierCurveTo(.34,1.15,1,.94,1,.36);
 path.bezierCurveTo(1,-.22,.22,-.66,0,-.86);
 const heart=new T.ShapeGeometry(path,20),root=new T.Group();
 scene.add(root);root.visible=false;
 const items=[0,1,2].map(i=>{
  const group=new T.Group();root.add(group);
  const layer=(color,size,z)=>{
   const mesh=new T.Mesh(heart,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}));
   group.add(mesh);mesh.scale.setScalar(size);mesh.position.z=z;mesh.renderOrder=11+(z>0?1:0);
   return mesh.material;
  };
  return {group,edge:layer('#fff7df',1.17,0),fill:layer(i===1?'#ffc3be':'#ffabbc',1,.025)};
 });
 const {smoothstep,clamp}=T.MathUtils;
 return {get visible(){return root.visible},hide(){root.visible=false},tick(f,e,age){
  root.visible=age>.12&&age<1.98&&!e.nightGoal&&!e.travel;
  if(!root.visible)return;
  f.head.getWorldPosition(root.position);root.quaternion.copy(camera.quaternion);
  root.scale.setScalar(f.root.scale.x);
  for(let i=0;i<items.length;i++){
   const {group,edge,fill}=items[i],side=i===1?-1:1,t=clamp((age-.12-(e.quiet?0:.15*i))/1.56,0,1);
   const opacity=smoothstep(t,0,.17)*(1-smoothstep(t,.54,1));
   const travel=e.quiet?.42:t;
   group.position.set(side*(.85+.18*travel+.16*i),.35+.79*travel-.17*i,.36);
   group.rotation.z=side*(-.16+.18*travel);
   group.scale.setScalar((i===0?.207:.138)*(e.quiet?1:.55+.45*smoothstep(t,0,.24)));
   edge.opacity=.95*opacity;fill.opacity=.96*opacity;
  }
 }};
}
