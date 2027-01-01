import {groundHeight} from '../src/diorama.js';
import {worldSurfaceHeight} from '../src/world-landscape.js';
import {hillHeight} from '../src/bamboo-state.js';
import {coastLandHeight} from '../src/coast-diorama.js';

// 坐标固定在实物旁。转动或平移摄像机都不能改变脚底和球的接触点。
export const places={
 pond:      [4.37,4.39,.665,-.44,'sky',10.44,6.90],
 grove:     [13.87,2.74,.62,-.51,'berry',10.18,6.65],
 orchard:   [.245,8.5,.66,.32,'knit'],
 asia:      [24.88,3.95,.615,-.41,'berry'],
 savanna:   [19.48,11.16,.661,1.21,'sky',11.42,8.25],
 river:     [31.28,10.35,.69,-.42,'knit',11.46,8.66],
 rainforest:[40.79,4.52,.60,-.48,'sky',10.5,7.03],
 coast:     [32.14,13.04,.62,.46,'berry',11.44,7.12],
 ocean:     [50.22,17.74,.63,.18,'knit',11.96,7.47],
 ice:       [39.40,23.20,.585,.36,'knit',10.56,6.85],
 eucalyptus:[25.24,2.60,.648,.42,'sky',9.4,7.04],
 bamboo:    [14.85,-8.39,.61,.55,'berry',9.8,7.57],
 ranch:     [12.08,-8.51,.61,-.45,'knit',12.54,6.94]
};
export const original=m=>m==='orchard'||m==='asia';
export function floorAt(m,x,z){
 if(m==='ice')return .48;
 if(m==='ocean')return .84;
 if(m==='coast')return coastLandHeight(x,z);
 if(m==='bamboo')return .38+hillHeight(x-19,z+12);
 if(m==='ranch'||m==='eucalyptus')return worldSurfaceHeight(x,z);
 return groundHeight(x,z);
}
export function location(m,ratio){
 let [x,z,scale,yaw,dress]=places[m];
 if(ratio<=1){
  if(m==='orchard'){x=.89;z=12.18;scale=.745;}
  if(m==='asia'){x=22.81;z=6.47;scale=.715;}
  if(m==='grove'){x=12.80;z=3.99;}
  if(m==='rainforest'){x=40.58;z=4.89;}
  if(m==='river'){x=31.08;z=10.93;}
 }
 return {x,z,y:floorAt(m,x,z),scale,yaw,dress};
}
export function fitTrip(m,base,ratio){
 const {x,z,y,scale}=location(m,ratio);
 const frame={...base};
 if(m==='savanna'){frame.elevation=Math.max(frame.elevation,.372);frame.z=6.88;}
 if(m==='ocean'){frame.x=54.42;}
 if(m==='pond'){frame.z=-.45;}
 if(m==='coast'){frame.x=36.57;}
 if(m==='rainforest'){frame.z+=.50;frame.x+=.20;}
 if(m==='eucalyptus'){frame.z+=.43;frame.x-=.32;}
 if(m==='bamboo'){frame.z+=.35;}
 if(m==='ranch'){frame.z+=.55;frame.x+=.28;}
 const across=(x-frame.x)*Math.cos(frame.azimuth)-(z-frame.z)*Math.sin(frame.azimuth);
 const down=((x-frame.x)*Math.sin(frame.azimuth)+(z-frame.z)*Math.cos(frame.azimuth))*Math.sin(frame.elevation)+(frame.y-y)*Math.cos(frame.elevation);
 const clearance=scale*(m==='ocean'?1.90:1.39)+.24;
 const minWidth=Math.max(places[m][5]*(ratio<=1?.94:1),2*(Math.abs(across)+clearance));
 frame.height=Math.max(frame.height,places[m][6],minWidth/ratio,2*(down+.43));
 return frame;
}
