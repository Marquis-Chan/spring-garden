import * as T from 'three';
import {bubbleSource,clamp,ease} from './state.js';

// 用球面法线画出薄膜的彩边、高光和透明中心。跳到水面前时仍能透过它看见小鱼。
export function makePondBubbles(scene){
 const root=new T.Group();scene.add(root);
 const shape=new T.SphereGeometry(1,32,20);
 const film=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{hue:{value:0}},
  vertexShader:`
   varying vec3 facing;
   void main(){
    facing=normalMatrix*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform float hue;
   varying vec3 facing;
   void main(){
    vec3 n=normalize(facing);
    float rim=1.-n.z;
    float band=sin(n.y*5.+n.x*2.+hue);
    vec3 tint=mix(vec3(.30,.85,1.),vec3(1.,.46,.72),.5+.5*band);
    tint=mix(tint,vec3(1.,.86,.31),smoothstep(.40,.98,-n.y));
    float shine=1.-smoothstep(.07,.14,length((n.xy-vec2(-.36,.58))*vec2(.62,1.)));
    shine+=1.-smoothstep(.04,.087,length(n.xy-vec2(-.59,.33)));
    shine+=.74*(1.-smoothstep(.018,.064,abs(n.z-.42)))*smoothstep(.15,.95,n.x-n.y);
    float edge=smoothstep(.65,.93,rim);
    gl_FragColor=vec4(mix(tint,vec3(1.),clamp(shine+.92*edge,0.,1.)),
      clamp(.17+.73*smoothstep(.15,.73,rim)+shine,0.,1.));
    #include <colorspace_fragment>
   }`
 });
 function sphere(){
  const m=new T.Mesh(shape,film);m.renderOrder=6;root.add(m);return m;
 }
 const ball=sphere(),pearls=[sphere(),sphere()],burst=Array.from({length:8},sphere);
 const prize=Array.from({length:7},sphere);
 function place(m,x,y,z,r){
  m.visible=r>.005;
  if(!m.visible)return;
  m.position.set(x,y,z);m.scale.setScalar(r);
 }
 let hoverSince=-Infinity,hovering=false;
 function tick(b,time,visible,reduced,hover){
  root.visible=visible&&b.visible;
  if(!root.visible)return;
  film.uniforms.hue.value=b.count*1.8+(reduced?0:Math.sin(time*1.2)*.68);
  const floating=b.phase==='float';
  if(hover&&!hovering)hoverSince=time;
  hovering=hover;
  const age=time-hoverSince;
  const wobble=floating&&!reduced&&age<.66 ? .10*Math.sin(age*17)*Math.exp(-age*3.8) : 0;
  place(ball,b.x,b.y,b.z,b.phase==='burst'?0:.37*(.39+.61*b.refill));
  ball.scale.x*=1+wobble;ball.scale.y*=1-wobble;
  // 原处一直留两颗小泡，孩子在第一次点的位置连点也接得住。
  const src=bubbleSource;
  pearls.forEach((m,i)=>{
   const offset=i?1:-1,wave=reduced?0:.028*Math.sin(time*3+i);
   place(m,src.x+offset*(floating?.32:.13),src.y-(floating?.26:.15)+wave,src.z+.035,
    (i?.105:.078)*(floating?1:1.52));
  });
  burst.forEach((m,i)=>{
   if(!b.burst){m.visible=false;return;}
   const p=clamp((time-b.burst.at)/.6),a=i*Math.PI/4+.24;
   const r=.31+ease(p)*(reduced?.16:.56);
   place(m,b.burst.x+Math.cos(a)*r,b.burst.y+Math.sin(a)*r+.16*p-.35*p*p,
    b.burst.z+.13*Math.cos(2*a),(.085+.028*(i%2))*(1-p*p));
  });
  prize.forEach((m,i)=>{
   const t=clamp((b.celebrate-.052*i)/.67),s=i%2?1:-1;
   const x=src.x+s*(.40+.27*Math.floor(i/2)+.10*Math.sin(6*t+i));
   place(m,x,.06+(reduced?.48:.82+.12*(i%3))*t,src.z-.22*Math.sin(i),.15*Math.sin(Math.PI*t));
  });
 }
 return {tick,ball,pearls};
}
