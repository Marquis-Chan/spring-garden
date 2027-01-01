import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createRanch,ranchShelter} from '../src/ranch-state.js';
import {makeRanchDiorama,ranchGrainGutter,ranchOrigin} from '../src/ranch.js';
import {makeRanchActor} from '../src/ranch-actors.js';
import {weatherAtlas} from '../src/weather-cover.js';
import {barnFront} from '../src/ranch-barn.js';

const dt=1/60;
function tick(r,seconds,night=false){for(let i=0;i<Math.ceil(seconds/dt);i++)r.step(dt,true,night);}
const visibleRadii={cow:.77,lamb:.39,chick:.13,hen:.32,rooster:.38,dog:.45};
const positions=r=>r.animals.map(a=>[a.x,a.y,a.z]);
test('雪中中断喂食与起跳，十二只经红谷仓的同一扇门入睡，门内不留场外可点模型',()=>{
 const events=[],r=createRanch(e=>events.push(e)),scene=new T.Scene(),view=makeRanchDiorama(scene,r);
 r.tap('grain');r.tap('hay');r.tap('lamb');tick(r,.85);
 assert.ok(r.animals.some(a=>a.y>.10));
 const before=positions(r);
 r.setWeather('snow');assert.deepEqual(positions(r),before);
 events.length=0;r.tap('room');
 let entered=0;
 const {x,z,yaw,doorX,doorZ}=barnFront;
 for(let i=0;i<1200;i++){
  const last=positions(r);
  r.step(dt);
  for(const [k,a] of r.animals.entries()){
   if(a.y>.01)assert.equal(a.sleep,0);
   const dx=a.x-x,dz=a.z-z,local=dz*Math.cos(yaw)+dx*Math.sin(yaw);
   const [px,,pz]=last[k];
   if((pz-z)*Math.cos(yaw)+(px-x)*Math.sin(yaw)>doorZ&&local<=doorZ){
    assert.equal(r.door,1);assert(Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw)-doorX)<.01);
    assert.equal(a.inside,false);assert.equal(a.sleep,0);entered++;
   }
  }
 }
 assert.equal(entered,12);assert.equal(r.insideCount,12);assert.equal(r.door,0);
 assert.ok(r.snowRest&&r.sheltered&&r.animals.every(a=>a.sleep===1&&a.sheltered&&a.y===0));
 assert.deepEqual(events,[{type:'ranch-sleep',kind:'cow',index:0}]);
 view.tick();scene.updateMatrixWorld(true);
 assert.equal(view.rooms.length,1);assert(view.rooms[0].open);
 assert.equal(view.targets.filter(t=>t.body&&t.state.inside).length,12);
 assert(Number.isFinite(view.snowSurface(x+ranchOrigin.x,z+ranchOrigin.z)));
 r.tap('room');assert.equal(events.at(-1).type,'ranch-sleep');
 for(const a of r.animals)r.tap(a.kind,a.index);
 r.tap('grain');r.tap('hay');
 assert.equal(events.length,16);assert.ok(events.every(e=>e.type==='ranch-sleep'));
 const asleep=positions(r);tick(r,4,true);tick(r,4);assert.deepEqual(positions(r),asleep);
 r.setWeather('clear');tick(r,22);view.tick();
 assert.equal(view.rooms.some(t=>t.open),false);
 assert.ok(r.animals.every(a=>!a.sheltered&&a.sleep===0));
 r.tap('grain');tick(r,8);assert.ok(events.some(e=>e.type==='ranch-grain-eaten'));
});
test('夜晚才下雪也先站起再行走；场外归屋不积攒回应，停雪只让狗出门巡逻，清晨大家出来',()=>{
 const events=[],r=createRanch(e=>events.push(e)),dog=r.animals.at(-1);
 tick(r,11,true);r.setWeather('snow');r.tap('chick',4);
 const before=positions(r);
 for(let i=0;i<30;i++)r.step(dt,false,true);
 assert.deepEqual(positions(r).slice(0,-1),before.slice(0,-1));
 for(let i=0;i<1200;i++)r.step(dt,false,true);
 assert.ok(r.sheltered);assert.equal(events.length,0);
 const inside=positions(r).slice(0,-1);
 r.setWeather('rain');tick(r,11,true);
 assert.equal(r.snowRest,false);assert.equal(dog.sleep,0);assert.ok(dog.x> -2.6);
 assert.equal(r.insideCount,11);assert.equal(r.door,0);assert.equal(dog.inside,false);
 assert.deepEqual(positions(r).slice(0,-1),inside);
 assert.ok(r.animals.slice(0,-1).every(a=>a.sleep===1));
 r.setWeather('clear');tick(r,22);assert.ok(!r.roomsOpen&&r.animals.every(a=>a.sleep===0));
});
test('撒谷刚结束就下雪以及雨雪来回切换，门外排队的动物之间保留间距',()=>{
 const r=createRanch();r.tap('grain');
 for(const [weather,seconds] of [['clear',3.2],['snow',3.8],['rain',3.7],['snow',1.8],['clear',1.3],['snow',19]]){
  r.setWeather(weather);
  for(let i=0;i<seconds*24;i++){
   r.step(1/24);
   for(let j=0;j<r.animals.length;j++)for(let k=j+1;k<r.animals.length;k++){
    const a=r.animals[j],b=r.animals[k];
    if(a.inside||b.inside)continue;
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>visibleRadii[a.kind]+visibleRadii[b.kind],a.kind+' / '+b.kind);
   }
  }
 }
 assert.ok(r.sheltered);
});
test('反复在过门时换天气，队尾能通过，雪停后最后一头牛也能离开门口',()=>{
 const r=createRanch();
 for(let j=0;j<40;j++){
  r.setWeather(['rain','snow','clear','snow'][j%4]);
  for(let i=0;i<96;i++)r.step(1/30,true,j%5<2);
 }
 tick(r,25);assert.equal(r.insideCount,12);assert(r.sheltered);
 r.setWeather('clear');tick(r,22);
 assert(!r.roomsOpen&&r.insideCount===0&&r.door===0);
});
test('两只羊各有完整跳道，雨停立刻撒谷时母鸡先走后排，鸡仔互相让开',()=>{
 const r=createRanch(),chicks=r.animals.filter(a=>a.kind==='chick'),lambs=r.animals.filter(a=>a.kind==='lamb');
 assert.ok(chicks.at(-1).x-chicks[0].x>4.40);
 const from=lambs.map(a=>({...a}));
 r.tap('lamb',1);tick(r,2.12);
 assert.ok(lambs.every((a,i)=>Math.hypot(a.x-from[i].x,a.z-from[i].z)>1.15));
 r.setWeather('rain');tick(r,12);
 r.setWeather('clear');r.tap('grain');
 for(let i=0;i<240;i++){
  r.step(1/24,true,i>155);
  for(let j=0;j<r.animals.length;j++)for(let k=j+1;k<r.animals.length;k++){
   const a=r.animals[j],b=r.animals[k];
   if(a.inside||b.inside)continue;
   assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>visibleRadii[a.kind]+visibleRadii[b.kind],a.kind+' / '+b.kind);
  }
 }
});
test('雨中牛羊先后进入看得见的棚檐，五只鸡仔分站母鸡两侧，狗仍沿外栏巡逻',()=>{
 const events=[],r=createRanch(e=>events.push(e)),scene=new T.Scene(),view=makeRanchDiorama(scene,r);
 const homes=positions(r);
 r.setWeather('rain');tick(r,.78);
 assert.notEqual(r.animals[0].z,homes[0][2]);assert.equal(r.animals[1].z,homes[1][2]);
 tick(r,14);view.tick();scene.updateMatrixWorld(true);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const dry=r.animals.filter(a=>a.kind!=='dog'),atlas=weatherAtlas();
 for(const a of dry){
  const x=ranchOrigin.x+a.x,z=ranchOrigin.z+a.z;
  ray.ray.origin.set(x,5,z);
  const hit=ray.intersectObjects(view.weatherRoofs,false)[0];
  assert.ok(a.sheltered&&hit,a.kind+' '+a.index);
  assert.ok(Math.abs(hit.point.y-atlas.sample(x,z).y)<.05);
 }
 const hen=dry.find(a=>a.kind==='hen'),chicks=dry.filter(a=>a.kind==='chick');
 assert.equal(new Set(chicks.map(a=>a.x)).size,5);assert.ok(hen.display>=.34);
 assert.ok(chicks[0].x<hen.x&&chicks[4].x>hen.x);
 assert.notEqual(r.animals.at(-1).x,homes.at(-1)[0]);
 assert.equal(events.length,0);
 const [sack]=r.props.filter(p=>p.kind==='grain');
 ray.ray.origin.set(ranchOrigin.x+sack.x,5,ranchOrigin.z+sack.z);
 assert.ok(ray.intersectObjects(view.weatherRoofs,false).length,'谷袋上方确有棚板');
 assert.ok(ranchGrainGutter.z>ranchOrigin.z+ranchShelter.grainRoof.z+ranchShelter.grainRoof.d/2);
 r.setWeather('clear');tick(r,12);
 assert.ok(dry.every(a=>!a.sheltered));
 for(let i=0;i<dry.length;i++)assert.ok(Math.hypot(dry[i].x-homes[i][0],dry[i].z-homes[i][2])<.02);
});
test('雨棚下的六把谷粒在各自的真喙触及后才减少，雨中可以再撒',()=>{
 const events=[],r=createRanch(e=>events.push(e)),grain=r.props.find(p=>p.kind==='grain');
 const birds=r.animals.filter(a=>a.kind==='hen'||a.kind==='chick'),models=birds.map(a=>makeRanchActor(a.kind,a.index));
 r.setWeather('rain');tick(r,12);
 for(let run=0;run<3;run++){
  r.tap('grain');const contacted=new Set(),previous=Array(6).fill(1);
  for(let i=0;i<60*10;i++){
   r.step(dt);
   for(let n=0;n<birds.length;n++){
    const a=birds[n],seed=a.kind==='hen'?grain.henSeed:grain.seeds[a.index];
    if(seed.amount<previous[n]){
     const m=models[n];m.root.position.set(a.x,a.y,a.z);m.root.rotation.y=a.yaw;m.pose(a);
     const beak=m.muzzle.getWorldPosition(new T.Vector3());
     assert.ok(Math.hypot(seed.x-beak.x,seed.z-beak.z)<.08&&beak.y<.12);
     const roof=ranchShelter.grainRoof;
     assert.ok(Math.abs(seed.x-roof.x)<roof.w/2&&Math.abs(seed.z-roof.z)<roof.d/2);
     contacted.add(n);
    }
    previous[n]=seed.amount;
   }
  }
  assert.equal(contacted.size,6);
 }
 assert.equal(events.filter(e=>e.type==='ranch-grain-eaten').length,3);
});
test('换雨不打断吃草或刚离地的小羊，入夜后十一只安睡，转晴不会把它们唤醒',()=>{
 const events=[],r=createRanch(e=>events.push(e));
 r.tap('hay');while(r.props[0].amount===1)r.step(dt);
 r.tap('lamb',0);tick(r,.82);
 const lamb=r.animals.find(a=>a.kind==='lamb'),before=positions(r),hay=r.props[0].amount;
 assert.ok(lamb.y>.10);
 r.setWeather('rain');assert.deepEqual(positions(r),before);assert.equal(r.props[0].amount,hay);
 tick(r,13);assert.ok(events.some(e=>e.type==='ranch-hay-eaten'));
 tick(r,16,true);const resting=r.animals.filter(a=>a.kind!=='dog');
 assert.ok(resting.every(a=>a.sleep===1&&a.y===0));
 const places=resting.map(a=>[a.x,a.z]);r.setWeather('clear');tick(r,2,true);
 assert.deepEqual(resting.map(a=>[a.x,a.z]),places);assert.ok(resting.every(a=>a.sleep===1));
});
test('连续改天、叫食和落夜时，牧场动物仍在各自的通道里',()=>{
 const r=createRanch();
 for(let i=0;i<10000;i++){
  if(i%193===0)r.setWeather(['rain','clear','rain','snow'][Math.floor(i/193)%4]);
  if(i%281===0)r.tap('hay');
  if(i%419===0)r.tap('grain');
  if(i%523===0)r.tap('lamb',i%2);
  r.step(dt,true,i%1519>=1019);
  for(let j=0;j<r.animals.length;j++)for(let k=j+1;k<r.animals.length;k++){
   const a=r.animals[j],b=r.animals[k];
   if(a.inside||b.inside)continue;
   assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>visibleRadii[a.kind]+visibleRadii[b.kind],a.kind+' / '+b.kind);
  }
 }
});
