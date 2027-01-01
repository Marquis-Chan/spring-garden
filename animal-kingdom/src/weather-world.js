import * as T from 'three';
import {habitats} from './map-view.js';
import {snowStyle,hasSnowWindow} from './weather-climate.js';
import {weatherAtlas,makeWeatherCover} from './weather-cover.js';
import {makeWeatherTracks} from './weather-tracks.js';
import {nearestSite} from './weather-surfaces.js';

const clamp=T.MathUtils.clamp;
const maxFalls=42,maxRings=8;
function snowCrystal(){
 // 六枚圆头花瓣合在同一张小剪影里，旋转时仍可辨认。
 const shape=new T.Shape();
 for(let i=0;i<72;i++){
  const a=i*Math.PI/36,r=.48+.48*Math.pow(.5+.5*Math.cos(a*6),2);
  if(i===0)shape.moveTo(r,0);else shape.lineTo(r*Math.cos(a),r*Math.sin(a));
 }
 shape.closePath();return new T.ShapeGeometry(shape);
}
function batch(root,name,geometry,color,count,opacity){
 const material=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity,side:T.DoubleSide});
 const mesh=new T.InstancedMesh(geometry,material,count);mesh.name=name;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.visible=false;mesh.renderOrder=5;
 root.add(mesh);return mesh;
}

