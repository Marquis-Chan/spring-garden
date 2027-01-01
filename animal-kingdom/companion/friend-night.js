import * as T from 'three';

// 日落时把星星托在双手之间。取两只手的实时中点，过渡时等手落到胸前才亮起来。
export function makeNightStar(scene){
 const shape=new T.Shape();
 for(let i=0;i<10;i++){
  const angle=i*Math.PI/5,r=i%2?.069:.13;
  shape[i?'lineTo':'moveTo'](r*Math.sin(angle),r*Math.cos(angle));
 }
 shape.closePath();
 const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.014,bevelThickness:.013,bevelSize:.014,bevelSegments:4}),
  new T.MeshStandardMaterial({color:0xffea93,emissive:0xf89b31,emissiveIntensity:1.3,roughness:.46}));
 const sun=document.createElement('canvas');sun.width=sun.height=96;
 const ctx=sun.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,47.5);
 grad.addColorStop(0,'#ffedab');grad.addColorStop(.38,'#ffb15a75');grad.addColorStop(1,'#ffa35300');
 ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
 const texture=new T.CanvasTexture(sun);texture.colorSpace=T.SRGBColorSpace;
 const light=new T.Sprite(new T.SpriteMaterial({map:texture,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
 light.scale.setScalar(.84);light.position.z=.063;mesh.add(light);
 const group=new T.Group(),target=new T.Vector3();
 group.add(mesh);scene.add(group);group.visible=false;
 // 暖光只照近处。保留头发和衣服的顶点颜色，昼夜切换时不改材质。
 const glow=new T.PointLight(0xffce88,0,1.7,1.25);
 scene.add(glow);
 function tick(f,camera,sleep,time,shade,pulse){
  const k=T.MathUtils.smoothstep(sleep,.53,.9);
  group.visible=k>0;
  glow.intensity=(.258+.086*pulse)*k*(1-.25*shade);
  if(!group.visible)return;
  f.hands[0].getWorldPosition(mesh.position);
  f.hands[1].getWorldPosition(target);
  mesh.position.lerp(target,.5);
  mesh.position.y+=.068;mesh.position.z+=.125;
  glow.position.copy(mesh.position);glow.position.z+=.46;glow.position.y+=.11;
  mesh.quaternion.copy(camera.quaternion);
  mesh.rotateZ(.15*Math.cos(time*1.4));
  mesh.scale.setScalar(k*f.root.scale.x*1.38*(1+.22*pulse));
  light.material.opacity=(.36+.052*Math.sin(time*3.17)+.16*pulse)*(1-.32*shade);
 }
 return {tick,clear(){group.visible=false;glow.intensity=0;}};
}
