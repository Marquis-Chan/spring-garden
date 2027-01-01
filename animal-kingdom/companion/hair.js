import * as T from 'three';
import {group,egg,patch,pi,tau,C,lerp,smoothstep} from './forms.js';
const {cos,sin,abs}=Math;
const on=(x,a,b)=>smoothstep(x,a,b);
const G=(x,y,w,h)=>Math.exp(-((x/w)**2+(y/h)**2));
function daisy(p,x,y,z,r){
 const o=group(p,'小雏菊',x,y,z);o.scale.setScalar(r);
 for(let i=0;i<7;i++){
   const a=tau*i/7;
   egg(o,'奶白花瓣','#fff9e4',sin(a)*.535,cos(a)*.535,0,.258,.455,.188,18).rotation.z=-a;
 }
 egg(o,'花心','#ffb12a',0,0,.142,.395,.395,.254,24);
 return o;
}
// 头顶偏分，分成宽窄不同的发束。在弧面上收拢每一绺的末端，保留齐肩轮廓。
export function haircut(h,style){
 const ink=style==='berry'?'#392028':'#34212a',shine=style==='berry'?'#63342b':'#57312e';
 const dome=(a,d,lift=0)=>{
   const low=on(d,1.43,2.5);
   const r=sin(d<=pi/2?d:pi/2+(d-pi/2)*.58);
   const rx=(.839+.046*low+lift)*r;
   return [.083*cos(d)**2*(1-low)+rx*sin(a),.058+.787*cos(d),-.062+(.796+lift-.052*low)*r*cos(a)-.012*low];
 };
 const end=a=>{
   let w=abs(a);
   if(style==='sky')return 1.004+.131*sin(a*2)+1.37*on(w,.29,1.09);
   return 1.304+.142*w*w*(1-on(w,.74,1.2))+1.044*on(w,.752,1.16)+.075*on(w,1.16,1.7);
 };
 const color=(a,d,edge)=>C(ink).lerp(C(shine),.36+.18*cos(3*a+.24)+.14*sin(7*a+.22))
   .multiplyScalar((1-.53*on(d,1.39,2.5))*(.81+.19*edge));
 // 下摆向内卷，后脑没有开口。
 const core=patch(h,'碎发底色',null,160,58,(u,v)=>{
  const a=tau*(u-.5),q=1-v,d=Math.min(1,q/.835)*(end(a)-.067+.153*on(abs(a),.8,1.27)),l=on(q,.835,1);
  const [x,y,z]=dome(a,d,-.019);
  const lower=lerp(.31,-.45,on(abs(a),.71,1.27));
  return [x*(1-l),lerp(y,lower,l)-.016*sin(l*pi),z*(1-l)-.13*l,color(a,d,0)];
 },true);
 core.material=core.material.clone();core.material.side=T.DoubleSide;
 // 后枕内层与发尾相接，转头时不让背景从两鬓穿进来。
 egg(h,'发尾内层','#341d27',0,-.114,-.221,.747,.536,.55,50);
 const strands=style==='sky'?[-pi,-2.53,-2.05,-1.57,-1.25,-1.042,-.893,-.67,-.43,-.129,.16,.45,.675,.9,1.11,1.43,1.93,2.5,pi]:
 [-pi,-2.61,-2.14,-1.74,-1.45,-1.227,-1.036,-.852,-.681,-.448,-.177,.057,.236,.525,.746,.918,1.067,1.303,1.61,2.06,2.58,pi];
 for(let i=1;i<strands.length;i++){
   const l=strands[i-1],r=strands[i],a=(l+r)*.5;
   const side=abs(a)>.835,dir=Math.sign(a-.064),delta=side?.119:style==='sky'?.092:[.09,.15,.106,.139,.055,.121,.142][i%7];
   const tilt=(side?.048:.093)*dir;
   const strand=patch(h,'发束',null,24,57,(u,v)=>{
    const curl=on(1-v,.87,1),q=Math.min(1,(1-v)/.87),roll=on(q,.865,1),arc=sin(u*pi);
    const theta=a-.598*cos(pi*u)*(r-l);
    const guide=(end(theta)*.72+end(a)*.28);
    const d=(guide+delta)*q+(.087*(arc-1)+.028*cos(pi*u)*dir)*roll+.032*sin(curl*pi)-.029*curl;
    const angle=theta+tilt*(sin(q*3.03)-.26)+.009*sin(a*5.3)*q;
    const bulge=(.022+.044*arc)*sin(pi*q*.81)-.013*(1-arc)-.011*roll-.156*curl;
    const [x,y,z]=dome(angle,d,bulge);
    const pigment=color(theta,d,arc).multiplyScalar(1+.065*cos(i*4.2));
    const glint=G(0,q-.50-.05*sin(a*4),1,.064);
    pigment.lerp(C('#af6871'),.038*glint*arc);
    return [x,y,z,pigment];
   });
   // 发束顶端的同圈点汇到头顶，退化三角形没有法线。统一指向头顶，避免导出亮点。
   const normals=strand.geometry.getAttribute('normal');
   for(let j=normals.count-25;j<normals.count;j++)normals.setXYZ(j,0,1,0);
   strand.material=core.material;
 }
 for(const s of [-1,1]){
    // 顺着鬓角垂落的卷发把正面的短刘海和后发连成连续的弧形。
    const tip=patch(h,'鬓角',null,28,36,(u,v)=>{
      const w=cos(tau*u),r=sin(tau*u),f=sin(pi*v)**.52;
      const x=.745-.221*v*v+.136*r*f;
      const z=.209+.397*v+.119*w*f-.187*on(v,.69,1);
      return [x*s,lerp(-.318,.369,v),z,color(s,.8+1.3*(1-v),.96).multiplyScalar(.912+.124*w)];
    },true);
    if(s<0){const idx=tip.geometry.index.array;for(let j=0;j<idx.length;j+=3)[idx[j],idx[j+1]]=[idx[j+1],idx[j]];tip.geometry.computeVertexNormals()}
 }
 if(style==='berry'){
   for(const s of [-1,1]){
    const tail=group(h,'小辫子',s*.799,.010,.059);
    tail.rotation.z=s*.84;
    egg(tail,'辫梢',ink,0,-.22,0,.165,.271,.171,28);
    egg(tail,'皮筋','#d93446',0,-.036,0,.13,.058,.132);
    daisy(tail,.021*s,-.064,.222,.104);
   }
 }else{
   const pin=group(h,'发卡',-.61,.354,.531);pin.rotation.set(-.28,-.77,.43,'YXZ');
   if(style==='sky'){
     egg(pin,'蓝色发卡','#54bac6',.046,0,0,.184,.059,.049,32);
     daisy(pin,-.068,0,.038,.108);
   }else{
     egg(pin,'小叶子','#8bb95a',.112,-.033,.012,.077,.044,.029).rotation.z=.083;
     daisy(pin,0,0,.049,.135);
   }
 }
}
