import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {bambooOrigin,createBamboo,makeBambooDiorama} from '../src/bamboo.js';
import {seesawPoint,seesawSpec} from '../src/bamboo-seesaw.js';

const dt=1/60,point=new T.Vector3(),matrix=new T.Matrix4(),inverse=new T.Matrix4();
const {halfLength,halfWidth,deckTop,playerX}=seesawSpec;

// 每帧采样有体积的真实皮毛与四掌，换算到倾斜板的坐标中比较净空。
function bottomOverBoard(rig,beam){
 inverse.copy(beam.matrixWorld).invert();
 let bottom=Infinity;
 rig.traverseVisible(part=>{
  if(!part.isMesh)return;
  matrix.multiplyMatrices(inverse,part.matrixWorld);
  const vertices=part.geometry.attributes.position;
  for(let i=0;i<vertices.count;i+=7){
   point.fromBufferAttribute(vertices,i).applyMatrix4(matrix);
   if(Math.abs(point.x)<=halfLength+.022&&Math.abs(point.z)<=halfWidth+.022){
    bottom=Math.min(bottom,point.y-deckTop);
   }
  }
 });
 return bottom;
}

function clearOfHandles(rig,handles){
 const boxes=handles.map(handle=>new T.Box3().setFromObject(handle,true));
 rig.traverseVisible(part=>{
  if(!part.isMesh)return;
  const vertices=part.geometry.attributes.position;
  for(let i=0;i<vertices.count;i+=9){
   point.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld);
   assert.ok(boxes.every(box=>!box.containsPoint(point)),'幼崽遮进了近侧的小扶手');
  }
 });
}

test('熊猫越过后板沿，落座后贴住倾斜木面，天黑时原路下板',()=>{
 const state=createBamboo(),view=makeBambooDiorama(new T.Scene());
 state.tap('panda-seesaw');
 const visited=new Set();
 let ridden=0,low=false,high=false;
 for(let i=0;i<810;i++){
  const night=i>348;
  if(i===178||i===272)state.tap('panda-seesaw');
  state.step(dt,true,night);view.tick(state);view.root.updateMatrixWorld(true);
  const phase=state.seesaw.phase,angle=state.seesaw.angle;
  visited.add(phase);
  const bottom=bottomOverBoard(view.bears[2].root,view.seesaw.beam);
  clearOfHandles(view.bears[2].root,view.seesaw.handles);
  assert.ok(bottom>-.005,'熊猫穿进木面 '+bottom+' '+phase+' '+i);
  if(phase==='ride'){
   ridden++;low||=angle<-.12;high||=angle>.12;
   assert.ok(bottom<.017,'身子离开承重板 '+bottom);
  }
  const actual=view.pointOnSeesaw(playerX/halfLength,new T.Vector3());
  const wanted=seesawPoint(playerX,angle);
  assert.ok(actual.distanceTo(new T.Vector3(bambooOrigin.x+wanted.x,bambooOrigin.y+wanted.y,bambooOrigin.z+wanted.z))<1e-5);
 }
 assert.ok(ridden>30&&low&&high);
 for(const phase of ['mount','ride','settle','dismount','return','rest'])assert.ok(visited.has(phase),phase);
 assert.ok(state.bears.every(b=>b.sleep>.90));
});

test('两崽打滚的去回程避开木板和轴座，最低板沿留在地面上方',()=>{
 const state=createBamboo(),view=makeBambooDiorama(new T.Scene());
 state.tap('panda-slope');
 for(let i=0;i<420;i++){
  state.step(dt);view.tick(state);view.root.updateMatrixWorld(true);
  for(const cub of view.bears.slice(1)){
   assert.ok(bottomOverBoard(cub.root,view.seesaw.beam)===Infinity,'草坡的原有滚道碰到跷跷板');
  }
 }
 for(const angle of [seesawSpec.lowAngle,seesawSpec.highAngle]){
  view.seesaw.tick({angle,press:1,cheer:0});view.root.updateMatrixWorld(true);
  view.seesaw.beam.traverseVisible(part=>{
   if(!part.isMesh)return;
   const vertices=part.geometry.attributes.position;
   for(let i=0;i<vertices.count;i++){
    point.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld);
    assert.ok(point.y>bambooOrigin.y+.025,'压到底时板沿碰地');
   }
  });
 }
});
