// Only the website offers switching. Each download remains fully self-contained.
const styles = `
#editions{top:calc(max(17px,env(safe-area-inset-top)) + 60px);padding:6px}
@media(min-width:481px) and (max-width:704px){#editions{top:max(17px,env(safe-area-inset-top));left:calc(max(20px,env(safe-area-inset-left)) + 58px)}}
@media(max-width:480px){#editions{top:max(6px,env(safe-area-inset-top));left:calc(max(8px,env(safe-area-inset-left)) + 56px)}}
#editions:hover{background:#fff8d9}
#editions-dialog{width:min(470px,94vw);max-height:94dvh;overflow:auto;padding:22px;color:#304d42;border:2px solid #fffdf4;border-radius:28px;background:#fff9e9;box-shadow:0 18px 72px #192e3660;font:500 16px/1.4 system-ui,sans-serif;overscroll-behavior:contain}
#editions-dialog::backdrop{background:#152e36a6}
#editions-dialog h2{font-size:1.24rem;margin:4px 44px 18px 4px}
#editions-dialog button{border:0;background:none;position:absolute;right:12px;top:10px;font-size:27px;color:inherit;width:44px;height:44px;touch-action:manipulation}
#editions-dialog a{display:flex;align-items:center;gap:14px;border-radius:20px;padding:14px;margin-top:10px;color:inherit;text-decoration:none;border:2px solid transparent;background:#ffe5bc}
#editions-dialog a+a{background:#deefdb}
#editions-dialog a[aria-current]{border-color:#377358}
#editions-dialog a:not([aria-current]):hover{box-shadow:0 2px 9px #30534136;transform:translateY(-1px)}
#editions-dialog a:focus-visible{outline:3px solid #265d50;outline-offset:2px}
#editions-dialog strong{display:block;font-size:18px;margin-bottom:3px}
#editions-dialog span{font-size:14px;flex:1}
#editions-dialog svg{flex:none;width:58px}
#editions-dialog b{font-size:21px}
@media(max-width:410px),(max-height:410px){#editions-dialog{padding:14px}#editions-dialog a{padding:9px;gap:9px}#editions-dialog svg{width:44px}}
`;
const flower = '<g fill="#fff9e2"><circle cx="43" cy="15" r="4"/><circle cx="47" cy="19" r="4"/><circle cx="40" cy="21" r="4"/><circle cx="44" cy="19" r="2.6" fill="#f2a142"/></g>';
const buddy = '<circle cx="30" cy="31" r="27" fill="#f4b568"/><path fill="#422838" d="M7 41Q4 -1 31 6Q56 6 53 42Q50 52 8 46Z"/><ellipse cx="30" cy="32" rx="19" ry="18" fill="#ffd3a9"/><path fill="#422838" d="M10 26Q11 6 32 9Q50 10 51 27L37 24L32 16L31 25Z"/><g fill="#472731"><ellipse cx="22" cy="32" rx="2.3" ry="3"/><ellipse cx="38" cy="32" rx="2.3" ry="3"/></g><path d="M26 39q4 6 8 0" fill="none" stroke="#894337" stroke-width="2" stroke-linecap="round"/><circle cx="17" cy="38" r="3" fill="#f8987d"/><circle cx="43" cy="38" r="3" fill="#f8987d"/>'+flower;
const rabbit = '<circle cx="30" cy="31" r="27" fill="#97c68e"/><g fill="#fff8e5"><ellipse cx="22" cy="19" rx="7" ry="18" transform="rotate(-14 22 19)"/><ellipse cx="40" cy="19" rx="7" ry="18" transform="rotate(17 40 19)"/></g><path d="M21 22l-3 -13M39 22l5 -13" stroke="#f5b091" stroke-width="5" stroke-linecap="round"/><ellipse cx="30" cy="36" rx="22" ry="17" fill="#fff8e5"/><g fill="#553c32"><circle cx="21" cy="34" r="2.6"/><circle cx="39" cy="34" r="2.6"/></g><path d="M26 37q4 -3 8 0l-4 4Z" fill="#de8077"/><path d="M25 42q3 3 5 -1q2 4 5 1" fill="none" stroke="#644333" stroke-width="1.6" stroke-linecap="round"/>';
const book = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M3 10Q13 7 24 14Q35 7 45 10V38Q34 35 24 42Q14 35 3 38Z" fill="#628766"/><path d="M6 7Q15 6 23 12V37Q15 31 6 33ZM42 7Q33 6 25 12V37Q33 31 42 33Z" fill="#fff6cf" stroke="#638161" stroke-width="1.7"/><circle cx="14" cy="21" r="6" fill="#ed9a50"/><path d="M29 29Q28 16 39 15Q41 26 29 29" fill="#69a168"/></svg>';
function setup(){
 const toggle=document.querySelector('#editions'),dialog=document.querySelector('#editions-dialog');
 const [first,second]=dialog.querySelectorAll('strong');
 const lang=navigator.language.split('-')[0];
 const words={
  zh:['选一种玩法','小伙伴同行','和小女孩一起吹泡泡、跳星星、给动物送礼物。','自在探索','只有你和动物们。从大地图出发，自由逛逛。','返回游戏'],
  en:['Choose how to play','Play Together','Blow bubbles, hop on stars and share gifts with a little friend.','Free Explore','Just you and the animals. Start with the world map.','Back to game'],
  ja:['遊び方を選ぶ','おともだちと一緒','女の子とシャボン玉を吹いたり、星の上で跳ねたりしよう。','自由に探検','地図を開いて、動物たちだけの世界へ。','ゲームに戻る']
 };
 const t=words[lang]||words.en;
 toggle.title=dialog.querySelector('h2').textContent=t[0];
 toggle.setAttribute('aria-label',t[0]);dialog.lang=words[lang]?lang:'en';
 first.textContent=t[1];first.after(t[2]);second.textContent=t[3];second.after(t[4]);
 const close=dialog.querySelector('button');close.setAttribute('aria-label',t[5]);
 toggle.onclick=()=>dialog.showModal();
 close.onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{
  if(e.target===dialog||e.target.closest('[aria-current]')){e.preventDefault();dialog.close();}
 });
 // 菜单打开时隔离空格和方向键，避免背后游戏也开始互动。
 for(const key of ['keydown','keyup'])window.addEventListener(key,e=>{
  if(dialog.open||e.target===toggle&&e.code==='Space')e.stopImmediatePropagation();
 },true);
 dialog.addEventListener('close',()=>toggle.blur());
}
export function addEditions(game,together){
 const card=(on,href,icon)=>`<a href="${href}"${on?' aria-current="page"':''}><svg viewBox="0 0 60 60" aria-hidden="true">${icon}</svg><span><strong></strong></span><b aria-hidden="true">${on?'✓':'→'}</b></a>`;
 const modal=`<dialog id="editions-dialog" aria-labelledby="editions-title"><h2 id="editions-title"></h2><button type="button" autofocus>×</button>${card(together,together?'./':'../',buddy)}${card(!together,together?'./explore/':'./',rabbit)}</dialog>`;
 return game.replace('</style>',()=>styles+'</style>')
 .replace('<div id="habitat">',m=>m+`<button type="button" id="editions" class="shell" aria-haspopup="dialog" aria-controls="editions-dialog">${book}</button>`)
 .replace('<script>window.POND_AUDIO=',()=>modal+'<script>('+setup.toString()+')();</script><script>window.POND_AUDIO=');
}
