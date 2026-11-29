import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createSavanna, savannaPoints } from '../src/savanna-state.js';
import { makeLion } from '../src/savanna-actors.js';
import { makeSavannaDiorama } from '../src/savanna-diorama.js';

function setup() {
  const events = [];
  const s = createSavanna(e => events.push(e.type));
  assert.ok(s.seedPod, '草原有一颗能反复拨动的种荚');
  return { s, events, advance(n) { for (let i = 0; i < n; i++) s.step(1 / 60, true); } };
}
const at = p => new T.Vector3(p.x, p.y, p.z);

test('果壳和短梗滚过整条传球路线，始终与晒石、芒草和地面留有净空', () => {
  const { s, advance } = setup(), stage = makeSavannaDiorama(new T.Scene(), savannaPoints);
  const { seedPod, lionGrass, rock } = stage.hintNodes;
  stage.root.updateMatrixWorld(true);
  const groundProps = [lionGrass, ...stage.root.children.filter(node => node.name === '叶片' || node.name === '浅色石子')];
  const groundBoxes = groundProps.map(node => new T.Box3().setFromObject(node));
  const surfaces = [], triangle = [], geo = rock.geometry;
  for (let i = 0; i < geo.index.count; i++) {
    triangle.push(new T.Vector3().fromBufferAttribute(geo.attributes.position, geo.index.getX(i)).applyMatrix4(rock.matrixWorld));
    if (triangle.length === 3) { surfaces.push(new T.Triangle(...triangle)); triangle.length = 0; }
  }
  const parts = [];
  seedPod.traverse(part => {
    if (!part.isMesh) return;
    part.geometry.computeBoundingSphere();
    parts.push(part);
  });
  const bound = new T.Sphere(), nearest = new T.Vector3(), vertex = new T.Vector3(), nozzle = new T.Vector3();
  let floorGap = Infinity, rockGap = Infinity;
  s.tapSeedPod();
  for (let frame = 0; frame < 300; frame++) {
    advance(1); stage.tick(s, nozzle, 0, 0);
    seedPod.updateWorldMatrix(true, true);
    for (const part of parts) {
      bound.copy(part.geometry.boundingSphere).applyMatrix4(part.matrixWorld);
      assert.ok(groundBoxes.every(box => !box.intersectsSphere(bound)));
      // 用每个部件的包围球逐面量晒石的实际距离；地面测实际顶点，以包含翻到下侧的细梗。
      for (const surface of surfaces) {
        surface.closestPointToPoint(bound.center, nearest);
        rockGap = Math.min(rockGap, nearest.distanceTo(bound.center) - bound.radius);
      }
      const positions = part.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        vertex.fromBufferAttribute(positions, i).applyMatrix4(part.matrixWorld);
        floorGap = Math.min(floorGap, vertex.y - savannaPoints.floor);
      }
    }
    if (s.seedPod.phase === 'ready') break;
  }
  assert.ok(rockGap > .002, `果壳、萼片和梗到石面的最小净距 ${rockGap}`);
  assert.ok(floorGap > -.002 && floorGap < .015, `滚动时最贴近地面的距离 ${floorGap}`);
});

test('停球时爪子压稳，抬脸看一眼孩子，再低头送回种荚', () => {
  const { s, advance } = setup(), rig = makeLion(T);
  for (let i = 0; i < 2; i++) { s.tapSeedPod(); advance(300); }
  const nose = rig.root.getObjectByName('Rounded dark nose');
  let firstSole, firstHeight, peak = 0, lastHeight, bestFacing = -1;
  s.tapSeedPod();
  for (let frame = 0; frame < 260; frame++) {
    advance(1);
    if (s.seedPod.phase === 'returning') break;
    if (s.seedPod.phase !== 'holding') continue;
    rig.root.rotation.y = s.lion.yaw;
    rig.pose(s.lion);
    const sole = rig.podContact.getWorldPosition(new T.Vector3());
    firstSole ??= sole;
    assert.ok(firstSole.distanceTo(sole) < 1e-5);
    lastHeight = nose.getWorldPosition(new T.Vector3()).y;
    firstHeight ??= lastHeight;
    peak = Math.max(peak, lastHeight);
    const head = rig.root.getObjectByName('Lion head');
    bestFacing = Math.max(bestFacing, head.getWorldDirection(new T.Vector3()).dot(new T.Vector3(-.08, .29, .95).normalize()));
  }
  assert.ok(peak - firstHeight > .15 && peak - lastHeight > .14);
  assert.ok(bestFacing > .985);
});

test('从反方向听到种荚时先换脚转身，再朝果荚低头', () => {
  const { s, advance } = setup(), rig = makeLion(T);
  s.lion.yaw = Math.PI;
  rig.pose(s.lion);
  const nose = rig.root.getObjectByName('Rounded dark nose');
  const standingHeight = nose.getWorldPosition(new T.Vector3()).y;
  const before = at(s.lion);
  s.tapSeedPod(); advance(8);
  assert.ok(at(s.lion).equals(before), '脚步转向时躯干留在原处');
  assert.ok(s.lion.gait > .12 && s.lion.stride > .12);
  for (let i = 0; i < 240 && s.lion.paw < .99; i++) advance(1);
  rig.pose(s.lion);
  assert.ok(nose.getWorldPosition(new T.Vector3()).y < standingHeight - .25);
  const heading = Math.atan2(s.seedPod.x - s.lion.x, s.seedPod.z - s.lion.z);
  const diff = Math.atan2(Math.sin(s.lion.yaw - heading), Math.cos(s.lion.yaw - heading));
  assert.ok(Math.abs(diff) < .30);
});

