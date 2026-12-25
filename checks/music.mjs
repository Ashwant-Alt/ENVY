import assert from 'node:assert/strict';
import {Phrase,capacity,decodeEcho,encodeEcho,phraseName,phraseTiming,rides,tone} from '../dist/echo.js';
import {advance,createJourney,atmosphere} from '../dist/journey.js';
import {flightPoint,launchDrift,launchFlight,startRide} from '../dist/scenic.js';
import {river} from '../dist/world.js';

// Every linked note must survive an exact round trip, on all modes and stops.
const song=new Phrase();
for(let i=0;i<79;i++){
  song.tap((i*11%64)/63,(i*19%64)/63,i*.226);
  for(const ride of rides){
    const stop=i%8,code=encodeEcho(song.notes,ride,stop);
    assert.match(code,/^#echo=1[A-Za-z0-9_-]{4,73}$/);
    const restored=decodeEcho(code);
    assert.deepEqual(restored,{ride,stop,notes:song.notes});
    assert.equal(phraseName(restored.notes),phraseName(song.notes));
    assert.equal(encodeEcho(restored.notes,ride,stop),code);
    assert.equal(restored.notes[0].d,0);
  }
}
assert.equal(song.notes.length,capacity);
for(const hash of [null,'','javascript:alert(0)','#echo=1A','#echo=1AB','#echo=2AAAA','#echo=1_AAA',
  '#echo=1A/A-','#echo=1AAAB','#echo=1AAAAAAA','#echo=1AAAAAAN','#echo=1AAAA'+'AAB'.repeat(24)]){
  assert.equal(decodeEcho(hash),null,String(hash));
}
assert.equal(encodeEcho([]),'');
assert.equal(encodeEcho(song.notes,'ride',8),'');
assert.equal(encodeEcho(song.notes,'unknown'),'');
assert.equal(encodeEcho([{x:64,y:0,d:0}]),'');
assert.equal(encodeEcho([{x:0,y:0,d:0},{x:4,y:3,d:0}]),'');
assert.equal(encodeEcho([...song.notes,{x:0,y:0,d:1}]),'');
for(let y=0;y<64;y++){
  let last=0;
  for(let x=0;x<64;x++){
    const {frequency,pan}=tone({x,y});
    assert(frequency>=last&&frequency>=146&&frequency<1700&&Math.abs(pan)<=.62);
    last=frequency;
  }
}
const fresh=new Phrase();
fresh.tap(0,.7,0);fresh.tap(.5,.4,.26);fresh.tap(.82,.43,.74);
assert.deepEqual(fresh.notes.map(n=>n.d),[0,2,4]);
assert.equal(fresh.poll(2.2),null);
const saved=structuredClone(fresh.notes);
for(const time of [2.23,2.74,3.06]){
  const reply=fresh.poll(time);
  assert(reply.reply&&reply.note.x>=0&&reply.note.x<=63);
}
assert.equal(fresh.poll(5),null);
assert.deepEqual(fresh.notes,saved,'the valley never adds its response to the recorded score');
fresh.repeat(8);
assert.equal(fresh.poll(8).note.x,0);
assert.equal(fresh.poll(8.24),null);
assert.equal(fresh.poll(8.25).note.x,32);
const {period}=phraseTiming(saved);
assert.equal(fresh.poll(8+period*20+.77).note.x,saved[2].x);
assert.equal(fresh.poll(8+period*20+.78),null,'stalled frames cannot trigger a burst');
fresh.clear();fresh.tap(.2,.4,90);fresh.restore(saved);
assert.deepEqual(fresh.notes.map(n=>n.d),[0,2,4,4]);
assert.deepEqual(decodeEcho(encodeEcho(fresh.notes)).notes,fresh.notes);
assert.deepEqual(saved.map(n=>n.d),[0,2,4]);
fresh.clear();fresh.repeat(100);assert.equal(fresh.poll(102),null);
console.log('Melody links, all pitches, timing, reply, loop recovery and undo passed.');

const opt={weather:'auto',quality:'balanced',day:'gold',spirit:true,musicSky:true};
const rest={forward:0,right:0,turn:0,stop:false,fast:false};
const daylight=createJourney();
daylight.resonance=1;
atmosphere(daylight,opt,10);assert(daylight.night>.8);
atmosphere(daylight,{...opt,musicSky:false},10);assert(daylight.night<.01);
assert.deepEqual(flightPoint(0),flightPoint(10));
for(const fps of [10,30,60]){
  for(const aspect of [.45,1.86]){
    const flight=createJourney(4),boat=createJourney(3),horse=createJourney(0);
    for(const s of [flight,boat,horse])Object.assign(s,{active:true,aspect});
    launchFlight(flight);launchDrift(boat);startRide(horse,true);
    assert(flight.flight&&boat.boat&&horse.horse);
    let arch=false,circuit=false;
    for(let i=0;i<fps*80;i++){
      const before=flight.curve;
      for(const s of [flight,boat]){
        advance(s,rest,opt,1/fps);s.snap=false;
        for(const key of ['x','y','z','cx','cy','cz','pitch','yaw','alt'])assert(Number.isFinite(s[key]));
      }
      assert(flight.alt>=9.99&&flight.cruise==='fly');
      if(flight.curve<before)circuit=true;
      if(Math.abs(boat.z+43)<2){
        assert(Math.abs(boat.x-river(-43))<1.2);
        arch=true;
      }
    }
    assert(circuit&&arch&&boat.z>56&&boat.boat&&!boat.tour,'the flight loops and the boat clears the bridge');
    launchDrift(Object.assign(boat,createJourney(3),{active:true}));
    for(const s of [flight,boat,horse]){
      advance(s,{...rest,right:1},opt,1/fps);
      assert(!s.tour&&!s.cruise,'steering must immediately take over');
    }
  }
}
console.log('Music lighting, continuous flight, bridge passage and free control passed at 10, 30 and 60 fps.');
