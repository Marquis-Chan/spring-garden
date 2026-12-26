import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {groundHeight} from '../src/diorama.js';
import {placeCamera,viewFor} from '../src/map-view.js';
import {makeMonkey} from '../src/rainforest-actors.js';
import {makeRainforestDiorama} from '../src/rainforest-diorama.js';
import {createRainforest,rainPoints} from '../src/rainforest-state.js';

function setup(id) {
  const events = [];
  const forest = createRainforest(e=>events.push({...e,time:forest.time}),{groundAt:groundHeight});
  const ground = id === 2;
  const actor = ground ? forest.groundMonkey : forest.monkey;
  const fruit = ground ? forest.dropBanana : forest.bananas[id];
  const prefix = ground ? 'ground-monkey' : 'banana';
  const tap = ()=>ground ? forest.tapDropBanana() : forest.tapBanana(id);
  return {forest,actor,fruit,events,prefix,tap,ground};
}

test('连点两处枝头香蕉或地猴落果，先抓稳再剥，剥完才送嘴，第一口之后停一下再吃完',()=>{
  for(const id of [0,1,2]) {
    const {forest,actor,fruit,events,prefix,tap} = setup(id);
    for(let k=0;k<3;k++)tap();
    let peel=0,bitten=0,pauses=0,finished=false;
    for(let i=0;i<470;i++) {
      forest.step(1/60,true);
      if(fruit.phase==='spent'){finished=true;break;}
      if(!actor.snack)continue;
      const s=actor.snack;
      assert.equal(s.id,id);
      assert.ok(s.peel>=peel && s.bitten>=bitten);
      if(s.peel<1) {
        assert.equal(actor.bring,0);
        assert.equal(actor.chew,0);
        assert.equal(s.bitten,0);
      }
      if(fruit.phase==='held')assert.equal(s.bitten,0);
      if(s.bitten>0)assert.equal(fruit.phase,'mouth');
      if(s.bitten>0 && s.bitten<1 && s.bitten===bitten && actor.bring<.8)pauses++;
      peel=s.peel;
      bitten=s.bitten;
    }
    assert.ok(finished && pauses>=5 && bitten===1 && peel===1);
    assert.equal(actor.snack,null);
    const phases = ['pick','peel','mouth'].map(action=>prefix+'-'+action);
    const sequence = events.filter(e=>phases.includes(e.type));
    assert.deepEqual(sequence.map(e=>e.type),phases);
    assert.ok(sequence.every(e=>e.id===id));
    assert.ok(sequence[2].time-sequence[1].time>.85);
  }
});

test('切夜或离场时，已经拿到的果继续剥完，回来可以再吃，杜绝半截果皮和空手咀嚼',()=>{
  for(const id of [0,2])for(const night of [false,true]){
    const {forest,actor,fruit,tap,events,prefix} = setup(id);
    tap();
    for(let i=0;i<140 && !(actor.snack?.peel>.3);i++)forest.step(1/25,true);
    assert.equal(fruit.phase,'held');
    if(night)forest.setNight(true);
    for(let i=0;i<180;i++){
      forest.step(1/25,false);
      if(actor.snack)assert.equal(actor.sleep,0);
    }
    assert.equal(fruit.phase,'branch');
    assert.equal(actor.snack,null);
    assert.equal(actor.sleep,night?1:0);
    forest.setNight(false);
    for(let i=0;i<50;i++)forest.step(1/25,true);
    tap();
    for(let i=0;i<180;i++)forest.step(1/25,true);
    for(const action of ['pick','peel','mouth']) {
      assert.equal(events.filter(e=>e.type===prefix+'-'+action).length,2);
    }
  }
});

