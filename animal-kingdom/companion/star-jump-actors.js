import * as T from 'three';
import {makeCat,makeCorgi} from '../src/orchard-actors.js';
import {corgiLegs} from '../src/corgi-walk.js';
import {makeRabbit} from '../src/grove-actors.js';
import {rabbitCoats} from '../src/orchard-rabbits.js';
import {makeChild} from './child.js';
import {V,C,group,clay,lathe,profile,egg,cord,pi,lerp,smoothstep} from './forms.js';

const {sin,cos,max}=Math;
const yellow='#ffda79',trim='#ffe9a2',peach='#f9948a';

// 只换这件棉衣。原来的头发、脸、眼神和笑弧由 makeChild 继续驱动。
function dress(body){
 for(const part of body.children){
   if(['小毛衣','罗纹下摆','小木扣'].includes(part.name))part.visible=false;
   if(part.name==='肘部')part.material=clay(yellow);
 }
 body.traverse(node=>{
   if(node.name==='泡泡袖')node.material=clay(yellow);
   if(node.name==='小袖口')node.material=clay(trim);
 });
 const rows=[
   [.56,.03,.02],[.574,.371,.287],[.625,.433,.351],[.713,.45,.369],
   [.869,.443,.36],[1.06,.393,.309],[1.18,.361,.269],[1.27,.254,.221],[1.32,.02,.02]
 ];
 // 缝线绕着衣身微微下垂，棉服的鼓包与明暗沿同一个截面变化。
 lathe(body,'鹅黄棉服',null,rows,([x,y,z],a,v)=>{
   const q=(y+.022*cos(a)-.568)*pi/.225;
   const seam=Math.pow(cos(q),16),k=1-.021*seam+.003*cos(a*13);
   return [x*k,y,z*k,C(yellow).multiplyScalar(1-.108*seam-.21*smoothstep(v,.65,1))];
 },68,80);
 egg(body,'蓬蓬领',trim,0,1.241,-.023,.383,.112,.324);
 // 贴着衣襟的长挡风片。拉链藏在里面，门襟跟着上身弯曲，不单独摆动。
 const tab=group(body,'小鸭胸饰');
 const flap=[
   [.57,.005,.009],[.59,.105,.033],[.63,.143,.044],[.75,.149,.046],
   [.818,.145,.04],[.83,.143,.036],[.846,.15,.046],[.94,.16,.055],
   [1.059,.157,.051],[1.157,.152,.047],[1.213,.136,.037],[1.247,.01,.01]
 ];
 function front(x,y){
   const [w,d]=profile(rows,y);
   return d*Math.sqrt(1-(x/w)**2);
 }
 lathe(tab,'绗缝门襟','#ffe486',flap,([x,y,z])=>[x,y,front(x,y)+z],40,52);
 // 正看衣服，两粒黑圆点并排印在右侧，双瓣嘴从另一侧探出。
 for(const x of [.029,.087]){
   const y=1.058,[w,d]=profile(flap,y);
   const z=front(x,y)+d*Math.sqrt(1-(x/w)**2);
   egg(tab,'小鸭眼睛','#211d33',x,y,z,.026,.026,.007,24).rotation.set(-.31,3.7*x,0,'YXZ');
 }
 egg(tab,'下嘴瓣','#ed4925',-.133,.914,.391,.137,.058,.061,32).rotation.z=.06;
 egg(tab,'上嘴瓣','#ff5328',-.111,.981,.39,.121,.062,.064,32);
 // 在上嘴瓣的绒布表面绣一小弯，针脚跟随嘴瓣弧度。
 const smile=Array.from({length:11},(_,i)=>{
   const x=(i-5)*.007,y=-.011+.029*(i/5-1)**2;
   const z=.064*Math.sqrt(1-(x/.121)**2-(y/.062)**2);
   return [x-.111,y+.981,z+.39];
 });
 cord(tab,'绣线微笑','#301d25',.01,smile,20,8);
}

// 裤腰随上身降低，膝盖前屈，裤脚和鞋留在地面。腾空后才绕髋收脚。
function bindLeg(leg,s){
 const pants=leg.getObjectByName('灯笼裤'),geo=pants.geometry;
 pants.material=clay(peach);
 leg.getObjectByName('袜口').material=clay('#ffd8c7');
 leg.getObjectByName('圆头鞋').material=clay('#fffaf0');
 leg.getObjectByName('小鞋帮').material=clay('#ffeadd');
 leg.getObjectByName('软鞋底').material=clay('#dc976d');
 leg.getObjectByName('鞋带').material=clay('#ffcc9a');
 const attr=geo.attributes.position,bent=attr.clone();
 for(let i=0;i<attr.count;i++){
   const y=attr.getY(i),k=smoothstep(y,.23,.635);
   bent.setY(i,y-.102*k);
   bent.setZ(i,attr.getZ(i)+.088*sin(k*pi)-.012*k);
 }
 // 背光时也让高光顺着膝盖弯曲，复用同一套顶点索引。
 const target=new T.BufferGeometry().setIndex(geo.index).setAttribute('position',bent);
 target.computeVertexNormals();
 geo.morphAttributes.position=[bent];
 geo.morphAttributes.normal=[target.attributes.normal];
 pants.updateMorphTargets();
 return (arc,squat,big)=>{
   const a=(.16+.025*s+.045*big)*arc;
   const yaw=-s*.068;
   leg.rotation.set(a,yaw,0,'YXZ');
   leg.position.set(.204*s-.584*sin(a)*sin(yaw),.584*(1-cos(a))+.038*arc,-.584*sin(a)*cos(yaw));
   pants.morphTargetInfluences[0]=squat;
 };
}

