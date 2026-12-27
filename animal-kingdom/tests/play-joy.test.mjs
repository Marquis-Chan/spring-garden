import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayKeys} from '../src/play-keys.js';
import {playJoyCue} from '../src/play-joy.js';
import {createRiver} from '../src/river-state.js';
import {createOrchard} from '../src/orchard-state.js';
import {createOrchardRabbits} from '../src/orchard-rabbits.js';
import {createBamboo} from '../src/bamboo-state.js';
import {createSavanna} from '../src/savanna-state.js';
import {createRainforest} from '../src/rainforest-state.js';
import {createAsia} from '../src/asia-state.js';
import {createIce} from '../src/ice.js';
import {createRanch} from '../src/ranch-state.js';
import {createWoodland} from '../src/woodland-state.js';

function play(place,build){
 const cheers=[];
 const game=build(event=>{
  const cue=playJoyCue(event);
  if(cue)cheers.push([cue,event]);
 });
 const keys=createPlayKeys({[place]:game});
 function advance(seconds){
  for(let i=0;i<Math.ceil(seconds*60);i++){
   game.step(1/60,true);
   keys.tick(place);
  }
 }
 return {game,advance,cheers,press:()=>keys.press(place)};
}

test('河马的牙膏泡泡不计次数，空格第五趟到头才出现一圈爱心',()=>{
 const {game,advance,press,cheers}=play('river',createRiver);
 game.tapToothbrush();advance(1.6);
 for(let i=1;i<=5;i++){
  press();advance(.33);
  assert.equal(game.toothbrush.sweeps,i-1);
  assert.equal(cheers.length,0);
  advance(.12);
 }
 assert.ok(game.toothbrush.strokes>10);
 assert.deepEqual(cheers.map(([cue,e])=>[cue,e.sweeps]),[['hearts',5]]);
 press();advance(.18);game.returnToothbrush();advance(2);
 game.tapToothbrush();advance(2);
 assert.equal(game.toothbrush.sweeps,0);
 press();press();press();advance(1.5);
 assert.equal(game.toothbrush.sweeps,2,'连按只预留下一趟');
 assert.equal(cheers.length,1);
});

test('鼠标在牙面外、轻抖及同向拖动不能刷出五次，来回刷每五趟亮一次',()=>{
 const {game,advance,cheers}=play('river',createRiver);
 game.tapToothbrush();advance(1.6);
 for(let i=0;i<60;i++)game.moveToothbrush(i%2?2:-2,2);
 for(let i=0;i<60;i++)game.moveToothbrush(i%2?.04:-.04);
 assert.equal(game.toothbrush.sweeps,0);
 for(let i=0;i<10;i++){
  const from=game.toothbrush.u,to=i%2?-.84:.84;
  for(let j=1;j<=70;j++)game.moveToothbrush(from+(to-from)*j/70);
  assert.equal(game.toothbrush.sweeps,i+1);
 }
 assert.deepEqual(cheers.map(([cue,e])=>[cue,e.sweeps]),[['hearts',5],['hearts',10]]);
});

test('逗猫草换三个位置并真正碰掌后飘音符，停在原地或扑空不重复奖励',()=>{
 const {game,advance,press,cheers}=play('orchard',createOrchard);
 game.tapToy();press();advance(5);
 assert.equal(game.toy.plays,1);
 press();advance(3);
 assert.equal(game.toy.plays,2);
 assert.equal(cheers.length,0);
 press();advance(6);
 assert.equal(game.toy.plays,3);
 assert.deepEqual(cheers.map(([cue,e])=>[cue,e.plays]),[['notes',3]]);
 game.putToyDown();advance(1);
 game.tapToy();game.guideToy(-.76,.5);
 for(let i=0;i<120&&game.cat.toyReach<.3;i++)advance(1/60);
 game.guideToy(.86,.96);advance(.46);
 assert.equal(game.toy.plays,0);
 game.putToyDown();advance(1);
 game.tapCatHide();press();advance(16);
 assert.equal(cheers.length,2);
 assert.equal(cheers[1][1].reason,'found');
});

