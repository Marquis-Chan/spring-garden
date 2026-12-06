import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createIce,makeIceDiorama} from '../src/ice.js';
import {createWoodland} from '../src/woodland-state.js';
import {makeFox} from '../src/woodland-fox.js';

// 用画出来的掌心和鼻尖核对位移。只看身体状态，会漏掉脚在地面上向前滑。
function checkWalk({body,feet,nose,step,start,seconds,floor}){
 const previousFeet=[],before=new T.Vector3(),p=new T.Vector3(),head=new T.Vector3();
 let prevYaw=0;
 let planted=0,slipped=0,moving=0,backwards=0,turnContacts=0,turnSlip=0;
 for(let i=0;i<seconds*60;i++){
  start(i);step();
  const dx=body.position.x-before.x,dz=body.position.z-before.z,gap=Math.hypot(dx,dz);
  const dyaw=body.rotation.y-prevYaw,turn=Math.abs(Math.atan2(Math.sin(dyaw),Math.cos(dyaw)));
  if(i&&gap>.001){
   nose.getWorldPosition(head).sub(body.position);
   moving++;if(head.x*dx+head.z*dz<.85*gap*Math.hypot(head.x,head.z))backwards++;
  }
  for(const [j,foot] of feet.entries()){
   foot.getWorldPosition(p);const old=previousFeet[j];
   if(old&&Math.abs(old.y-floor)<1e-7&&Math.abs(p.y-floor)<1e-7){
    const slip=Math.hypot(p.x-old.x,p.z-old.z);
    if(gap>.002){planted++;if(slip>.001)slipped++;}
    if(gap<.0001&&turn>.01){turnContacts++;if(slip>.001)turnSlip++;}
   }
   (previousFeet[j]??=new T.Vector3()).copy(p);
  }
  before.copy(body.position);prevYaw=body.rotation.y;
 }
 assert.ok(moving>40&&backwards===0,`鼻尖未朝行进方向的帧数 ${backwards}/${moving}`);
 assert.ok(planted>50&&slipped===0,`落地的脚掌滑动 ${slipped}/${planted}`);
 assert.ok(turnContacts>15&&turnSlip===0,`原地掉头时脚掌滑动 ${turnSlip}/${turnContacts}`);
}
test('北极熊出洞和夜间回洞，支撑掌固定在冰上',()=>{
 const ice=createIce(),view=makeIceDiorama(new T.Scene()),body=view.hintNodes.bear;
 checkWalk({body,feet:body.getObjectsByProperty('name','厚实的足掌'),nose:body.getObjectByName('宽黑鼻'),floor:ice.bear.y,seconds:12,
  start(i){if(i===2)ice.tapCave();if(i===270)ice.setNight(true);},
  step(){ice.step(1/60,true);view.tick(ice);}});
 assert.equal(ice.bear.phase,'den');
});
test('狐狸往返叶堆和中途改向，先转身再走，支撑爪固定在地面',()=>{
 const floor=.38,forest=createWoodland(),model=makeFox(T,()=>floor),body=model.root;
 checkWalk({body,feet:body.getObjectsByProperty('name','爪 狐掌'),nose:model.nose,floor,seconds:12,
  start(i){if(i===2)forest.tapLitter(1);if(i===160)forest.tapLitter(0);if(i===370)forest.tapFox();},
  step(){forest.step(1/60,true);const a=forest.fox;body.position.set(a.x,a.y,a.z);body.rotation.y=a.yaw;model.pose(a);}});
});

test('雪印已经在鼻尖附近时，狐狸原地转头嗅闻',()=>{
 const forest=createWoodland(),a=forest.fox,from={x:a.x,z:a.z};
 forest.setWeather('snow');
 const print={x:a.x+.37,z:a.z};
 assert.ok(forest.sniffPrint(print,{x:a.x+2,z:a.z+2}));
 let sniffed=false;
 for(let i=0;i<78;i++){
  forest.step(1/60,true);
  assert.ok(Math.hypot(a.x-from.x,a.z-from.z)<.001);
  if(a.sniff>.5){sniffed=true;assert.ok(Math.sin(a.yaw)>.98);}
 }
 assert.ok(sniffed);
});
