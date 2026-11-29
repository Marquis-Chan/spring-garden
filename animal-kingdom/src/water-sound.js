import {ease} from './state.js';
import {savannaWaterArc} from './savanna-state.js';

export const waterSampleRate = 22050;

export function fillWaterSpray(samples) {
  let seed = 0x5a83b12d;
  let firstPole = 0, secondPole = 0, rumble = 0;
  let flow = 1, nextFlow = 1;
  for (let i = 0; i < samples.length; i++) {
    const t = i / waterSampleRate;
    // 湍流用不重复的气流噪声。两级低通压住嘶声，再去掉扬声器容易发闷的低频。
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = seed / 0x80000000 - 1;
    firstPole += .18 * (grain - firstPole);
    secondPole += .18 * (firstPole - secondPole);
    rumble += .029 * (secondPole - rumble);
    if (i % 463 === 0) nextFlow = .85 + .15 * grain;
    flow += .004 * (nextFlow - flow);

    // 前段是鼻尖出水，第一批水珠碰到花时轻轻加重，随后只留下落水尾音。
    const jet = ease(t / .085) * (1 - ease((t - .46) / .27));
    const landing = t - savannaWaterArc.flight;
    const splash = ease(landing / .09) * (1 - ease((landing - .19) / .37));
    samples[i] = (secondPole - rumble) * flow * (.35 * jet + .18 * splash);
  }
}
