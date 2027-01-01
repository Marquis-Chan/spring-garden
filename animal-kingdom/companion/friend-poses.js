import * as T from 'three';
import {makeChild} from './child.js';
import {V,group,egg,cord,clamp,lerp,pi,smoothstep as rise} from './forms.js';

const {sin,cos,max}=Math;
const envelope=(v,a,b,c,d)=>rise(v,a,b)*(1-rise(v,c,d));
const up=V(0,1,0);
const feathers=[
 ['#189788','#52dbac','#ffca52','#084974'],
 ['#3157ad','#52bdff','#ffdf74','#251c62'],
 ['#ec8626','#ffcf50','#fff7ab','#22578a']
];

// 袖口的短羽毛从同一点长出。开屏时先展开中羽，再带起两侧，收臂时缩回袖口。
function makePlume(body,s){
 const base=group(body,'孔雀袖口'),anchor=group(base,'袖口眼斑',0,-.259,.035);
 const colors=feathers[0].map(color=>new T.MeshStandardMaterial({color,roughness:.52}));
 const petals=[-1,0,1].map(i=>{
   const p=group(base,'袖边翎毛',0,0,i?0:.021);
   egg(p,'羽片',colors[0],0,-.207,0,.113,.214,.036);
   egg(p,'青翎',colors[1],0,-.242,.018,.098,.147,.029);
   egg(p,'羽环',colors[2],0,-.264,.036,.077,.094,.024);
   egg(p,'深瞳',colors[3],0,-.267,.049,.056,.065,.019);
   egg(p,'露珠','#fff6c2',-.019,-.248,.068,.017,.017,.009,12).castShadow=false;
   return p;
 });
 let last=-1;
 function move(wrist,time,color,shine,fan,hide){
   base.position.copy(wrist);base.position.z+=.089;
   const k=shine*(1-hide);
   base.visible=color>=0&&k>.004;
   if(base.visible&&color!==last){
     const palette=feathers[color]||feathers[0];
     colors.forEach((m,i)=>m.color.set(palette[i]));
     last=color;
   }
   base.scale.setScalar(1.51*max(.001,k)*(.46+.54*fan));
   base.rotation.z=s*(.27+.13*fan+.088*sin(time*4));
   for(let i=0;i<3;i++){
     const p=petals[i];
     p.rotation.z=(i-1)*(.34+.49*fan)*k;
     p.scale.setScalar(i===1?1:.79);
   }
 }
 return {anchor,move};
}

// 新动作共用 1.5 秒节拍。先收回靠近脸部的手，再让身体进入睡姿。
function imitate(action,t,sleep){
 const k=envelope(t,0,.36,1.14,1.5)*(1-rise(sleep,0,.35));
 const beat=cos((t-.45)*pi/.60);
 const high=.5+.5*cos((t-.75)*pi/.35);
 const wing=.5+.5*cos((t-.75)*2*pi/.37);
 const stride=action==='waddle'?k:0;
 const play=action==='kick'?k:0;
 const dive=action==='dive'?k:0;
 const air=clamp((t-.34)/.72,0,1);
 const hop=4*air*(1-air)*dive;
 const duck=(envelope(t,.025,.21,.24,.371)+.71*envelope(t,1.016,1.126,1.146,1.4))*dive;
 const kick=play*(rise(t,.383,.755)*(1-rise(t,.827,1.307))-.259*envelope(t,.036,.267,.314,.527));
 return {
   bubble:action==='bubble'?k:0,puff:envelope(t,.27,.6,.68,1.06),
   sway:action==='sway'?k:0,brush:action==='brush'?k:0,stroke:cos((t-.76)*2*pi/.28),
   hug:action==='hug'?k:0,squeeze:.5+.5*cos((t-.74)*2*pi/.744),
   rock:action==='rock'?k:0,flap:action==='flap'?k:0,
   beat,high,wing,stride,play,kick,dive,hop,duck,air
 };
}

// 以髋关节为轴摆腿，朝前踢时抬脚跟，向后蓄力时抬鞋尖，支撑脚始终不动。
function bindLeg(node,s){
 const toe=group(node,'鞋尖',0,.093,.291);
 const hip=V(0,.591,0),pivot=V();
 function move(m){
   const step=max(0,s*m.beat)*m.stride;
   const swing=(s>0?m.kick*.965:0)+.165*step-.205*m.hop;
   node.rotation.set(-swing,-s*.068+.133*step,0,'YXZ');
   pivot.copy(hip).applyQuaternion(node.quaternion);
   const support=sin(swing)*(swing>0?.148:-.252);
   const lift=max(.591-pivot.y+.089*step+.045*Math.abs(swing),support);
   node.position.set(.197*s-pivot.x,lift,-pivot.z);
 }
 return {toe,move};
}

