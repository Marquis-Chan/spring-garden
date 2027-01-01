import {clamp,ease} from './state.js';

// 和旧谷仓的立面共用坐标系。进入门洞之前先走直，避免转身时牛角擦到门框。
export const barnFront={x:-2.75,z:-3.95,yaw:.15,doorX:-.16,doorZ:.92,depth:1.56,half:.72,height:1.56};
const {x,z,yaw,doorX:center,doorZ:face,depth}=barnFront;
const cs=Math.cos(yaw),sn=Math.sin(yaw);
const axis=t=>[x+center*cs+(face+t)*sn,z-center*sn+(face+t)*cs];
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

// 两列从草地不同位置汇入同一段门道。以实际走过的距离推进脚步，回程沿原路逆序走。
function makeLane(home,rear){
 const bend=rear?1.81:4.14;
 const near=axis(bend-(rear?.81:.69)),corner=axis(bend);
 const end=home.slice(0,2),points=[axis(-depth),near];
 const contact=mix(corner,end,Math.min(1,(rear?.83:.65)/length(corner,end)));
 for(let i=1;i<=24;i++){
  const f=i/24;
  points.push(mix(mix(near,corner,f),mix(corner,contact,f),f));
 }
 if(length(contact,end)>.0001)points.push(end);
 const distances=[0];
 for(let i=1;i<points.length;i++)distances.push(distances[i-1]+length(points[i-1],points[i]));
 const last=distances.at(-1);
 function at(dist){
  if(dist<=0)return points[0];
  if(dist>=last)return end;
  let i=1;
  while(dist>distances[i])i++;
  return mix(points[i-1],points[i],(dist-distances[i-1])/(distances[i]-distances[i-1]));
 }
 return {last,at};
}

export function createBarnQueue(groups,homes,stepLength){
 const {cow,lamb,hen,chick,rooster,dog}=groups;
 const order=[...cow,...lamb,...hen,...chick,...rooster,...dog];
 // 间距计入鼻尖、尾巴和弯道内侧的余量，进门与出门使用同一把尺。
 const gaps=[0,2.48,1.97,1.39,1.29,.97,.58,.58,.58,.58,1.24,1.96];
 const row=order.map((a,i)=>{
  const home=homes[a.kind][a.index],route=makeLane(home,i<4);
  a.inside=false;
  return {a,route,home,d:route.last,ready:false,dir:0,space:gaps[i]};
 });
 let active=false,open=0;
 function begin(){
  if(active)return;
  active=true;
  for(const q of row){q.ready=false;q.d=q.route.last;q.dir=0;}
 }
 // 归舍前等刚起跳的小羊落地。沿用各自的草场路线，雨中母鸡先从鸡群后方绕出。
 function prepare(q,dt,walk,jumping){
  const {a,home}=q;
  if(q.ready||a.sleep>.08||jumping&&a.kind==='lamb')return;
  const [hx,hz]=home;
  const behind=a.kind==='hen'&&a.z<.65&&a.x>hx+.02;
  if(walk(a,hx,behind?a.z:hz,dt,a.kind==='dog'?1.87:1.13)&&!behind)q.ready=true;
 }
 function move(q,goal,dir,dt){
  const {a,route,d}=q;
  const span=(goal-d)*dir;
  // 还没轮到的伙伴可以先面向队伍，保持原地等待。
  const p=route.at(d-dir*.21),n=route.at(d+dir*.21);
  const heading=Math.atan2(n[0]-p[0],n[1]-p[1]);
  if(a.inside)a.yaw=heading;
  else{
   const delta=heading-a.yaw;
   a.yaw+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*4.3,dt*4.3);
  }
  if(span<=0)return;
  const speed=1.65;
  const v=Math.min(span,speed*dt*ease((Math.cos(heading-a.yaw)-.78)/.22));
  if(v<=0)return;
  q.d=v>=span?goal:d+dir*v;
  [a.x,a.z]=route.at(q.d);q.dir=dir;
  if(a.kind!=='dog')a.stride+=Math.PI*v/stepLength(a.kind,a.index);
  a.walking=Math.min(1,v/(dt*speed));
  a.inside=a.sheltered=q.d===0;
 }
 function step(dt,{snow,overnight,walk,jumping}){
  // 停雪若仍是夜里，只有排在最后的牧羊犬先出门。动物已入门时先穿完门道，不能在门框里掉头。
  const desired=q=>snow||overnight&&q.a.kind!=='dog'?-1:1;
  const waiting=row.some(q=>q.a.inside&&desired(q)>0||!q.a.inside&&desired(q)<0);
  const inDoor=q=>q.ready&&q.d>0&&q.d<depth+1.49;
  const crossing=row.find(q=>inDoor(q)&&q.dir!==desired(q));
  const needsDoor=waiting||row.some(inDoor);
  open=clamp(open+(needsDoor?1:-1)*dt/1.04);
  for(const q of row){
   const a=q.a;
   if(overnight&&a.kind==='dog'&&!a.inside&&q.d===q.route.last){q.ready=false;continue;}
   if(!q.ready&&desired(q)<0)prepare(q,dt,walk,jumping);
  }
  for(const dir of [-1,1]){
   const inward=dir<0;
   for(let k=0;k<row.length;k++){
    const i=inward?k:row.length-1-k,q=row[i],{a,d,route}=q;
    if(!q.ready||a.sleep>.01||(open<1&&(inward||inDoor(q)||a.inside)))continue;
    if(crossing){
     // 正在出门时，门外的同伴也要继续让路，直到最后一位通过窄门。
     if(dir!==crossing.dir||(inward?!inDoor(q):d===0))continue;
    }else if(desired(q)!==dir)continue;
    if(inward?d===0:d===route.last)continue;
    const ahead=row[i+dir];
    let goal=inward?0:route.last;
    if(ahead){
     if(inward&&ahead.d>0)goal=Math.min(route.last,ahead.d+q.space);
     if(!inward&&ahead.d<ahead.route.last)goal=Math.max(0,Math.min(goal,ahead.d-ahead.space));
    }
    move(q,goal,dir,dt);
   }
  }
  if(!snow&&!overnight&&open===0&&row.every(q=>q.d===q.route.last))active=false;
 }
 return {begin,step,get active(){return active;},get door(){return ease(open);},
  get dogFree(){return row.at(-1).d===row.at(-1).route.last;},
  get count(){return order.filter(a=>a.inside).length;}};
}
