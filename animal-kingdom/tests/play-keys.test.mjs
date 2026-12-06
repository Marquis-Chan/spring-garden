import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayKeys} from '../src/play-keys.js';
import {createBamboo} from '../src/bamboo-state.js';
import {createOrchard} from '../src/orchard-state.js';
import {createIce} from '../src/ice.js';
import {createRiver} from '../src/river-state.js';
import {createSavanna} from '../src/savanna-state.js';

function setup(mode,make){
 const events=[],model=make(e=>events.push(e));
 const keys=createPlayKeys({[mode]:model});
 function advance(seconds){
  for(let i=0;i<Math.ceil(seconds*60);i++){model.step(1/60,true);keys.tick(mode);}
 }
 return {model,events,keys,advance,press:()=>keys.press(mode)};
}
test('跷跷板允许提前按，坐稳后按才抬高，离场取消候补',()=>{
 const {model,keys,advance,press}=setup('bamboo',createBamboo);
 assert.equal(press(),false);
 model.tap('panda-seesaw');assert.ok(press());advance(5);
 const count=model.seesaw.cycles;assert.equal(count,1);
 assert.ok(press());advance(1);assert.equal(model.seesaw.cycles,count+1);
 keys.leave('bamboo');assert.equal(press(),false);
});
test('点牙刷后提前按空格，刷头沿牙列来回，放回途中不残留刷动',()=>{
 const {model,keys,advance,press}=setup('river',createRiver);
 model.tapToothbrush();assert.ok(press());advance(2.8);
 assert.ok(model.toothbrush.strokes>0);assert.ok(model.toothbrush.u>.7);
 const strokes=model.toothbrush.strokes;press();advance(.20);assert.ok(Math.abs(model.toothbrush.u)<.15);
 advance(.22);assert.ok(model.toothbrush.u<-.7&&model.toothbrush.strokes>strokes);
 press();model.moveToothbrush(.1,0);advance(.5);assert.equal(model.toothbrush.u,.1);
 keys.leave('river');assert.equal(press(),false);
 keys.reset();assert.equal(press(),false,'即使立刻切换昼夜，归位中的牙刷也不会重新接管空格');
 advance(2);assert.equal(model.toothbrush.phase,'rest');
});
test('拿起穗子后空格轮换低扑和站起；收起后可找躲进灌木的猫',()=>{
 const {model,events,advance,press}=setup('orchard',createOrchard);
 model.tapToy();press();advance(3);assert.ok(events.some(e=>e.type==='cat-toy-touch'&&e.move==='pounce'));
 press();advance(3.5);assert.ok(events.some(e=>e.type==='cat-toy-touch'&&e.move==='stand'));
 model.putToyDown();advance(.6);assert.equal(press(),false);
 model.tapCatHide();press();advance(16);assert.ok(events.some(e=>e.type==='cat-call'&&e.reason==='found'));
 assert.equal(press(),false);
});
test('狮子传球只候补一轮，换场丢弃候补；重新开始前空格留给昼夜',()=>{
 const {model,keys,events,press,advance}=setup('savanna',createSavanna);
 model.tapSeedPod();keys.select('lion-seed-pod');for(let i=0;i<5;i++)press();
 advance(22);assert.equal(events.filter(e=>e.type==='seed-pod-send').length,2);
 press();press();keys.reset();advance(10);assert.equal(events.filter(e=>e.type==='seed-pod-send').length,3);
 assert.equal(press(),false);
});
test('捞鱼时连按只约下一条，夜间取消后不再触发',()=>{
 const {model,keys,events,advance,press}=setup('ice',createIce);
 model.tapFish(0);keys.select('ice-fish',0);press();press();advance(27);
 assert.deepEqual(events.filter(e=>e.type==='fish-noticed').map(e=>e.index),[0,1]);
 model.setNight(true);keys.reset();advance(8);assert.equal(press(),false);
});
