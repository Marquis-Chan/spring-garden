import * as T from 'three';

// 小鼓与原有按钮共用尺寸，图案和动作直接说清楚谁在演奏。
export function makeDrum(play,bindButton){
 const b=document.createElement('button');b.type='button';b.id='clay-drum';b.className='shell';
 b.hidden=true;b.setAttribute('aria-label','和动物拍拍手');b.setAttribute('aria-keyshortcuts','Enter');
 b.innerHTML=`<svg viewBox="0 0 56 56" aria-hidden="true">
  <ellipse cx="28" cy="48" rx="19" ry="3.2" fill="#ae7443" opacity=".23"/>
  <path d="M8 23v16c0 12 40 12 40 0V23" fill="#de5940"/>
  <path d="M10 30l6 14 6-12 6 15 7-15 6 11 5-14" fill="none" stroke="#ffe398" stroke-width="2.7" stroke-linejoin="round"/>
  <path d="M8 39c0 11 40 11 40 0" fill="none" stroke="#368681" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="28" cy="24" rx="21.6" ry="9.4" fill="#397675"/>
  <ellipse cx="28" cy="22" rx="21.6" ry="9.4" fill="#58aaa1"/>
  <ellipse cx="28" cy="22" rx="18" ry="6.9" fill="#ffecb0"/>
  <g stroke-linecap="round" stroke-width="4.2" stroke="#975433"><g class="drum-left"><path d="M4 7l16 15"/><circle cx="20" cy="22" r="4.8" fill="#db603b" stroke="none"/></g>
  <g class="drum-right"><path d="M51 4L35 21"/><circle cx="35" cy="21" r="4.8" fill="#e27b31" stroke="none"/></g></g>
 </svg>`;
 bindButton(b,()=>{b.blur();play();});
 document.getElementById('habitat').appendChild(b);
 return b;
}

// 两种颜色分别从小伙伴手心和动物身边升起。拍点跟动作共用同一帧，快速连按时最多显示四个。
export function makeNotes(scene,camera){
 const bubble=new T.SphereGeometry(1,16,12),rod=new T.CylinderGeometry(1,1,1,12);
 const ink=['#fff7d0','#f57a41','#0db8ac','#fcde78'].map(color=>new T.MeshBasicMaterial({color}));
 const pool=Array.from({length:4},()=>{
  const root=new T.Group(),tint=[];scene.add(root);root.visible=false;
  function piece(geo,paint,x,y,z,w,h,d,r=0){
   const obj=new T.Mesh(geo,ink[paint]);obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.z=r;
   root.add(obj);if(paint===1)tint.push(obj);return obj;
  }
  for(let layer=0;layer<2;layer++){
   const i=layer,g=layer?0:.028,z=layer*.06;
   piece(bubble,i,-.07,-.123,z,.112+g,.084+g,.047,.45);
   piece(rod,i,.015,.012,z,.026+g,.323+g,.026+g);
   piece(bubble,i,.072,.123,z,.094+g,.041+g,.042,-.59);
  }
  piece(bubble,0,-.094,-.098,.108,.033,.018,.012,.45);
  for(const [x,y] of [[-.215,.076],[.196,-.065]]){
   piece(bubble,3,x,y,.015,.018,.063,.016);piece(bubble,0,x,y,.019,.046,.014,.015);
  }
  return {root,tint,pos:new T.Vector3(),at:-9};
 });
 const up=new T.Vector3(),right=new T.Vector3(),front=new T.Vector3();
 let index=0;
 function pop(pos,time,answer){
  const n=pool[index++%pool.length];
  n.at=time;n.pos.copy(pos);n.side=answer?-1:1;
  for(const m of n.tint)m.material=ink[answer?2:1];
 }
 function tick(time,quiet){
  up.set(0,1,0).applyQuaternion(camera.quaternion);right.set(1,0,0).applyQuaternion(camera.quaternion);
  front.set(0,0,1).applyQuaternion(camera.quaternion);
  for(const n of pool){
   const f=(time-n.at)/.83,g=n.root;g.visible=f>=0&&f<1;
   if(!g.visible)continue;
   g.position.copy(n.pos).addScaledVector(up,(quiet?.15:.7)*f).addScaledVector(right,n.side*(quiet?0:.18*Math.sin(f*3.14))).addScaledVector(front,.52);
   g.quaternion.copy(camera.quaternion);g.rotateZ(n.side*(quiet?.09:.28*Math.sin(5*f-.6)));
   g.scale.setScalar(Math.min(1,(1-f)*3.1,.34+f*6)*Math.max(1,(camera.top-camera.bottom)/10));
  }
 }
 return {pop,tick,clear(){for(const n of pool){n.at=-10;n.root.visible=false;}}};
}
