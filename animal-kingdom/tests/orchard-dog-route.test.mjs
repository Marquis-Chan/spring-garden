import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createOrchard, orchardPoints} from '../src/orchard-state.js';
import {makeCorgi, makeCat} from '../src/orchard-actors.js';

function place(model, pose) {
  model.root.position.set(pose.x, pose.y, pose.z);
  model.root.rotation.y = pose.yaw;
  model.pose(pose);
  model.root.updateMatrixWorld(true);
}

test('柯基从前景草地推三颗果，转身时尾巴、四爪与猫、树根、篮筐留有空隙', () => {
  const dog = makeCorgi(T), cat = makeCat(T), sample = new T.Vector3();
  const catParts = [];
  cat.root.traverse(part => { if(part.isMesh) catParts.push({part,box:new T.Box3()}); });
  for (const picks of [[0], [1], [2], [0,1,2], [2,1,0]]) {
    const nudges = [];
    let pursued = null;
    const orchard = createOrchard(event => {
      if (event.type === 'dog-chase') pursued=event.id;
      if (event.type !== 'dog-nudge') return;
      place(dog, orchard.dog);
      const nose = dog.root.getObjectByName('Rounded nose').getWorldPosition(sample);
      assert.ok(nose.distanceTo(new T.Vector3(event.x,event.y,event.z)) < .20);
      nudges.push(event.id);
      pursued=null;
    });
    for (let frame = 0; frame < 60 * (picks.length * 6 + 4); frame++) {
      if (frame % 23 === 0 && frame / 23 < picks.length) orchard.tapApple(picks[frame / 23]);
      orchard.step(1 / 60, true);
      if (frame % 5) continue;
      const others = orchard.apples.filter(a=>a.phase==='waiting'&&a.id!==pursued);
      place(dog, orchard.dog);
      place(cat, orchard.cat);
      for (const {part,box} of catParts) box.setFromObject(part,true);
      dog.root.traverse(part => {
        if (!part.isMesh || !part.visible) return;
        const vertices = part.geometry.getAttribute('position');
        for (let i = 0; i < vertices.count; i += 9) {
          sample.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld);
          assert.ok(sample.z > 5.20,'全身留在前景，最末一束树根在 z=5.11');
          for (const apple of others) {
            if (sample.y < .72) assert.ok(sample.distanceTo(apple) > .15,'转头和归位时绕开其它已落地的果子');
          }
          if (Math.hypot(orchard.dog.x-orchard.cat.x,orchard.dog.z-orchard.cat.z)<1.7) {
            const overlap=catParts.find(({part,box})=>part.visible && box.containsPoint(sample));
            assert.ok(!overlap,`第${frame}帧，狗的${part.name}碰到猫的${overlap?.part.name}`);
          }
          if (sample.y < .75) {
            const rim = Math.hypot(sample.x-orchardPoints.basket.x, sample.z-orchardPoints.basket.z);
            assert.ok(rim > .54,'脚和口鼻留在篮沿外');
          }
        }
      });
    }
    assert.deepEqual(nudges.sort(), [...picks].sort());
    assert.equal(orchard.basketCount,picks.length);
  }
});
