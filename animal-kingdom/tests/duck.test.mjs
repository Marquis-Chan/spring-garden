import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Vector3} from 'three';
import {makeStarChild} from '../companion/star-jump-actors.js';
import {memories,storyAlbum} from '../../tools/album.mjs';

test('胸前的小鸭随衣襟起落，眼睛在嘴上方，笑弧和两瓣嘴共用支点',()=>{
 const {root,pose}=makeStarChild();
 const duck=root.getObjectByName('小鸭胸饰');
 assert(duck&&!root.getObjectByName('胡萝卜拉链头'));
 const eyes=duck.children.filter(o=>o.name==='小鸭眼睛');
 const upper=duck.getObjectByName('上嘴瓣'),lower=duck.getObjectByName('下嘴瓣');
 assert.equal(eyes.length,2);
 const smile=duck.getObjectByName('绣线微笑');
 const origin=new Vector3();
 for(const frame of [{},{crouch:1},{u:.5,big:1},{land:1},{lookBack:1}]){
   pose(frame);root.updateMatrixWorld(true);
   assert.equal(duck.parent.getObjectByName('鹅黄棉服').parent,duck.parent);
   for(const f of [...eyes,upper,lower,smile])assert.equal(f.parent,duck);
   assert(upper.getWorldPosition(origin).y>lower.getWorldPosition(new Vector3()).y);
   for(const eye of eyes)assert(eye.getWorldPosition(new Vector3()).y>origin.y);
 }
});

test('地图中的成长手记保留三种语言、唯一锚点和各期版本',()=>{
 assert.equal(new Set(memories.map(m=>m.id)).size,memories.length);
 for(const lang of ['zh-CN','en','ja']){
   const html=storyAlbum(lang);
   for(const m of memories){
     assert.match(m.version,/^v\d+\.\d+\.\d+$/);
     assert.match(m.id,/^[a-z-]+$/);
     assert(m[lang.split('-')[0]].every(x=>x.trim().length));
     assert(html.includes('id="memory-'+m.id+'"'));
   }
 }
 assert(memories.some(m=>m.version==='v0.7.3'&&m.id==='duck'));
 assert(memories.some(m=>m.version==='v0.6.3'&&m.id==='wash'));
});
