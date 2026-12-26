import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { createSavanna, savannaPoints, savannaWaterArc } from '../src/savanna-state.js';
import { makeElephant, makeGiraffe, makeLion } from '../src/savanna-actors.js';
import { makeSavannaDiorama } from '../src/savanna-diorama.js';

function setup() {
  const events = [];
  const savanna = createSavanna(event => events.push({ ...event, time: savanna.time }));

  function advance(seconds, active) {
    for (let frame = 0; frame < Math.ceil(seconds * 60); frame++) savanna.step(1 / 60, active);
  }

  return { savanna, events, advance };
}

const position = ({ x, y, z }) => ({ x, y, z });

test('象、鹿、斑马和狮安静各走几步，不会擅自喷水、吃叶子或发声', () => {
  const { savanna, events, advance } = setup();
  const animals = [savanna.elephant, savanna.giraffe, savanna.zebra, savanna.lion];
  const origins = animals.map(position);
  const moved = [false, false, false, false];
  for (let i = 0; i < 256; i++) {
    advance(.05, true);
    animals.forEach((animal, index) => {
      moved[index] ||= Math.hypot(animal.x - origins[index].x, animal.z - origins[index].z) > (index === 3 ? .12 : .27);
      assert.equal(animal.y, origins[index].y);
    });
  }
  assert.deepEqual(moved, [true, true, true, true]);
  assert.ok(animals.every(animal => animal.stride > 0));
  assert.deepEqual(events, []);
  const zebraAtDusk = position(savanna.zebra);
  savanna.setNight(true);
  advance(7, true);
  assert.deepEqual(position(savanna.zebra), zebraAtDusk);
  assert.equal(savanna.zebra.sleep, 1);
});

test('大象走开时点下就回应，归位对准水面再取水，实际洒近花才引斑马回头', () => {
  const { savanna, events, advance } = setup();
  advance(3.32, true);
  assert.ok(savanna.elephant.x < savannaPoints.elephant.x - .20);
  savanna.tapFlower(1);
  savanna.tapElephant();
  assert.equal(events.at(-1).type, 'flower-select');
  advance(.23, true);
  assert.equal(savanna.elephant.scoop, 0);
  while (savanna.time < 8 && !events.some(({ type }) => type === 'scoop')) advance(.05, true);
  assert.ok(events.some(({ type }) => type === 'scoop'));
  assert.deepEqual(position(savanna.elephant), savannaPoints.elephant);
  assert.ok(Math.abs(savanna.elephant.yaw) < .02);
  advance(1.35, true);
  const water = events.findIndex(({ type }) => type === 'water-hit');
  const look = events.findIndex(({ type }) => type === 'zebra-water-look');
  assert.ok(water >= 0 && look > water);
  assert.equal(events[look].index, 1);

  const far = setup();
  far.savanna.tapElephant();
  far.advance(2.2, true);
  assert.ok(far.events.some(({ type }) => type === 'water-hit'));
  assert.ok(!far.events.some(({ type }) => type === 'zebra-water-look'));
});

test('鹿走动时点叶，先稳住四脚并按当前位置准确咬叶', () => {
  const { savanna, events, advance } = setup();
  advance(4.90, true);
  const giraffe = savanna.giraffe;
  assert.ok(Math.hypot(giraffe.x - savannaPoints.giraffe.x, giraffe.z - savannaPoints.giraffe.z) > .15);
  const body = position(giraffe), walkingHeading = giraffe.yaw;
  savanna.tapBranch(0);
  advance(.15, true);
  assert.deepEqual(position(giraffe), body);
  assert.notEqual(giraffe.yaw, walkingHeading);
  assert.equal(giraffe.browse, 0);
  while (savanna.time < 6.65 && giraffe.browse === 0) advance(.04, true);
  const yaw = giraffe.yaw;
  assert.ok(giraffe.browse > 0);
  advance(.60, true);
  assert.deepEqual(position(giraffe), body);
  assert.equal(giraffe.yaw, yaw);
  assert.ok(giraffe.reachZ > .55, '鼻吻始终朝身前的叶');
  const worldLeafX = giraffe.x + giraffe.reachX * Math.cos(yaw) + giraffe.reachZ * Math.sin(yaw);
  const worldLeafZ = giraffe.z - giraffe.reachX * Math.sin(yaw) + giraffe.reachZ * Math.cos(yaw);
  assert.ok(Math.hypot(worldLeafX - savannaPoints.leaves[0].x, worldLeafZ - savannaPoints.leaves[0].z) < .00001);
  assert.ok(events.some(({ type }) => type === 'leaf-bite'));
});

