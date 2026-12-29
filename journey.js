import {clamp,mix,river,road,blocked,travelHeight,sheltered,occlusion} from './world.js';
import {inputs,approachHeading,facing} from './movement.js';
import {row} from './river.js';
import {guide,stopRide,flightPoint} from './scenic.js';
import {locations} from './locations.js';

const lerp=(a,b,x)=>mix(a,b,1-Math.exp(-x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export function cycle(t){
  t=(t%236+236)%236;
  return {dark:clamp(.1+.9*smooth(0,47,t)-.91*smooth(92,140,t)+.01*smooth(202,236,t),0,1),
    rain:smooth(15,44,t)*(1-smooth(88,131,t)),phase:t<17?0:t<93?1:t<137?2:3};
}
export function locationAt(x,z,flight){
  if(flight)return ['Above Willowbank','The river bends around the village below.'];
  const closest=locations.map(q=>[Math.hypot(x-q.x,z-q.z),q]).sort((a,b)=>a[0]-b[0])[0];
  if(closest[0]<8.7)return [closest[1].name,closest[1].tip];
  if(Math.abs(z+43)<3.2&&Math.abs(x-river(-43))<15)return ['Covered Bridge','Pause under the roof to hear the rain soften.'];
  if(z>38&&x<3)return ['Willow Ridge','Follow the old cart track into town.'];
  if(Math.abs(x-river(z))<18)return ['Willowbank River','Listen to the water in the reeds.'];
  if(x>river(z)+9)return z<-86&&x>58?['Lantern Falls','The mist gathers above the pool.']:z<-52?['Sporelight Bluffs','Follow the stone lanterns.']:['Far Bank','Cross the bridge to return to town.'];
  if(x< -27&&z> -44)return ['Windmill Meadow','Follow the meadow trail to Dragon Lookout.'];
  if(z< -48)return ['Cliff Meadow','The river dragon rests in the west.'];
  if(z<9)return ['Lantern Lane','Follow the lanterns to the bridge.'];
  return ['Willowbank Square','Follow the lane to the river.'];
}
export function createJourney(idx=0){
  const s={time:0,cycle:158,heading:0,yaw:0,tilt:0,alt:0,dx:0,dz:0,speed:0,horse:true,flight:false,third:true,boat:false,mooring:0,paddle:0,
    storm:.1,wet:.58,rain:0,flash:0,gait:0,power:0,shelter:0,zoom:.96,night:0,dusk:0,noon:0,unlocked:true,
    gx:0,gy:0,gz:0,capture:0,phase:3,quality:'balanced',spirit:true,active:false,paused:false,photo:false};
  travel(s,idx);return s;
}
export function travel(s,index){
  stopRide(s);
  const q=locations[index],y=travelHeight(q.x,q.z);
  Object.assign(s,{x:q.x,z:q.z,y,dx:0,dz:0,speed:0,alt:0,flight:false,boat:false,paddle:0,horse:!!q.horse,heading:q.heading??q.yaw,
    yaw:q.yaw,tilt:q.pitch,third:true,gait:0,power:0,zoom:.96,snap:true,gx:q.x+1.6,gz:q.z-2,gy:y+1.6});
  if(index===4)s.unlocked=true;
  updateCamera(s,.016,false);s.snap=false;
}
export function changeMount(s,dragon=false){
  if(s.boat)return 'Return to a jetty first';
  if(s.flight){
    if(blocked(s.x,s.z)||occlusion(s.x,s.z)>0)return 'Find open ground to land';
    s.flight=false;return 'Landing';
  }
  if(s.alt>.6)return 'Landing';
  if(dragon){
    s.horse=false;s.flight=true;s.third=true;return 'Gliding over Willowbank';
  }
  s.horse=!s.horse;
  return s.horse?'On horseback':'On foot';
}
export function atmosphere(s,options,dt){
  const W=cycle(s.cycle),weather=options.weather,day=options.day;
  const auto=weather==='auto',rain=auto?W.rain:weather==='rain'?1:0;
  const storm=auto?W.dark:rain?1:weather==='mist'?.54:.025;
  s.phase=auto?W.phase:rain?1:weather==='mist'?4:3;
  const t=day==='cycle'?.5+.5*Math.sin(s.time*.012-1.37):0;
  const music=options.musicSky!==false?s.resonance||0:0;
  const night=day==='cycle'?smooth(.74,.98,t):day==='gold'?smooth(.28,.93,music)*.91:+(day==='night');
  const dusk=day==='cycle'?smooth(.32,.68,t)*(1-night):day==='gold'?smooth(.07,.42,music)*(1-night):+(day==='dusk');
  const noon=day==='cycle'?1-smooth(.02,.31,t):+(day==='noon');
  const opening=auto?1-music*.86:1;
  for(const [key,value] of Object.entries({rain:rain*opening,storm:storm*opening,night,dusk,noon,mist:+(weather==='mist')}))
    s[key]=lerp(s[key]||0,value,dt*(key==='rain'?1.3:.96));
  s.wet=lerp(s.wet,s.rain,dt*(rain>.24?.21:.025));
  s.shelter=lerp(s.shelter,!s.flight&&(s.boat?Math.abs(s.z+43)<2.7:sheltered(s.x,s.z))?1:0,dt*5);
  s.flash*=Math.exp(-dt*9);
}
export function updateCamera(s,dt,sway){
  const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw);
  const fly=s.flight||s.alt>.55;
  const height=s.boat?1.47:fly?2:s.horse?2.36:1.59;
  const target=s.y+height-(s.third?.13:0);
  const underArch=s.boat&&Math.abs(s.z+43)<12;
  let reach=s.third?(s.boat?7.16:fly?9.15:s.horse?6.13:4.72):0;
  if(fly&&s.third)reach+=clamp(1-(s.aspect??1.5),0,.68)*7.3;
  if(underArch)reach*=smooth(4.91,12,Math.abs(s.z+43));
  const elevation=clamp((s.boat?.329:fly?.336:s.horse?.19:.23)-s.tilt*.74,-.65,1.17);
  const dx=-sin*Math.cos(elevation),dz=cos*Math.cos(elevation),dy=Math.sin(elevation);
  // Lift the camera over slopes. Only solid obstacles shorten its arm.
  let slope=dy;
  if(!fly&&!s.boat)for(let d=.27;d<=reach;d+=.24){
    const x=s.x+dx*d,z=s.z+dz*d,h=travelHeight(x,z),wall=occlusion(x,z);
    if(wall&&h+.55+wall>target+slope*d){reach=Math.max(.16,d-.32);break}
    slope=Math.max(slope,(h+.78-target)/d);
  }
  const arm=s.snap||!s.third?reach:Math.min(reach,lerp(s.arm??reach,reach,7.8*dt));
  s.arm=arm;s.hidePlayer=arm<1.08||!!(s.photo&&s.landscape);s.pitch=s.tilt-(s.third?(s.boat?.282*smooth(0,6,arm):fly?.297:s.horse?.165:.166):0);
  const swayY=sway?.026*Math.sin(s.gait*2)*s.power:0;
  const ex=s.x+dx*arm,ez=s.z+dz*arm;
  let ey=Math.max(target+slope*arm+swayY,travelHeight(ex,ez)+(s.third?.91:.29));
  if(s.boat){
    ey=Math.max(target+dy*arm+swayY,.18);
    if(Math.abs(ez+43)<4)ey=Math.min(1.26,ey);
    s.cx=ex;s.cy=ey;s.cz=ez;return;
  }
  if(!fly){
    // Ease down before the timber lintels, then rise beyond the overhang.
    const roof=Math.max(Math.abs(ez+43)-2.88,Math.abs(ex-river(-43)+11.1)-3.73);
    const shed=Math.max(Math.abs(ez+79)-3.1,Math.abs(ex-18)-3.5);
    if(roof<3.8)ey=mix(Math.min(ey,4.14),ey,smooth(0,3.8,roof));
    if(shed<2.4)ey=mix(Math.min(ey,travelHeight(ex,ez)+2.89),ey,smooth(0,2.4,shed));
  }
  s.cx=ex;s.cz=ez;
  s.cy=s.snap||s.photo||!s.third?ey:Math.max(travelHeight(ex,ez)+.52,lerp(s.cy,ey,14*dt));
  if(!fly&&arm>1.08)s.pitch+=clamp(Math.atan2(target+dy*arm-s.cy,arm),-.34,.43);
}
export function advance(s,input,options,dt){
  dt=clamp(dt,.000001,.105);
  s.quality=options.quality;s.spirit=options.spirit;
  if(!s.active||s.paused)return;
  if(s.photo){
    s.yaw+=input.turn*dt*.82;
    s.tilt=clamp(s.tilt+input.forward*dt*.55,-.92,.75);
    updateCamera(s,dt,false);return
  }
  input=guide(s,input,dt);
  s.time+=dt;s.cycle+=dt*(s.tour?2.89:1);
  s.yaw+=input.turn*dt*1.62;
  if(s.boat)row(s,input,dt);
  else overland(s,input,dt);
  const r=Math.cos(s.yaw),f=Math.sin(s.yaw);
  s.gx=lerp(s.gx,s.x+1.69*r+1.27*f,dt*2.9);s.gz=lerp(s.gz,s.z+1.69*f-1.27*r,dt*2.9);
  s.gy=lerp(s.gy,(s.boat?s.y:Math.max(s.y,travelHeight(s.gx,s.gz)))+(s.horse?2:1.46)+Math.sin(s.time*2.46)*.15,dt*3.2);
  atmosphere(s,options,dt);updateCamera(s,dt,options.sway);
}
function overland(s,input,dt){
  let max=s.flight?(input.fast?17:10.8):s.horse?(input.fast?12:6.35):(input.fast?5.6:2.95);
  if(input.forward<0&&s.horse)max*=.71;
  const intent=inputs(input.forward,input.right,s.yaw,input.stop?0:max);
  const ease=dt*(input.stop?16:s.flight?2.95:s.horse?4.45:10);
  s.dx=lerp(s.dx,intent.x,ease);s.dz=lerp(s.dz,intent.z,ease);
  if(Math.abs(s.dx)<.006)s.dx=0;if(Math.abs(s.dz)<.006)s.dz=0;
  const fly=s.flight;
  const steps=1+Math.ceil(Math.hypot(s.dx,s.dz)*dt/.26);
  for(let i=0;i<steps;i++){
    const x=s.x+s.dx*dt/steps,z=s.z+s.dz*dt/steps;
    if(fly?Math.abs(x)<88:!blocked(x,s.z))s.x=x;else s.dx=0;
    if(fly?z>-105&&z<76:!blocked(s.x,z))s.z=z;else s.dz=0;
  }
  s.speed=Math.hypot(s.dx,s.dz);
  if(s.speed>.12)s.heading=approachHeading(s.heading,facing(s.dx,s.dz),1-Math.exp(-dt*(s.horse||fly?8:14)));
  if(Math.hypot(s.x+24,s.z+62)<8.5)s.unlocked=true;
  const H=travelHeight(s.x,s.z),targetAlt=fly?11.7+Math.sin(s.time*.74)*.48:0;
  s.alt=lerp(s.alt,targetAlt,dt*(fly?1.65:2.25));if(s.alt<.015)s.alt=0;
  if(s.cruise==='fly')s.alt=Math.max(10,flightPoint(s.curve)[2]+Math.sin(s.time*.72)*.31-H);
  s.y=H+s.alt;
  s.gait=(s.gait+dt*(s.horse?Math.min(14.4,s.speed*1.52+1.1):Math.min(13.3,s.speed*3.55)))%(2*Math.PI);
  s.power=lerp(s.power,Math.min(1,s.speed/(s.horse?5.7:2.32)),dt*7.5);
}
export const distanceToRoad=s=>Math.abs(s.x-road(s.z));
