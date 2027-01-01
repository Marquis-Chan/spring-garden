import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addEditions} from '../../tools/editions.mjs';

const html='<style></style><body><div id="habitat"></div><script>window.POND_AUDIO={}</script></body>';
for(const together of [true,false]){
 test('两种玩法可以相互切换，当前玩法留在原处，键盘隔离早于游戏启动 '+together,()=>{
  const page=addEditions(html,together);
  assert.equal((page.match(/aria-current="page"/g)||[]).length,1);
  assert.ok(page.indexOf('function setup')>0&&page.indexOf('function setup')<page.indexOf('window.POND_AUDIO'));
  const start=new URL(together?'./':'explore/','https://example.org/game/');
  const links=[...page.matchAll(/<a href="([^"]+)"([^>]*)>/g)];
  assert.deepEqual(links.map(([,href])=>new URL(href,start).pathname),['/game/','/game/explore/']);
  assert.ok(links[together?0:1][2].includes('aria-current'));
  for(const name of ['轮到我啦！','自在探索','My Turn!','Free Explore','わたしの番！','自由に探検'])assert.ok(page.includes(name));
 });
}
test('紧凑布局下小书和小鼓占用不同位置',()=>{
 const css=readFileSync(new URL('../companion/friend.css',import.meta.url),'utf8');
 assert.match(css,/@media\(max-width:480px\)\{#clay-drum\{left:max\(8px/);
 assert.match(addEditions(html,true),/@media\(max-width:480px\)\{#editions\{top:max\(6px,env\(safe-area-inset-top\)\);left:calc/);
});

test('地图是两个版本的默认入口，带地点的链接仍可直接进入对应场景',()=>{
 const source=file=>readFileSync(new URL(file,import.meta.url),'utf8');
 assert.ok(source('../src/game.js').includes("let mode='overview',rig"));
 assert.ok(source('../src/index.html').includes('id="pond" data-view="overview"'));
 const build=source('../companion/build.mjs');
 assert.ok(!build.includes("let mode='orchard'")&&!build.includes('data-view="orchard"'));
 const guide=source('../../tools/family-guide.mjs');
 assert.ok(guide.includes('#visit-')&&guide.includes('visitHabitat.toString()'));
});
