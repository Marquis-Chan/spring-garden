import * as T from 'three';

// 画在灯罩和地面上的光纹全部在本地生成。固定随机序列让同一段石路来回看仍是原来的样子。
export function seeded(n){
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
export function paint(w,h,draw,readPixels=false){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw(c.getContext('2d',{willReadFrequently:readPixels}),w,h);
 const map=new T.CanvasTexture(c);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function fade(c,x,y,r,stops){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 stops.forEach(([t,color])=>g.addColorStop(t,color));
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function disc(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function polygon(c,x,y,r,n,k,angle=-Math.PI/2){
 c.beginPath();
 for(let i=0;i<2*n;i++){
  const a=angle+Math.PI*i/n,R=i%2===0?r:r*k;
  c.lineTo(x+R*Math.cos(a),y+R*Math.sin(a));
 }
 c.closePath();c.lineJoin='round';
}

// 一盏月灯和几扇小窗，色差刻意小于近处的星星。
export function evening(){
 return paint(2048,1152,(c,w,h)=>{
  const r=seeded(568);
  const sky=c.createLinearGradient(0,0,0,h*.45);
  for(const [t,color] of [[0,'#182755'],[.38,'#465597'],[.65,'#9786bd'],[1,'#f3a39d']])sky.addColorStop(t,color);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  c.fillStyle='#143448';c.fillRect(0,h*.68,w,h*.32);
  for(let i=0;i<110;i++){
   const x=r()*w,y=r()*340,s=.7+2*r();
   disc(c,x,y,s,'#fcf1e899');
   if(i%10===0){
    fade(c,x,y,28,[[0,'#ffe8ce60'],[1,'#f6dbff00']]);
    polygon(c,x,y,7,4,.26);c.fillStyle='#ffedd7';c.fill();
   }
  }
  const x=1648,y=128;
  fade(c,x,y,195,[[0,'#fff7b688'],[.47,'#ffe8b92b'],[1,'#ffeac400']]);
  c.beginPath();c.moveTo(x+42,y-27);c.bezierCurveTo(x+8,y+11,x-32,y-3,x-22,y-49);
  c.bezierCurveTo(x-85,y-11,x-26,y+68,x+31,y+31);c.quadraticCurveTo(x+55,y+14,x+42,y-27);
  c.fillStyle='#fff4c6';c.fill();
  polygon(c,x+13,y-29,13,4,.32);c.fill();
  for(let j=0;j<3;j++){
   for(let i=-1;i<16;i++){
    c.fillStyle=['#686ba0','#4c608d','#324d78'][j];
    c.beginPath();c.ellipse(180*i,405+j*58,185+r()*145,100+r()*100,0,0,Math.PI*2);c.fill();
   }
   if(j===0)for(let i=0;i<20;i++){
    const dx=i*110+75*r(),dy=263+r()*70,size=28+28*r();
    c.fillStyle='#53608f';c.fillRect(dx,dy,size,220);
    c.fillStyle='#454f83';c.beginPath();c.moveTo(dx-6,dy);c.lineTo(dx+size/2,dy-size*.51);c.lineTo(dx+size+6,dy);c.fill();
    for(let k=0;k<4;k++){
     const px=dx+size*.22+size*.46*(k%2),py=dy+12+Math.floor(k/2)*17;
     if(r()<.36)continue;
     fade(c,px,py,20,[[0,'#fdb372a0'],[1,'#fcb37300']]);
     c.fillStyle='#ffe1a5';c.fillRect(px-3,py-4,6,9);
    }
   }
  }
 });
}

export function paving(){
 return paint(2048,1280,(c,w,h)=>{
  const r=seeded(116);
  c.fillStyle='#222f50';c.fillRect(0,0,w,h);
  // 交错缝、细倒角和轻微的石粒，防止在亮光下看起来像一整块塑料。
  for(let j=0;j<10;j++)for(let i=-1;i<8;i++){
   const x=i*256+128*(j%2),y=j*128;
   const tone=Math.floor(r()*11)-5;
   const color=v=>'rgb('+(60+tone+v)+','+(72+tone+v)+','+(106+tone+v)+')';
   c.fillStyle=color(20);c.beginPath();c.roundRect(x+1.6,y+1.5,253.2,125.5,7);c.fill();
   const g=c.createLinearGradient(x,y,x,y+128);
   g.addColorStop(0,color(-5));g.addColorStop(.93,color(5));g.addColorStop(1,color(-8));
   c.fillStyle=g;c.beginPath();c.roundRect(x+2,y+2,252,123,6);c.fill();
   for(let k=0;k<78;k++)disc(c,x+256*r(),y+128*r(),r()*1.45,r()>.48?'#ffffff14':'#10082928');
  }
  const shade=c.createLinearGradient(0,0,0,h);
  for(const [t,col] of [[0,'#102039e8'],[.04,'#1825467a'],[.28,'#27367100'],[.62,'#6d73bd16'],[1,'#1519339a']])shade.addColorStop(t,col);
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  for(let i=0;i<2;i++)fade(c,512+i*1024,70,460,[[0,'#ffb2647a'],[.45,'#fcab652c'],[1,'#ffbd6900']]);
  const image=c.getImageData(0,0,w,h),d=image.data;
  for(let i=0;i<d.length;i+=4){const v=(r()-.5)*13;d[i]+=v;d[i+1]+=v;d[i+2]+=v;}
  c.putImageData(image,0,0);
 },true);
}

export function halo(shadow=false){
 return paint(128,128,c=>fade(c,64,64,64,shadow?
   [[0,'#110929ea'],[.4,'#11092991'],[1,'#11092900']]:
   [[0,'#ffffff'],[.12,'#ffffffb8'],[.38,'#ffffff4d'],[.68,'#ffffff12'],[1,'#ffffff00']]));
}
export function projection(n=5,main=false){
 return paint(256,256,c=>{
  const k=n===5?.49:n===4?.26:.34;
  fade(c,128,128,127,[[0,'#ffffffb9'],[.5,'#ffffff40'],[1,'#ffffff00']]);
  polygon(c,128,128,78,n,k);
  c.shadowColor='#fff';c.shadowBlur=main?16:12;
  c.fillStyle='#ffffffc2';c.fill();
  c.strokeStyle='#fff';c.lineWidth=main?7:4;c.stroke();
  c.shadowBlur=main?4:7;c.stroke();c.shadowBlur=0;
  if(main){
   polygon(c,128,128,62,n,k);
   c.strokeStyle='#ffffffa0';c.lineWidth=2;c.stroke();
   polygon(c,128,128,27,n,k);
   c.fillStyle='#fff';c.fill();
  }
 });
}
export function roundRipple(){
 return paint(256,256,c=>{
  c.beginPath();c.arc(128,128,97,0,Math.PI*2);
  c.shadowColor='#fff';c.shadowBlur=9;c.lineWidth=4;c.strokeStyle='white';c.stroke();
 });
}
