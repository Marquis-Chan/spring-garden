const toyPoses=[[-.72,.18],[.65,.84],[-.42,.52],[.65,.23],[-.62,.86],[.48,.50]];
// 连续的玩法由当前场景接管空格。提前按一次只留一个动作，等动物就位再执行。
export function createPlayKeys({bamboo,orchard,river,savanna,ice,rainforest,pond}){
 let round=null,pending=null,ignored=null,fishIndex=0,toyBeat=0;
 function reset(){round=pending=ignored=null;toyBeat=0;}
 function select(kind,index){
  pending=ignored=null;
  if(kind==='lion-seed-pod')round='pod';
  else if(kind==='ice-fish'){round='fish';fishIndex=index;}
  else round=null;
  if(kind==='cat-toy')toyBeat=0;
 }
 function current(mode){
  if(mode==='pond'&&pond?.bubble.active)return 'bubble';
  if(mode==='rainforest'&&rainforest?.slideRequested)return 'slide';
  if(mode==='bamboo'&&bamboo.seesawRequested)return 'board';
  if(mode==='orchard'){
   if(orchard.toy.phase==='carry')return 'toy';
   if(['approach','hidden','reveal'].includes(orchard.catHide.phase))return 'hide';
  }
  if(mode==='river'&&(river.toothbrush.phase==='opening'||river.toothbrush.phase==='active'))return 'brush';
  if(mode==='savanna'&&round==='pod')return 'pod';
  if(mode==='ice'&&round==='fish')return 'fish';
  return null;
 }
 function act(kind){
  switch(kind){
   case 'bubble':pond.tapBubble();break;
   case 'slide':rainforest.tapSlide();break;
   case 'board':
    if(bamboo.seesaw.phase==='ride')bamboo.tap('panda-seesaw');
    else if(!['return','settle','dismount'].includes(bamboo.seesaw.phase))return false;
    break;
   case 'hide':
    if(orchard.catHide.phase==='approach')return false;
    if(orchard.catHide.phase==='hidden')orchard.tapCatHide();
    break;
   case 'toy':
    if(orchard.toy.phase==='carry'){
     orchard.guideToy(...toyPoses[toyBeat++%toyPoses.length]);
    }
    break;
   case 'brush':
    if(river.toothbrush.phase==='opening')return false;
    if(river.toothbrush.phase==='active')return river.strokeWithKey();
    break;
   case 'pod':
    if(savanna.seedPod.phase!=='ready')return false;
    savanna.tapSeedPod();break;
   case 'fish': {
    if(ice.bear.sleep>.20)return false;
    const pool=ice.fish;
    for(let offset=1;offset<=pool.length;offset++){
     const next=(fishIndex+offset)%pool.length;
     if(ice.canFish(next)){fishIndex=next;ice.tapFish(next);return true;}
    }
    return false;
   }
  }
  return true;
 }
 function press(mode){
  const kind=current(mode);
  if(!kind||kind===ignored)return false;
  pending=act(kind)?null:kind;
  return true;
 }
 function tick(mode){
  const kind=current(mode);
  if(kind!==ignored)ignored=null;
  if(pending&&(pending!==kind||act(pending)))pending=null;
 }
 function leave(mode){
  const kind=current(mode);
  if(!kind||kind===ignored)return false;
  reset();ignored=kind;
  if(kind==='board')bamboo.leaveSeesaw();
  if(kind==='slide')rainforest.leaveSlide();
  if(kind==='bubble')pond.leaveBubbles();
  if(kind==='hide')orchard.leaveCatHide();
  if(kind==='toy')orchard.putToyDown();
  if(kind==='brush')river.returnToothbrush();
  if(kind==='pod')savanna.leaveSeedPod();
  return true;
 }
 function active(mode){const kind=current(mode);return Boolean(kind&&kind!==ignored);}
 return {select,press,tick,leave,reset,active,cancelPending(){pending=null;}};
}