// 肘、袖口与手掌沿同一条关节链运动，摆臂时不拉长袖子。双手始终从脸的两侧通过。
function bindArm(body,i){
 const s=i?1:-1,part=name=>body.children.filter(c=>c.name===name)[i];
 const shoulder=part('袖根'),elbow=part('肘关节'),fore=part('前臂'),hand=part('手心');
 const upper=shoulder.getObjectByName('上臂'),lower=fore.getObjectByName('下臂');
 const up=V(0,1,0),dir=V();
 function swing(node,a,b,length,angle,forward,wrist=0){
   dir.set(s*sin(angle),-cos(angle),forward).normalize();
   b.copy(a).addScaledVector(dir,length);
   node.quaternion.setFromUnitVectors(up,dir);
   node.scale.set(1.055,length-wrist,1.055);
 }
 return (reach,squat,breath,big)=>{
   const extend=reach*(1+.035*s);
   swing(upper,shoulder.position,elbow.position,.339,.73+.83*extend+.02*breath,.29-.52*squat+.285*extend);
   fore.position.copy(elbow.position);
   swing(lower,fore.position,hand.position,.385,.176+(1.95+.165*big)*extend,.886-1.15*squat-.36*extend,.088);
   hand.rotation.set(.12-.25*reach,s*.18,s*(.12-.62*extend));
 };
}

export function makeStarChild(){
 const root=group(null,'星光下的小伙伴');
 const child=makeChild('knit'),{body,head}=child;
 root.add(child.root);
 child.root.getObjectByName('掌心花').visible=false;
 dress(body);
 const arms=[0,1].map(i=>bindArm(body,i));
 const legs=child.root.children.filter(c=>c.name==='裤腿').map((leg,i)=>bindLeg(leg,i?1:-1));
 const pin=head.getObjectByName('发卡');
 function pose({time=0,u=0,crouch=0,land=0,joy=0,lookBack=0,big=0}={}){
   const arc=4*u*(1-u),squat=max(crouch,.82*land),breath=sin(time*2.1);
   const smile=max(joy,arc),turn=lookBack*(1-arc);
   child.pose(time,'wave',.48+.32*smile,-turn,-.16*squat);
   child.root.position.y=(.72+.30*big)*arc;
   // 腰是前倾轴。抬头看星星，落地低头看脚下，回头时肩比眼睛转得少。
   const nod=.109*squat-.069*arc;
   body.rotation.set(nod,-.167*turn,.029*turn,'YXZ');
   body.position.set(.017*turn,.011*breath-.102*squat,-.614*sin(nod));
   head.position.y=1.921+.008*breath+.015*smile;
   head.rotation.set(-.08+.102*squat-.08*arc-.073*turn,-.103-.91*turn+.03*breath,
      -.075+.135*turn-.072*arc,'YXZ');
   pin.rotation.z=.077*arc-.042*land;
   const reach=Math.pow(arc,.82);
   for(let i=0;i<2;i++){
     arms[i](reach,squat,breath,big);
     legs[i](arc,squat,big);
   }
 }
 pose();
 return {root,pose};
}

// 小伙伴各自摆姿势。影子和队列读外层地面位置，内部模型只管屈膝、腾空和接星星。
function makeStarRabbit(){
 const root=group(null,'领跳小兔'),rabbit=makeRabbit(T,rabbitCoats[0]);
 const head=rabbit.root.getObjectByName('Rabbit head');
 const ears=['Left ear','Right ear'].map(name=>head.getObjectByName(name));
 root.add(rabbit.root);
 function pose({time,u,crouch,land,joy,lookBack,big,catchStar=0}){
   const arc=4*u*(1-u),sniff=catchStar*sin(time*19);
   const flick=Math.pow(max(0,sin(time*2.8)),6)*(1-arc);
   rabbit.pose({time,peek:.38+.2*joy+.13*lookBack+.23*catchStar,
     crouch:.83*crouch,land:.83*land,air:(.77+.095*big)*sin(pi*u),
     listen:lerp(-.16,.79,lookBack)+.14*flick});
   head.rotation.x-=.14*catchStar+.037*sniff;
   head.rotation.y+=.246*catchStar-.28*lookBack;
   head.position.y+=.011*sniff;
   ears[0].rotation.z+=.38*flick+.19*land;
   ears[1].rotation.x-=.25*flick+.32*land;
   // 同一套兔爪直接落在星面上，模型内的蹬腿已经给出了脚垫离地量。
   rabbit.root.position.y=(.49+.20*big)*arc/.8;
 }
 return {root,pose,point:anchor(rabbit.root,'Rabbit nose',0,.045,.165)};
}