test('长颈鹿走完一趟会多停一会，停着也可以马上点叶', () => {
  const { savanna, events, advance } = setup();
  // 等走到右端再回到树下，不能在第一个弯道就进入休息。
  while (savanna.time<23 && savanna.giraffe.x<21.2) advance(1/60,true);
  assert.ok(savanna.giraffe.x>21.19);
  while (savanna.time<26 && savanna.giraffe.gait>.01) advance(1/60,true);
  assert.ok(savanna.giraffe.gait<=.01);
  const resting = position(savanna.giraffe);
  advance(4.70, true);
  assert.deepEqual(position(savanna.giraffe), resting);
  savanna.tapBranch(0);
  assert.ok(events.some(({ type }) => type === 'leaf-select'));
  advance(2.2, true);
  assert.ok(events.some(({ type }) => type === 'leaf-bite'));
});

test('大象先在水边取水，喷出的水到达所选花才开，另一丛保持干燥', () => {
  const { savanna, events, advance } = setup();
  savanna.tapFlower(1);
  assert.deepEqual(savanna.flowers.map(flower => flower.selected), [false, true]);
  savanna.tapElephant();
  advance(.23);
  assert.ok(savanna.elephant.scoop > 0);
  assert.equal(events.some(event => event.type === 'spray'), false);
  assert.ok(savanna.flowers.every(flower => flower.wet === 0 && flower.bloom === 0));

  advance(.41);
  assert.ok(savanna.elephant.scoop>.98,'贴住水面稍作停留');
  assert.equal(events.some(event=>event.type==='spray'),false);
  advance(.64);
  const scoop = events.find(event => event.type === 'scoop');
  const spray = events.find(event => event.type === 'spray');
  assert.deepEqual(position(scoop), savannaPoints.water);
  assert.deepEqual(position(spray), savannaPoints.flowers[1]);
  assert.equal(spray.index, 1);
  assert.ok(scoop.time < spray.time);
  assert.ok(savanna.flowers.every(flower => flower.wet === 0));

  advance(.75);
  const hit = events.find(event => event.type === 'water-hit');
  assert.equal(hit.index, 1);
  assert.ok(hit.time - spray.time >= .42 && hit.time - spray.time <= .48);
  assert.ok(savanna.flowers[1].wet > .9 && savanna.flowers[1].bloom > .8);
  assert.equal(savanna.flowers[0].wet, 0);
  assert.equal(savanna.flowers[0].bloom, 0);
});

test('连点象鼻只完成当前一程，改选花影响下一程', () => {
  const { savanna, events, advance } = setup();
  savanna.tapElephant();
  advance(.22);
  savanna.tapFlower(1);
  for (let tap = 0; tap < 5; tap++) savanna.tapElephant();
  advance(2.26);
  assert.deepEqual(events.filter(event => event.type === 'water-hit').map(event => event.index), [0]);
  assert.equal(events.filter(event => event.type === 'elephant-call').length, 1);

  savanna.tapElephant();
  advance(2.0);
  assert.deepEqual(events.filter(event => event.type === 'water-hit').map(event => event.index), [0, 1]);
  assert.ok(savanna.flowers.every(flower => flower.bloom > .8));
});

test('鹿吻到选定的枝才咬叶，近处落叶到地面后斑马才转耳', () => {
  const { savanna, events, advance } = setup();
  savanna.tapBranch(0);
  advance(.23);
  assert.ok(savanna.giraffe.browse > 0);
  assert.equal(savanna.leaves[0].remaining, 3);
  assert.equal(savanna.leaves[0].bend, 0);
  assert.equal(savanna.zebra.listen, 0);

  advance(.41);
  const bite = events.find(event => event.type === 'leaf-bite');
  assert.equal(bite.index, 0);
  assert.deepEqual(position(bite), savannaPoints.leaves[0]);
  assert.ok(savanna.giraffe.browse > .98);
  assert.equal(savanna.leaves[0].remaining, 2);
  assert.ok(savanna.leaves[0].bend > 0 && savanna.giraffe.chew > 0);
  assert.equal(savanna.zebra.listen, 0);

  advance(.53);
  const fall = events.find(event => event.type === 'leaf-fall');
  const landing = events.find(event => event.type === 'leaf-land');
  assert.ok(fall.time >= bite.time && landing.time > fall.time);
  assert.ok(Math.abs(savanna.zebra.listen) > .04);
  assert.equal(savanna.leaves[1].remaining, 3);
});

