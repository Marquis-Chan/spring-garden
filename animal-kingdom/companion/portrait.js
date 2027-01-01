import {haircut} from './hair.js';
import * as T from 'three';
import {group,egg,mesh,patch,profile,pi,tau,V,C,clay,lerp,clamp,smoothstep} from './forms.js';
const {sin,cos,sqrt,pow,abs,exp,max}=Math;
const G=(x,y,w,h)=>exp(-((x/w)**2+(y/h)**2));
const on=(x,a,b)=>smoothstep(x,a,b);
const eyeInk=clay('#331d24',.54),lip='#8c3941';
const rows=[
 [-.636,.001,.001,.053],[-.614,.206,.208,.048],[-.575,.349,.342,.042],[-.51,.493,.462,.024],
 [-.398,.627,.562,.007],[-.255,.709,.61,0],[-.145,.724,.621,0],
 [.05,.705,.63,0],[.245,.674,.61,-.005],[.45,.58,.546,-.015],[.587,.425,.413,-.046],[.691,.12,.11,-.064],[.7,0,0,-.064]];
// 眼下、鼻尖、梨涡在同一连续曲面上。所有表情部件都按这条曲面计算落点。
export function skin(x,y){
 const X=abs(x);
 return .042*G(X-.395,y+.255,.201,.126)+.023*G(x,y+.208,.062,.05)+.006*G(x,y+.173,.063,.108)
       -.008*G(X-.131,y+.336,.038,.029)-.011*G(X-.29,y+.129,.16,.076);
}
export function faceOutline(y){return profile(rows,y)}
export function front(x,y){
 const [a,b,z]=profile(rows,y);
 return z+b*pow(max(0,1-(x/a)**2),.425)+skin(x,y);
}
function paintFace(parent){
 patch(parent,'桃子脸',null,180,130,(u,v)=>{
   const a=tau*u,y=lerp(-.636,.7,.5-.5*cos(pi*v));
   const [rx,rz,zc]=profile(rows,y),x=rx*sin(a),X=abs(x),f=on(cos(a),0,.55);
   const z=zc+rz*Math.sign(cos(a))*pow(abs(cos(a)),.85)+skin(x,y)*f;
   const blush=G(X-.427,y+.239,.147,.097);
   const c=C('#ffcca2').lerp(C('#f89474'),.4*G(X-.484,y+.266,.242,.18)*f)
      .lerp(C('#ff786c'),.84*blush*f)
      .lerp(C('#ff927b'),.70*G(x,y+.208,.067,.046)*f)
      .lerp(C('#e48a62'),.44*G(X-.30,y+.111,.112,.088)*f)
      .lerp(C('#ef8975'),.58*G(x,y+.37,.142,.054)*f);
   const ao=1-.275*on(y+.23*x*x,.058,.327)-.12*on(-y,.37,.64)-.19*on(X,.555,.708);
   return [x,y,z,c.multiplyScalar(ao)];
 },true);
}
// 两头收圆的笔触，真正有截面厚度。笑眼不会从侧面变成一张纸片。
function dab(parent,name,col,pts,r,soft=.23,n=22){
 const line=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
 const g=new T.TubeGeometry(line,n,r,10,false),a=g.attributes.position;
 for(let j=0;j<=n;j++){
   const t=j/n,q=line.getPointAt(t),k=.005+.995*sqrt(max(0,1-pow(max(0,1-Math.min(t,1-t)/soft),2)));
   for(let i=0;i<=10;i++){
     const idx=j*11+i;
     a.setXYZ(idx,lerp(q.x,a.getX(idx),k),lerp(q.y,a.getY(idx),k),lerp(q.z,a.getZ(idx),k));
   }
 }
 g.computeVertexNormals();
 const out=mesh(parent,name,g,col);out.castShadow=false;return out;
}
function eye(parent,s){
 const x=s*.296,y=-.118,z=front(x,y);
 const pivot=group(parent,'眼睛',x,y,z);
 pivot.rotation.y=s*.299;pivot.rotation.x=.06;pivot.rotation.z=s*.046;
 const open=group(pivot,'睁眼');
 const pupil=egg(open,'栗子眼',eyeInk,0,0,.004,.065,.072,.025,34);pupil.castShadow=false;
 egg(open,'瞳光','#4f2b21',-.002,-.038,.025,.032,.012,.004,18).castShadow=false;
 const dot=egg(open,'小窗高光',clay('#fffefa',.44),-.018,.027,.028,.017,.016,.009,14);
 dot.castShadow=false;dot.material.emissive.setRGB(.27,.22,.18);
 egg(open,'映光','#ffda9b',.02,-.028,.029,.007,.007,.004,10).castShadow=false;
 const smiling=group(pivot,'弯弯笑眼');
 dab(smiling,'笑睫',eyeInk,[[-.102,-.016,-.003],[-.051,.023,.01],[.004,.035,.013],[.056,.023,.01],[.104,-.012,-.003]],.016,.19);
 const brow=group(parent,'眉毛',x*.94,.057,front(x*.94,.057)+.002);
 brow.rotation.y=s*.30;
 dab(brow,'眉弯','#63382b',[[-.078,0,-.005],[-.039,.019,.002],[.012,.024,.004],[.079,.006,-.003]],.0115,.37);
 for(let i=0;i<3;i++){
  const xx=s*(.39+.04*i),yy=-.245+.009*(i-1);
  const p=egg(parent,'红晕绣线','#ff9c89',xx,yy,front(xx,yy)+.002,.0067,.018,.0055,12);
  p.rotation.set(.02,.61*s,-.4);p.castShadow=false;
 }
 return function pose(joy,blink,lx,ly){
   const amount=on(joy,.23,.7);
   open.scale.set(1-amount*.999,.001+(1-blink)*(1-amount)*(.978-.28*joy),1-amount*.999);
   open.position.set(lx*.016,.007*ly+.008*joy,0);
   smiling.scale.set(.001+amount,.001+amount,.001+amount);
   brow.position.y=.057+.016*joy+.009*ly;brow.rotation.z=-s*(.105-.21*joy);
 };
}
function mouth(parent){
 const x=0,y=-.338,z=front(x,y);
 const p=group(parent,'抿嘴笑',x,y,z);p.rotation.x=.267;
 const smile=group(p,'嘴角');
 const pts=[[-.128,.014],[-.108,-.001],[-.066,-.016],[-.016,-.019],[.042,-.018],[.091,-.008],[.116,.006],[.128,.022]];
 dab(smile,'笑弧',lip,pts.map(([a,b])=>[a,b,front(a,y+b)-z+.267*b+.005]),.0098,.14);
 const opened=group(p,'咯咯笑');
 const g=new T.Shape();g.moveTo(-.112,.016);g.bezierCurveTo(-.116,.06,-.05,.03,0,.03);
 g.bezierCurveTo(.05,.03,.116,.06,.112,.016);g.bezierCurveTo(.079,-.124,-.078,-.124,-.112,.016);
 const shape=new T.ExtrudeGeometry(g,{depth:.004,bevelEnabled:true,bevelSegments:4,bevelSize:.004,bevelThickness:.003,curveSegments:18});
 mesh(opened,'笑口',shape,'#702a30').castShadow=false;
 egg(opened,'舌尖','#ff8781',0,-.047,.009,.062,.03,.006,26).castShadow=false;
 return joy=>{
   const k=on(joy,.49,.92);opened.scale.set(.001+k,.001+k,.001+k);
   smile.scale.set(1-.999*k,1-.999*k,1-.999*k);
 };
}
export function sculptHead(parent,style){
 const head=group(parent,'歪头',0,1.947,.029);
 paintFace(head);
 for(const s of [-1,1]){
  egg(head,'耳朵','#f6a27a',s*.694,-.194,.065,.107,.145,.073,28);
  egg(head,'耳窝','#e88169',s*.735,-.194,.124,.055,.081,.016);
 }
 const eyes=[eye(head,-1),eye(head,1)],grin=mouth(head);
 haircut(head,style);
 const express=(joy,blink,x,y)=>{eyes.forEach(fn=>fn(joy,blink,x,y));grin(joy)};
 return {head,express};
}
