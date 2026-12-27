import {blink,clay,closedShape,eye,group,legPart,makeLeg,mesh,paintSphere,tube} from './savanna-actors.js';
import {foxLegs} from './paw-walk.js';

export function makeFox(T,groundAt){
 const root=group(T,null,'赤狐'),body=group(T,root,'躯干'),head=group(T,body,'头',[0,.48,.324]);
 const soft=new T.SphereGeometry(1,24,16),small=new T.SphereGeometry(1,14,10);
 const orange=clay(T,'#c6844f'),ginger=clay(T,'#ad5d37'),cream=clay(T,'#e8d4b3');
 const pupil=clay(T,'#34272a',.45),glint=clay(T,'#ffefd8',.43);
 const cocoa=clay(T,'#59443c'),inner=clay(T,'#d3a099'),amber=clay(T,'#986c3f');
 const fiber=clay(T,'#ffffff',.81,true);
 const red=new T.Color('#b66339'),white=new T.Color('#ecd6b8'),brindle=new T.Color('#d78c51');
 // 奶油色颊毛斜向两侧扬起，保留狐狸窄长的口鼻和深色耳尖。
 const dorsal=paintSphere(T,(x,y,z)=>white.clone().lerp(brindle,T.MathUtils.smoothstep(y-.34*x*x,-.51,-.29))
  .lerp(red,T.MathUtils.smoothstep(y,.27,.81)*.68)
  .lerp(white,.53*T.MathUtils.smoothstep(.16-Math.hypot(Math.abs(x)-.59,1.53*(y-.47)),0,.13)*Math.max(0,z))
  .multiplyScalar(.99+.02*Math.sin(x*9+z*8)),48,36);
 // 一条背线从臀部顺到肩胛，浅色胸毛直接长在躯干上。
 const coat=closedShape(T,[
  [-.59,.427,.021,.043],[-.55,.427,.140,.154],[-.46,.435,.215,.199],
  [-.33,.442,.234,.217],[-.16,.459,.221,.202],[-.01,.468,.212,.207],
  [.13,.468,.215,.224],[.23,.465,.199,.229],[.32,.472,.156,.209],
  [.37,.489,.108,.157],[.40,.510,.053,.089],[.413,.515,.011,.023]
 ],32,(x,y,z)=>red.clone().lerp(brindle,.28+.32*T.MathUtils.smoothstep(y,.33,.63))
  .lerp(white,T.MathUtils.smoothstep(z,.06,.27)*(1-T.MathUtils.smoothstep(y,.44,.60))*.94));
 mesh(T,body,'从后胯到肩胸的赤狐皮毛',coat,fiber);
 const skull=mesh(T,head,'额头',dorsal,fiber,[0,.006,.089],[.207,.182,.215]);
 const bridge=[[-.015,-.054,.180,.11],[.12,-.059,.173,.105],[.23,-.102,.093,.074],[.31,-.129,.048,.040]];
 const muzzle=closedShape(T,bridge,24,
  (x,y,z)=>white.clone().lerp(brindle,T.MathUtils.smoothstep(y,-.106,-.023)));
 const snout=mesh(T,head,'狐吻',muzzle,fiber,[0,0,.10]);
 mesh(T,head,'黑鼻尖',small,cocoa,[0,-.115,.415],[.062,.036,.043]);
 const jaw=group(T,head,'下颌',[0,-.088,.108]);
 mesh(T,jaw,'下巴',small,cream,[0,-.029,.179],[.088,.038,.144]);
 const ears=[],eyes=[],feet=[];
 for(const side of [-1,1]){
  const ear=group(T,head,'三角耳',[side*.133,.112,.012]);
  const edge=closedShape(T,[[0,0,.088,.058],[.08,0,.074,.051],[.193,0,.044,.028],[.246,0,.009,.005]],20);
  const lining=closedShape(T,[[0,0,.051,.022],[.13,.010,.037,.018],[.195,0,.004,.004]],16);
  mesh(T,ear,'耳尖',edge,ginger,[0,0,0]).rotation.x=-Math.PI/2;
  mesh(T,ear,'温暖的耳甲',lining,inner,[0,.014,.044]).rotation.x=-Math.PI/2;
  ears.push({ear,side});
  eyes.push(eye(T,head,'眼',small,[side*.117,.026,.266],side*.62,amber,pupil,glint,
   {face:[skull,snout],rx:.054,ry:.047,depth:.012,tilt:-.09}));
  // 嘴角跟随口鼻截面，避免张口时在两侧悬出一截。
  const lip=Array.from({length:13},(_,i)=>{
   const t=i/12,z=.18+.13*t,j=z>bridge[2][0]?2:1;
   const a=bridge[j],b=bridge[j+1],u=(z-a[0])/(b[0]-a[0]);
   const [,y,rx,ry]=a.map((v,k)=>T.MathUtils.lerp(v,b[k],u));
   const angle=.25+(Math.PI/2-.25)*t;
   return [side*(rx+.002)*Math.cos(angle),y-(ry+.002)*Math.sin(angle),z+.10];
  });
  tube(T,head,'微翘的嘴角',lip,.005,cocoa);
  for(const front of [false,true]){
   const leg=makeLeg(T,root,'爪',legPart(T),orange,cocoa,'狐掌',[.052,.042,.075]);
   feet.push(leg);
  }
 }
 const tail=group(T,body,'蓬尾',[0,.475,-.486]);
 const tailForm=closedShape(T,[[-.741,-.033,.009,.014,.225],[-.69,-.057,.064,.071,.209],[-.56,-.09,.116,.101,.146],
  [-.37,-.09,.138,.109,.101],[-.22,-.062,.112,.099,.04],[-.06,-.026,.068,.065,.01],[.02,0,.046,.048,0]],27,
 (x,y,z)=>white.clone().lerp(red,T.MathUtils.smoothstep(z,-.61,-.47)).lerp(brindle,T.MathUtils.smoothstep(y,-.12,-.03)*.22));
 mesh(T,tail,'白尾尖',tailForm,fiber);
 const nose=group(T,head,'鼻前',[0,-.116,.431]);

 function pose({x:worldX,y:worldY=0,z:worldZ=0,yaw=0,time=0,gait=0,stride=0,sniff=0,dig=0,ears:alert=0,call=0,feet:steps}={}){
  const strideWave=Math.sin(stride),rotX=Math.cos(yaw),rotZ=Math.sin(yaw);
  body.position.y=.014*Math.abs(strideWave)*gait-.042*dig;
  body.rotation.z=.026*gait*strideWave;
  head.rotation.x=.54*sniff+.22*dig-.12*call;
  const turn=Math.sin(time*1.46)*Math.max(0,1-sniff-dig-alert-call-gait);
  head.rotation.z=.12*alert+.032*turn;
  head.rotation.y=.08*Math.sin(time*6)*alert+.073*turn;
  jaw.rotation.x=.23*call;
  tail.rotation.set(.06*Math.sin(time*1.2)+.17*dig,.12*Math.sin(time*1.6)-gait*strideWave*.22,-.12);
  for(const {ear,side} of ears){
   ear.rotation.z=side*(-.21-.12*alert);
   ear.rotation.y=side*(.34+.29*alert)+.07*Math.sin(time*3+side);
  }
  for(const open of eyes)open(blink(time,4.25),0,.42*turn,.4*alert-.8*sniff);
  for(const [i,leg] of feet.entries()){
   const {side,front,x,z}=foxLegs[i],foot=steps?.[i];
   const scrape=front?dig*(.61+.39*Math.cos(time*19+side*Math.PI*.5)):0;
   const pawX=foot?.localX??x,pawZ=(foot?.localZ??z)+scrape*.39,lift=foot?.up??0;
   const floor=worldX===undefined?0:groundAt(worldX+pawX*rotX+pawZ*rotZ,worldZ-pawX*rotZ+pawZ*rotX)-worldY;
   leg.place([x,.37+body.position.y,z],[(pawX+x)*.5,.19+floor*.45+lift*.45,z+(pawZ-z)*.65+(front?.035:-.056)],
    [pawX,floor+lift,pawZ],front?.062:.076,.040,foot?.pitch??0);
  }
 }
 pose();
 return {root,pose,nose};
}
