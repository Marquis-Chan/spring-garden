import * as T from 'three';
import {blink,eye} from './savanna-actors.js';
import {poseWhale,poseSeahorse,whaleTailBase,whaleTailLift,whaleTailDrift} from './ocean-state.js';

const smooth = T.MathUtils.smoothstep;
const vertexSkin = new T.MeshStandardMaterial({vertexColors:true,roughness:.76});
const seed = new T.SphereGeometry(1,20,14);
const mat = color => new T.MeshStandardMaterial({color,roughness:.72});
const on = (parent,geometry,material) => {
  const shape=new T.Mesh(geometry,material);
  parent.add(shape);
  return shape;
};
function oval(parent,material,position,scale) {
  const shape=on(parent,seed,material);
  shape.position.set(...position);shape.scale.set(...scale);
  return shape;
}
function hinge(parent,x,y,z) {
  const joint=new T.Group();joint.position.set(x,y,z);parent.add(joint);return joint;
}
function line(parent,points,radius,material) {
  return on(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length*2,radius,7,false),material);
}

// 一条光滑的中心线贯穿身体，每段的厚度也沿曲线插值。海马的卷尾与胸腹在同一张表皮上。
function skin(parent,sections,rows,sides,paint) {
  const curve=new T.CatmullRomCurve3(sections.map(([x,y])=>new T.Vector3(x,y,0)),false,'catmullrom',.42);
  const radii=new T.CatmullRomCurve3(sections.map((s,i)=>new T.Vector3(s[2],s[3],i)),false,'catmullrom',.42);
  const xyz=[],rgb=[],faces=[],c=new T.Vector3(),r=new T.Vector3(),v=new T.Vector3();
  for(let row=0;row<=rows;row++){
    const t=row/rows;curve.getPoint(t,c);curve.getTangent(t,v);radii.getPoint(t,r);
    for(let i=0;i<sides;i++){
      const angle=i*2*Math.PI/sides,h=Math.cos(angle)*Math.max(.002,r.x);
      const x=c.x-v.y*h,y=c.y+v.x*h,z=Math.sin(angle)*Math.max(.002,r.y);
      xyz.push(x,y,z);const color=paint(x,y,z,t,angle);rgb.push(color.r,color.g,color.b);
      if(row<rows){
        const a=row*sides+i,b=row*sides+(i+1)%sides;
        faces.push(a,b,a+sides,b,b+sides,a+sides);
      }
    }
  }
  for(let i=1;i<sides-1;i++)faces.push(0,i+1,i,rows*sides,rows*sides+i,rows*sides+i+1);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geometry.setIndex(faces);geometry.computeVertexNormals();
  return on(parent,geometry,vertexSkin);
}

// 头部保持刚性，按身体表面安放双眼。鲸和海豚能眨眼，鱼类只随水流转动目光。
export function seaEyes(parent,face,x,y,z,size,kind) {
  const iris=mat(kind==='horse'||kind==='clown'?'#a55729':'#477184');
  const pupil=mat('#182936'),glint=mat('#fff8e4'),sides=[-1,1];
  const looks=sides.map(side=>eye(T,parent,kind+' eye',seed,[x,y,side*z],side<0?Math.PI:0,
    iris,pupil,glint,{rx:size*1.04,ry:size*(kind==='whale'?.84:.96),depth:size*.19,tilt:0,face}));
  return a=>{
    const phase=a.phase??0;
    const open=kind==='whale'?blink(phase/1.38,6.5):kind==='dolphin'?blink(phase/3.5,4.7):1;
    const ahead=.29*Math.sin(phase*.56)+.56*(a.pose??0);
    looks.forEach((look,i)=>look(open,0,sides[i]*ahead,.32*Math.cos(phase*.67)-.56*(a.touch??0)));
  };
}

