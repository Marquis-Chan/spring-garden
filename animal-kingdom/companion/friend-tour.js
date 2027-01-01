import {createFlight} from './friend-flight.js';
import {makeRides} from './friend-rides.js';

const P=(x,y,z)=>({x,y,z});
const above=(a,h=.25)=>P(a.x,a.y+h,a.z);
const invite={
 pond:'frog-bubble',grove:'squirrel',savanna:'lion-seed-pod',river:'hippo-brush',
 rainforest:'monkey-slide',coast:'penguin',ocean:'ocean-animal',ice:'ice-fish',
 eucalyptus:'gum-bough',bamboo:'panda-seesaw',ranch:'ranch-grain'
};
const echo={
 'squirrel-land':'ears','peck-hit':'clap','litter-flip':'paws','fox-call':'ears',
 'leaf-bite':'give','water-hit':'cheer','lion-returns-pod':'clap','zebra-call':'ears',
 'hippo-brush-stroke':'brush','croc-splash':'paws','hippo-call':'paws',
 'sloth-bough-touch':'sway','monkey-land':'cheer','berry-drop':'clap','toucan-call':'flap',
 'penguin-call':'waddle','water-entry':'cheer','crab-signal':'paws',
 'ocean-dolphin':'dive','ocean-whale':'dive','ocean-star':'give','ocean-clown':'paws',
 'fish-scooped':'clap','fish-escaped':'paws','polar-bear-call':'hug',
 'koala-rock':'sway','koala-call':'hug','silvereye-flight':'flap','wallaby-graze':'ears',
 'seesaw-rise':'rock','panda-call':'hug','ranch-wing-wave':'flap','ranch-grain-eaten':'clap',
 'ranch-follow-hop':'cheer','ranch-hay-eaten':'give','bubble-pop':'bubble','bubble-celebrate':'cheer','land':'cheer'
};

