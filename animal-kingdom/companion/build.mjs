// 同行版独立打包，沿用主游戏的署名、声音与场景。接口变化时由 modify 报出未匹配的入口。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {patches as kittyPatches} from './friend-kitty.js';
import {slidePatches} from './friend-slide-route.js';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(here);
const read=file=>fs.readFileSync(path.resolve(root,file),'utf8').replaceAll('\r','');
const modify=(file,patches)=>patches.reduce((s,[from,to])=>{
 if(s.split(from).length!==2)throw Error('需要核对接口 '+file+' '+from);
 return s.replace(from,()=>to);
},read(file));

// 各处音效和模型仍由原来的事件驱动，小伙伴只旁听当前近景的事件。
const sources={pond:'Pond',grove:'Grove',woodland:'Woodland',savanna:'Savanna',river:'River',rainforest:'Rainforest',coast:'Coast',ocean:'Ocean',ice:'Ice',gum:'Eucalyptus',bamboo:'Bamboo',ranch:'Ranch'};
const entry=modify('src/game.js',[
 // 进入小路常常是第一次手势。优先让浏览器直接解码实录，避免逐字节调用回调。
 ["Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))","Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))"],
 ["Object.fromEntries(playSounds.map(name=>[name,0]))","Object.fromEntries([...playSounds,...replies].map(name=>[name,0]))"],
 ["effectBuffers[kind]=makePlaySound(context,kind)","effectBuffers[kind]=replies.includes(kind)?makeReply(context,kind):makePlaySound(context,kind)"],
 ...Object.entries(sources).map(([id,name])=>{
  const marker='const '+id+'=create'+name+'(event=>{';
  const place=({woodland:'grove',gum:'eucalyptus'})[id]??id;
  return [marker,marker+"\n  friend?.notice('"+place+"',event);"];
 }),
 ["if(mode==='pond'&&intent?.kind==='water'){","if(mode==='pond'&&intent?.kind==='water'){\n   if(friend.active)friend.reset();"],
 ["if(brushing())return {kind:'hippo-brush'};", "if(brushing()){const grip=friend.active&&nearestTarget(x,y,targets);return grip?.kind==='clay-friend'?grip:{kind:'hippo-brush'};}"],
 ["if(brushing())guideToothbrush(x,y);","if(brushing()&&intent?.kind!=='clay-friend')guideToothbrush(x,y);"],
 ["if(brushing()){\n   if(gesture?.id", "if(brushing()){\n   if(friend.active&&(!gesture||gesture.intent?.kind==='clay-friend'))return;\n   if(gesture?.id"],
 ["playKeys.select(intent.kind);gesture.seesaw=true;", "if(!friend.tripBoard)friend.releaseToBoard();playKeys.select(intent.kind);gesture.seesaw=true;"],

 ["const base=viewFor(mode,width/playHeight);","const base=viewFor(mode,width/playHeight);\n  if(mode!=='overview')return frameForFriends(mode,base,panX,panY,width,playHeight);"],
 ['function setup(renderer){','function setup(renderer){\n let friend,starWalk;'],
 ["const observer=new ResizeObserver(resize);",`friend=createCompanionGame({
  scene,camera,groundHeight,orchard,family,asia,peacock,feedback:joy,cat,sloth,audio,bindButton,point,playKeys,openView,switchDayNight,
  world:{pins,pond,pondYoung,grove,woodland,savanna,river,rainforest,coast,ocean,ice,gum,bamboo,ranch,
    ranchLamp:side=>ranchView.lamp(side),
    bubbleBall:()=>bubbles.ball,
    crabTip:()=>coastView.hintNodes.crab.getObjectByName('接贝壳处').getWorldPosition(new T.Vector3()),
    boardAt:u=>bambooView.pointOnSeesaw(u,new T.Vector3()),gumAt:kind=>gumView.point(kind,new T.Vector3()),
    ranchAt:(kind,index=0)=>ranchView.point(ranchView.targets.find(t=>t.kind==='ranch-'+kind&&t.index===index)).clone()},
  env:()=>({mode,width,height,playTop,playHeight,night,shade,nightGoal,travel:!!travel,time:pond.time,
    quiet:quiet.matches,weather:air.kind,weatherRain:air.rain,mapHover:cursor==='map-friend',
    mapPress:gesture?.intent?.kind==='map-friend'&&!gesture.moving,holding:!!(cloudHand||gesture||pointer!==null)}),
  rest:()=>{sleeper='clay-friend';sleepAt=pond.time;},
  wake:()=>{audio.wake();hintIdleAt=pond.time;},
  effect:kind=>effectHere(mode,kind)
 });
 soloHints['clay-friend']=friend.root;
 starWalk=createStarGame({renderer,audio,bindButton,quiet,
  canOpen:()=>ready&&mode!=='overview'&&!travel&&!friend.active&&!playKeys.active(mode)&&!brushing(),
  canEnter:()=>!gesture&&!cloudHand&&pointer===null,
  prepare:()=>{joy.clear();friend.blur();playKeys.cancelPending();endPointer();hoverPoint=null;updateCursor(null);hintIdleAt=pond.time;}
 });
 const observer=new ResizeObserver(resize);`],
 ["if(sleeper==='ranch'&&restingRanchTarget)","if(sleeper==='clay-friend')newSleeper=friend.pillow();\n  else if(sleeper==='ranch'&&restingRanchTarget)"],
 ["garden.react(event,orchard.time);","friend?.notice('orchard',event);garden.react(event,orchard.time);"],
 ["garden.react(event,family.time);","friend?.notice('orchard',event);garden.react(event,family.time);"],
 ["const asia=createAsia(event=>{","const asia=createAsia(event=>{\n  friend?.notice('asia',event);"],
 ["if(!climate.select(kind))return;","if(!climate.select(kind))return;\n  friend?.weather();"],
 ["const fromMode=mode;","const fromMode=mode;\n  if(next!==mode)friend.reset();"],
 ["if(!button.hidden){\n    button.style.left=x", "if(!button.hidden){\n    ({x,y}=friend.guide.clearPin(x,y));\n    button.style.left=x"],
 ["if(travel||y<playTop)return null;", "if(travel||y<playTop)return null;\n  if(mode==='overview'&&friend.guide.hit(x,y))return {kind:'map-friend'};"],
 ["function playIntent(intent){","function playIntent(intent){\n  if(intent?.kind==='map-friend'){friend.guide.invite();return;}"],
 ["if(gesture?.seesaw)next='toy-held';","if(intent?.kind==='map-friend'&&!gesture?.moving)next='map-friend';\n  else if(gesture?.seesaw)next='toy-held';"],
 ["renderer.render(scene,camera);frames++;","renderer.render(scene,camera);friend.guide.render(renderer);frames++;"],
 ["for(const t of localWeather.targets(name))","friend.targets(add);\n   for(const t of localWeather.targets(name))"],
 ["nodeScreen(eye),.24,.21,15,15,undefined,i===7","nodeScreen(eye),.31,.31,21,21,mode==='asia'?i:undefined,i===7"],
 ["if(!nightGoal&&(!hiding||orchard.catHide.phase==='hidden')", "if(!nightGoal&&(!hiding||friend.active||orchard.catHide.phase==='hidden')"],
 ["outlines.draw(camera,visible,wakeTap?.intent??hover,night,cue);", "const focus=hover?.kind==='peacock-fan'&&mode==='asia'?{kind:hover.kind,index:7}:hover;\n  outlines.draw(camera,visible,wakeTap?.intent??focus,night,cue);"],
 ["cue=sceneCue(mode,idle,available,preferred);","cue=friend.cue(idle,available,hover)??sceneCue(mode,idle,available,preferred);"],
 ["const entry=intent.kind==='owl'","if(friend.tap(intent))return;\n  const entry=intent.kind==='owl'"],
 ["Math.hypot(x-gesture.x,y-gesture.y)>10)orchard.tapToy(rig.azimuth);", "Math.hypot(x-gesture.x,y-gesture.y)>10){if(friend.active)friend.reset();orchard.tapToy(rig.azimuth);}"],
 ["function movePlay(ev){\n  const [x,y]=local(ev);\n  hintIdleAt=pond.time;","function movePlay(ev){\n  const [x,y]=local(ev);\n  if(gesture||!friend.local)hintIdleAt=pond.time;"],
 ["const intent=resolve(x,y);\n   updateCursor(intent);","const intent=resolve(x,y);\n   friend.hover(x,y,intent);\n   updateCursor(intent);"],
 ["}else playIntent(closed.intent);","}else {if(!closed.intent)friend.sweep(closed.x,closed.y,true);playIntent(closed.intent);}"],
 ["()=>{hoverPoint=null;updateCursor(null);});","()=>{friend.clearHover();hoverPoint=null;updateCursor(null);});"],
 ["()=>{playKeys.cancelPending();hoverPoint", "()=>{friend.blur();playKeys.cancelPending();hoverPoint"],
 ["if(document.hidden){playKeys.cancelPending();","if(document.hidden){friend.blur();playKeys.cancelPending();"],
 ["function switchDayNight(){","function switchDayNight(){\n  friend?.reset();"],
 ["if(escape){\n   if(!event.repeat&&playKeys.leave(mode))", "if(friend.down(event,escape))return;\n  if(escape){\n   if(!event.repeat&&playKeys.leave(mode))"],
 ["sky.intensity=mix(1.72,1.03,night)", "sky.intensity=mix(1.72,friend.local?1.44:1.03,night)"],
 ["key.intensity=mix(2.66,.76,night)", "key.intensity=mix(2.66,friend.local?1.12:.76,night)"],
 ["const keyInGame=playKeys.active(mode);","const keyInGame=friend.active||playKeys.active(mode);"],
 ["const lightBox=sun.getBoundingClientRect();","if(!starWalk?.active){\n  const lightBox=sun.getBoundingClientRect();"],
 ["// 高分屏限制额外的超采样","}\n  // 高分屏限制额外的超采样"],
 ["lastFrame=now;","lastFrame=now;\n  if(starWalk.frame(dt,width,playHeight)){frames++;requestAnimationFrame(render);return;}"],
 ["snowTarget=travel?null:snowGuest.tick(","friend.tick(dt);\n  snowTarget=travel?null:snowGuest.tick("],
 ["ready,frames,width,height,playTop,playHeight,time:pond.time,night,shade,cover,cloud:", "starWalk:starWalk.inspect(),friend:friend.inspect(),nightGoal,ready,frames,width,height,playTop,playHeight,time:pond.time,night,shade,cover,cloud:"]
]);

