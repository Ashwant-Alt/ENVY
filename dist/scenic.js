import {road,clamp} from './world.js';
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
 s.tour=1;
 s.horse=true;s.third=true;
 s.tourLook=0;
 if(autoWeather)s.cycle=4;
}
export function stopRide(s){
 s.tour=0;s.tourLook=0;
}
export function guide(s,input,dt){
 if(!s.tour)return input;
 if(input.forward||input.right||input.stop){
   stopRide(s);
   return input;
 }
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