test('远处落叶不让斑马跟动，枝上叶片会长回并可以再吃', () => {
  const { savanna, events, advance } = setup();
  savanna.tapBranch(1);
  advance(1.62);
  assert.ok(events.some(event => event.type === 'leaf-land' && event.index === 1));
  assert.equal(savanna.zebra.listen, 0);
  assert.deepEqual(position(savanna.zebra), savannaPoints.zebra);
  assert.equal(savanna.leaves[1].remaining, 2);
  advance(3);
  assert.equal(savanna.leaves[1].remaining, 3);
  savanna.tapGiraffe();
  advance(.72);
  assert.deepEqual(events.filter(event => event.type === 'leaf-bite').map(event => event.index), [1, 1]);
});

test('斑马跑到另一边后，同一片近枝的落叶也不会让它转耳', () => {
  const { savanna, events, advance } = setup();
  savanna.tapZebra();
  advance(1);
  savanna.tapBranch(0);
  advance(1.3);
  assert.ok(events.some(event => event.type === 'leaf-land' && event.index === 0));
  assert.deepEqual(position(savanna.zebra), savannaPoints.zebraRun);
  assert.equal(savanna.zebra.listen, 0);
});

test('斑马在实际小跑期间逐步留下蹄纹，从新位置能跑回来', () => {
  const { savanna, events, advance } = setup();
  savanna.tapZebra();
  assert.equal(events[0].type, 'zebra-call');
  assert.equal(events.some(event => event.type === 'hoof'), false);
  const flower = savannaPoints.flowers[1];
  let closest = Infinity;
  function checkRoute(frames) {
    for (let frame = 0; frame < frames; frame++) {
      advance(1 / 60);
      closest = Math.min(closest, Math.hypot(savanna.zebra.x - flower.x, savanna.zebra.z - flower.z));
    }
  }
  checkRoute(21);
  assert.ok(savanna.zebra.gait > .3 && savanna.zebra.stride > 0);
  const hoofprints = events.filter(event => event.type === 'hoof');
  assert.ok(hoofprints.length >= 2);
  assert.ok(hoofprints.every(event => event.time > 0 && event.y >= savannaPoints.floor));

  checkRoute(54);
  assert.deepEqual(position(savanna.zebra), savannaPoints.zebraRun);
  assert.equal(savanna.zebra.gait, 0);
  const stride = savanna.zebra.stride;
  savanna.tapZebra();
  const beforeTurn = position(savanna.zebra), prints = events.filter(e => e.type === 'hoof').length;
  checkRoute(19);
  assert.deepEqual(position(savanna.zebra), beforeTurn, '回程先交替换脚转身，不倒滑');
  assert.equal(events.filter(e => e.type === 'hoof').length, prints);
  assert.ok(savanna.zebra.gait > .1 && savanna.zebra.stride > stride);
  checkRoute(91);
  assert.deepEqual(position(savanna.zebra), savannaPoints.zebra);
  assert.ok(savanna.zebra.stride > stride);
  assert.ok(closest > .70, '往返路线应绕开右侧的花');
});

test('点狮张嘴发声，点晒石只让它安静伸展', () => {
  const { savanna, events, advance } = setup();
  savanna.tapRock();
  advance(.32);
  assert.ok(savanna.lion.stretch > 0);
  assert.equal(savanna.lion.roar, 0);
  assert.equal(events.some(event => event.type === 'lion-call'), false);
  savanna.tapLion();
  advance(.24);
  assert.ok(savanna.lion.roar > 0);
  assert.equal(events.filter(event => event.type === 'lion-call').length, 1);
  assert.deepEqual(position(savanna.lion), savannaPoints.lion);
});

