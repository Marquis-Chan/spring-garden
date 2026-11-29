import test from 'node:test';
import assert from 'node:assert/strict';
import {fillWaterSpray,waterSampleRate} from '../src/water-sound.js';

test('喷水有听得见的水流底声，能量不集中在尖锐的固定音高上', () => {
  const samples = new Float32Array(waterSampleRate);
  fillWaterSpray(samples);
  // 比较水柱持续阶段多个时窗的平均功率谱，小水滴瞬时起伏不算持续啸叫。
  const size = 1024, power = [];
  for (let bin = 0; bin <= size / 2; bin++) {
    let energy = 0;
    for (let start = 4096; start + size < 14000; start += size) {
      let re = 0, im = 0;
      for (let i = 0; i < size; i++) {
        const windowed = samples[start + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / size));
        const angle = 2 * Math.PI * bin * i / size;
        re += windowed * Math.cos(angle);
        im += windowed * Math.sin(angle);
      }
      energy += re * re + im * im;
    }
    power.push(energy);
  }
  const sum = xs => xs.reduce((a, b) => a + b, 0);
  const total = sum(power);
  assert.ok(Math.max(...power) / total < .075, '水流中有明显的单音');
  assert.ok(sum(power.slice(Math.ceil(3000 * size / waterSampleRate))) / total < .015, '水声高频过强');
  const rms = Math.sqrt(sum(samples.map(v => v * v)) / samples.length);
  assert.ok(rms > .015 && rms < .050, '水流应轻于象鸣，并仍能听见');
  assert.ok(Math.abs(samples[0]) < .0001 && Math.abs(samples.at(-1)) < .0001, '音头音尾应平滑');
});
