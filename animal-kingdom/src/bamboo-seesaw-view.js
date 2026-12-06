import * as T from 'three';
import {group,mesh,tube} from './savanna-actors.js';
import {seesawSpec} from './bamboo-seesaw.js';

const clay=(color,roughness=.76)=>new T.MeshStandardMaterial({color,roughness});
const maple=clay('#dfab71'),edge=clay('#ae7651'),endgrain=clay('#c68c5c');
const bamboo=clay('#86a17b'),cut=clay('#f1d49c'),binding=clay('#93623f');
const jade=clay('#62ab96'),cream=clay('#ffde9a'),woodInk=clay('#c38f5c');
const sphere=new T.SphereGeometry(1,24,16);
const crossPin=new T.CylinderGeometry(1,1,1,32);
function oval(parent,name,material,x,y,z,rx,ry,rz){
 return mesh(T,parent,name,sphere,material,[x,y,z],[rx,ry,rz]);
}

// 板面是一整块带圆角的木料。中央收腰，轴座放在收腰两侧，压到底仍能看到间隙。
function rockerGeometry(){
 const {halfLength:l,halfWidth:w,deckTop:top}=seesawSpec;
 const shape=new T.Shape();
 shape.moveTo(-l,0);
 shape.bezierCurveTo(-l,w*.73,-l+.14,w,-1.20,w);
 shape.bezierCurveTo(-.76,w,-.59,.178,0,.178);
 shape.bezierCurveTo(.59,.178,.76,w,1.20,w);
 shape.bezierCurveTo(l-.14,w,l,w*.73,l,0);
 shape.bezierCurveTo(l,-w*.73,l-.14,-w,1.20,-w);
 shape.bezierCurveTo(.76,-w,.59,-.178,0,-.178);
 shape.bezierCurveTo(-.59,-.178,-.76,-w,-1.20,-w);
 shape.bezierCurveTo(-l+.14,-w,-l,-w*.73,-l,0);
 const bevel=.022,thickness=.14;
 const g=new T.ExtrudeGeometry(shape,{depth:thickness-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:14});
 g.rotateX(-Math.PI/2);g.translate(0,top-thickness+bevel,0);
 return g;
}

function sideStand(root,side){
 const {pivotY:h}=seesawSpec;
 const profile=new T.Shape();
 profile.moveTo(-.363,.030);profile.quadraticCurveTo(-.39,.042,-.348,.107);
 profile.lineTo(-.147,h+.047);profile.quadraticCurveTo(0,h+.226,.147,h+.047);
 profile.lineTo(.348,.107);profile.quadraticCurveTo(.39,.042,.363,.030);profile.closePath();
 const g=new T.ExtrudeGeometry(profile,{depth:.078,bevelSegments:3,bevelThickness:.020,bevelSize:.019});
 mesh(T,root,'榉木轴架',g,endgrain,[0,0,side*.347-.039]);
}

function pin(parent,name,material,r,len,z){
 const p=mesh(T,parent,name,crossPin,material,[0,seesawSpec.pivotY,z],[r,len,r]);
 p.rotation.x=Math.PI/2;
 return p;
}

export function makeBambooSeesaw(parent){
 const {x,z,pivotY,halfLength,deckTop,playerX}=seesawSpec;
 const base=group(T,parent,'竹林双人跷跷板',[x,0,z]);
 const beam=group(T,base,'围着竹轴转动的榉木板',[0,pivotY,0]);
 mesh(T,beam,'两头圆的承重板',rockerGeometry(),[maple,edge]);
 for(const side of [-1,1]){
  sideStand(base,side);
  pin(base,'竹筒端头',bamboo,.111,.053,side*.425);
  pin(base,'竹节横切面',cut,.081,.010,side*.454);
  pin(base,'轴心',binding,.032,.013,side*.461);
 }
 pin(base,'贯穿两座的横轴',bamboo,.067,.806,0);
 // 承重板两端纹路用薄薄的木纹镶嵌，右端保持平整，幼崽可从后缘落座。
 for(const end of [-1,1])for(const i of [-1,1]){
  const grain=oval(beam,'顺纹木理',woodInk,end*.95,deckTop+.001,i*.304,.191,.0016,.008);
  grain.rotation.y=i*end*.10;
 }
 const handles=[];
 for(const side of [-1,1]){
  const cx=side*.49;
  const bow=tube(T,beam,'弯竹小扶手',[
   [cx-.064,deckTop,-.140],[cx-.069,deckTop+.200,-.131],
   [cx-.040,deckTop+.244,-.083],[cx+.040,deckTop+.244,.083],
   [cx+.069,deckTop+.200,.131],[cx+.064,deckTop,.140]
  ],.033,bamboo,22);
  handles.push(bow);
  for(const sign of [-1,1]){
   oval(beam,'扶手的藤编包脚',cut,cx+sign*.064,deckTop+.028,sign*.140,.043,.029,.043);
  }
 }
 const pad=group(T,beam,'宝宝一端的竹叶掌垫',[playerX,deckTop,0]);
 const shape=new T.Shape();shape.moveTo(-.34,-.10);
 shape.bezierCurveTo(-.28,.27,.05,.37,.30,.095);
 shape.quadraticCurveTo(.38,.02,.41,-.01);
 shape.bezierCurveTo(.27,-.02,.17,-.23,-.12,-.24);
 shape.quadraticCurveTo(-.28,-.22,-.34,-.10);
 const leaf=new T.ExtrudeGeometry(shape,{depth:.022,bevelThickness:.012,bevelSize:.011,bevelSegments:3});
 leaf.rotateX(-Math.PI/2);leaf.translate(0,.012,0);
 mesh(T,pad,'圆软的青竹叶',leaf,jade);
 const stamp=group(T,pad,'掌印的四颗趾垫',[-.012,.046,0]);
 oval(stamp,'软软的掌心',cream,0,0,.062,.129,.015,.088);
 for(const [dx,dz,tilt] of [[-.14,-.027,-.39],[-.055,-.109,-.16],[.050,-.116,.12],[.137,-.047,.32]]){
  const toe=oval(stamp,'小爪印',cream,dx,0,dz,.041,.013,.056);toe.rotation.y=tilt;
 }
 const player=group(T,pad,'可轻按的叶垫中心',[0,.052,0]);
 function tick(state){
  beam.rotation.z=state.angle;
  // 小手一按，厚软的叶垫先压扁，松开再鼓起来。
  pad.scale.y=(1-.40*state.press)*(1-.985*(state.padFold??0));
 }
 function pointOnSeesaw(u,out){
  return beam.localToWorld(out.set(halfLength*T.MathUtils.clamp(u,-1,1),deckTop,0));
 }
 return {base,beam,pad,player,handles,tick,pointOnSeesaw};
}