test('夜里斑马休息、鹿只哼叫，已经喷出的水仍然落花', () => {
  const { savanna, events, advance } = setup();
  savanna.tapElephant();
  advance(1.30);
  assert.ok(events.some(event => event.type === 'spray'));
  savanna.setNight(true);
  savanna.tapZebra();
  savanna.tapGiraffe();
  advance(1.2);
  assert.ok(savanna.zebra.sleep>.48&&savanna.zebra.sleep<.53);
  advance(1.24);

  assert.equal(savanna.zebra.sleep, 1);
  assert.deepEqual(position(savanna.zebra), savannaPoints.zebra);
  assert.ok(events.some(event => event.type === 'sleep' && event.animal === 'zebra'));
  assert.ok(events.some(event => event.type === 'giraffe-call'));
  assert.ok(events.some(event => event.type === 'water-hit'));
  assert.equal(events.some(event => event.type === 'leaf-bite' || event.type === 'hoof'), false);

  savanna.setNight(false);
  advance(.90);
  assert.ok(savanna.zebra.sleep>.48&&savanna.zebra.sleep<.53);
  advance(.93);
  assert.equal(savanna.zebra.sleep, 0);
  savanna.tapGiraffe();
  advance(.73);
  assert.ok(events.some(event => event.type === 'leaf-bite'));
  assert.equal(events.filter(event => event.type === 'giraffe-call').length, 1);
});

test('大象慢慢下探、吸水、举鼻，持鼻角与真实水弧吻合，浇花后缓缓放低',()=>{
 for(const i of [0,1]){
  const events=[],s=createSavanna(e=>events.push({...e,t:s.time})),rig=makeElephant(T);
  s.tapFlower(i);assert.equal(events.at(-1).type,'flower-select');
  let held=0,drinking=0,sprayAt=null;
  for(let f=0;f<150;f++){
   s.step(1/60,true);const e=s.elephant;
   rig.root.position.set(e.x,e.y,e.z);rig.root.rotation.y=e.yaw;rig.pose(e);
   const tip=rig.nozzle.getWorldPosition(new T.Vector3());
   if(e.scoop>.999){
    assert.ok(tip.distanceTo(new T.Vector3(savannaPoints.water.x,savannaPoints.water.y,savannaPoints.water.z))<.01);drinking++;
   }
   sprayAt??=events.find(x=>x.type==='spray')?.t;
   if(sprayAt!=null&&e.time-sprayAt<.56){
    const flower=s.flowers[i],direction=new T.Vector3(flower.x-tip.x,flower.y-tip.y+Math.PI*savannaWaterArc.height,flower.z-tip.z).normalize();
    assert.ok(direction.angleTo(rig.nozzle.getWorldDirection(new T.Vector3()))<.003);
    held++;
   }
  }
  assert.ok(drinking>=8&&held>=30);
  assert.equal(events.find(e=>e.type==='elephant-call').t,sprayAt);
  const scoop=events.find(e=>e.type==='scoop'),land=events.find(e=>e.type==='water-hit');
  assert.ok(scoop.t>=.52&&sprayAt-scoop.t>.68&&land.t-sprayAt>=.42);
  assert.equal(s.elephant.lift,0);
 }
});

test('长颈鹿走路转身时的支撑蹄不滑，实际模型就地碰到两侧的叶面', () => {
  for (const index of [0, 1]) {
    const rig = makeGiraffe(T);
    let heldFeet = 0;
    let mouthContacts = 0;
    const plain = createSavanna(event => {
      if (event.type !== 'leaf-bite') return;
      const body = plain.giraffe;
      rig.root.position.set(body.x, body.y, body.z);
      rig.root.rotation.y = body.yaw;
      rig.pose(body);
      const muzzle = rig.mouth.getWorldPosition(new T.Vector3());
      assert.ok(muzzle.distanceTo(new T.Vector3(event.x, event.y, event.z)) < 1e-5);
      mouthContacts++;
    });
    // 在新长路线的两个弯道转身时点对侧叶片。
    let tapped = false;
    for (let frame = 0; frame < 60*26; frame++) {
      if (!tapped && (index===0 ? plain.giraffe.x>21.28 : plain.giraffe.x<16.45)) {
        tapped = true; plain.tapBranch(index);
      }
      const before = plain.giraffe.feet.map(position);
      plain.step(1 / 60, true);
      for (const [i, foot] of plain.giraffe.feet.entries()) {
        if (foot.y !== savannaPoints.floor || before[i].y !== savannaPoints.floor) continue;
        assert.deepEqual(position(foot), before[i]);
        heldFeet++;
      }
      assert.ok(plain.giraffe.feet.filter(foot => foot.y === savannaPoints.floor).length >= 3);
    }
    assert.ok(heldFeet > 60*26*2.5);
    assert.equal(mouthContacts, 1);
  }
});

