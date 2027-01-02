import {memories,storyAlbum,releases,releaseDate} from '../../tools/album.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Raycaster,Vector3} from 'three';
import {makeStarTeam} from '../companion/star-jump-actors.js';

test('黄衣门襟两眼靠右并排、双瓣嘴朝左，起跳和回头都能看清',()=>{
 const {root,pose}=makeStarTeam()[0];
 const duck=root.getObjectByName('小鸭胸饰');
 assert(duck&&!root.getObjectByName('胡萝卜拉链头'));
 assert(duck.getObjectByName('绗缝门襟'));
 assert.equal(duck.parent,root.getObjectByName('鹅黄棉服').parent);
 const eyes=duck.children.filter(o=>o.name==='小鸭眼睛');
 const upper=duck.getObjectByName('上嘴瓣'),lower=duck.getObjectByName('下嘴瓣');
 assert.equal(eyes.length,2);
 assert.equal(duck.getObjectByName('绣线微笑').parent,duck);
 for(const eye of eyes)assert(eye.position.x>0&&eye.position.y>upper.position.y);
 assert(Math.abs(eyes[1].position.y-eyes[0].position.y)<.005);
 assert(upper.position.x<0&&lower.position.x<0&&lower.position.y<upper.position.y);
 // 星星小路用平行投影。沿游戏镜头的视线检查两眼和两瓣嘴没有被手、领口或门襟遮住。
 const view=new Vector3(0,Math.sin(.462),Math.cos(.462)),ray=new Raycaster();
 const visible=node=>node.visible&&(!node.parent||visible(node.parent));
 for(const frame of [{},{crouch:1},{u:.5,big:1},{land:1},{lookBack:1}]){
   pose({u:0,lookBack:0,...frame});
   root.updateMatrixWorld(true);
   const [a,b,bill]=[...eyes,upper,lower].map(part=>{
     const pos=part.getWorldPosition(new Vector3());
     ray.set(pos.clone().addScaledVector(view,2),view.clone().negate());
     const first=ray.intersectObject(root).find(hit=>visible(hit.object));
     assert.equal(first?.object.uuid,part.uuid,part.name);
     return pos.x;
   });
   assert(Math.abs(a-b)>.03&&Math.min(a,b)>bill+.07);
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

test('三语手记保留原版本和点读笔来源，区分公园、商场和牧场后记',()=>{
 const story=id=>memories.find(m=>m.id===id);
 for(const key of ['zh','en','ja']){
   const books=memories.filter(m=>m[key][1].includes('jojo'));
   assert.deepEqual(books.map(m=>m.id),['sloth','tadpoles','ice']);
   for(const m of books)assert(m[key][1].includes(key==='zh'?'宝宝巴士':'BabyBus'));
 }
 assert.match(story('lights').zh[1],/公园/);
 assert.match(story('stars').zh[1],/商场/);
 assert.match(story('farm').zh[1],/2027 年 1 月 1 日/);
 assert.match(story('sky').zh[1],/黑白云/);
 assert.match(story('words').zh[1],/monkey 爱吃 banana/);
 assert.match(story('ball').zh[1],/龟兔赛跑/);
});

test('随记使用北京时间的正式发布日期，同一版共享日期，未写故事的版本也能查到',()=>{
 assert.equal(releaseDate('v0.5.8'),'2026-11-29');
 assert.equal(releaseDate('v0.5.9'),'2026-11-30');
 assert.equal(releaseDate('v0.6.5'),'2026-12-28');
 assert.throws(()=>releaseDate('missing'));
 for(const lang of ['zh-CN','en','ja']){
  const html=storyAlbum(lang);
  const [stories,index]=html.split('<details id="release-dates"');
  for(const {id,version} of memories){
   const summary=stories.split(`id="memory-${id}"`)[1].split('</summary>')[0];
   assert(summary.includes(`datetime="${releaseDate(version)}"`));
  }
  for(const version of Object.keys(releases))assert(index.includes(`/tag/${version}">${version}</a><time datetime="${releaseDate(version)}"`));
  assert(index.includes('/tag/v0.6.1'));
 }
});
