import test from 'node:test';
import assert from 'node:assert/strict';
import {createBamboo} from '../src/bamboo-state.js';
import {seesawSpec as board,seesawPoint} from '../src/bamboo-seesaw.js';

function setup(dt=1/60){
  const events=[],game=createBamboo(e=>events.push(e));
  const advance=(seconds,night=false,active=true)=>{
    for(let i=0;i<Math.ceil(seconds/dt);i++)game.step(dt,active,night);
  };
  return {game,events,advance};
}

test('短点先招来小熊猫，坐稳才压板；一直按住不会叠加，松开才轮到幼崽回压',()=>{
  for(const dt of [1/20,1/60,1/120]){
    const {game,events,advance}=setup(dt),s=game.seesaw;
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
    assert.equal(game.bears[2].x,1.52);assert.equal(game.bears[2].z,.53);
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