// 截面沿伸展方向逐渐变薄，尾鳍的后缘留缺口，左右胸鳍各长在自己的肩上。
function fin(parent,rings,side,dark,light,name) {
  const points=[],colors=[],index=[],c=new T.Color(),top=new T.Color(dark),under=new T.Color(light);
  const sides=18;
  for(const [i,[x,y,z,chord,thick]] of rings.entries()){
    for(let j=0;j<sides;j++){
      const ang=j*Math.PI*2/sides,cy=Math.sin(ang);
      points.push(x+chord*Math.cos(ang),y+thick*cy,side*z);
      c.copy(under).lerp(top,smooth(cy,-.53,.51));colors.push(c.r,c.g,c.b);
      if(i+1<rings.length){
        const a=i*sides+j,b=i*sides+(j+1)%sides;
        if(side>0)index.push(a,b,a+sides,b,b+sides,a+sides);
        else index.push(a,a+sides,b,b,a+sides,b+sides);
      }
    }
  }
  const geom=new T.BufferGeometry();geom.setIndex(index);
  geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
  const mesh=on(parent,geom,vertexSkin);mesh.name=name;return mesh;
}

// 斑点沿体长和身围分布，首尾两圈在背脊无缝相接。
function whaleMottle(x,angle){
  const u=x*5.6,v=angle*16/(Math.PI*2),ix=Math.floor(u),iv=Math.floor(v);
  let strength=0;
  for(let i=ix-1;i<=ix+1;i++)for(let j=iv-1;j<=iv+1;j++){
    const seed=i*79.43+((j%16+16)%16)*37.67;
    const noise=k=>T.MathUtils.euclideanModulo(Math.sin(seed+k)*43758.5453,1);
    const dx=u-i-.12-.76*noise(1),dy=v-j-.12-.76*noise(7);
    const r=.23+.34*noise(5);
    strength=Math.max(strength,(1-smooth(Math.hypot(dx,dy),r*.30,r))*(.35+.65*noise(3)));
  }
  return strength;
}

