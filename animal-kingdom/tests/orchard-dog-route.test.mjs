import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createOrchard, orchardPoints} from '../src/orchard-state.js';
import {makeCorgi, makeCat} from '../src/orchard-actors.js';
import {createOrchardRabbits} from '../src/orchard-rabbits.js';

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
  const trips = [[0], [1], [2], [0,1,2], [2,1,0]].map(picks => ({picks}));
  trips.push({picks: [0,1,2], wait: 9});
  for (const {picks, wait = 0} of trips) {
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
    for (let frame = 0; frame < 60 * wait; frame++) orchard.step(1/60, true);
    if (wait) assert.ok(orchard.dog.x > 7.25, '从右边休息点去够最左边的苹果');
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

test('果园前排跳道、中间跑道和花丛互相让开，雨雪中仍能重复摘同一颗果', () => {
  const gap = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
  const flowers = [...orchardPoints.butterfly, ...orchardPoints.beeFlowers];
  for (const fps of [60,24]) {
    const contacts = [];
    const orchard = createOrchard(e => { if (e.type === 'dog-nudge') contacts.push(e.id); });
    const family = createOrchardRabbits(), {dog,cat} = orchard;
    const pets = [dog,cat,...family.rabbits];
    assert.ok(gap(cat,dog) > 2.5 && gap(...family.rabbits) > 5);
    function advance(seconds) {
      for (let frame = 0; frame < seconds * fps; frame++) {
        const {x,z} = dog;
        orchard.step(1/fps,true);
        family.step(1/fps,true);
        const slide = (dog.x-x)*Math.cos(dog.yaw) - (dog.z-z)*Math.sin(dog.yaw);
        assert.ok(Math.abs(slide) < .001, '转身按鼻尖朝向迈脚');
        for (const rabbit of family.rabbits) assert.ok(gap(rabbit,dog) > 1.75);
        for (const pet of pets) for (const flower of flowers) assert.ok(gap(pet,flower) > .86);
      }
    }
    advance(9);
    for (const weather of ['clear','rain','snow']) {
      orchard.setWeather(weather);
      orchard.tapApple(0);
      family.tapCarrot();
      advance(12);
      assert.equal(orchard.basketCount,1);
      if (weather !== 'clear') {
        assert.ok(orchard.butterfly.sheltered && orchard.bees.every(bee=>!bee.visible));
        assert.ok(gap(cat,orchardPoints.cat) < .04);
      }
      orchard.tapBasket();
      advance(1);
    }
    assert.deepEqual(contacts,[0,0,0]);
    assert.equal(family.carrot.round,3);
    orchard.setNight(true);
    family.setNight(true);
    advance(4);
    assert.ok(pets.every(pet => pet.sleep === 1 && pet.y === orchardPoints.floor));
  }
});

test('猫狗都能走完整条加长的草径，转身不突然跳向另一个方向', () => {
  const o=createOrchard(), cats=[], dogs=[];
  for(let i=0;i<60*36;i++){
    const catYaw=o.cat.yaw,dogYaw=o.dog.yaw;
    o.step(1/60,true);
    assert.ok(Math.abs(o.cat.yaw-catYaw)<.055&&Math.abs(o.dog.yaw-dogYaw)<.055);
    cats.push(o.cat.z);dogs.push(o.dog.x);
  }
  assert.ok(Math.max(...cats)-Math.min(...cats)>1.27);
  assert.ok(Math.max(...dogs)-Math.min(...dogs)>2.43);
});