export function createWeatherWorld(refs){
 const {camera,scene}=refs,atlas=weatherAtlas(),cover=makeWeatherCover(refs);
 const root=new T.Group();root.name='天气落点';scene.add(root);
 const rain=batch(root,'远近的短雨线',new T.SphereGeometry(1,6,4),'#b7e1e2',maxFalls,.66);
 const snow=batch(root,'稀疏的六瓣雪片',snowCrystal(),'#faffff',maxFalls,.94);
 // 和雪芯共享位置矩阵，冰面、浅色天空和沙滩上也能看到细细的蓝灰边缘。
 const rim=batch(root,'雪片冷色边缘',snow.geometry.clone().scale(1.24,1.24,1),'#76a6bb',maxFalls,.53);
 rim.instanceMatrix=snow.instanceMatrix;rim.renderOrder=4;
 snow.material.toneMapped=rim.material.toneMapped=false;
 const rippleGeo=new T.RingGeometry(.88,1,32);rippleGeo.rotateX(-Math.PI/2);
 const rings=batch(root,'水面上的雨雪涟漪',rippleGeo,'#d1f2e4',maxRings,.57);
 const contactSpot=batch(root,'地图上的第一处落点',new T.CircleGeometry(1,22).rotateX(-Math.PI/2),'#aabdb0',1,.7);
 const tracks=makeWeatherTracks(refs,root,atlas),pose=new T.Object3D(),surface={},projected=new T.Vector3();
 root.traverse(n=>{n.userData.weatherEffect=true;});
 const falls=[],contacts=[];
 let clock=0,credit=0,lastView=null,lastKind='clear',wet=0,frost=0,seedSnow=false;
 let source=10418,lastImpact=null,revision=-1,selectionTime=0,firstOnMap=false,solid=null;
 let slowTime=0,fastTime=0,lowDetail=false,densityFactor=1;
 const random=()=>{source=(Math.imul(source,1664525)+1013904223)>>>0;return source/4294967296;};

 // 冬舍只在下雪时出现，静态地形图中没有它。雪片落到当前屋面后及时消失。
 function surfaceAt(x,z,site,kind){
  const hit=atlas.sample(x,z,surface);
  if(hit&&site==='ranch'&&kind==='snow'){
   const y=refs.ranchView?.snowSurface?.(x,z);
   if(y!==undefined)hit.y=y;
  }
  return hit;
 }

 function addFall(kind,view,rig,overview,focus,inFlight=false){
  const near=overview?nearestSite(rig.x,rig.z):view,p=habitats[near];
  if(!p||near==='ocean'&&!overview)return;
  const x=(overview?rig.x:rig.x*.70+p.x*.30)+(random()-.5)*(overview?15:8.8);
  const z=(overview?rig.z:rig.z*.66+p.z*.34)+(random()-.59)*(overview?12:6.5);
  const site=overview?nearestSite(x,z):view,home=habitats[site];
  if(overview&&site!==near)return;
  if(Math.hypot(x-home.x,z-home.z)>home.r+.35)return;
  // 只有本地落雪的地块飘雪。海底的水面事件由画面上缘的弧窗负责。
  if(kind==='snow'&&snowStyle(site)!=='ground'||!overview&&site==='ocean')return;
  if(focus&&Math.hypot(x-focus.x,z-focus.z)<.84)return;
  if(!surfaceAt(x,z,site,kind))return;
  const top=Math.max(surface.y+.65,rig.y+(overview?2.2:2.75)+random()*1.63);
  const y=inFlight?surface.y+.3+random()*(top-surface.y-.3):top;
  if(falls.length<maxFalls)falls.push({kind,site,x,z,y,phase:random()*6.283,
   speed:kind==='rain'?4.7+random()*1.3:.77+random()*.45,size:.75+.54*random()});
 }
 function write(mesh){
  pose.updateMatrix();mesh.setMatrixAt(mesh.count++,pose.matrix);
 }
 function impact(f){
  if(!surface.water){
   if(f.hero){solid={x:f.x,y:surface.y+.026,z:f.z,kind:f.kind,at:clock};lastImpact={...solid,site:f.site};}
   return;
  }
  if(contacts.length>=maxRings)contacts.shift();
  const hit={site:f.site,x:f.x,y:surface.y+.025,z:f.z,at:clock,kind:f.kind};
  contacts.push(hit);lastImpact=hit;
 }
 function firstDrop(rig,kind,reduced){
  const site=nearestSite(rig.x,rig.z),home=habitats[site];
  if(kind==='snow'&&snowStyle(site)!=='ground')return;
  const x=T.MathUtils.lerp(rig.x,home.x,.55),z=T.MathUtils.lerp(rig.z,home.z,.55);
  if(!surfaceAt(x,z,site,kind))return;
  const f={kind,site,x,z,y:surface.y+2.18,phase:0,speed:2.36,size:2.85,hero:true};
  if(reduced)impact(f);else falls.push(f);
 }
 function update({view,rig,weather,dt=0,frameSeconds=dt,night=0,reduced=false,travel=false,focus=null,
  targets=[],width=0,playTop=0,playHeight=0,shade=0,windowAge=-1}){
  dt=clamp(dt,0,.12);clock+=dt;
  const overview=view==='overview',kind=weather.kind;
  if(revision!==weather.revision){
   revision=weather.revision;selectionTime=clock;
   firstOnMap=overview&&!travel&&kind!=='clear';
  }
  // 持续两秒低于每秒 30 帧时先减背景密度。连续恢复六秒再逐步回到正常密度。
  const elapsed=clamp(frameSeconds,0,.25);
  slowTime=frameSeconds>1/30?slowTime+elapsed:Math.max(0,slowTime-2*elapsed);
  fastTime=frameSeconds<1/35?fastTime+elapsed:0;
  if(slowTime>=2)lowDetail=true;else if(fastTime>=6)lowDetail=false;
  densityFactor=lowDetail?.40:Math.min(1,densityFactor+dt*.25);
  const changed=view!==lastView;
  if(changed||travel||reduced||kind!==lastKind)seedSnow=kind==='snow'&&!overview;
  if(changed||travel){
   falls.length=contacts.length=0;credit=0;solid=null;
   if(travel||!overview)firstOnMap=false;
  }
  if(reduced){falls.length=0;credit=0;}
  if(kind!==lastKind){credit=0;lastKind=kind;}
  lastView=view;
  // 转晴即停新雨雪，已经留在实物上的湿色和雪边用约八秒恢复。
  wet=Math.max(weather.rain,wet-dt/7.4);frost=Math.max(weather.snow,frost-dt/8.2);
  cover.snow.value=frost;cover.rain.value=wet;
  cover.localSnow.value=overview||snowStyle(view)==='ground'?1:0;
  // 拂动暖地窗台时，让一块柔光沿真实地面或枝梢靠近目标，保留云影。
  const windowSite=overview&&rig?nearestSite(rig.x,rig.z):view;
  const destination=overview?habitats[windowSite]:focus;
  const glow=cover.windowLight.value;
  if(!travel&&kind==='snow'&&hasSnowWindow(windowSite)&&destination&&windowAge>=0&&windowAge<1){
   const phase=reduced?1:T.MathUtils.smoothstep(windowAge,.07,.67);
   const intensity=T.MathUtils.smoothstep(windowAge,0,.13)*(1-T.MathUtils.smoothstep(windowAge,.72,1));
   glow.set(destination.x+(1-phase)*1.34,destination.z-(1-phase)*.74,intensity*(1-.72*shade),night);
  }else glow.z=0;
  if(firstOnMap&&rig&&clock-selectionTime>=(reduced?0:.22)){
   firstOnMap=false;firstDrop(rig,kind,reduced);
  }
  const allow=rig&&!travel&&!reduced&&view!=='ocean';
  const falling=kind==='rain'?weather.rain:weather.snow;
  if(allow&&kind!=='clear'&&(kind==='rain'||overview||snowStyle(view)==='ground')){
   // 带着雪切换场景时，空中已经有高低错落的雪片，不用再等它们从镜头外飘下来。
   if(seedSnow&&falling>.38){
    seedSnow=false;
    for(let i=0;i<18&&falls.length<(lowDetail?10:14);i++)addFall(kind,view,rig,false,focus,true);
   }
   const snowy=kind==='snow';
   const delay=(overview||snowy) ? .65 : 1.65;
   const density=(overview?.55:1)*(camera.right-camera.left<7?.72:1)*(1-.21*night)*(snowy?Math.max(.65,densityFactor):densityFactor);
   if(clock-selectionTime>delay){
    const rate=snowy?8.5:14;
    credit=Math.min(3,credit+falling*dt*rate*density);
    while(credit>=1){credit--;addFall(kind,view,rig,overview,focus);}
   }
  }
  rain.count=snow.count=rings.count=0;
  for(let i=falls.length-1;i>=0;i--){
   const f=falls[i];
   if(f.kind!==kind){f.tail=(f.tail??.38)-dt;if(f.tail<=0){falls.splice(i,1);continue;}}
   const isRain=f.kind==='rain',motion=isRain?-.16:.14*Math.sin(clock*2.35+f.phase);
   f.x+=dt*motion;f.y-=dt*f.speed;
   const hit=surfaceAt(f.x,f.z,f.site,f.kind);
   if(!hit||f.y<=hit.y){
    if(hit&&f.kind===kind)impact(f);
    falls.splice(i,1);continue;
   }
   let clearance=1;
   if(!overview&&!f.hero&&targets.length&&width&&playHeight){
    // 沿用本帧真实的脸、足、篮口和座位投影，遇到轮廓前淡去，角色移动后不会留下静止空洞。
    projected.set(f.x,f.y,f.z).project(camera);
    const px=(projected.x*.5+.5)*width,py=playTop+(.5-projected.y*.5)*playHeight;
    for(const t of targets){
     const dx=(px-t.screen.x)/t.w,dy=(py-t.screen.y)/t.h;
     clearance=Math.min(clearance,T.MathUtils.smoothstep(dx*dx+dy*dy,.43,1.04));
     if(!clearance)break;
    }
    if(!clearance){falls.splice(i,1);continue;}
   }
   const scale=f.size*(f.tail===undefined?1:f.tail/.38)*clearance;
   if(isRain){
    const h=Math.min(.12*scale,(f.y-hit.y)*.8);
    pose.position.set(f.x,f.y,f.z);pose.rotation.set(0,0,-.063);pose.scale.set(.0105*scale,h,.0105*scale);write(rain);
   }else{
    const radius=(overview?.066:clamp((rig?.height??7)*.011,.072,.105))*scale;
    pose.position.set(f.x,f.y,f.z);pose.quaternion.copy(camera.quaternion);pose.rotateZ(f.phase+clock*.5);
    pose.scale.setScalar(radius);write(snow);
   }
  }
  // 只在水面落点画圈。土壤、枝叶和屋顶各自的颜色变化不调用水圈或动物事件。
  for(let i=contacts.length-1;i>=0;i--){
   const c=contacts[i],t=(clock-c.at)/.77;
   if(t>=1){contacts.splice(i,1);continue;}
   const r=(.032+.19*t)*(c.kind==='snow'?.72:1);
   pose.position.set(c.x,c.y,c.z);pose.rotation.set(0,0,0);pose.scale.setScalar(r);
   if(t>.74)pose.scale.multiplyScalar((1-t)/.26);
   write(rings);
  }
  contactSpot.count=0;
  if(solid&&clock-solid.at<1.35){
   const t=(clock-solid.at)/1.35;
   pose.position.set(solid.x,solid.y,solid.z);pose.rotation.set(0,0,0);pose.scale.setScalar(.075+.19*t);
   contactSpot.material.color.set(solid.kind==='snow'?'#e8efdd':'#587e72');
   contactSpot.material.opacity=.62*(1-t);write(contactSpot);
  }
  rain.material.opacity=.60+.16*night;snow.material.opacity=.94-.18*night;
  rim.count=snow.count;rim.visible=rim.count>0;
  for(const mesh of [rain,snow,rings,contactSpot]){mesh.visible=mesh.count>0;if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;}
  tracks.update(view,clock,frost,!overview&&!travel&&kind==='snow'&&snowStyle(view)==='ground',lowDetail);
  root.visible=wet+frost>0||falls.length>0||contacts.length>0;
 }
 function inspect(){
  return {rain:rain.count,snow:snow.count,rings:rings.count,wet,frost,lowDetail,windowLight:cover.windowLight.value.z,materials:cover.materialCount,
   prints:tracks.inspect(),lastImpact:lastImpact&&{...lastImpact}};
 }
 return {update,inspect,root};
}