// 小树枝跟随双手，牙刷跟随右手，吹泡泡只改变嘴型和脸颊的呼吸幅度。
function makeProps(head,body,hands){
 const lips=head.getObjectByName('抿嘴笑');
 const mouth=group(lips,'泡泡起点',0,0,.065);
 const round=group(lips,'吹泡泡的嘴',0,-.009,.012);
 egg(round,'唇边','#cc6a5f',0,0,0,.063,.067,.021);
 egg(round,'轻轻吹','#742932',0,.003,.017,.045,.049,.012);
 const teeth=group(lips,'露出小白牙',0,-.009,.014);
 egg(teeth,'笑唇','#ad4a43',0,0,0,.128,.054,.016);
 egg(teeth,'小白牙','#fff9e9',0,.007,.009,.111,.038,.014);
 const grin=lips.getObjectByName('咯咯笑'),line=lips.getObjectByName('嘴角');
 const twig=group(body,'树懒的小树枝');
 cord(twig,'枝干','#95592e',.054,[[-.552,.014,-.019],[-.31,0,0],[0,-.014,0],[.31,0,0],[.584,.065,0]]);
 for(const s of [-1,1]){
   egg(twig,'嫩叶','#8aca52',.544*s,.126,.002,.061,.139,.033).rotation.z=s*.46;
   egg(twig,'绿叶','#499e54',.621*s,.054,.012,.058,.127,.032).rotation.z=-s*1.22;
 }
 const brush=group(body,'小牙刷');
 egg(brush,'薄荷柄','#23bdae',.013,0,.012,.216,.043,.043);
 egg(brush,'牙刷杆','#fff3dc',-.198,.019,.002,.19,.025,.027).rotation.z=-.08;
 egg(brush,'刷头','#26bfc5',-.364,.031,0,.091,.041,.028);
 for(let i=-2;i<=2;i++)egg(brush,'软毛','#fff8eb',-.364+.029*i,.037,-.039,.016,.034,.044,10);
 const brushTip=group(brush,'刷毛尖',-.364,.037,-.083);
 function move(m){
   const puff=m.bubble*m.puff,open=max(puff,.91*m.goodnight);
   head.scale.x=1+.036*puff;
   round.visible=open>.005;
   round.scale.setScalar(max(.001,open));
   const clean=rise(m.brush,.68,.985);
   teeth.visible=clean>0;
   teeth.scale.setScalar(max(.001,clean));
   const hide=1-.999*max(open,clean);
   line.scale.multiplyScalar(hide);grin.scale.multiplyScalar(hide);
   const branch=rise(m.sway,.76,.999);
   twig.visible=branch>0;
   twig.position.lerpVectors(hands[0].position,hands[1].position,.5);
   twig.scale.setScalar(max(.001,branch));
   brush.visible=clean>0;
   brush.position.copy(hands[1].position);
   brush.scale.setScalar(max(.001,clean));
 }
 return {move,brushTip,mouth};
}


