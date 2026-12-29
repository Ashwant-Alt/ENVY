const limit=(p,lo,hi)=>Math.max(lo,Math.min(hi,p));
// Renderer, controls, and minimap all use -Z as forward and +X as right at yaw zero.
export const inputs=(forward,right,yaw,maxSpeed)=>{
 const f=limit(forward,-1,1),r=limit(right,-1,1),n=Math.max(1,Math.hypot(f,r));
 const s=Math.sin(yaw),c=Math.cos(yaw);
 return {x:(s*f+c*r)*maxSpeed/n,z:(-c*f+s*r)*maxSpeed/n};
};
export const facing=(x,z)=>Math.atan2(x,-z);
export const approachHeading=(old,goal,k)=>old+Math.atan2(Math.sin(goal-old),Math.cos(goal-old))*limit(k,0,1);
export const modelForward=yaw=>[Math.sin(yaw),-Math.cos(yaw)];
export const joystickVector=(dx,dy,radius=37)=>{
 const r=Math.hypot(dx,dy);
 if(r<radius*.115)return {forward:0,right:0};
 const v=limit((r-radius*.115)/(radius*.885),0,1)/r;
 return {forward:-dy*v,right:dx*v};
};