// 把星光锚到真实关节，头部摆动和猫爪伸缩过程中也不会隔空传递。
function anchor(model,name,x,y,z){
 const bone=model.getObjectByName(name);
 if(!bone)throw Error('找不到接星关节 '+name);
 return group(bone,'接星位置',x,y,z);
}

function makeStarCat(){
 const root=group(null,'扑星三花猫'),cat=makeCat(T),tail=cat.root.getObjectByName('Cat tail');
 const ear=cat.head.getObjectByName('Left triangular cat ear');
 root.add(cat.root);
 function pose({time,u,crouch,land,lookBack,big,catchStar=0}){
  const arc=4*u*(1-u),stretch=sin(pi*u),swing=sin(2*pi*u);
  const press=.62*crouch+.47*land;
  // 临起跳先压低肩膀。空中双前爪向前够，停下接星星时仅抬靠镜头的一只。
  cat.pose({time,toyCoil:press,toySide:-1,toyReach:max(stretch,catchStar),toyBrace:.9*stretch,
   toyPawX:-.142-.078*catchStar,toyPawY:.204+.143*catchStar+.028*swing,
   toyPawZ:.522+.076*catchStar,look:-.42*lookBack-.39*catchStar,
   lookUp:.56*stretch+.34*lookBack,lookDown:.32*press+.38*catchStar});
  cat.root.rotation.x=-.18*swing;
  cat.root.position.y=(.575+.173*big)*arc/1.08;
  cat.head.rotation.z+=.173*lookBack-.16*catchStar;
  ear.rotation.x+=.26*land+.125*sin(time*6.9);
  // 毛环和尾尖都是尾根的子节点，一起扬起并缓缓回摆。
  tail.rotation.x+=.36*arc+.21*lookBack-.11*press;
  tail.rotation.y+=.47*sin(3.6*time+.8)+.18*arc;
  tail.rotation.z+=.22*sin(3.6*time);
 }
 return {root,pose,point:anchor(cat.root,'Left front cat paw',0,.072,.076)};
}

function makeStarDog(){
 const root=group(null,'摇尾柯基'),dog=makeCorgi(T);
 const head=dog.root.getObjectByName('Dog head'),tail=dog.root.getObjectByName('Dog tail');
 const feet=corgiLegs.map(()=>({}));
 root.add(dog.root);
 function pose({time,u,crouch,land,joy,lookBack,big,catchStar=0,toss=0}){
  const arc=4*u*(1-u),swing=sin(2*pi*u),squat=.63*crouch+.48*land;
  // 小短腿前后分拍。起跳时前爪先收，落地时后爪仍然抬着，脚垫由原腿部关节链带动。
  corgiLegs.forEach(({front,z},i)=>{
   const delta=front?1:-1,foot=feet[i];
   foot.localZ=z+delta*(front?.129:.095)*arc;
   foot.up=(.125+.041*delta*(1-2*u))*arc;
   foot.pitch=delta*(.21-.36*u)*arc;
  });
  dog.pose({time,feet,sniff:.74*squat+.41*catchStar*(1-toss),
   bark:.24+.21*joy+.17*arc+.18*lookBack,listenRain:.62*lookBack});
  // 围绕脚底压低躯干，落地后恢复，避免头与身体脱节。
  dog.root.scale.y=1-.143*squat;
  dog.root.rotation.x=-.19*swing;
  dog.root.position.y=(.355+.156*big)*arc/1.07;
  head.rotation.y-=.53*lookBack+.14*catchStar;
  head.rotation.x-=.32*toss+.08*lookBack;
  head.rotation.z+=.32*lookBack+.129*catchStar;
  tail.rotation.y=.99*sin(time*12.3)*(.63+.26*joy+.11*lookBack);
  tail.rotation.x=.24+.11*sin(time*9);
 }
 return {root,pose,point:anchor(dog.root,'Rounded nose',0,.042,.139)};
}

export function makeStarTeam(){
 const team=[makeStarChild(),makeStarRabbit(),makeStarCat(),makeStarDog()];
 return team.map((actor,i)=>{
  const size=[1,.8,1.08,1.07][i];
  const yaw=[.56,.92,.82,.87][i];
  // 渲染和动作检测复用同一个入口。脚掌着地时靠转头张望，不让四脚在地上转圈。
  function pose(m){
   actor.root.scale.setScalar(size*(m.show??1));
   actor.root.rotation.y=i?yaw+.17*sin(pi*m.u):yaw-.22*m.lookBack;
   actor.pose(m);
  }
  return {...actor,pose};
 });
}
