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
  for(const name of ['小伙伴同行','自在探索','Play Together','Free Explore','おともだちと一緒','自由に探検'])assert.ok(page.includes(name));
 });
}
test('紧凑布局下小书和小鼓占用不同位置',()=>{
 const css=readFileSync(new URL('../companion/friend.css',import.meta.url),'utf8');
 assert.match(css,/@media\(max-width:480px\)\{#clay-drum\{left:max\(8px/);
 assert.match(addEditions(html,true),/@media\(max-width:480px\)\{#editions\{top:max\(6px,env\(safe-area-inset-top\)\);left:calc/);
});