export function blueWhale(root){
  const whale=hinge(root,0,0,0);
  const back=new T.Color('#547996'),belly=new T.Color('#c1ced0'),silver=new T.Color('#93aebb'),color=new T.Color();
  const hull=skin(whale,[
    [-1.85,-.075,.018,.033],[-1.69,-.064,.115,.096],[-1.44,-.025,.172,.128],
    [-1.10,.010,.239,.193],[-.76,.032,.328,.281],[-.35,.048,.425,.394],
    [.07,.045,.484,.466],[.45,.034,.513,.503],[.75,.017,.501,.518],
    [1.00,-.010,.444,.523],[1.28,-.024,.355,.505],[1.53,-.028,.273,.471],
    [1.78,-.025,.198,.415],[1.96,-.018,.143,.345],[2.08,-.010,.106,.244],
    [2.145,-.005,.069,.149],[2.17,0,.013,.035]
  ],108,64,(x,y,z,t,angle)=>{
    const height=Math.cos(angle),side=smooth(height,-.58,-.12);
    color.copy(belly).lerp(back,side);
    // 低对比、不规则的浅斑融进背侧；喉沟只延伸到下颌腹面。
    const flank=smooth(x,-1.62,-.65)*(1-.90*smooth(x,1.15,1.91));
    color.lerp(silver,.27*whaleMottle(x,angle)*flank*side);
    const pleats=smooth(x,-.30,.45)*(1-smooth(x,1.85,2.16))*(1-smooth(height,-.44,-.15));
    return color.multiplyScalar(1-.12*pleats*smooth(Math.cos(angle*27+.4*x),.0,.97));
  });
  hull.name='蓝鲸的躯干与宽吻';
  // 鼻脊直接隆起在表皮上，两端顺着吻部收平。
  const pos=hull.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(x>.95&&y>0){
      const rise=.028*smooth(x,.95,1.24)*(1-smooth(x,1.87,2.14));
      pos.setY(i,y+rise*Math.exp(-z*z/.005));
    }
  }
  hull.geometry.computeVertexNormals();
  const ray=new T.Raycaster(),rim=mat('#515f6d');
  const surface=(x,y)=>{
    ray.set(new T.Vector3(x,y,1),new T.Vector3(0,0,-1));
    return ray.intersectObject(hull,false)[0].point.z;
  };
  const crown=(x,z)=>{
    ray.set(new T.Vector3(x,1,z),new T.Vector3(0,-1,0));
    return ray.intersectObject(hull,false)[0].point.y;
  };
  for(const side of [-1,1]){
    const mouth=Array.from({length:30},(_,i)=>{
      const f=i/29,x=.81+1.335*f,y=-.065-.105*Math.sin(f*Math.PI)+.053*f;
      return new T.Vector3(x,y,side*(surface(x,y)+.002));
    });
    line(whale,mouth,.012,rim);
    const nostril=Array.from({length:8},(_,i)=>{
      const f=i/7,x=.91+.123*f,z=side*(.056+.025*Math.sin(Math.PI*f)-.017*f);
      return new T.Vector3(x,crown(x,z)+.002,z);
    });
    line(whale,nostril,.011,rim);
  }
  const look=seaEyes(whale,hull,.825,.072,surface(.825,.072),.078,'whale');

  const {x,y}=whaleTailBase;
  const rear=hinge(whale,x,y,0),shoulders=[];
  rear.name='鲸尾根';
  // 蓝鲸的背鳍小而靠后，短胸鳍在肩后向两侧收尖。
  const dorsal=fin(whale,[[-.87,0,0,.202,.062],[-.90,0,.13,.170,.046],[-.94,0,.20,.104,.029],
    [-.995,0,.26,.051,.016],[-1.05,0,.289,.009,.004]],1,'#547996','#66899e','蓝鲸的小背鳍');
  dorsal.position.y=.194;dorsal.rotation.x=-Math.PI/2;
  const hitPoints=[];
  function hit(parent,x,y,z,w,h){hitPoints.push({node:hinge(parent,x,y,z),w,h});}
  hit(whale,.72,0,0,.69,.52);hit(whale,1.46,-.02,0,.60,.41);hit(whale,1.97,-.02,0,.31,.27);
  hit(whale,-.72,0,0,.62,.36);hit(whale,-1.30,0,0,.43,.27);hit(rear,-.03,0,0,.36,.24);
  for(const side of [-1,1]){
    fin(rear,[[.015,0,0,.089,.057],[-.070,.005,.18,.191,.064],[-.15,.022,.44,.253,.052],
      [-.29,.048,.67,.197,.039],[-.42,.091,.84,.117,.026],[-.51,.116,.95,.016,.005]],
      side,'#527792','#9cb5bf','有缺口的水平尾叶');
    hit(rear,-.29,.06,side*.63,.32,.24);
    const shoulder=hinge(whale,.56,-.13,side*.421);shoulders.push(shoulder);
    fin(shoulder,[[.01,0,0,.144,.085],[-.023,-.053,.15,.16,.064],[-.112,-.118,.31,.153,.049],
      [-.236,-.191,.47,.122,.032],[-.361,-.245,.605,.074,.020],[-.456,-.269,.669,.012,.006]],
      side,'#6489a0','#bbccd0','蓝鲸的尖胸鳍');
    hit(shoulder,-.24,-.18,side*.45,.28,.22);
  }
  const rest=pos.array.slice(),normal=hull.geometry.attributes.normal,restNormal=normal.array.slice();
  function pose(a){
    const lift=whaleTailLift(a),drift=whaleTailDrift(a);
    for(let i=0;i<pos.count;i++){
      const x=rest[3*i];if(x>-.95)break;
      const span=-.95-whaleTailBase.x,bend=Math.min(1,(-.95-x)/span);
      pos.setY(i,rest[3*i+1]+lift*bend*bend);
      pos.setZ(i,rest[3*i+2]+drift*bend*bend);
      normal.setX(i,restNormal[3*i]+(bend<1?2*bend/span:0)*(lift*restNormal[3*i+1]+drift*restNormal[3*i+2]));
    }
    pos.needsUpdate=normal.needsUpdate=true;
    rear.position.y=whaleTailBase.y+lift;rear.rotation.z=-lift*1.66;
    rear.position.z=drift;rear.rotation.y=drift*1.28;
    shoulders.forEach((p,i)=>{p.rotation.x=(i?1:-1)*(.07*a.sweep+.17*a.pose);});
    look(a);poseWhale(a,whale.rotation);
  }
  return {pose,hitPoints};
}