test('逐帧检查两只猴子、三根实物香蕉的手指、黄皮、果肉与嘴部接触位置',()=>{
  const scene=new T.Scene();
  const canopy=makeRainforestDiorama(scene,rainPoints,groundHeight);
  const tree=makeMonkey(T,{perchTopAt:canopy.monkeyTopAt});
  const pup=makeMonkey(T,{ground:true,scale:.87});
  const world=new T.Vector3(), local=new T.Vector3(), inverse=new T.Matrix4();
  for(const id of [0,1,2]){
    const {forest,actor,ground,fruit,tap}=setup(id);
    const rig=ground?pup:tree;
    const mesh=ground?canopy.hintNodes.dropBanana:canopy.hintNodes.bananas[id];
    const flesh=mesh.getObjectByName('Banana flesh');
    const stem=mesh.getObjectByName('Banana stalk');
    const strips=mesh.children.filter(n=>n.name.startsWith('Golden peel'));
    assert.equal(strips.length,3);
    const palms=[rig.root.getObjectByName('Curved right palm'),rig.supportHand];
    let pinch=0,mouth=0,minLength=1,shown=false,spent=false;
    tap();
    for(let frame=0;frame<530;frame++) {
      forest.step(1/60,true);
      rig.root.position.copy(actor);
      rig.root.rotation.y=actor.yaw;
      rig.pose(actor);
      rig.root.updateMatrixWorld(true);
      canopy.tick(forest,tree,null,null,pup);
      mesh.updateMatrixWorld(true);
      assert.ok(mesh.matrixWorld.elements.every(Number.isFinite));
      if(fruit.phase==='spent') {
        assert.ok(!mesh.visible);
        spent=true;
        continue;
      }
      if(spent) {
        assert.equal(fruit.phase,'branch');
        assert.ok(mesh.visible && flesh.visible);
        assert.ok(mesh.position.distanceTo(new T.Vector3().copy(fruit))<.001);
        const tops=strips.map(s=>new T.Vector3().fromBufferAttribute(s.geometry.attributes.position,24*9+4));
        assert.ok(tops.every(t=>t.distanceTo(stem.position)<.015));
        break;
      }
      const s=actor.snack;
      if(!s)continue;
      inverse.copy(mesh.matrixWorld).invert();
      assert.ok(rig.hand.getWorldPosition(world).distanceTo(mesh.position)<.001);
      if(s.pinch===1){
        assert.ok(stem.getWorldPosition(world).distanceTo(rig.supportHand.getWorldPosition(local))<.042);
        pinch++;
      }
      if(s.peel===1 && !shown) {
        const tops=strips.map(strip=>new T.Vector3().fromBufferAttribute(strip.geometry.attributes.position,24*9+4));
        assert.ok(tops.every((tip,i)=>tip.distanceTo(tops[(i+1)%3])>.20));
        shown=true;
      }
      if(!flesh.visible){assert.equal(s.bitten,1);continue;}
      const tip=local.fromBufferAttribute(flesh.geometry.attributes.position,16*17);
      if(s.bitten>0)minLength=Math.min(minLength,tip.x);
      if(s.bitten>0 && s.bitten<1 && actor.bring===1) {
        assert.ok(tip.clone().applyMatrix4(flesh.matrixWorld).distanceTo(rig.mouth.getWorldPosition(world))<.013);
        mouth++;
      }
      // 将指尖变回香蕉局部坐标，检查左右手均未穿入果肉或握住的外皮。
      for(const palm of palms)palm.traverse(node=>{
        if(!node.geometry)return;
        const points=node.geometry.attributes.position;
        for(let i=0;i<points.count;i+=3){
          const p=world.fromBufferAttribute(points,i).applyMatrix4(node.matrixWorld).applyMatrix4(inverse);
          if(p.x<-.176 || p.x>tip.x)continue;
          const radius=Math.hypot(p.y-.077*(p.x/.17)**2+.038,p.z);
          if(p.x<-.049 || !s.peel) {
            const shell=.054*Math.sqrt(Math.max(0,1-((p.x+.0085)/.1675)**6));
            assert.ok(radius>shell-.005);
          }else{
            const core=.040*Math.sqrt(1-((p.x+.049)/(tip.x+.049))**(s.bitten?18:7));
            assert.ok(radius>core-.002);
          }
        }
      });
    }
    assert.ok(pinch>19 && shown && mouth>10 && minLength<-.035 && spent);
  }
});

test('横屏地猴捡果、剥皮和送嘴时，左右手和香蕉都留在滑梯左坡上方',()=>{
  const canopy=makeRainforestDiorama(new T.Scene(),rainPoints,groundHeight);
  const model=makeMonkey(T,{ground:true,scale:.87});
  const props=[canopy.hintNodes.dropBanana,model.root.getObjectByName('Curved right palm'),model.supportHand];
  const v=new T.Vector3(), matrix=new T.Matrix4();
  // 用接近左坡斜率的分隔线比较实际顶点，滑梯和手指分别在两侧时就不会遮住。
  function extent(node,projection,ratio,side) {
    let limit=-Infinity;
    node.traverseVisible(part=>{
      if(!part.geometry)return;
      const points=part.geometry.attributes.position;
      matrix.multiplyMatrices(projection,part.matrixWorld);
      for(let i=0;i<points.count;i++){
        v.fromBufferAttribute(points,i).applyMatrix4(matrix);
        limit=Math.max(limit,side*(.68*ratio*v.x-v.y));
      }
    });
    return limit;
  }
  const cameras=[1.6,16/9,2.3].map(ratio=>{
    const camera=new T.OrthographicCamera();
    placeCamera(camera,viewFor('rainforest',ratio),ratio);
    const projection=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const edge=-extent(canopy.hintNodes.slide,projection,ratio,-1);
    return {projection,ratio,edge};
  });
  for(const delay of [0,3.4]){
    const {forest,actor,fruit,tap}=setup(2);
    for(let frame=0;frame<delay*30;frame++)forest.step(1/30,true);
    tap();
    let samples=0;
    for(let i=0;i<240;i++){
      forest.step(1/30,true);
      if(fruit.phase==='spent')break;
      if(!actor.snack && !actor.reach)continue;
      model.root.position.copy(actor);
      model.root.rotation.y=actor.yaw;
      model.pose(actor);
      model.root.updateMatrixWorld(true);
      canopy.tick(forest,null,null,null,model);
      props[0].updateMatrixWorld(true);
      for(const {projection,ratio,edge} of cameras)for(const node of props){
        const gap=edge-extent(node,projection,ratio,1);
        assert.ok(gap>.008,`${node.name} 与滑梯的间距过小，宽高比 ${ratio}，时间 ${forest.time}`);
      }
      samples++;
    }
    assert.ok(samples>80);
    assert.equal(fruit.phase,'spent');
  }
});
