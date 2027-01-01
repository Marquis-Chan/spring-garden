// 共用原滑梯的落点和行走速度。先在出口旁等同伴落地，再从木槽的后面绕回。
// 构建和几何验收共用这一组替换，避免两边实走的路线不一致。
export const slidePatches=[
 ['at(exit+.33,-1.08),at(entrance-.23,-1.10)','at(exit+.56,1.12),at(entrance-.23,1.02)'],
 ["case 'return':",`case 'return':
        if(waypoint===1&&state.watchSeat&&!state.closing){
          const delta=-1.41-actor.yaw;
          actor.yaw+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-4*dt,4*dt);
          actor.gait=0;
          break;
        }`]
];