test('点芒草先给提示，狮前爪确实到位才压弯，并保留直接点狮发声', () => {
  const rig = makeLion(T);
  const events = [];
  const plain = createSavanna(event => {
    events.push(event);
    if (event.type !== 'lion-grass-contact') return;
    const body = plain.lion;
    rig.root.position.set(body.x, body.y, body.z);
    rig.root.rotation.y = body.yaw;
    rig.pose(body);
    assert.ok(rig.pawContact.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(event.x, event.y, event.z)) < 1e-5);
  });
  for (let i = 0; i < 283; i++) plain.step(1 / 60, true);
  const before = position(plain.lion);
  plain.tapLionGrass();
  assert.equal(events.at(-1).type, 'lion-grass-touch');
  for (let i = 0; i < 11; i++) plain.step(1 / 60, true);
  assert.ok(plain.lionGrass.cue > .6 && plain.lion.attention > .7);
  assert.equal(plain.lionGrass.bend, 0);
  for (let i = 0; i < 56; i++) plain.step(1 / 60, true);
  assert.ok(events.some(event => event.type === 'lion-grass-contact'));
  assert.ok(plain.lionGrass.bend > 0);
  assert.deepEqual(position(plain.lion), before);
  assert.ok(!events.some(event => event.type === 'lion-call'));
  plain.tapLion();
  assert.equal(events.at(-1).type, 'lion-call');
});

test('右枝连点要等狮爪拨完上一片黄叶再吃，夜里不补玩', () => {
  const lion=makeLion(T);
  const stage=makeSavannaDiorama(new T.Scene(),savannaPoints);
  const events=[];
  const plain=createSavanna(event=>{events.push(event);stage.react(event,plain.time);});
  const fallen=stage.root.getObjectByName('随枝飘落的叶1');
  let contact=false,lofted=false;
  for(let i=0;i<350;i++){
    if(i===1||i===90)plain.tapBranch(1);
    const cursor=events.length;
    plain.step(1/60,true);
    lion.root.position.set(plain.lion.x,plain.lion.y,plain.lion.z);
    lion.root.rotation.y=plain.lion.yaw;lion.pose(plain.lion);
    stage.tick(plain,new T.Vector3(),0,0);
    if(events.slice(cursor).some(e=>e.type==='lion-bats-leaf')){
      assert.ok(fallen.visible);
      assert.ok(lion.pawContact.getWorldPosition(new T.Vector3()).distanceTo(fallen.position)<.002);
      contact=true;
    }
    if(contact && fallen.visible && fallen.position.y>.77 && fallen.position.z>7.00)lofted=true;
  }
  assert.ok(contact&&lofted);
  assert.equal(fallen.visible,false);
  assert.deepEqual(events.filter(e=>['leaf-bite','leaf-land','lion-bats-leaf'].includes(e.type)).map(e=>e.type),
    ['leaf-bite','leaf-land','lion-bats-leaf','leaf-bite','leaf-land','lion-bats-leaf']);
  plain.tapBranch(1);
  plain.setNight(true);
  for(let i=0;i<210;i++)plain.step(1/60,true);
  assert.equal(events.filter(e=>e.type==='lion-bats-leaf').length,2);
});

test('蹄声带起象耳与卷鼻，点花立即取水，只有近花能让斑马抖鬃',()=>{
  const {savanna,events,advance}=setup();
  const rig=makeElephant(T);
  rig.pose(savanna.elephant);
  const first=rig.nozzle.position.clone();
  savanna.tapZebra();
  advance(.1,true);
  assert.equal(savanna.elephant.sniff,0);
  advance(.9,true);
  rig.pose(savanna.elephant);
  rig.root.rotation.y=savanna.elephant.yaw;
  const lifted=rig.nozzle.getWorldPosition(new T.Vector3());
  assert.ok(savanna.elephant.listen>.5 && lifted.y>first.y+.70);
  assert.ok(lifted.x>first.x+.50);
  const toZebra=Math.atan2(savanna.zebra.x-savanna.elephant.x,savanna.zebra.z-savanna.elephant.z);
  assert.ok(Math.abs(Math.atan2(lifted.x,lifted.z)-toZebra)<.22);
  assert.ok(events.findIndex(e=>e.type==='hoof')<events.findIndex(e=>e.type==='elephant-hears-hooves'));
  savanna.tapFlower(0);
  advance(1.8,true);
  assert.ok(events.some(e=>e.type==='water-hit'&&e.index===0));
  assert.equal(savanna.zebra.shake,0);
  const next=setup();
  next.savanna.tapFlower(1);
  let shaken=false;
  for(let f=0;f<160;f++){next.advance(1/60,true);shaken ||= Math.abs(next.savanna.zebra.shake)>.72;}
  assert.ok(shaken);
});

