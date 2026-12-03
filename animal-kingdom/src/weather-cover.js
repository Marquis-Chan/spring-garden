import * as T from 'three';
import {relief,weatherMeshes} from './weather-surfaces.js';
import {packedHeights,packedClimate,packedExposure} from './weather-relief.js';

function unpack(encoded,size){
 const bytes=atob(encoded),output=new Uint8Array(size);
 let k=0,i=0;
 while(i<bytes.length){
  const header=bytes.charCodeAt(i++);
  if(header<128){for(let n=0;n<=header;n++)output[k++]=bytes.charCodeAt(i++);}
  else{const end=k+header-127;output.fill(bytes.charCodeAt(i++),k,end);k=end;}
 }
 if(k!==size)throw Error('天气地表数据长度不符');
 return output;
}
let atlas=null;
export function weatherAtlas(){
 if(atlas)return atlas;
 const {width,height}=relief,total=width*height;
 const high=unpack(packedHeights,total),flags=unpack(packedClimate,total),exposure=unpack(packedExposure,total),texels=new Uint8Array(total*4);
 for(let i=0;i<total;i++){
  texels[4*i]=high[i];texels[4*i+1]=(flags[i]&31)*255/31;
  texels[4*i+2]=flags[i]>=128?255:0;texels[4*i+3]=exposure[i];
 }
 const texture=new T.DataTexture(texels,width,height);
 texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
 atlas={texture,sample(x,z,out={}){
  const i=Math.floor((x-relief.x)/relief.step),j=Math.floor((z-relief.z)/relief.step);
  if(i<0||i>=width||j<0||j>=height)return null;
  const k=j*width+i;
  out.y=relief.minY+high[k]*relief.range/255;out.water=flags[k]>=128;out.zone=(flags[k]&31)/31;
  return out;
 }};
 return atlas;
}

export function makeWeatherCover(refs){
 const sample=weatherAtlas(),snow={value:0},rain={value:0},localSnow={value:1},windowLight={value:new T.Vector4()};
 const materials=new Set(),nodes=new Set(weatherMeshes(refs)),protectedMaterials=new Set();
 // 有些模型共享素材。只给布景独占的材质挂着色程序，防止动物或可拿走的物品也被染白。
 refs.scene.traverse(n=>{
  if(!n.isMesh||nodes.has(n))return;
  for(const m of Array.isArray(n.material)?n.material:[n.material])protectedMaterials.add(m);
 });
 for(const n of nodes)if(!protectedMaterials.has(n.material))materials.add(n.material);
 const {x,z,width,height,step,minY,range}=relief;
 const bounds={value:new T.Vector4(x,z,width*step,height*step)};
 const fragment=`
  float wetSurface=0.;
  if(weatherRain+weatherSnow*weatherLocalSnow>.001){
  vec2 weatherUV=(weatherPos.xz-weatherBounds.xy)/weatherBounds.zw;
  vec4 weatherMap=texture2D(weatherAtlas,weatherUV);
  float raised=smoothstep(.56,1.25,weatherPos.y);
  float exposure=mix(weatherMap.a,smoothstep(-.36,-.03,weatherPos.y-(weatherMap.r*${range.toFixed(1)}+${minY.toFixed(1)})),raised);
  float upward=smoothstep(.21,.86,normalize(weatherUp).y);
  float frostPattern=.51+.24*sin(weatherPos.x*2.4+weatherPos.z*.7+sin(weatherPos.z*3.3))
                 +.18*cos(weatherPos.z*2.8-weatherPos.x*.8)+.07*sin(weatherPos.x*10.+weatherPos.z*7.);
  float aboveWater=1.-smoothstep(.30,.76,weatherMap.b);
  wetSurface=weatherRain*exposure*aboveWater*mix(.35,1.,upward)*(.68+.32*frostPattern);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.77,.81),wetSurface);
  float frost=weatherSnow*weatherLocalSnow*weatherMap.g*exposure*aboveWater*upward;
  frost*=smoothstep(.29,.80,frostPattern+.16*clamp(weatherPos.y-.50,0.,1.));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.85,.86),mix(.36,.67,raised)*frost);
  }
  if(weatherWindow.z>.001){
   vec2 gap=(weatherPos.xz-weatherWindow.xy)/vec2(1.75,.92);
   float glow=(1.-smoothstep(.18,1.2,length(gap)))*weatherWindow.z;
   diffuseColor.rgb+=mix(vec3(.20,.155,.072),vec3(.094,.14,.19),weatherWindow.w)*glow;
  }
 `;
 for(const material of materials){
  const earlier=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
  material.onBeforeCompile=(shader,renderer)=>{
   earlier(shader,renderer);
   Object.assign(shader.uniforms,{weatherAtlas:{value:sample.texture},weatherBounds:bounds,
    weatherSnow:snow,weatherRain:rain,weatherLocalSnow:localSnow,weatherWindow:windowLight});
   shader.vertexShader='varying vec3 weatherPos; varying vec3 weatherUp;\n'+shader.vertexShader
    .replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nweatherUp=inverseTransformDirection(transformedNormal,viewMatrix);')
    .replace('#include <project_vertex>','#include <project_vertex>\nweatherPos=(modelMatrix*vec4(transformed,1.)).xyz;');
   shader.fragmentShader='uniform sampler2D weatherAtlas; uniform vec4 weatherBounds,weatherWindow; uniform float weatherSnow,weatherRain,weatherLocalSnow; varying vec3 weatherPos; varying vec3 weatherUp;\n'+shader.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\n'+fragment)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.38,wetSurface*.72);');
  };
  material.customProgramCacheKey=()=>key+'-precipitation-cover-v1';material.needsUpdate=true;
 }
 return {rain,snow,localSnow,windowLight,materialCount:materials.size};
}
