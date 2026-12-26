import test from 'node:test';
import assert from 'node:assert/strict';
import {createBamboo} from '../src/bamboo-state.js';
import {seesawSpec as board,seesawPoint} from '../src/bamboo-seesaw.js';
import {createPlayKeys} from '../src/play-keys.js';

function setup(dt=1/60){
  const events=[],game=createBamboo(e=>events.push(e));
  const advance=(seconds,night=false,active=true)=>{
    for(let i=0;i<Math.ceil(seconds/dt);i++)game.step(dt,active,night);
  };
  return {game,events,advance};
}

test('板端起落才交替出声，按住、连按以及下板时不重复触发',()=>{
 const {game,events,advance}=setup();
 const sounds=()=>events.filter(e=>['seesaw-rise','seesaw-fall'].includes(e.type)).map(e=>e.type);
 game.pressSeesaw();advance(4);
 assert.deepEqual(sounds(),['seesaw-rise']);
 for(let i=0;i<15;i++)game.pressSeesaw();
 advance(1);assert.equal(sounds().length,1);
 game.releaseSeesaw();advance(1.5);
 assert.deepEqual(sounds(),['seesaw-rise','seesaw-fall']);
 game.tap('panda-left');advance(2.6);
 assert.equal(game.seesaw.partner,'ride');assert.equal(sounds().length,2);
 advance(5.4);
 const paired=sounds().slice(2);assert.ok(paired.length>=3);
 for(let i=1;i<paired.length;i++)assert.notEqual(paired[i-1],paired[i]);
 advance(9,true);assert.deepEqual(sounds().slice(2),paired);
});

test('右崽坐稳后点左崽，两只轮流升起；连点不会重复邀请，空格交回昼夜',()=>{
 for(const dt of [1/20,1/60]){
  const {game,events,advance}=setup(dt),s=game.seesaw;
  game.tap('panda-seesaw');advance(3);assert.equal(s.phase,'ride');
  const keys=createPlayKeys({bamboo:game});
  assert.equal(keys.active('bamboo'),true);
  game.tap('panda-left');game.tap('panda-left');
  assert.equal(keys.press('bamboo'),false);advance(3.4);
  assert.equal(s.partner,'ride');assert.equal(s.phase,'ride');
  assert.equal(events.filter(e=>e.type==='seesaw-join').length,1);
  assert.deepEqual(events.filter(e=>e.type==='seesaw-seated').map(e=>e.animal),['panda-right','panda-left']);
  assert.equal(game.bears[1].boardSupport,1);
  const cycles=s.cycles;advance(7);assert.ok(s.cycles>=cycles+2);
  game.pressSeesaw();assert.equal(s.held,false);assert.equal(s.press,0);
  game.tap('panda-slope');advance(9);assert.equal(game.play.phase,'relay');
 }
});

test('双崽同乘时按板或点幼崽都不影响摇摆，结束后可重新邀请右崽',()=>{
 const handsOff=setup(),tapped=setup();
 for(const {game,advance} of [handsOff,tapped]){
  game.pressSeesaw();advance(3);game.tap('panda-left');advance(3.5);
  assert.equal(game.seesaw.partner,'ride');assert.equal(game.seesaw.held,false);
 }
 for(let i=0;i<20*60;i++){
  if(tapped.game.seesaw.paired&&i%13===0){
   tapped.game.pressSeesaw();tapped.game.releaseSeesaw();tapped.game.tap('panda-right');tapped.game.tap('panda-left');
  }
  for(const {game} of [tapped,handsOff])game.step(1/60);
  assert.equal(tapped.game.seesaw.angle,handsOff.game.seesaw.angle);
  assert.equal(tapped.game.seesaw.partner,handsOff.game.seesaw.partner);
 }
 assert.equal(tapped.game.seesaw.phase,'rest');assert.equal(tapped.game.seesaw.paired,false);
 tapped.game.tap('panda-seesaw');assert.equal(tapped.game.seesawRequested,true);
});

test('同伴在靠近、起跳、坐稳时离场或入夜，各自落地回家后才睡',()=>{
 for(const night of [false,true])for(const elapsed of [.2,1.8,3.5]){
  const {game,events,advance}=setup(),dt=1/60;
  const homes=game.bears.map(b=>[b.x,b.z]);
  game.tap('panda-seesaw');advance(3);game.tap('panda-left');advance(elapsed);
  if(night)game.setNight(true);else game.leaveSeesaw();
  for(let i=0;i<720;i++){
   const prev=game.bears.map(b=>[b.x,b.z,b.boardLift]);
   game.step(dt,false,night);
   for(const b of game.bears.slice(1)){
    const [x,z,lift]=prev[b.index];
    assert.ok(Math.hypot(x-b.x,z-b.z)<.075&&Math.abs(lift-b.boardLift)<.07);
    if(b.boardSupport>.01||b.z>1)assert.equal(b.sleep,0);
   }
  }
  assert.equal(game.play.phase,'idle');assert.equal(game.seesaw.partner,'rest');
  assert.deepEqual(game.bears.map(b=>[b.x,b.z]),homes);
  assert.ok(game.bears.every(b=>b.sleep===Number(night)));
  assert.equal(events.filter(e=>e.type==='seesaw-home').length,1);
 }
});