test('水花刚落就连点另一丛花，象鼻收回后再浇一次，反复点同一朵不会排队',()=>{
  const {savanna,events,advance}=setup();
  savanna.tapFlower(0);
  advance(1.14,true);
  savanna.tapFlower(1);
  savanna.tapFlower(1);
  advance(4,true);
  assert.deepEqual(events.filter(e=>e.type==='water-hit').map(e=>e.index),[0,1]);
});

test('四位伙伴同时被连点，各自多玩一轮，叫声、接触和动作仍逐次对应', () => {
  for (const hz of [20, 60, 120]) {
    const {savanna:s, events} = setup();
    for (let frame=0;frame<hz*10;frame++) {
      if (frame<hz*.34) {
        s.tapElephant(); s.tapZebra(); s.tapGiraffe(); s.tapLion();
      }
      s.step(1/hz,true);
    }
    const count = type => events.filter(e=>e.type===type).length;
    for (const type of ['scoop','spray','elephant-call','water-hit','zebra-call','leaf-bite','leaf-land','lion-call']) {
      assert.equal(count(type), 2, type+' @ '+hz);
    }
    assert.deepEqual(events.filter(e=>e.type==='spray').map(e=>e.time),
      events.filter(e=>e.type==='elephant-call').map(e=>e.time));
    const calls = events.filter(e=>e.type==='lion-call');
    assert.ok(calls[1].time-calls[0].time>=.84);
  }
});

test('鹿还在走向远枝时改点另一边，先吃到原目标，再吃最后指中的嫩叶', () => {
  const {savanna:s, events, advance} = setup();
  advance(39,true);
  s.tapBranch(1);
  advance(.32,true);
  s.tapBranch(0); s.tapBranch(1); s.tapBranch(0);
  advance(11,true);
  assert.deepEqual(events.filter(e=>e.type==='leaf-bite').map(e=>e.index),[1,0]);
});

test('切走不补播，入夜后斑马跑完当前一程就休息', () => {
  for(const leave of [true,false]){
    const {savanna:s, events, advance}=setup();
    for(let i=0;i<3;i++){s.tapZebra();s.tapElephant();s.tapGiraffe();s.tapLion();}
    advance(.45,true);
    if(leave) advance(.35,false);
    else s.setNight(true);
    advance(6,true);
    for(const type of ['zebra-call','leaf-bite',...(leave?['water-hit','lion-call']:[])]){
      assert.equal(events.filter(e=>e.type===type).length,1,type);
    }
    if(!leave) {
      assert.equal(s.zebra.sleep,1);
      assert.deepEqual(position(s.zebra),savannaPoints.zebraRun);
    }
  }
});

test('草原两侧展开，斑马往返始终朝向前进方向，和水边、滚动种荚分开', () => {
  const {savanna:s} = setup();
  const gap = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  assert.ok(s.lion.x-s.elephant.x>7.4);
  assert.ok(gap(savannaPoints.zebra,savannaPoints.zebraRun)>1.8);
  for(let f=0;f<60*30;f++){
    if(f%250===0)s.tapSeedPod();
    if(f%403===0){s.tapZebra();s.tapZebra();}
    if(f%202===0)s.tapFlower(1);
    const before = position(s.zebra);
    s.step(1/60,true);
    const {zebra:z} = s;
    const moved = gap(before,z);
    if(moved>.0001)assert.ok(((z.x-before.x)*Math.sin(z.yaw)+(z.z-before.z)*Math.cos(z.yaw))/moved>.99);
    assert.ok(gap(z,s.seedPod)>1.28 && gap(z,s.flowers[1])>1.05 && gap(z,s.giraffe)>2);
    assert.ok(gap(z,s.elephant)>3.25);
  }
});
