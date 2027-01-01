import * as T from 'three';
import {clamp,ease,mix,forwardStep} from '../src/state.js';
import {slideHeight,slidePoint,slideYaw,slideWidth} from '../src/rainforest-slide.js';
import {seesawSpec} from '../src/bamboo-seesaw.js';
import {bambooOrigin} from '../src/bamboo-state.js';
import {floorAt} from './friend-spots.js';

const {sin,cos,abs,max,min}=Math;
const up=new T.Vector3(0,1,0);
const scratch=new T.Vector3(),wrist=new T.Vector3();
const axis=slidePoint(0,0,()=>0);
const dx=sin(slideYaw),dz=cos(slideYaw);
const riders=new WeakMap();
const s=seesawSpec;

// 角色的两条裤腿和鞋来自原模型。沿每一圈裤脚、鞋底与鞋帮抽样，
// 坐下时由裤子支撑，迈步时由最低的鞋沿支撑。
function skeleton(f){
 const model=f.root.children[0],body=f.head.parent;
 const arms=f.hands.map((hand,i)=>{
  const part=name=>body.children.filter(n=>n.name===name)[i];
  const shoulder=part('袖根'),elbow=part('肘关节'),fore=part('前臂');
  return {hand,shoulder,elbow,fore,upper:shoulder.getObjectByName('上臂'),lower:fore.getObjectByName('下臂')};
 });
 const legs=f.feet.map(foot=>{
  const node=foot.parent,samples=[];
  for(const m of node.children){
   if(!['灯笼裤','软鞋底','小鞋帮','圆头鞋'].includes(m.name))continue;
   const p=m.geometry.attributes.position;
   const n=m.name==='灯笼裤'?42:m.name==='圆头鞋'?44:40;
   for(let row=0;row<p.count;row+=n*2){
    for(let i=0;i<12;i++)samples.push(new T.Vector3().fromBufferAttribute(p,row+Math.round(i*n/12)));
   }
  }
  return {node,samples};
 });
 const parts={model,body,arms,legs};
 riders.set(f,parts);return parts;
}

function bone(node,a,b){
 scratch.subVectors(b,a);
 node.scale.y=scratch.length();
 node.quaternion.setFromUnitVectors(up,scratch.normalize());
}
function arm(part,side,weight,step,sit,air,cheer,rock){
 const {hand,shoulder,elbow,fore,upper,lower}=part;
 const reach=.39*sit+air*.15;
 const lift=.27*cheer+.18*air;
 function move(node,x,y,z){
  node.position.x=mix(node.position.x,side*x,weight);
  node.position.y=mix(node.position.y,y,weight);
  node.position.z=mix(node.position.z,z,weight);
 }
 move(elbow,.55+lift*.47,.89+lift*.63+.1*sit-.042*rock,.08+.15*reach-.17*step);
 fore.position.copy(elbow.position);
 move(hand,.55-.19*sit+lift*1.12,.68+.25*sit+lift*1.52-.11*rock,.22+reach-.42*step);
 hand.rotation.z=mix(hand.rotation.z,side*(-.1-.85*sit),weight);
 wrist.copy(hand.position).addScaledVector(scratch.subVectors(elbow.position,hand.position).normalize(),.088);
 bone(upper,shoulder.position,elbow.position);bone(lower,fore.position,wrist);
}

// 木板与树干的高度取自同一个物理模型。坡顶、下滑与落地不使用固定的离地偏移。
export function rideSurface(mode,x,z,angle=0,pad=.066,floor=floorAt(mode,x,z)){
 if(mode==='rainforest'){
  const a=x-axis.x,b=z-axis.z,u=a*dx+b*dz,v=abs(a*dz-b*dx);
  if(v>slideWidth||u< -1.48||u>1.96)return floor;
  const side=clamp((v/slideWidth-.54)/.37);
  return floor+slideHeight(u)+.012+.068*side*side;
 }
 const h=x-bambooOrigin.x-s.x,v=z-bambooOrigin.z-s.z;
 if(abs(h)>s.halfLength+.02||abs(v)>s.halfWidth+.02)return floor;
 const local=h/cos(angle)+s.deckTop*Math.tan(angle);
 const soft=pad*(1-ease((Math.hypot(local-s.playerX,v)-.15)/.15));
 return bambooOrigin.y+s.pivotY+(s.deckTop+soft)/cos(angle)+h*Math.tan(angle);
}

