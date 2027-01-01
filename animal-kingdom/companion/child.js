import * as T from 'three';
import {V,C,group,egg,cord,patch,profile,lathe,clay,pi,tau,clamp,lerp,smoothstep as rise} from './forms.js';
import {sculptHead} from './portrait.js';

export const durations={idle:6,blossom:2.75,wave:2.25,paws:2.58,cheer:2.46,flutter:3.9};
const {sin,cos,abs,max}=Math;
const envelope=(x,a,b,c,d)=>rise(x,a,b)*(1-rise(x,c,d));
const up=V(0,1,0);
const pink='#ff8b94',cream='#fff2d8',red='#ed3942',gold='#ffbf37',skin='#ffbe90';
function knitColor(style,y){
 if(style==='berry')return y<.65?cream:'#df3144';
 if(style==='sky')return '#a0bcc0';
 const a=((y-.65)% .298+.298)%.298;
 return a<.072?red:a<.151?gold:'#fc93a2';
}
// 圆角横截面随身体收放；色条和袖子使用相同织物。
function cotton(p,style){
 const skirt=style==='berry';
 const rows=skirt?[[.48,.01,.01],[.498,.43,.33],[.537,.49,.365],[.635,.475,.361],[.904,.362,.297],[1.19,.316,.232],[1.314,.23,.182],[1.33,0,0]]
 :[[.60,0,0],[.607,.27,.20],[.648,.385,.305],[.735,.42,.343],[.878,.41,.34],[1.108,.351,.292],[1.206,.34,.248],[1.305,.231,.211],[1.327,.001,.001]];
 patch(p,'小毛衣',null,94,116,(u,v)=>{
  const y=lerp(rows[0][0],rows.at(-1)[0],v),a=tau*u,[rx,rz]=profile(rows,y);
  const rib=1+.006*cos(16*a+.65*sin(6*v))+.008*cos(13*a+.27)*rise(1-v,.5,.85);
  const c=C(knitColor(style,y)).multiplyScalar((1-.36*rise(v,.6,1))*(1+.027*cos(a*46)));
  return [rx*rib*sin(a),y-.013*cos(a)*sin(pi*v),rz*rib*cos(a),c];
 },true);
 if(skirt){
  for(const s of [-1,1])egg(p,'花瓣领',cream,.117*s,1.187,.24,.118,.097,.044).rotation.y=.25*s;
  for(let j=0;j<8;j++){
   const a=tau*j/8+.13;
   egg(p,'裙子雏菊','#ffd882',.462*sin(a),.657,.352*cos(a),.025,.026,.025);
  }
 }else{
  lathe(p,'罗纹下摆',null,[[.587,.31,.24],[.6,.388,.287],[.65,.395,.303],[.68,.369,.296]],([x,y,z],a)=>{
   const k=1+.004*cos(74*a);return [x*k,y,z*k,C(style==='sky'?'#85adb1':'#ee8193').multiplyScalar(.98+.04*cos(a*74))];
  },148,13);
  if(style==='sky'){
   egg(p,'小熊口袋','#e7af78',0,.898,.339,.17,.135,.05);
   for(const s of [-1,1]){
    egg(p,'熊耳','#d99b68',.117*s,1.011,.331,.052);
    egg(p,'纽扣眼','#432229',.064*s,.915,.384,.015);
   }
   egg(p,'熊嘴',cream,0,.873,.388,.063,.046,.021);
   egg(p,'小熊鼻','#432229',0,.889,.411,.022,.016,.01);
  }
 }
 for(let i=0;i<2;i++){
  const dot=egg(p,'小木扣',skirt?gold:cream,skirt?0:.235,1.123-i*.081,skirt?.278:.228+i*.018,.032,.032,.018,18);
  dot.rotation.y=skirt?0:.664;
 }
}
function legs(p,s,style){
 const leg=group(p,'裤腿',.197*s,0,0);leg.rotation.y=s*-.068;
 lathe(leg,'灯笼裤',null,[[.211,.113,.118],[.267,.149,.155],[.34,.181,.19],[.53,.199,.215],[.663,.168,.23],[.707,.085,.098]],([x,y,z],a,v)=>{
   const k=1+.018*cos(6*a+.28)*sin(v*pi);
   return [x*k,y,z*k-.009,C(style==='berry'?'#fff0da':'#ffe3b9').multiplyScalar(.92+.065*sin(v*pi)-.22*rise(v,.60,1))];
 },42,31);
 egg(leg,'袜口','#fff9e6',0,.25,0,.16,.065,.16);
 const shoe=style==='berry'?'#d5303e':style==='sky'?'#579999':'#ffa91a';
 lathe(leg,'软鞋底','#b56739',[[0,.141,.193,.054],[.011,.174,.233,.054],[.053,.181,.24,.053],[.065,.155,.203,.05]],null,40,12);
 lathe(leg,'小鞋帮',cream,[[.035,.167,.217,.05],[.047,.182,.242,.053],[.078,.184,.244,.052],[.092,.169,.229,.052]],null,40,12);
 lathe(leg,'圆头鞋',shoe,[[.075,.182,.24,.053],[.122,.179,.229,.056],[.178,.158,.185,.029],[.227,.14,.135,-.004],[.237,.105,.096,-.004]],null,44,24);
 egg(leg,'鞋带',cream,0,.189,.146,.098,.017,.045).rotation.x=.48;
}
function arm(body,s,style){
 const pivot=group(body,'袖根',s*.32,1.125,.018);
 const elbow=group(body,'肘关节'),fore=group(body,'前臂'),hand=group(body,'手心');
 const col=style==='sky'?'#a0bcc0':style==='berry'?'#df3144':pink;
 const knit=(parent,name,upper)=>{
  const a=group(parent,name);
  lathe(a,'泡泡袖',null,[[-.43,.002,.002],[-.34,.095,.095],[-.18,.14,.14],[.23,.154,.154],[.77,.149,.149],[.97,.139,.139],[1.16,.112,.112],[1.32,0,0]],([x,y,z],ang,v)=>{
   const c=style==='knit'?knitColor(style,1.154-.298*(y+(upper?0:1))):col;
   return [x,y,z,C(c).multiplyScalar(.965+.025*cos(18*ang))];
  },36,55);
  return a;
 };
 const upper=knit(pivot,'上臂',true),lower=knit(fore,'下臂',false);
 egg(elbow,'肘部',col,0,0,0,.146,.146,.146,24);
 lathe(lower,'小袖口',style==='berry'?cream:style==='sky'?'#85aaad':'#ed8091',[[.816,.136,.136],[.831,.149,.149],[1.035,.143,.143],[1.071,.122,.122]],([x,y,z],a)=>[x*(1+.009*sin(a*22)),y,z*(1+.009*sin(a*22))],52,11);
 egg(hand,'掌心',skin,0,0,0,.121,.136,.105,28);
 egg(hand,'拇指',skin,-s*.083,.013,.052,.062,.073,.059,18);
 const A=V(),B=V(),D=V();
 function bone(node,start,end){
   D.subVectors(end,start);
   node.scale.y=D.length();node.quaternion.setFromUnitVectors(up,D.normalize());
 }
 // 肩、肘、腕共用同一组关节点，衣袖始终接到手腕。
 return {hand,move(ex,ey,ez,x,y,z,roll){
   A.set(s*ex,ey,ez);B.set(s*x,y,z);
   elbow.position.copy(A);fore.position.copy(A);bone(upper,pivot.position,A);
   hand.position.copy(B);
   const wrist=B.addScaledVector(D.subVectors(A,B).normalize(),.088);
   bone(lower,A,wrist);hand.rotation.set(0,s*.18,s*roll);
 }};
}
export function makeChild(style='knit'){
 const root=group(null,'春天里的小朋友'),body=group(root,'身体');
 const {head,express}=sculptHead(body,style);
 egg(body,'衣领','#fff3d3',0,1.288,0,.299,.092,.241);
 egg(body,'腰部','#ffe3b9',0,.68,0,.324,.132,.222);
 cotton(body,style);
 const arms=[-1,1].map(s=>{legs(root,s,style);return arm(body,s,style)});
 // 花茎在掌心局部空间中固定，手腕转动时花和手同时移动。
 const sprout=group(arms[0].hand,'掌心花');
 cord(sprout,'花茎','#63a94c',.019,[[0,-.198,.01],[0,0,0],[-.018,.19,.076]],12,8);
 egg(sprout,'嫩叶','#83c53b',.04,.137,.04,.043,.084,.027).rotation.z=-1.28;
 const bloom=group(sprout,'小花',-.021,.213,.105);
 for(let i=0;i<7;i++){
   const a=tau*i/7;
   egg(bloom,'花瓣','#fffbea',.079*sin(a),.079*cos(a),0,.042,.066,.026).rotation.z=-a;
 }
 egg(bloom,'花心','#ffb52c',0,0,.021,.058,.056,.038);
 const tails=head.children.filter(c=>c.name==='小辫子');
 function pose(t,action='idle',age=0,lx=0,ly=0){
  const breath=sin(t*pi*2/3),gaze=sin(t*pi/3);
  const has=k=>action===k?age:-1;
  const puff=has('blossom'),hi=has('wave'),cat=has('paws'),hop=has('cheer'),fly=has('flutter');
  const wave=envelope(hi,0,.55,1.67,2.25),paws=envelope(cat,.32,.94,1.86,2.5);
  const leap=clamp((hop-1.17)/.712,0,1),jump=4*leap*(1-leap);
  const squat=envelope(hop,.87,1.075,1.09,1.22)+envelope(hop,1.83,1.92,1.96,2.22);
  const point=envelope(fly,.12,1.16,2.81,3.79),watch=envelope(fly,.04,.6,3.05,3.86);
  const turn=envelope(cat,.06,.45,.61,.97)*-.39+envelope(hop,.06,.45,.97,1.37)*.363+watch*.4;
  const lift=envelope(puff,0,.83,1.44,2.25);
  const joy=Math.max(envelope(puff,1.32,1.58,2.08,2.51),envelope(hi,.48,.80,1.49,1.99),envelope(cat,.82,1.11,1.78,2.18),envelope(hop,1.16,1.36,1.82,2.11),envelope(fly,1.82,2.14,2.45,2.72));
  const blink=Math.max(envelope(t%6,2.55,2.64,2.681,2.789),envelope(t%6,5.43,5.53,5.574,5.66));
  root.position.y=jump*.304;
  body.position.y=.012*breath-.086*squat;
  head.position.y=1.921+.008*breath+.015*joy;
  head.rotation.set(-.119+.018*breath-.092*ly+.122*lift+.22*abs(turn)-.044*wave-.024*joy,
    -.067+.036*gaze+turn+.157*lx,-.102+.031*gaze+.188*wave+.088*paws*sin(7.4*cat)+.148*point-.062*jump,'YXZ');
  express(joy,blink,lx+turn,ly);
  tails.forEach((p,i)=>p.rotation.z=(i?1:-1)*(.84+.046*breath+.21*jump+.114*wave));
  for(const [i,s] of [[0,-1],[1,1]]){
   const w=i?wave:0,f=i?point:0;
   const phase=sin(hi*10.85),pat=sin(cat*8.05+i*2.98);
   const a=i?[.524,.882,.109,.516+.012*breath,.648+.014*breath,.287,.109]:
   [.508,.899,.208,.195,.938+.012*breath,.463,-.755];
   function to(k,...goal){if(k)for(let j=0;j<7;j++)a[j]=lerp(a[j],goal[j],k)}
   if(!i)to(lift,.475,.956,.261,.127,1.133,.69,-.78);
   to(w,.651,1.063,.24,.912+.098*phase,1.314-.031*phase,.448,-.36-.41*phase);
   to(paws,.561,.949,.248,.31,1.125+.069*pat,.57,-.21*pat);
   to(jump,.622,1.037,.139,.899,1.156,.287,-.956);
   to(f,.638,.973,.24,.875,1.033,.57,-1.16);
   arms[i].move(...a);
  }
  sprout.rotation.set(.18,-.06,-.98+.092*breath);
  sprout.scale.setScalar(1-.999*max(envelope(cat,.08,.39,2.07,2.45),envelope(hop,.15,.43,2.01,2.42),envelope(puff,1.36,1.51,2.06,2.64)));
 }
 pose(0);
 return {root,body,head,pose,hand:arms[1].hand,bloom};
}