export function linedSeahorse(root) {
  const horse=hinge(root,0,0,0);
  const apricot=new T.Color('#edb664'),ivory=new T.Color('#ffe0a3'),umber=new T.Color('#b87848'),c=new T.Color();
  const spiral=[];
  for(let i=0;i<=15;i++){
    const t=i/15,ang=-2.13*Math.PI+t*1.93*Math.PI,r=.010+.137*t;
    spiral.push([-.105+r*Math.cos(ang),-.263+r*Math.sin(ang),.005+.046*t,.005+.035*t]);
  }
  const shape=skin(horse,[...spiral,[.05,-.18,.069,.060],[.027,-.083,.123,.096],
    [-.015,.020,.164,.108],[-.070,.132,.112,.086],[-.09,.231,.068,.059],
    [-.059,.321,.088,.077],[.028,.372,.105,.093],[.126,.342,.090,.079],
    [.192,.293,.052,.053],[.243,.265,.039,.043],[.302,.236,.035,.037],
    [.352,.213,.039,.042],[.366,.205,.036,.038]],92,32,(x,y,z,t,angle)=>{
      const back=smooth(Math.cos(angle),-.37,.93);
      c.copy(ivory).lerp(apricot,.25+.72*back).lerp(umber,.30*back);
      if(t>.54&&t<.79)c.multiplyScalar(1-.056*(.5+.5*Math.cos(y*69+z*8)));
      return c;
    });
  shape.name='长吻、拱颈和卷尾连成的海马';
  const lip=oval(horse,mat('#936344'),[.367,.204,0],[.014,.025,.028]);
  lip.name='海马吻端';
  const look=seaEyes(horse,shape,.082,.371,.082,.037,'horse');
  const crown=mat('#dba661');
  skin(horse,[[-.084,.375,.044,.039],[-.091,.426,.046,.042],[-.087,.470,.037,.039],
    [-.097,.493,.016,.017]],11,16,()=>apricot);
  for(const [x,y,z] of [[-.118,.481,.012],[-.062,.485,-.01]])oval(horse,crown,[x,y,z],[.011,.039,.014]);
  const dorsal=hinge(horse,-.162,.075,0);
  fin(dorsal,[[.011,.035,0,.057,.011],[-.003,.039,.045,.075,.011],[-.023,.043,.090,.083,.009],
    [-.031,.044,.117,.071,.005]],1,'#e7be80','#efd998','半透明背鳍').rotation.y=-Math.PI*.48;
  const rest=shape.geometry.attributes.position.array.slice(),vertices=shape.geometry.attributes.position;
  return a=>{
    const effort=a.pose*(1-.70*(a.touch??0));
    // 卷尾内圈轻轻松开，靠近腹部的尾根始终保持连续。
    for(let i=0;i<vertices.count;i++){
      const row=Math.floor(i/32)/92;if(row>.50)break;
      const reach=(1-smooth(row,0,.5))*effort,x=rest[i*3],y=rest[i*3+1];
      vertices.setXYZ(i,x-.13*reach,y-.095*reach,rest[i*3+2]);
    }
    vertices.needsUpdate=true;
    look(a);poseSeahorse(a,horse.rotation);
    dorsal.rotation.y=.46*Math.sin(a.phase*2.1);
  };
}