export function applyRidePose(f,pose,shade){
 const {body,model,arms,legs}=riders.get(f)??skeleton(f);
 const {mode,x,z,yaw,weight=1,walk=0,step=0,sit=0,air=0,jump=0,angle=0,pad,
        cheer=0,lean=0,slope=0}=pose;
 const scale=f.root.scale.x,c=cos(yaw),sn=sin(yaw);
 f.root.rotation.y=yaw;
 model.position.y*=1-weight;
 const stride=Math.sin(step)*walk;
 body.rotation.x=mix(body.rotation.x,.068*walk-.042*sit+.15*lean,weight);
 body.rotation.z=mix(body.rotation.z,.045*stride,weight);
 body.position.x=.614*sin(body.rotation.z);
 body.position.z=-.614*sin(body.rotation.x);
 body.position.y*=1-.82*weight;
 f.head.rotation.y=mix(f.head.rotation.y,-.11*sit-.09*walk,weight);
 f.head.rotation.x=mix(f.head.rotation.x,-.088+.1*walk-.056*cheer,weight);
 // 滑梯旁的缓坡沿 z 方向抬高。以双脚前后各 30 cm 的高度拟合局部坡面，
 // 避免鞋子踏进上坡，也不用为每个顶点重算整个世界的地形。
 const floor=floorAt(mode,x,z);
 const near=mode==='rainforest'||abs(x-bambooOrigin.x)<2.12&&abs(z-bambooOrigin.z-s.z)<.96;
 const rising=mode==='rainforest';
 const far=rising?floorAt(mode,x,z-.30)-floor:0,close=rising?floorAt(mode,x,z+.30)-floor:0;
 const grade=(close-far)/.6,bend=(far+close)/.18;
 let support=-Infinity,sole=Infinity;
 for(let i=0;i<2;i++){
  const side=i?1:-1,phase=step+i*Math.PI;
  const swing=forwardStep(phase)*walk;
  arm(arms[i],side,weight,swing,sit,air,cheer,lean);
  const {node,samples}=legs[i];
  const turn=sit*(1.506-slope)+swing*.416+.18*air*(1-sit);
  const lift=.152*max(0,sin(phase))*walk;
  node.rotation.set(-turn,side*(.056*sit-.068*(1-sit)),0,'YXZ');
  scratch.set(0,.591,0).applyQuaternion(node.quaternion);
  node.position.set(side*.197-scratch.x,.591-scratch.y+lift,-scratch.z);
  for(const v of samples){
   scratch.copy(v).applyQuaternion(node.quaternion).add(node.position);
   const y=scale*scratch.y;
   if(y>.49)continue;
   const wx=x+scale*(c*scratch.x+sn*scratch.z),wz=z+scale*(c*scratch.z-sn*scratch.x);
   sole=min(sole,y);
   const ground=floor+(wz-z)*(grade+bend*(wz-z));
   support=max(support,(near?rideSurface(mode,wx,wz,angle,pad,ground):ground)-y);
  }
 }
 // 起跳后按起止两处的支撑高度插值，跨过木板边缘时鞋子不会突然被木面顶高。
 const flying=pose.surface!==undefined;
 const altitude=flying?max(support,pose.surface-sole+jump):support+jump;
 pose.bottom=altitude+sole;
 f.root.position.set(x,altitude+.008,z);
 shade?.(x,z,scale,max(0,support-floor+jump)*1.6+sit);
}
