import {road,river,clamp,travelHeight} from './world.js';
import {toggleBoat} from './river.js';
import {approachHeading,facing} from './movement.js';

// The route is a set of targets, not a camera animation. The rider follows
// ordinary ground physics, slowing for turns and keeping clear of the piers.
const waypoints=[[-22.8,51.3],[-22.55,49.7]];
for(let z=48;z>=-40;z-=2)waypoints.push([road(z),z]);
waypoints.push([13.2,-42.15],[15.6,-43],[20.1,-43],[33.68,-43],[43.4,-43],
 [46.9,-43],[48.72,-43.42],[49.1,-45.22],[48.5,-49],[50.2,-54.76],
 [52.1,-60],[53.76,-64.1],[55.68,-67.8],[59.3,-72.6],
 [61.04,-75.55],[62.88,-78.4],[64.8,-85.42]);
export const trail=waypoints.map(([x,z],i)=>({x,z,i}));
export function startRide(s,autoWeather){
 stopRide(s);
 s.tour=1;
 s.horse=true;s.third=true;
 s.tourLook=0;
 if(autoWeather)s.cycle=4;
}
export function stopRide(s){
 s.tour=0;s.tourLook=0;s.cruise='';s.curve=0;
}

// A continuous circuit from the ridge through the village, over the falls, and
// around the windmill. Height is absolute so the dragon glides over the slopes.
const circuit=[
 [-11,32,24],[14,11,19],[31,-21,18],[42,-57,23],[62,-82,30],
 [34,-92,37],[-9,-69,26],[-37,-42,24],[-55,-1,25],[-42,35,31]
];
export function flightPoint(u){
 const i=Math.floor(u),t=u-i,n=circuit.length;
 const [a,b,c,d]=[-1,0,1,2].map(k=>circuit[(i+k+n)%n]);
 return b.map((p,j)=>p+.5*t*((c[j]-a[j])+t*((2*a[j]-5*p+4*c[j]-d[j])+t*(3*(p-c[j])+d[j]-a[j]))));
}
export function launchFlight(s){
 stopRide(s);
 const [x,z,y]=flightPoint(0),[aheadX,aheadZ]=flightPoint(.14);
 const yaw=facing(aheadX-x,aheadZ-z);
 Object.assign(s,{x,y,z,alt:y-travelHeight(x,z),flight:true,horse:false,boat:false,unlocked:true,
  heading:yaw,yaw,tilt:-.105,third:true,zoom:1.01,tour:1,cruise:'fly',snap:true,
  dx:0,dz:0,gx:x+1.2,gy:y+2,gz:z-1});
}
export function launchDrift(s){
 stopRide(s);
 toggleBoat(s);
 if(!s.boat)return;
 Object.assign(s,{tour:1,cruise:'drift',tilt:.027,zoom:1.02});
}
function glide(s,input,dt){
 const flying=s.cruise==='fly';
 let x,z,lookX,lookZ,tilt;
 if(flying){
   const a=flightPoint(s.curve),b=flightPoint(s.curve+.01);
   s.curve=(s.curve+dt*(input.fast?12:6.6)*.01/Math.max(.08,Math.hypot(b[0]-a[0],b[1]-a[1])))%circuit.length;
   [x,z]=flightPoint(s.curve+.13);
   [lookX,lookZ]=flightPoint(s.curve+.26);
   tilt=-.1+.086*Math.sin(s.curve*1.256);
 }else{
   if(s.z>57){stopRide(s);return {...input,stop:true}}
   z=s.z+4.1;x=river(z);
   lookZ=s.z+10;lookX=river(lookZ);
   tilt=.052+.026*Math.cos(s.z*.13);
 }
 if(input.turn)s.tourLook=2.5;
 s.tourLook=Math.max(0,s.tourLook-dt);
 if(!s.tourLook){
   const aim=facing(lookX-s.x,lookZ-s.z);
   s.yaw=approachHeading(s.yaw,aim,1-Math.exp(-dt*2.45));
   s.tilt+=(tilt-s.tilt)*(1-Math.exp(-dt*1.32));
 }
 const angle=facing(x-s.x,z-s.z)-s.yaw;
 const speed=flying?clamp(Math.hypot(x-s.x,z-s.z)*.142,.34,.94):clamp((58-s.z)*.17,.14,.56);
 return {...input,forward:speed*Math.cos(angle),right:speed*Math.sin(angle)};
}
export function guide(s,input,dt){
 if(!s.tour)return input;
 if(input.forward||input.right||input.stop){
   stopRide(s);
   return input;
 }
 if(s.cruise)return glide(s,input,dt);
 let target=trail[s.tour];
 const distance=()=>Math.hypot(target.x-s.x,target.z-s.z);
 while(distance()<1.19&&s.tour<trail.length-1)target=trail[++s.tour];
 const end=s.tour===trail.length-1;
 if(end&&distance()<.51){
   stopRide(s);
   return {...input,stop:true};
 }
 // Look a few metres ahead of the horse so bends feel natural. A drag or
 // keyboard turn leaves time to admire the view, then recentres gradually.
 const future=trail[Math.min(s.tour+1,trail.length-1)];
 const angle=facing(target.x-s.x,target.z-s.z);
 const gaze=end?.54:facing(future.x-s.x,future.z-s.z);
 const crossing=s.x>14&&s.x<46.6;
 const onRidge=s.z>29;
 const rise=clamp((s.x-52)/12,0,1);
 let tilt=onRidge?-.305:crossing?.022:.012;
 if(s.z>41)tilt+=.2*clamp((s.z-41)/10,0,1);
 if(s.z<-54)tilt=.1+rise*.228;
 if(input.turn)s.tourLook=2.5;
 s.tourLook=Math.max(0,s.tourLook-dt);
 if(!s.tourLook){
   const aim=approachHeading(s.yaw,gaze,1-Math.exp(-dt*(crossing?1.3:2.54)));
   s.yaw+=clamp(aim-s.yaw,-dt*.91,dt*.91);
   s.tilt+=(tilt-s.tilt)*(1-Math.exp(-dt*2.15));
 }
 const bend=Math.cos(angle-s.heading);
 const pace=clamp((onRidge?.54:crossing?.47:s.z<-43?.49:.61)*(.81+.19*bend),.24,.73);
 const k=(end?Math.min(pace,distance()*.27):pace)*(input.fast?1.41:1);
 return {...input,forward:k*Math.cos(angle-s.yaw),right:k*Math.sin(angle-s.yaw),fast:false};
}