// 复用首版肩、肘和掌心。上下袖共享肘点，腕点沿前臂缩回掌心内侧，避免挥手时露缝。
function bindArm(body,head,i){
 const s=i?1:-1;
 const part=name=>body.children.filter(c=>c.name===name)[i];
 const shoulder=part('袖根'),elbow=part('肘关节'),fore=part('前臂'),hand=part('手心');
 const upper=shoulder.getObjectByName('上臂'),lower=fore.getObjectByName('下臂');
 const eye=head.children.filter(c=>c.name==='眼睛')[i];
 const plume=makePlume(body,s),wrist=V(),dir=V(),target=V();
 function bone(mesh,a,b){
   dir.subVectors(b,a);
   mesh.scale.y=dir.length();
   mesh.quaternion.setFromUnitVectors(up,dir.normalize());
 }
 function move(time,lift,paws,clap,give,ears,age,wave,fan,color,shine,cover,peek,sleep,m){
   const breath=sin(time*2.1+i*.27);
   let ex=.511,ey=.887,ez=.128,x=.514+.015*breath,y=.646+.016*breath,z=.292,roll=.11;
   function to(k,ax,ay,az,bx,by,bz,r){
     ex=lerp(ex,ax,k);ey=lerp(ey,ay,k);ez=lerp(ez,az,k);
     x=lerp(x,bx,k);y=lerp(y,by,k);z=lerp(z,bz,k);roll=lerp(roll,r,k);
   }
   to(lift,.683,1.097,.186,1.014,1.337,.278,-.56);
   if(paws){
     const pat=s*sin((age-.21)*9.2);
     to(paws,.553,.965+.063*pat,.301,.324,1.122+.14*pat,.626+.041*pat,-.37-.27*pat);
   }
   if(clap){
     // 两次掌击，拇指朝上；两只手掌的内缘相接时停一下。
     const close=1-Math.pow(cos((age-.23)*pi/.394),4);
     to(clap,.49-.059*close,.952,.364,.468-.332*close,1.035+.049*close,.651,-1.47);
   }
   to(give,.408,.989,.355,.197,1.016+.041*sin(age*6),.811,-1.07);
   // 礼物先离开胸前，再向身侧举起，给下巴和眼睛留出整块空间。
   if(m.show){
     const reach=rise(m.show,0,.53),lift=rise(m.show,.23,1);
     ex+=s*m.side*.21*reach;ey+=.225*lift;ez+=.128*reach;
     x+=s*m.side*.59*reach;y+=.50*lift;z+=.127*reach;
   }
   if(ears){
     const twitch=sin(age*11.8+i*.56);
     to(ears,.769,1.252,.17,.952+.047*twitch,1.665+.065*twitch,.323,-.19+.246*twitch);
   }
   // 举手前先沿胸口向前伸，放手时反向走同一段弧，避免穿过下巴。
   if(m.bubble||m.brush){
     const raise=max(m.bubble,m.brush);
     if(i||m.bubble){
       to(rise(raise,0,.64),.527,.943,.435,.411,.886,.809,-.763);
       if(m.bubble)to(rise(raise,.32,1),.487,1.144,.636,.207+.039*m.puff,1.624-.028*m.puff,.824,-.396);
       else to(rise(raise,.32,1),.61,1.095,.61,.348+.112*m.stroke,1.606-.017*sin(age*22.44),.789,-.85);
     }else to(raise,.512,.905,.274,.271,1.027,.531,-.41);
   }
   if(m.sway)to(m.sway,.521,.873,.336,.312,1.036+.039*m.beat,.576,-1.39);
   // 先张开双臂，一高一低错开袖口，再交叉环抱。松手时按相反次序。
   if(m.hug){
     to(rise(m.hug,0,.55),.552,.948+.105*s,.251,.421,.954+.177*s,.596,-.859);
     to(rise(m.hug,.36,1),.452,.958+.163*s,.425,-.154-.065*m.squeeze,.952+.171*s,.592-.023*m.squeeze,-1.19);
   }
   if(m.play)to(m.play,.656,1.051-.093*s*m.kick,.174,.951,1.078-.256*s*m.kick,.241-.314*s*m.kick,-.36);
   if(m.stride)to(m.stride,.68,.918-s*.069*m.beat,.122,.839,.652-s*.117*m.beat,.159,-.28);
   if(m.rock)to(m.rock,.513,.907+.126*m.high,.281,.244,1.123-.184*m.high,.671,-1.17);
   if(m.flap)to(m.flap,.661,.884+.253*m.wing,.161,.916+.076*m.wing,.715+.675*m.wing,.245,-.41);
   if(m.dive)to(m.dive,.583,.929+.186*m.hop,.262,.641+.141*m.air,.678+.637*m.hop,.528+.12*m.hop,-.83);
   if(i&&wave){
     const wag=sin(time*10.7);
     to(wave,.69,1.071,.301,.995+.083*wag,1.397-.038*wag,.507,-.44-.39*wag);
   }
   to(fan,.658,1.068,.179,1.038,1.232+.054*breath,.359,-.57);
   // 等回应时把两手摊开。每拍先向前拢手，再合掌，幅度由输入脉冲决定。
   to(m.wait,.61,.916+.037*s,.27,.754,.989+.077*s+.023*breath,.56,-.95);
   if(m.pat){
     to(rise(m.pat,0,.62),.556,.902,.317,.469,.985,.613,-1.37);
     to(rise(m.pat,.28,.98),.435,.97,.364,.1357,1.096,.664,-1.47);
   }
   // 贴脸前先把手伸到下巴前方，最后一段跟着脸颊转，避免碰眼睛。
   if(m.goodnight){
     if(i){
       to(rise(m.goodnight,0,.62),.52,.888,.371,.459,.954,.755,-.83);
       target.set(.322,-.332,.734).applyQuaternion(head.quaternion).add(head.position);
       to(rise(m.goodnight,.35,1),.475,1.12,.522,target.x,target.y,target.z,-.327);
     }else to(m.goodnight,.441,.863,.237,.189,.901,.499,-1.07);
   }
   // 醒来的手先张向两边，掌心向上，再抬到脸侧。两臂稍微错开。
   if(m.goodmorning){
     const stretch=m.goodmorning;
     to(rise(stretch,0,.59),.707,1.01,.209,1.083,1.102,.443,-.91);
     to(rise(stretch,.27+.061*s,1),.799,1.183+.019*s,.365,1.112,1.744+.036*s,.585,-.21);
   }
   // 捂眼先向镜头伸手、再抬过下巴。落点随眼睛转动，偷看时只放下一边。
   // 天色切换时先放下遮眼的手，再收到胸前，避免沿直线穿过脸颊。
   cover*=1-rise(sleep,0,.38);
   if(cover){
     const reach=rise(cover,0,.63),raise=rise(cover,.29,1),open=i?peek:0;
     target.copy(eye.position).applyQuaternion(head.quaternion).add(head.position);
     ex=lerp(ex,.573+.074*open,reach);
     ey=lerp(ey,.936+.425*raise-.097*open,reach);
     ez=lerp(ez,.45+.32*raise,reach);
     x=lerp(x,lerp(.422,s*target.x+.126*open,raise),reach);
     y=lerp(y,lerp(.862,target.y+.028-.294*open,raise),reach);
     z=lerp(z,.825+.045*sin(raise*pi),reach);
     roll=lerp(roll,.171+.3*open,reach);
   }
   to(sleep*(1-rise(cover,0,.18)),.479,.869,.17,.157,.869,.469,-1.29);
   elbow.position.set(s*ex,ey,ez);fore.position.copy(elbow.position);
   hand.position.set(s*x,y,z);hand.rotation.set(0,s*.18,s*roll);
   hand.scale.setScalar(1+.176*cover*(1-sleep));
   wrist.copy(hand.position).addScaledVector(dir.subVectors(elbow.position,hand.position).normalize(),.088);
   bone(upper,shoulder.position,elbow.position);
   bone(lower,fore.position,wrist);
   plume.move(wrist,time,color,shine,fan,max(sleep,cover));
 }
 return {move,hand,anchor:plume.anchor};
}

