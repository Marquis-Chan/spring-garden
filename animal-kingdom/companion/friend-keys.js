// 按住空格让小花开满。松手只提交一次，系统的按键连发不会替孩子继续玩。
export function friendKeys({env,guide,isLocal,playing,wake,start,next,leave,switchDayNight,openView,playKeys,invited,repeatMusic}){
 const clock=document.createElement('div');
 clock.id='petal-clock';clock.hidden=true;clock.setAttribute('aria-hidden','true');
 clock.innerHTML='<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#426045" opacity=".31"/>'+
  Array.from({length:8},(_,i)=>'<ellipse cx="24" cy="11" rx="4.8" ry="7.6" fill="#fffdf1" transform="rotate('+i*45+' 24 24)"/>').join('')+
  '<circle cx="24" cy="24" r="7.8" fill="#ffcc56"/></svg>';
 document.getElementById('habitat').append(clock);
 const petals=[...clock.querySelectorAll('ellipse')],duration=780;
 let hold=null,arrive=null;
 function cancel(){
  if(hold)clearTimeout(hold.timeout);
  hold=null;clock.hidden=true;arrive=null;
 }
 // 长按途中改用鼠标、打开玩法选择或触屏拖图，不能让旧计时器替孩子进站。
 window.addEventListener('pointerdown',()=>{
  if(hold?.mode==='overview')cancel();
 },true);
 function confirm(){
  const e=env();
  if(!hold||hold.done)return;
  hold.done=true;clock.hidden=true;
  if(hold.mode!==e.mode||e.travel||e.holding||document.hidden||playing()!==hold.game)return;
  if(e.mode==='overview'){guide.invite();return;}
  if(hold.game)leave();
  else{
   if(e.nightGoal)switchDayNight();
   if(hold?.invite)repeatMusic();else start();
  }
 }
 function down(event,escape){
  const e=env();
  if(escape){
   guide.stop();
   cancel();
   if(!playing())return false;
   event.preventDefault();leave();return true;
  }
  if(e.travel&&playing()){event.preventDefault();return true;}
  if(e.travel&&arrive){event.preventDefault();return true;}
  if(e.travel||e.mode!=='overview'&&(!isLocal()||(!playing()&&playKeys.active(e.mode))))return false;
  event.preventDefault();
  if(event.repeat||hold||e.holding)return true;
  if(e.mode==='overview')guide.stop();
  wake();
  hold={mode:e.mode,game:playing(),invite:invited(),at:performance.now(),timeout:setTimeout(confirm,duration)};
  return true;
 }
 window.addEventListener('keyup',event=>{
  if(!hold||event.code!=='Space'&&event.key!==' ')return;
  event.preventDefault();
  const e=env(),input=hold;
  if(!input.done&&performance.now()-input.at>=duration)confirm();
  cancel();
  if(input.done||input.mode!==e.mode||e.travel||e.holding||document.hidden||playing()!==input.game)return;
  if(input.game)next();else switchDayNight();
 });
 // 顺着底部图标走，保留从果园向右找孔雀的路径。总图和原小游戏不拦截。
 window.addEventListener('keydown',event=>{
  const e=env();
  if(!isLocal()||e.travel||e.holding||event.defaultPrevented||event.isComposing||event.repeat||
    event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||event.target?.closest?.('input,select,textarea,[contenteditable],#weather-choices,#weather-shelf')||
    !['ArrowLeft','ArrowRight'].includes(event.key)||(!playing()&&playKeys.active(e.mode)))return;
  const names=[...document.querySelectorAll('#places [id^="enter-"]')].map(b=>b.id.slice(6));
  const step=event.key==='ArrowLeft'?-1:1;
  const to=names[(names.indexOf(e.mode)+step+names.length)%names.length];
  if(to===e.mode)return;
  event.preventDefault();cancel();wake();
  const resume=playing();
  openView(to);
  if(resume&&env().mode===to)arrive=to;
 });
 function tick(screen){
  const e=env();
  if(arrive&&!e.travel){
   if(e.mode===arrive&&!e.nightGoal)start();
   arrive=null;
  }
  if(!hold||hold.done||e.travel)return;
  const p=(performance.now()-hold.at)/duration;
  if(p<.15)return;
  clock.hidden=false;
  clock.style.left=Math.max(26,Math.min(e.width-26,screen.x))+'px';
  clock.style.top=Math.max(28,screen.y-30)+'px';
  petals.forEach((el,i)=>el.setAttribute('opacity',p*8>=i+.5?1:.2));
 }
 return {down,cancel,tick,get holding(){return !!hold&&!hold.done;}};
}