// 每个场景由原游戏的动作事件通知。不会用一个固定倒计时猜测动物是否已经到位。
export function makeTour({world,scene,camera,env,perform,change,effect,playKeys,active,current,success,abort,celebrate}){
 const {pond,pondYoung,grove,woodland,savanna,river,rainforest,coast,ocean,ice,gum,bamboo,ranch}=world;
 const fx=createFlight(scene,camera,world.bubbleBall);
 const rides=makeRides({world,env,effect,change,current,success,perform,celebrate,onSlideEnd:done,onInterrupt:abort,
  onBambooGift:()=>catchGift('bamboo',()=>world.boardAt(1),1.25,1.17)});
 let branch=false,snowPlay=false;
 let from='',at=0,turn=0,beat=0,cheerUntil=-1,echoAt=-10,delivered=0,pick=0,who=0,readyAt=0;
 let stepCount=0,result='',sending='',waiting=false,accepted=false;
 const time=()=>env().time;
 const age=()=>time()-at;
 const stage=()=>current();
 function enter(name){
  at=time();change(name);accepted=false;
 }
 function act(name,happy=false){perform(name);if(happy)cheerUntil=time()+1.27;}
 function done(){
  success();turn++;delivered++;enter('turn');readyAt=at+.24;
 }
 function toss(kind,a,b,duration,options){
  fx.fly(kind,a,b,time(),duration,options);
 }
 function catchGift(kind,origin,duration=1.12,height=.81){
  sending=kind;beat=duration;
  enter('catching');
  toss(kind,origin,'palm',duration,{arc:height,carry:true,scale:kind==='snow'?1.42:kind==='sprig'?1.33:1.14});
 }
 function takeBack(target,duration=.96,height=.78){
  enter('offering');beat=duration;perform('give',.76);
  toss(sending,'palm',target,duration,{arc:height,scale:sending==='sprig'?1.33:1.14});
 }
 function leave(soft){
  rides.leave(soft);
  if(from&&!soft){
   if(from==='pond')pond.leaveBubbles();
   if(from==='river')river.returnToothbrush();
   if(from==='savanna')savanna.leaveSeedPod();
   if(from==='bamboo'&&!bamboo.seesaw.paired)bamboo.leaveSeesaw();
  }
  if(from)playKeys.reset();
  fx.clear();from='';cheerUntil=echoAt=-10;stepCount=turn=delivered=0;
  result=sending='';waiting=false;accepted=false;
 }
 function weather(){
  if(from==='pond'){
   pond.leaveBubbles();fx.clear();enter('inviting');act('idle');
  }
 }
 function start(choice){
  branch=choice==='branch';
  from=env().mode;
  snowPlay=from==='ranch'&&ranch.snowRest;
  if(from==='ice'&&Number.isInteger(choice?.fish))pick=choice.fish;
  playKeys.reset();turn=0;stepCount=1;result='';waiting=false;
  enter('inviting');
  if(from==='bamboo'&&bamboo.seesaw.paired){abort();return;}
  // 早晨从夜间过来，先等入场。第一次点按不需要再点一下才生效。
  inviteAnimal();
 }
 function inviteAnimal(){
  const e=env(),s=stage();
  if(e.nightGoal||e.travel||!from||s!=='inviting')return;
  if(from==='bamboo'||from==='rainforest'&&!branch){
   if(!rides.start(from))abort();
   return;
  }
  // 已经起滑就先安全着地，保留刚才点树枝的邀请，到家才开始等树懒。
  if(from==='rainforest'&&rides.returning){at=e.time;return;}
  switch(from){
   case 'pond':
    if(e.weather==='snow'||pond.frog.away){
     who=turn%2;enter('snow-duck');act('waddle',true);pondYoung.tapDuck(who);
     toss('snow','hand',()=>above(pondYoung.ducks[who],.55),1.26,{wait:.16,arc:.95});
    }else if(pond.bubble.visible&&!pond.busy&&pond.bubble.phase==='float'){
     enter('blowing');act('bubble');
    }
    break;
   case 'grove':
    if(woodland.squirrel.sleep>.21)return;
    if(e.weather==='snow'&&woodland.squirrel.coneOwner!=='paws'||age()>2.5){
     enter('autumn');act('ears');woodland.tapLitter(turn%2);
    }else if(!waiting&&woodland.squirrel.gait<.08){
     enter('listening');woodland.tapSquirrel();
    }
    break;
   case 'savanna':
    if(savanna.seedPod.phase==='ready'){
     enter('kick');act('kick');result='';
    }
    break;
   case 'river':
    if(river.toothbrush.phase==='rest'){
     enter('opening-mouth');river.tapToothbrush();act('paws');
    }else if(river.toothbrush.phase==='active')brush();
    break;
   case 'rainforest':
    if(rainforest.sloth.sleep>.20||age()>3.2){
     enter('beak');rainforest.tapToucan();act('flap');
    }else if(rainforest.weatherArmFree){
     enter('branch');rainforest.tapSlothBough();
    }
    break;
   case 'coast':{
    const n=turn%2,p=coast.penguins[n];who=n;
    if(p.sleep>.20)return;
    if(p.phase==='land'||p.phase==='swim'){
     enter('march');coast.tapPenguin(n);
    }
    break;
   }
   case 'ocean':
    if(ocean.tap('dolphin')){
     enter('dolphin');act('dive',true);
     toss('bubble',()=>above(ocean.animals.dolphin,.14),'hand',1.25,{arc:.52,scale:1.23});
    }
    break;
   case 'ice':{
    if(ice.bear.sleep>.2)return;
    for(let i=0;i<ice.fish.length;i++){
     const j=(pick+i)%ice.fish.length;
     if(!ice.canFish(j))continue;
     pick=(j+1)%ice.fish.length;who=j;enter('fishing');result='';act('give');
     ice.tapFish(j);break;
    }
    break;
   }
   case 'eucalyptus':
    if(gum.koala.sleep>.50){
     enter('song');act('hug');gum.tap('silvereye');
    }else if(gum.koala.action==='rest'){
     enter('snuggle');gum.tap(turn%2?'gum-bough':'koala');
     act(turn%2?'sway':'hug',true);
    }
    break;
   case 'ranch':
    // 雪天不叫醒回屋的伙伴，小朋友在屋外接一片雪花。
    if(snowPlay){
     act('paws');catchGift('snow','flurry',1.78,.15);
     return;
    }
    if(ranch.roomsOpen){at=e.time;return;}
    who=[0,4,2,1,3][turn%5];
    if(ranch.animals.find(a=>a.kind==='chick'&&a.index===who).sleep>.20)return;
    enter('chicks');act('flap',true);
    ranch.tap('chick',who);
    break;
  }
 }
 function brush(){
  enter('scrub');act('brush');river.strokeWithKey();
 }
 function advance(){
  if(rides.active)return rides.advance();
  const s=stage();
  if(s==='turn'&&time()>=readyAt){
   stepCount++;waiting=false;enter('inviting');inviteAnimal();return true;
  }
  if(s==='waiting-hands'&&age()>1.34){
   stepCount++;
   if(from==='ice'||from==='bamboo'||snowPlay){
    // 接住的雪花和竹叶在掌心轻轻散开，下一拍可再邀一次。
    fx.release(time());enter('kept');perform('give',.76);return true;
   }
   if(from==='grove')takeBack(()=>above(woodland.squirrel,.34));
   if(from==='rainforest')takeBack(()=>above(rainforest.toucan,.45),1.23,1.18);
   if(from==='coast')takeBack(()=>above(world.crabTip(),.114),1.32,.86);
   if(from==='ocean')takeBack(()=>above(ocean.animals.star,.12),1.10,.63);
   if(from==='eucalyptus')takeBack(()=>world.gumAt('gum-leaves'),1.16,.92);
   if(from==='ranch'){
    // 羽毛飘到头顶。下一拍手里撒出谷粒，母鸡带着小鸡来吃。
    enter('tickle');perform('give',.76);
    toss('feather','palm','hair',.83,{arc:.54,scale:1.14});
   }
   return true;
  }
  if(s==='shore'&&age()>.48){
   stepCount++;enter('sliding');
   const p=coast.penguins[who];
   if(p.phase==='swim'){coast.tapStone(who);act('waddle');}
   else coast.tapRamp(who);
   return true;
  }
  if(s==='shell'&&age()>.42){
   stepCount++;enter('star');ocean.tapProp('shell');act('give');return true;
  }
  if(s==='bristles'&&age()>.25){
   stepCount++;brush();return true;
  }
  return false;
 }
 function arrived(){
  if(from==='grove'){
   woodland.tapPecker();act('clap',true);
   celebrate('heart',()=>woodland.squirrel,.83);
  }else if(from==='rainforest'){
   rainforest.tapToucan();act('flap',true);
   celebrate('notes',()=>rainforest.toucan,.83);
  }else if(from==='coast'){
   coast.tapCrab();act('paws',true);
   celebrate('heart',()=>coast.crab,.38);
  }else if(from==='ocean'){
   ocean.tap('whale');act('dive',true);
   celebrate('stars',()=>ocean.animals.star,.33);
  }else if(from==='eucalyptus'){
   const awake=gum.koala.sleep<=.50;
   gum.tap(awake?'gum-leaves':'silvereye');
   celebrate(awake?'heart':'notes',()=>world.gumAt(awake?'koala':'silvereye'),awake?.62:.26);
   act('hug',true);
  }else if(from==='ranch'){
   enter('picnic');ranch.tap('grain');return;
  }
  enter('answer');
 }
 function notice(event){
  if(rides.active)return;
  const kind=event.type,s=stage();
  if(!from){
   // 雪地脚印也能引导熊捞鱼。接续已发生的那一次尝试，不再挑一条鱼重播。
   if(kind==='fish-noticed'&&env().mode==='ice'&&!active()){
    from='ice';who=event.index;pick=(who+1)%ice.fish.length;
    turn=0;stepCount=1;result='';waiting=false;snowPlay=false;
    enter('fishing');act('give');return;
   }
   const gesture=echo[kind];
   if(gesture&&!active()&&time()-echoAt>1.38&&!event.routine){
    echoAt=time();act(gesture,gesture==='clap'||gesture==='cheer');
   }
   return;
  }
  if(kind==='bubble-pop'&&s==='leaping'){
   enter('popped');act(event.count%3===0?'cheer':'clap',true);
   toss('bubble',event,event.count%3===0?'hair':'hand',.90,{arc:.56,scale:.91});
  }
  if(kind==='squirrel-land'&&s==='listening'){
   enter('rustling');act('ears');
  }
  if(kind==='litter-flip'&&s==='autumn'&&event.index===turn%2){
   catchGift('acorn',above(event,.08),1.30,1.24);
  }
  if(kind==='seed-pod-send'&&s==='kick')enter('lion');
  if(kind==='lion-holds-pod'&&s==='lion')act('paws');
  if(kind==='lion-returns-pod'&&s==='lion'){result='return';act('paws',true);}
  if(kind==='seed-pod-ready'&&s==='lion'){
   enter('goal');act('cheer',true);
   if(turn%2===0)savanna.tapElephant();
  }
  // 水留在花上。只有球已经回到脚边才拍手，喷水不再截断踢腿。
  if(kind==='water-hit'&&from==='savanna'&&s==='turn')act('clap',true);
  if(kind==='hippo-brush-stroke'&&s==='scrub'&&!accepted){
   accepted=true;result='foam';
   toss('foam',()=>above(river.hippo,.41),'brush',.88,{arc:1.03,scale:1.08});
  }
  if(kind==='sloth-bough-touch'&&s==='branch')act('sway');
  if(kind==='sloth-sway'&&s==='branch'){
   enter('canopy');result='sway';
  }
  if(kind==='penguin-call'&&s==='march'){accepted=true;act('waddle',true);}
  if(kind==='penguin-belly'&&s==='sliding')act('dive');
  if((kind==='water-entry'||kind==='penguin-land')&&event.index===who&&s==='sliding'){
   enter('splash');act('waddle',true);
  }
  if(kind==='fish-escaped'&&s==='fishing'){result='escaped';act('paws');}
  if(kind==='fish-scooped'&&s==='fishing'){result='caught';act('clap',true);}
  if(kind==='fishing-finished'&&s==='fishing'){
   enter('fished');result=event.caught?'caught':'escaped';act(event.caught?'cheer':'waddle',true);
  }
  if(kind==='ranch-grain-eaten'&&s==='picnic'){
   enter('fed');act('clap',true);result='fed';
  }
 }

 // 只对真实的落地、入水、咬合等事件作出反应。换天气中途收走道具时，回到可再玩的姿势。
 function tick(e){
  if(!from)return;
  if(from!==e.mode){abort();return;}
  // 天气转换可能发生在递羽毛或撒谷粒的半途。不能让旧的食物飞进屋，
  // 也不能等一条在睡眠中不会再发生的进食事件。
  if(from==='ranch'&&snowPlay!==ranch.snowRest){
   snowPlay=ranch.snowRest;fx.clear();sending=result='';waiting=false;
   enter('inviting');act('idle');
  }
  if(rides.active){rides.tick(e);return;}
  const a=age(),s=stage();
  if(s==='inviting'){
   inviteAnimal();
   if(stage()===s&&a>15){enter('turn');readyAt=at;}
   return;
  }
  if(s==='catching'){
   if(a>=beat-.44&&!accepted){accepted=true;act('give');}
   if(a>=beat){enter('waiting-hands');cheerUntil=time()+1.65;effect('rustle');}
  }else if(s==='kept'&&a>.68)done();
  else if(s==='offering'&&a>=beat)arrived();
  else if(s==='answer'&&a>1.38)done();
  if(s==='blowing'&&a>.39){
   enter('bubble-drift');
   toss('bubble','mouth',()=>pond.bubble,.97,{arc:.6,scale:1.25});
  }else if(s==='bubble-drift'&&a>=.97){
   enter('leaping');pond.tapBubble();
  }else if(s==='popped'&&a>1.12&&!pond.busy)done();
  else if(s==='snow-duck'&&a>1.51){
   const duck=pondYoung.ducks[who];
   celebrate('stars',()=>duck,.55,.73);done();
  }
  else if(s==='leaping'&&a>3&&!pond.bubble.active)done();
  if(s==='listening'&&a>2.1){
   enter('autumn');act('ears');woodland.tapLitter(turn%2);
  }else if(s==='rustling'&&a>1.12){
   catchGift('acorn',above(woodland.squirrel,.61),1.30,1.24);
  }else if(s==='autumn'&&a>5.5){
   // 狐狸正沿雪地脚印走时，礼物从碰过的落叶堆里露出来。
   catchGift('acorn',above(woodland.litter[turn%2],.12),1.30,1.24);
  }
  if(s==='kick'&&a>=.58)savanna.tapSeedPod();
  if(s==='goal'&&a>1.27)done();
  if(s==='opening-mouth'&&river.toothbrush.phase==='active')brush();
  if(s==='scrub'&&a>=1.46){
   if(accepted){turn++;delivered++;success();}
   if(accepted&&turn%5===0){river.returnToothbrush();enter('clean');act('cheer',true);}
   else enter('bristles');
  }
  if(s==='clean'&&a>=1.32&&river.toothbrush.phase==='rest'){enter('turn');readyAt=at+.2;}
  if(s==='canopy'&&a>.84)catchGift('leaf',above(rainforest.sloth,.28),1.3,.92);
  if(s==='beak'&&a>1.18)catchGift('leaf',above(rainforest.toucan,.33),1.42,.8);
  if(s==='branch'&&a>3){enter('beak');rainforest.tapToucan();act('flap');}
  if(s==='march'&&a>.78&&!accepted&&a<1.30)coast.tapPenguin(who);
  if(s==='march'&&a>1.50)enter('shore');
  if(s==='sliding'&&a>4.1){
   // 若等待时企鹅已经自己换了位置，让孩子再邀一次，不补演一次没有发生的入水。
   const phase=coast.penguins[who].phase;
   if(phase==='land'||phase==='swim')enter('shore');
  }
  if(s==='splash'&&a>.83)catchGift('shell',above(coast.penguins[who],.24),1.1,1.09);
  if(s==='dolphin'&&a>1.56)enter('shell');
  if(s==='star'&&a>.68)catchGift('starfish',above(ocean.animals.star,.12),1.22,.92);
  if(s==='fishing'&&a>2.3&&!waiting){
   waiting=true;act('waddle');
  }
  if(s==='fished'&&a>1.23)catchGift('snow',above(ice.bear,.83),1.57,1.15);
  if(s==='song'&&a>1.22)catchGift('sprig',above(gum.bird,.12),1.26,.61);
  if(s==='snuggle'&&a>1.21)catchGift('sprig',()=>world.gumAt('gum-leaves'),1.28,.50);
  if(from==='bamboo'&&bamboo.seesaw.paired){abort();return;}
  if(s==='tickle'&&a>.85){
   enter('offering');beat=1.09;act('give',true);
   toss('grain','hand',()=>world.ranchAt('grain'),1.09,{arc:1.14,scale:1.63});
  }
  if(s==='chicks'&&a>1.20)catchGift('feather',()=>world.ranchAt('chick',who),1.22,1.23);
  if(s==='fed'&&a>1.42)done();
  // 只给确实在等事件的短动作兜底。孩子拿着礼物、等下一拍时永不计时。
  if(!['turn','waiting-hands','shore','shell','bristles'].includes(s)&&a>21&&stage()===s){
   fx.clear();enter('turn');readyAt=at+.18;
  }
 }
 function partner({kind}){
  if(rides.active)return rides.partner(kind);
  if(branch&&from==='rainforest')return kind==='sloth-bough';
  if(kind==='hippo-brush'||kind==='panda-seesaw')return false;
  return kind===invite[from]&&!['ocean-animal','penguin','ice-fish'].includes(kind);
 }
 function yieldToy({kind}){
  return from==='bamboo'&&kind==='panda-left'||from==='river'&&kind==='hippo-brush'||from==='ice'&&kind==='ice-fish';
 }
 function hint(idle){
  if(active())return 'clay-friend';
  if(env().mode==='ranch'&&ranch.snowRest)return 'clay-friend';
  if(idle<10)return invite[env().mode];
  if(idle<17)return 'clay-friend';
 }
 function inspect(){return {scene:from,turns:delivered,steps:stepCount,result,who,prop:fx.inspect(),elapsed:age(),ride:rides.inspect()};}
 return {start,advance,tick,notice,partner,yieldToy,weather,leave,hint,inspect,rides,
  hide:fx.hide,render:fx.tick,
  // 掉帧后仍从鞋面触球的那一刻继续摆腿，避免鞋尖追进刚启动的球。
  poseAge:(action,a)=>action==='kick'&&stage()==='lion'?Math.min(a,.58+age()):a,
  get holding(){return stage()==='waiting-hands'||stage()==='catching'&&accepted;},
  get giftAge(){return stage()==='waiting-hands'?age():-1;},
  get happy(){return time()<cheerUntil;}};
}
