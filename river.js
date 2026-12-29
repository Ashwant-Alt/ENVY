import {clamp,river,landings,pierHeight,mix} from './world.js';
import {approachHeading,facing,inputs} from './movement.js';

export function closestDock(s){
  return landings.reduce((best,q)=>Math.abs(s.z-q.z)<Math.abs(s.z-best.z)?q:best,landings[0]);
}
export function dockInReach(s){
  if(s.flight||s.alt>.2)return null;
  if(s.boat)return closestDock(s);
  return landings.find(q=>Math.abs(s.z-q.z)<3.3&&s.x>q.start-4.1&&s.x<q.end+.27)||null;
}
export function toggleBoat(s){
  const q=dockInReach(s);
  if(!q)return 'Find a jetty at the boathouse or along the west bank';
  const boarding=!s.boat;
  const yaw=boarding?(q.z<20?Math.PI-.14:-.1):-Math.PI/2;
  const x=boarding?river(q.z)-4.52:q.start+.98;
  const y=boarding?-.46:pierHeight(q,x);
  Object.assign(s,{x,y,z:q.z,boat:boarding,mooring:q.index,horse:false,flight:false,alt:0,third:true,heading:yaw,yaw,
    tilt:boarding?-.052:.0,dx:0,dz:0,speed:0,power:0,paddle:0,gait:0,zoom:.96,snap:true,gx:x+1.65,gy:y+1.6,gz:q.z-1.6});
  return boarding?'Aboard · follow the river':'Moored at '+q.name;
}
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t)};
export function row(s,input,dt){
  const v=inputs(input.forward,input.right,s.yaw,input.fast?8.4:5.37);
  const ease=1-Math.exp(-dt*(input.stop?8:2.46));
  s.dx=mix(s.dx,input.stop?0:v.x,ease);
  s.dz=mix(s.dz,input.stop?0:v.z,ease);
  if(Math.abs(s.dx)<.009)s.dx=0;
  if(Math.abs(s.dz)<.009)s.dz=0;
  const z=clamp(s.z+s.dz*dt,-102,71);
  // Narrow the channel progressively between the bridge piers.
  const space=smooth((Math.abs(z+43)-4.2)/10);
  const center=mix(river(-43),river(z),space);
  const radius=mix(1.14,7.44,space);
  let edge=center-radius;
  for(const q of landings){
    const d=Math.abs(q.z-z);
    if(d<6)edge=Math.max(edge,mix(q.end+2.21,edge,smooth((d-2.8)/3.2)));
  }
  const x=clamp(s.x+s.dx*dt,edge,center+radius);
  const mx=(x-s.x)/dt,mz=(z-s.z)/dt;
  s.x=x;s.z=z;s.speed=Math.hypot(mx,mz);
  if(s.speed>.16)s.heading=approachHeading(s.heading,facing(mx,mz),1-Math.exp(-dt*3.56));
  s.power=mix(s.power,Math.min(1,s.speed/4.21),1-Math.exp(-dt*4.81));
  s.paddle=(s.paddle+dt*(3.14+.367*s.speed)*s.power)%(Math.PI*2);
  s.y=-.455+.036*Math.sin(s.time*1.66)+.019*Math.sin(s.paddle*2)*s.power;
}