export function makeFriend(style='knit'){
 const child=makeChild(style),{head,body}=child,root=group(null,'小伙伴');
 root.add(child.root);
 child.root.getObjectByName('掌心花').visible=false;
 const arms=[0,1].map(i=>bindArm(body,head,i));
 const hands=arms.map(a=>a.hand),props=makeProps(head,body,hands);
 const legs=child.root.children.filter(c=>c.name==='裤腿').map((node,i)=>bindLeg(node,i?1:-1));
 const feet=legs.map(leg=>leg.toe);
 const tails=head.children.filter(c=>c.name==='小辫子');
 const eyes=head.children.filter(c=>c.name==='眼睛').map(c=>{
   const closed=c.getObjectByName('弯弯笑眼'),rest=closed.clone();
   // 睡眼与笑眼各自保持弧向，只有在眼缝合拢时才交接。
   rest.name='睡眼';rest.rotation.z=pi;c.add(rest);
   return {open:c.getObjectByName('睁眼'),closed,rest};
 });
 function pose({time=0,action='idle',age=0,look=0,joy=0,sleep=0,cover=0,peek=0,fan=0,color=-1,shine=0,wave=0,
    pat=0,wait=0,goodnight=0,goodmorning=0,show=0,step=0}={}){
   const t=action==='cheer'?age:-1,breath=sin(time*pi*2/3),gaze=sin(time*pi/3);
   const active=1-sleep;
   const m=imitate(action,age,sleep);
   m.show=show*active;m.side=root.rotation.y<0?-1:1;
   // 道具、捂眼和捧星星优先。夜间和早晨快速交替时，先把手放下。
   const free=1-rise(max(sleep,cover,fan,shine,m.sway,m.brush,m.bubble),0,.45);
   m.goodnight=goodnight*free;
   m.goodmorning=goodmorning*free*(1-rise(goodnight,0,.2));
   const game=free*(1-rise(max(goodnight,goodmorning),0,.28));
   m.pat=pat*game;
   m.wait=wait*game;
   const listening=m.wait*(1-m.pat);
   wave*=1-rise(max(pat,wait,goodnight,goodmorning),0,.35);
   const leg=clamp((t-.195)/.646,0,1),jump=4*leg*(1-leg)*active;
   const crouch=(envelope(t,0,.131,.154,.266)+.73*envelope(t,.782,.889,.923,1.184))*active;
   const lift=envelope(t,.088,.444,.692,1.183);
   const paws=action==='paws'?envelope(age,0,.329,1.152,1.5):0;
   const clap=action==='clap'?envelope(age,0,.244,1.114,1.5):0;
   const give=action==='give'?envelope(age,0,.474,1.067,1.5):0;
   const ears=action==='ears'?envelope(age,0,.398,1.086,1.5):0;
   // 用原版笑弧、眼神和眨眼曲线，不另画一张表情。睡时只合眼，不露齿。
   const smile=clamp(max(joy,jump,.87*clap,.85*ears,m.hop,m.hug*m.squeeze,.9*m.kick,.87*m.rock*m.high,
      .78*m.pat,.79*m.goodmorning),0,1)*active*(1-cover)*(1-max(m.bubble,m.brush,m.goodnight));
   child.pose(time,'wave',.48+.32*smile,look,0);
   child.root.position.y=jump*.295+.257*m.hop;
   const lean=(.121*m.sway+.149*m.stride)*m.beat+.082*m.play+.049*listening-.058*m.goodnight;
   const nod=.071*m.hug*m.squeeze+.12*m.rock*(1-m.high)+m.hop*(m.air-.42)*.334
     +.087*listening+.048*m.pat-.062*m.goodmorning;
   // 上身绕腰轻晃，保持两条裤腿的上端藏在衣摆里。
   body.rotation.set(nod,0,lean);
   body.position.set(.614*sin(lean),.012*breath-.085*crouch-.047*sleep-.077*m.duck
     +m.rock*(.092*m.high-.079)-.04*m.flap*(1-m.wing)+.038*m.pat+.027*m.goodmorning-.03*m.goodnight,-.614*sin(nod));
   head.position.y=1.921+.008*breath+.014*smile;
   const tilt=.14*paws*sin(age*9)+.124*ears*sin(age*6)+.092*wave+.035*fan+
     (.144*m.sway+.063*m.stride)*m.beat-.139*m.hug*m.squeeze+.051*m.flap*m.wing
     +.229*listening-.119*m.goodnight+.137*m.goodmorning;
   const pitch=-.117+.013*breath-.065*jump+.095*crouch+.07*give+.057*clap*sin(age*16)
     +.101*m.play*(1-m.kick)-.057*m.bubble*m.puff+.098*m.duck-.109*m.hop
     +.089*m.pat-.121*m.goodmorning+.139*m.goodnight-.076*listening;
   const yaw=(-.054+.034*gaze+.358*look)*(1-max(m.bubble,m.brush,m.goodnight,.88*m.goodmorning,.65*listening));
   head.rotation.set(lerp(lerp(pitch,-.226,cover),.16,sleep),
      lerp(yaw*(1-cover),-.089,sleep),
      lerp(lerp(-.073+.024*gaze+tilt,.015+.104*peek,cover),-.184,sleep),'YXZ');
   for(let i=0;i<2;i++){
     const e=eyes[i],lid=max(rise(sleep,.085,.58),rise(m.goodnight,.39,.93));
     const sleepy=rise(lid,.42,.95);
     e.open.visible=lid<.48&&e.closed.scale.x<.55;
     e.open.scale.y*=1-.998*rise(lid,0,.48);
     e.closed.visible=lid<.48&&!e.open.visible;
     e.closed.scale.y*=1-.97*rise(lid,0,.48);
     e.rest.visible=lid>=.48;
     e.rest.scale.set(.92,.15+.49*sleepy,.94);
     if(tails[i])tails[i].rotation.z=(i?1:-1)*(.84+.043*breath+.195*jump+.076*wave-.115*crouch-.092*sleep);
     arms[i].move(time,lift,paws,clap,give,ears,age,wave,fan,color,shine,cover,peek,sleep,m);
     legs[i].move(m);
     // 转向同伴时抬脚换重心，腿部姿态每帧都由 move 重置。
     if(step)legs[i].toe.parent.position.y+=.087*max(0,step*(i?1:-1));
   }
   props.move(m);
 }
 pose();
 return {root,head,hand:hands[1],hands,feet,foot:feet[1],mouth:props.mouth,brushTip:props.brushTip,
   wings:arms.map(a=>a.anchor),pose};
}