test('滚动方向随往返改变，连点只传一次，实物在爪底停住才回传', () => {
  const { s, events, advance } = setup();
  const stage = makeSavannaDiorama(new T.Scene(), savannaPoints);
  const lion = makeLion(T), pod = stage.hintNodes.seedPod, origin = at(s.seedPod);
  const sole = new T.Vector3(), shellRay = new T.Raycaster();
  advance(570); // 从一次自由散步的朝向开始
  for (let round = 1; round <= 6; round++) {
    const weights = { incoming: 0, returning: 0, holding: 0 };
    let previous = origin.clone(), farthest = 0, touched = false;
    let previousSpin = s.seedPod.spin, holdingPoint;
    const start = events.length;
    s.tapSeedPod();
    for (let frame = 0; frame < 470; frame++) {
      s.tapSeedPod();
      advance(1);
      stage.tick(s, new T.Vector3(), 0, 0);
      const state = s.seedPod, p = at(state), gap = p.distanceTo(origin);
      assert.ok(p.distanceTo(previous) < .10, '途中没有跳跃换位');
      assert.ok(p.distanceTo(pod.position) < 1e-8);
      if (state.phase === 'incoming' || state.phase === 'returning') {
        if (previous.distanceTo(p) > .001) {
          weights[state.phase]++;
          assert.ok(state.phase === 'incoming' ? state.spin > previousSpin : state.spin < previousSpin);
        }
      }
      if (s.lion.podReach && s.lion.paw > .999) {
        lion.root.position.copy(at(s.lion));
        lion.root.rotation.y = s.lion.yaw;
        lion.pose(s.lion);
        lion.podContact.getWorldPosition(sole);
        stage.root.updateMatrixWorld(true);
        shellRay.set(sole.clone().add(new T.Vector3(0, .18, 0)), new T.Vector3(0, -1, 0));
        const hit = shellRay.intersectObject(pod.getObjectByName('干种荚果壳'))[0];
        assert.ok(hit && Math.abs(hit.point.y - sole.y) < .028, '掌垫确实搭在果壳表面');
        touched = true;
      }
      if (state.phase === 'holding') {
        weights.holding++;
        holdingPoint ??= p.clone();
        assert.ok(p.distanceTo(holdingPoint) < 1e-8 && s.lion.paw === 1);
      }
      previous = p; previousSpin = state.spin; farthest = Math.max(farthest, gap);
      if (state.phase === 'ready') break;
    }
    assert.deepEqual(events.slice(start).filter(t => ['seed-pod-send','lion-returns-pod','seed-pod-ready'].includes(t)),
      ['seed-pod-send','lion-returns-pod','seed-pod-ready']);
    assert.ok(touched && farthest > 1.3 && weights.incoming > 25 && weights.returning > 25);
    assert.equal(s.seedPod.turns, round);
    assert.ok(at(s.seedPod).distanceTo(origin) < 1e-8);
    if (round <= 2) assert.equal(weights.holding, 0);
    if (events.slice(start).includes('lion-holds-pod')) assert.ok(weights.holding >= 24);
  }
  const held = events.filter(t => t === 'lion-holds-pod').length;
  assert.ok(held >= 1 && held <= 2);
});

test('离场会收好种荚，夜里仍可跟清醒的狮子接着玩', () => {
  const { s, events, advance } = setup(), home = at(s.seedPod);
  s.tapSeedPod(); advance(37);
  const leftFrom = at(s.seedPod);
  s.leaveSeedPod();
  assert.ok(at(s.seedPod).equals(leftFrom), '镜头离开时果壳不会瞬移回位');
  advance(1);
  assert.ok(at(s.seedPod).distanceTo(leftFrom) < .09);
  advance(150);
  assert.equal(s.seedPod.phase, 'ready');
  assert.equal(s.lion.podReach, false);
  assert.ok(at(s.seedPod).equals(home));
  assert.ok(!events.includes('lion-returns-pod'));
  s.setNight(true); s.tapSeedPod(); advance(54);
  s.setNight(false); advance(31); s.setNight(true); advance(230);
  assert.equal(s.seedPod.turns, 1);
  assert.equal(s.zebra.sleep, 1);
});

test('按住种荚时离场，狮子抬爪，种荚安静滚回原位', () => {
  const { s, events, advance } = setup();
  for (let i = 0; i < 2; i++) { s.tapSeedPod(); advance(300); }
  s.tapSeedPod();
  for (let i = 0; i < 280 && s.seedPod.phase !== 'holding'; i++) advance(1);
  assert.equal(s.seedPod.phase, 'holding');
  const start = at(s.seedPod), cursor = events.length;
  s.leaveSeedPod(); advance(1);
  assert.ok(at(s.seedPod).distanceTo(start) < .09);
  assert.ok(s.lion.paw > .9);
  advance(60);
  assert.equal(s.seedPod.phase, 'ready');
  assert.equal(s.seedPod.turns, 2);
  assert.deepEqual(events.slice(cursor), []);
});

test('种荚与狮子拨落叶或芒草同时发生，两种接触都能完成', () => {
  for (const other of ['leaf', 'grass']) {
    const { s, events, advance } = setup();
    if (other === 'leaf') s.tapBranch(1);
    s.tapSeedPod(); advance(40);
    if (other === 'grass') s.tapLionGrass();
    advance(370);
    assert.ok(events.includes(other === 'grass' ? 'lion-grass-contact' : 'lion-bats-leaf'));
    assert.equal(events.filter(t => t === 'lion-returns-pod').length, 1);
    assert.equal(s.seedPod.phase, 'ready');
  }
});
