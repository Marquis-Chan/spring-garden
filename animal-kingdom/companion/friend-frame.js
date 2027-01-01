import {original,location,fitTrip} from './friend-spots.js';
import {panView} from '../src/map-view.js';

const fit=(n,low,high)=>Math.max(low,Math.min(high,n));

// 横向的空地放不下双臂时，换到路前方，避免站到蝴蝶、种子石和兔子的路径上。
export const spot=location;
// 计算正交镜头里小伙伴双臂和脚底的余量，平移时只限制将她推出屏幕的方向。
export function frameForFriends(mode,base,panX,panY,width,height){
 const ratio=width/height,orch=mode==='orchard',wide=ratio>1;
 const {x,z,y,scale}=spot(mode,ratio);
 const edge=scale*(mode==='ocean'?1.90:orch?1.31:1.68)+.14;
 const frame=original(mode)?{...base}:fitTrip(mode,base,ratio);
 if(original(mode)){
 if(wide&&orch){
  frame.x-=.24;
  frame.height=Math.max(frame.height,10.45/ratio);
 }
 if(wide&&!orch)frame.height=Math.max(frame.height,11.52/ratio,7.14);
 if(!wide){
  frame.y-=.32;
  frame.height=Math.max(frame.height,orch?10.88:10.31);
 }
 }
 const dx=x-frame.x,dz=z-frame.z;
 const across=dx*Math.cos(frame.azimuth)-dz*Math.sin(frame.azimuth);
 const down=(dx*Math.sin(frame.azimuth)+dz*Math.cos(frame.azimuth))*Math.sin(frame.elevation)+(frame.y-y)*Math.cos(frame.elevation);
 const half=frame.height*ratio/2,rate=frame.height/height;
 const limitX=fit(panX*rate,Math.max(-.95,-half+edge-across),Math.min(.95,half-edge-across));
 const limitY=fit(panY*rate,-.68,Math.min(.68,frame.height/2-.26-down));
 return panView(frame,limitX/rate,limitY/rate,width,height,false);
}
