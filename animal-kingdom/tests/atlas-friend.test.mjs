import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {guideLayout,guideHit,clearGuide,chooseStop,makeAtlasFriend} from '../companion/friend-atlas.js';
import {places} from '../companion/friend-spots.js';

test('地图向导全身、手边的星星都可点，路牌让开人物，底栏不能误触',()=>{
 for(const [width,playHeight] of [[320,466],[390,630],[670,240],[1366,620],[1920,958],[2560,991]]){
  const playTop=90,box=guideLayout({width,playHeight,playTop}),{x,foot,h}=box;
  for(const [u,v] of [[0,.89],[0,.04],[0,.5],[.39,.6]])assert(guideHit(box,x+u*h,foot-v*h));
  assert(!guideHit(box,x,playHeight+playTop));
  for(let i=24;i<width-23;i+=8)for(let j=playTop+36;j<playHeight+playTop-23;j+=8){
   const p=clearGuide(box,i,j);
   assert(p.x>=24&&p.x<=width-24&&p.y>=playTop+36&&p.y<=playHeight+playTop-24);
   assert(!guideHit(box,p.x,p.y));
  }
 }
});
test('先挑画面中心附近没去过的地方，全都玩过后不连续去同一个地方',()=>{
 const e={width:1200,playHeight:640,playTop:80};
 const stops=['pond','asia','coast'].map((name,i)=>({name,x:600+i*180,y:400}));
 assert.equal(chooseStop(stops,[],e).name,'pond');
 assert.equal(chooseStop(stops,['pond'],e).name,'asia');
 assert.equal(chooseStop(stops,['coast','asia','pond'],e).name,'asia');
 assert.equal(chooseStop(stops.slice(2),['coast'],e).name,'coast');
 assert.equal(chooseStop([],[],e),undefined);
});
test('只借用果园的针织衫模型，连点不延迟，拖动或切站后不补跳',t=>{
 const saved=Object.getOwnPropertyDescriptor(globalThis,'document');
 globalThis.document={hidden:false,querySelector:()=>null};
 t.after(()=>{if(saved)Object.defineProperty(globalThis,'document',saved);else delete globalThis.document;});
 const e={width:1366,playHeight:600,playTop:80,mode:'overview',time:0,night:0,shade:0,weatherRain:0};
 const actor={root:new Group(),pose(){}},room=new Group(),visits=[],notes=[];
 room.add(actor.root);
 const pins=['pond','grove'].map((name,i)=>({name,button:{hidden:false,style:{left:(600+i*200)+'px',top:'320px'},firstElementChild:{style:{}}}}));
 const map=makeAtlasFriend({actor,style:places.orchard[4],pins,env:()=>e,openView:v=>visits.push(v),audio:{wake(){},effect:k=>notes.push(k)}});
 map.tick(.03,false);assert.equal(map.inspect().style,'knit');assert(!room.children.includes(actor.root));
 map.invite();e.time=.45;map.invite();e.time=.92;map.tick(.03,false);
 assert.deepEqual(visits,['pond']);assert.equal(notes.length,1);
 map.invite();assert.equal(map.inspect().destination,'grove');
 e.holding=true;map.tick(.03,false);e.holding=false;e.time=3;map.tick(.03,false);
 assert.equal(map.inspect().destination,null);assert.equal(visits.length,1);
 map.invite();e.mode='orchard';map.tick(.03,false);assert.equal(map.inspect(),null);
 assert.equal(actor.root.parent,room);assert.equal(room.children.length,1);
});