test('真实回传、上升、落地和吃到鱼才庆祝，错过小鱼不触发',()=>{
 const lion=play('savanna',createSavanna);
 for(let i=0;i<3;i++){lion.game.tapSeedPod();lion.advance(9);}
 assert.equal(lion.cheers.length,1);
 assert.equal(lion.cheers[0][0],'stars');
 assert.equal(lion.cheers[0][1].type,'lion-returns-pod');
 const board=play('bamboo',createBamboo);
 board.game.tap('panda-seesaw');board.advance(5);
 for(let i=0;i<2;i++){board.press();board.advance(1);}
 assert.deepEqual(board.cheers.map(([cue,e])=>[cue,e.cycle]),[['heart',3]]);
 const slide=play('rainforest',createRainforest);
 slide.game.tapSlide();slide.advance(14);
 assert.deepEqual(slide.cheers.map(([cue,e])=>[cue,e.reason]),[['stars','slide-land']]);
 const ice=play('ice',createIce);
 for(let i=0;i<2;i++){ice.game.tapFish(i);ice.advance(14);}
 assert.deepEqual(ice.cheers.map(([cue,e])=>[cue,e.caught]),[['heart',true]]);
});

test('共享食物时只跟吃到的那只；青蛙的三连呱、闲逛、落果和拍空保持安静',()=>{
 const orchard=play('rabbits',createOrchardRabbits);
 for(let i=0;i<2;i++){orchard.game.tapCarrot();orchard.advance(10);}
 assert.deepEqual(orchard.cheers.map(([,e])=>e.index),[0,1]);
 const asia=play('asia',createAsia);
 asia.game.tapSharedFruit();asia.advance(10);
 assert.deepEqual(asia.cheers.map(([,e])=>e.type),['shared-fruit-mouth']);
 const forest=play('rainforest',createRainforest);
 forest.game.tapBerry();forest.advance(9);
 assert.equal(forest.cheers.length,1);
 assert.ok(['sloth','toucan'].includes(forest.cheers[0][1].animal));
 const farm=play('ranch',createRanch);
 farm.game.tap('grain');farm.advance(11);
 farm.game.tap('cow',1);farm.advance(15);
 assert.deepEqual(farm.cheers.map(([,e])=>[e.kind,e.index]),[['hen',0],['cow',1]]);
 for(const type of ['frog-call','bubble-pop','frog-hop','shared-fruit-drop','cat-call','hippo-brush-stroke']){
  assert.equal(playJoyCue({type}),null);
 }
 assert.equal(playJoyCue({type:'berry-pick',routine:true}),null);
});

test('送苹果、分竹子、啄谷物和递香蕉等到完成才回应，静静藏松果或自己散步不触发',()=>{
 const scenes=[
  ['orchard',createOrchard,g=>g.tapApple(0),'dog-sniff'],
  ['bamboo',createBamboo,g=>g.tap('panda-bamboo'),'panda-taste'],
  ['asia',createAsia,g=>g.tapPeacockSeeds(),'peacock-fed'],
  ['rainforest',createRainforest,g=>g.tapDropBanana(),'ground-monkey-fed']
 ];
 for(const [place,make,tap,complete] of scenes){
  const s=play(place,make);
  tap(s.game);s.advance(.35);assert.equal(s.cheers.length,0,place);
  s.advance(30);
  assert.deepEqual(s.cheers.map(([,e])=>e.type),[complete],place);
 }
 const wood=play('grove',createWoodland);
 wood.game.setWeather('snow');wood.advance(12);
 assert.equal(wood.cheers.length,0);
 assert.ok(wood.game.cacheStory('eat'));
 wood.advance(11);
 assert.deepEqual(wood.cheers.map(([,e])=>e.type),['squirrel-taste']);
});
