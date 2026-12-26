import {ease} from './state.js';

// 端点是转弯时身体中心的极限位置。直线和半圆按实际路程衔接，折返时速度不会降到零。
function lane(left,right,radius,speed,y,z,drift,amplitude,x,towardRight) {
 const length=right-left-2*radius,half=length+Math.PI*radius;
 const start=towardRight?x-left-radius:half+right-radius-x;
 return {left:left+radius,right:right-radius,radius,speed,y,z,drift,amplitude,length,half,start};
}

// 从后往前依次错开鲸、鲨鱼和海豚所在的深度。上下水层随前后位置缓升，转弯时不遮住下一层。
export const oceanLanes={
 whale:   lane(52.42,57.26,.92,.52,4.49,14.18,.35,.068,54.08,true),
 dolphin: lane(52.60,59.22,.66,.92,4.93,18.54,.43,.054,58.18,false),
 shark:   lane(52.22,59.28,.86,.90,2.48,16.44,.33,.047,53.10,true),
 clown:   lane(52.60,56.22,.33,.60,1.52,17.22,.29,.061,55.24,true),
 horse:   lane(57.15,59.39,.37,.325,1.10,17.84,.25,.104,58.16,false),
 visitor: lane(54.91,56.31,.23,.46,.81,18.00,.17,.048,56.03,false)
};

export function sampleLane(a,path,distance) {
 const {length,half,radius}=path;
 const s=(path.start+distance)%(2*half),returning=s>=half;
 const along=returning?s-half:s,side=returning?-1:1;
 const angle=Math.max(0,(along-length)/radius);
 const dz=side*radius*Math.cos(angle);
 a.x=(returning?path.right:path.left)+side*(Math.min(along,length)+radius*Math.sin(angle));
 a.y=path.y+dz*path.drift+path.amplitude*Math.sin(s/half*2*Math.PI);
 a.z=path.z+dz;
 // 在弧顶略微起伏，正对镜头的那几帧也能看到鱼身继续前进。
 if(along>length)a.y-=.040*Math.sin(Math.PI*dz/radius);
 // 鳍尾在入弯前一点开始发力，出弯后恢复小幅巡游摆动。
 a.bend=ease((along-length+.12)/.42)*ease((half-along)/.35);
 a.heading=side*Math.PI/2+angle;
}
