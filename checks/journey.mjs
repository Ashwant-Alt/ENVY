import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {advance,changeMount,createJourney,travel,cycle,updateCamera} from '../dist/journey.js';
import {blocked,treeColliders,road,river,landings,travelHeight} from '../dist/world.js';
import {locations} from '../dist/locations.js';
import {toggleBoat,dockInReach,closestDock} from '../dist/river.js';
import {startRide} from '../dist/scenic.js';

const cache=new URL('../.build/',import.meta.url);
const trees=new URL('renders/trunks.json',cache);
if(existsSync(trees)){
  const data=JSON.parse(readFileSync(trees));
  assert(data.length>300);
  treeColliders(data);
  for(const [x,z] of data)assert(blocked(x,z));
  console.log('Using '+data.length+' trees from the live scene.');
}
const empty={right:0,forward:0,turn:0,stop:false,fast:false};
const options={weather:'auto',day:'gold',quality:'balanced',spirit:true,sway:true};
function tick(s,n=1,input={},opt={}){
  for(let i=0;i<n;i++)advance(s,{...empty,...input},{...options,...opt},1/60);
}
const finite=s=>['x','y','z','cx','cy','cz','yaw','heading','pitch','arm','time','rain','night','speed'].every(k=>Number.isFinite(s[k]));
for(const [i,p] of locations.entries()){
  const s=createJourney(i);
  assert(!blocked(p.x,p.z),p.name);
  assert(finite(s));assert.equal(s.y,travelHeight(p.x,p.z));
  s.active=true;
  for(let j=0;j<96;j++){
    s.yaw=j/48*Math.PI;
    updateCamera(s,1/60,true);
    assert(finite(s)&&s.cy>travelHeight(s.cx,s.cz),p.name+' camera');
  }
}
for(let z=51;z>=-80;z-=.25)assert(!blocked(road(z),z),'lane '+z);
for(let x=road(-43);x<51;x+=.125)assert(!blocked(x,-43),'crossing '+x);
const s=createJourney(0);s.active=true;
changeMount(s,true);assert(s.flight,'flight is immediately available to a first-time player');
travel(s,4);changeMount(s,true);tick(s,190);
assert(s.unlocked&&s.flight&&s.alt>10);
s.x=river(0);s.z=0;changeMount(s,true);assert(s.flight,'landing over water blocked');
s.x=0;changeMount(s,true);tick(s,210);assert(!s.flight&&s.alt===0);
changeMount(s);assert(s.horse);tick(s,100,{forward:1,fast:true});
assert(s.speed>11);tick(s,30,{stop:true});assert(s.speed<.01);
s.paused=true;const before={...s};tick(s,20,{right:1});assert.deepEqual(s,before);
s.paused=false;s.photo=true;s.landscape=true;tick(s,50,{forward:1,turn:1});
assert(s.hidePlayer&&s.time===before.time&&s.x===before.x&&s.yaw!==before.yaw);
s.photo=false;s.landscape=false;
tick(s,360,{}, {weather:'rain',day:'night'});assert(s.rain>.99&&s.night>.99&&s.wet>.64);
assert.deepEqual(cycle(0),cycle(236));assert(cycle(64).rain>.99&&cycle(147).rain===0);
console.log('Camera orbits, routes, landing, braking, pause, photos and monsoon passed.');

for(const [i,dock] of landings.entries()){
  const p=createJourney(3);p.active=true;
  Object.assign(p,{x:dock.start+1,z:dock.z});
  assert.equal(dockInReach(p).index,i);
  toggleBoat(p);assert(p.boat&&p.mooring===i);
  let arch=false;
  for(let n=0;n<1400;n++){
    tick(p,1,{forward:1,fast:true});
    assert(finite(p));assert(Math.abs(p.x-river(p.z))<8.25);
    if(Math.abs(p.z+43)<2.8){
      arch=true;
      assert(Math.abs(p.x-river(-43))<1.16&&p.hidePlayer&&p.cy<1.3);
    }
  }
  assert(arch||i===1);
  const dest=closestDock(p);
  toggleBoat(p);
  assert(!p.boat&&!blocked(p.x,p.z)&&p.z===dest.z);
  assert.equal(dest.index,i===2?0:2);
}
console.log('Three jetties, channel limits, bridge clearance and docking passed.');

const samples=[];
for(const fps of [10,30,60]){
  const p=createJourney(0);p.active=true;startRide(p,true);
  let seenRain=false,seenBridge=false;
  for(let n=0;n<fps*85&&p.tour;n++){
    const last=[p.cx,p.cy,p.cz];
    advance(p,empty,options,1/fps);
    assert(finite(p)&&!blocked(p.x,p.z)&&p.arm>3.4);
    if(fps===60){
      assert(Math.hypot(p.cx-last[0],p.cy-last[1],p.cz-last[2])<.17,'jerky camera at '+n);
      if(n%30===0)samples.push({...p});
    }
    seenRain||=p.rain>.91;seenBridge||=p.shelter>.75;
  }
  assert(!p.tour&&Math.hypot(p.x-64.8,p.z+85.42)<.6);
  assert(seenRain&&seenBridge&&p.rain<.1);
  console.log(fps+' Hz guided ride reached the falls in '+p.time.toFixed(1)+' s.');
}
startRide(s,false);tick(s,1,{stop:true});assert(!s.tour);
mkdirSync(cache,{recursive:true});
writeFileSync(new URL('ride.json',cache),JSON.stringify(samples));
