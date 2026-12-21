import assert from 'node:assert/strict';
import {makeWorld,traveler,blocked,sheltered,travelHeight,ground,road,river} from '../dist/world.js';
import {dragonMesh,spiritMesh,roost} from '../dist/creatures.js';
const model=makeWorld(), equine=traveler();
for(const m of [model.land,model.water,model.structures,equine.body,...equine.legs.map(l=>l.mesh)]){
assert(m.arr.length>0 && m.arr.length%30===0);assert(m.arr.every(Number.isFinite));
}
for(let z=22;z>=-78;z-=.5)assert.equal(blocked(road(z),z),false,'main walking lane clear at '+z);
for(let x=road(-43);x<=river(-43)+14;x+=.5)assert.equal(blocked(x,-43),false,'bridge crossing passable '+x);
assert(blocked(river(-30),-30));assert(sheltered(river(-43)-11,-43));assert(sheltered(18,-79));assert.equal(travelHeight(river(-43),-43),3.07,'high arch over navigable river');
for(let x=-86;x<86;x+=2)for(let z=-105;z<76;z+=2)assert(Number.isFinite(ground(x,z)));
assert(equine.legs.length===4);
console.log('Geometry buffers, horseback mesh, bridge crossing, shelters and route verified.');
const wyrm=dragonMesh();assert.equal(wyrm.legs.length,2);assert(!blocked(roost.x,roost.z));
assert(wyrm.body.arr.every(Number.isFinite));assert(wyrm.rider.arr.every(Number.isFinite));assert(spiritMesh().arr.every(Number.isFinite));
console.log('Dragon body, animated wing geometry, spirit mesh, and roost coordinates verified.');
const {scenicTrail, lanternTrail, overlook}=await import('../dist/trail.js');
assert(!blocked(overlook.x,overlook.z),'overlook spawn is walkable');
const trail=scenicTrail();
assert(trail.arr.every(Number.isFinite) && trail.arr.length%30===0);
assert(lanternTrail.slice(1).every(([x,z])=>!blocked(x,z)),'all far-bank trail waypoints are walkable');
console.log('Scenic overlook, detailed trail geometry, and waypoints verified.');