test('短点先招来小熊猫，坐稳才压板；一直按住不会叠加，松开才轮到幼崽回压',()=>{
  for(const dt of [1/20,1/60,1/120]){
    const {game,events,advance}=setup(dt),s=game.seesaw;
    const home=[game.bears[2].x,game.bears[2].z];
    game.pressSeesaw();game.releaseSeesaw();
    assert.equal(s.phase,'approach');advance(.14);
    assert.ok(s.angle>.015);assert.ok(game.bears[2].walk>0);
    advance(2.9);
    assert.equal(s.phase,'ride');
    assert.deepEqual(events.map(e=>e.type),['seesaw-invite','seesaw-seated','seesaw-rise']);
    advance(1.4);
    assert.ok(s.angle<-.16);
    const startY=s.seat.y;
    game.pressSeesaw();advance(1.2);
    assert.ok(s.angle>.18);
    for(let i=0;i<6;i++){game.pressSeesaw();advance(.14);}
    assert.equal(s.cycles,2);
    advance(14);
    assert.equal(s.phase,'ride');assert.ok(s.seat.y>startY+.36);
    assert.ok(seesawPoint(board.playerX,s.angle).y<seesawPoint(board.playerX,board.lowAngle).y-.36);
    game.releaseSeesaw();advance(1.8);assert.ok(s.angle<-.18);
    game.tap('panda-right');advance(.85);assert.equal(s.cycles,3);
    assert.ok(events.some(e=>e.type==='seesaw-cheer'));assert.ok(game.bears[0].greet>.15);
    advance(20);assert.equal(s.phase,'rest');assert.equal(game.play.phase,'idle');
    assert.deepEqual([game.bears[2].x,game.bears[2].z],home);
  }
});

test('日落发生在靠近、起跳、坐板、升起和下板时，都能沿路径回家；夜点不会补玩',()=>{
  for(const when of [.15,1.49,1.90,2.43,2.83,15.36,15.56,16.42]){
    const {game,events,advance}=setup(),cub=game.bears[2];
    game.tap('panda-seesaw');advance(when);
    game.setNight(true);
    const rises=events.filter(e=>e.type==='seesaw-rise').length;
    let old={x:cub.x,z:cub.z,lift:cub.boardLift,angle:game.seesaw.angle};
    for(let i=0;i<620;i++){
      game.step(1/60,false,true);
      assert.ok(Math.hypot(cub.x-old.x,cub.z-old.z)<.075,'夜间收板不可瞬移');
      assert.ok(Math.abs(cub.boardLift-old.lift)<.07);
      assert.ok(Math.abs(game.seesaw.angle-old.angle)<.05);
      old={x:cub.x,z:cub.z,lift:cub.boardLift,angle:game.seesaw.angle};
    }
    assert.equal(game.seesaw.phase,'rest');assert.ok(game.bears.every(b=>b.sleep===1));
    assert.equal(events.filter(e=>e.type==='seesaw-rise').length,rises);
    game.pressSeesaw();game.releaseSeesaw();
    assert.deepEqual(events.at(-1),{type:'panda-sleep',animal:'panda-right'});
    advance(5,false);assert.equal(game.play.phase,'idle');
    assert.equal(events.filter(e=>e.type==='seesaw-invite').length,1);
  }
});

test('旧活动归位后才上板，想改玩竹叶或翻滚时先下板，退出竹林可取消预约',()=>{
  const {game,events,advance}=setup();
  game.tap('panda-bamboo');game.pressSeesaw();game.releaseSeesaw();
  advance(3);assert.equal(game.seesaw.phase,'rest');
  advance(5.8);assert.equal(game.seesaw.phase,'ride');
  game.tap('panda-slope');advance(.3);assert.equal(game.play.phase,'seesaw');
  advance(4.7);assert.equal(game.play.phase,'relay');
  const types=events.map(e=>e.type);
  assert.ok(types.indexOf('seesaw-home')<types.indexOf('panda-roll-start'));
  game.tap('panda-seesaw');game.leaveSeesaw();advance(10);
  assert.equal(game.seesaw.phase,'rest');
  game.tap('panda-seesaw');advance(1.8);game.leaveSeesaw();advance(7,false,false);
  assert.equal(game.seesaw.phase,'rest');assert.equal(game.play.phase,'idle');
});

test('翻滚中点跷跷板，马上按下的是掌垫，其他幼崽完成动作后才来',()=>{
  const {game,advance}=setup();game.tap('panda-left');advance(.75);
  game.pressSeesaw();
  assert.equal(game.seesaw.press,1);assert.equal(game.play.signal,0);
  game.releaseSeesaw();advance(.18);
  assert.equal(game.play.phase,'relay');assert.ok(game.seesaw.angle>.005);
  game.leaveSeesaw();advance(12);
  assert.equal(game.seesaw.phase,'rest');assert.equal(game.seesaw.press,0);
  assert.equal(game.seesaw.angle,0);
});