// 玩捂眼游戏时，猫咪只在自己的位置转身，爪子、耳朵、头和身体一起朝向小伙伴。
const states={
 'coast-tidepool.js':[
  ["claws.push({claw,sign});","if(sign<0){const tip=new T.Object3D();tip.name='接贝壳处';tip.position.set(-.155,.155,.15);claw.add(tip);}claws.push({claw,sign});"]
 ],
 'rainforest-slide.js':slidePatches,
 // 低枝整组让出滑道右侧的等候位，鸟、脚下的横枝和支撑一起挪。
 'macaw.js':[
  ['x:38.91,y:1.06,z:2.91','x:39.90,y:1.15,z:2.23'],
  ['39.86,groundAt(39.86,2.33)-.06,2.33','40.85,groundAt(40.85,1.65)-.06,1.65'],
  ['39.56,base[1]+.31,2.47','40.55,base[1]+.31,1.79']
 ],
 'savanna-state.js':[
  ["seedPod: { x: 19.27, y: .38 + seedPodRadius, z: 8.72 }", "seedPod: { x: 20.115, y: .38 + seedPodRadius, z: 11.18 }"]
 ],
 'orchard-state.js':[
  ["const mayWalk=daily&&!target", "const mayWalk=!cat.friendSpot&&daily&&!target"],
  ["if(shelteredWeather&&mayWalk", "if(cat.friendSpot){\n      const delta=angleDelta(cat.yaw,bearing(cat,cat.friendSpot));\n      cat.yaw+=clamp(delta,-dt*2.65,dt*2.65);\n      cat.stride+=Math.min(Math.abs(delta),dt*2.65)*2.1;\n    }\n    if(shelteredWeather&&mayWalk"],
  ["const look = target ?", "const look = cat.friendSpot ? .23*Math.sin(time*4) : target ?"],
  ["const elevation = flyingNearby", "const elevation = cat.friendSpot ? .72 : flyingNearby"],
  ["cat.gait, dt ? clamp(moved", "cat.gait, cat.friendSpot&&Math.abs(angleDelta(cat.yaw,bearing(cat,cat.friendSpot)))>.08 ? .58 : dt ? clamp(moved"]
 ],
 'cat-hide.js':[["dt*1.05*alignment","dt*1.48*alignment"]],
 'asia-state.js':[
  ["if (active && routineTime >= fanClosesAt)", "if (active && !peacock.friendPlay && routineTime >= fanClosesAt)"],
  ["step, setNight, tapBear, tapLeaf,", "get freeToSing(){return !peacockFeed&&!peacockMove;},get fanOpen(){return !!fanTarget;},\n    step, setNight, tapBear, tapLeaf,"]
 ]
};
for(const [file,list] of Object.entries(kittyPatches))(states[file]??=[]).push(...list);
const result=await build({
 stdin:{contents:"import {createStarGame} from '../companion/star-game.js';import {replies,makeReply} from '../companion/friend-tones.js';import {frameForFriends} from '../companion/friend-frame.js';import {createCompanionGame} from '../companion/friend-game.js';\n"+entry,resolveDir:path.join(root,'src'),sourcefile:'companion-kingdom.js'},
 bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true,write:false,legalComments:'inline',
 plugins:[{name:'companion',setup(b){
   b.onLoad({filter:/[\\/](orchard-state|orchard-actors|asia-state|savanna-state|cat-hide|coast-tidepool|rainforest-slide|macaw)\.js$/},args=>({contents:modify(args.path,states[path.basename(args.path)]),loader:'js'}));
 }}]
});
const sounds=read('tools/build.mjs').match(/const recordingNames=\[([^\]]+)\]/)[1].match(/'[a-z-]+'/g).map(s=>s.slice(1,-1));
const wav=file=>fs.readFileSync(path.join(root,'assets',file)).toString('base64');
const audio=Object.fromEntries(sounds.map(name=>[name,wav(name+'.wav')]));
// 两个版本共用主游戏的大地图初始状态，地点深链由页面在游戏就绪后处理。
if(!entry.includes("let mode='overview',rig"))throw Error('请检查初始镜头');
const html=modify('src/index.html',[
 ['<title>点点动物王国</title>','<title>点点动物王国 · 轮到我啦！</title>'],
 ['aria-label="点点动物王国"','aria-label="点点动物王国 · 轮到我啦！"'],
 ['/* CSS */',read('src/pond.css')+'\n'+read('companion/friend.css')+'\n'+read('companion/star.css')],
 ['/* AUDIO */',"window.POND_AUDIO="+JSON.stringify(audio)+";window.POND_RAIN='"+wav('rain-depo.mp3')+"';"],
 ['/* GAME */',result.outputFiles[0].text.replace(/<\/script/ig,'<\\/script')]
]);
if(/(?:src|href)="https?:\/\//.test(html)||sounds.length<37)throw Error('需要核对离线资源');
if(!html.includes('id="pond" data-view="overview"'))throw Error('请检查初始场景');
fs.writeFileSync(path.join(root,'轮到我啦！.html'),html);
console.log('轮到我啦！已打包',sounds.length,'种录音',Buffer.byteLength(html),'bytes');
