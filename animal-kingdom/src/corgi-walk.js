import {createPawWalk} from './paw-walk.js';

// 面朝本地 +Z。后脚先落、同侧前脚随后，左右错开半周期。
export const corgiLegs=[
 {side:1,front:false,offset:0}, {side:1,front:true,offset:.25},
 {side:-1,front:false,offset:.5}, {side:-1,front:true,offset:.75}
].map(leg=>({...leg,x:leg.side*(leg.front?.145:.152),z:leg.front?.253:-.412}));

export function createCorgiWalk(dog){
 return createPawWalk(dog,corgiLegs);
}
