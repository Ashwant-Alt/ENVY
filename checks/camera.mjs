// Input regression. Run the same two controllers used by the page against
// small event targets, including holds, pointer capture and touch cancellation.
import assert from 'node:assert/strict';
import {controls} from '../dist/controls.js';

const noop=()=>{},clock={now:0};
const paint=new Proxy({},{get:(_,key)=>String(key).endsWith('Gradient')?()=>({addColorStop:noop}):noop});
const elements=new Map(),timers=new Map();
let id=0,interval,plucks=0;
class Target {
  constructor(id){
    this.id=id;this.events={};this.dataset={};this.style={setProperty:noop};
    this.firstElementChild={dataset:{}};
    this.classList={add:noop,remove:noop,toggle:noop};this.children=[];
  }
  addEventListener(type,fn){(this.events[type]??=[]).push(fn)}
  send(type,event){for(const fn of this.events[type]||[])fn(event)}
  getContext(){return paint}
  getBoundingClientRect(){return {left:0,top:0,width:320,height:64}}
  querySelector(){return this}
  closest(){return null}
  append(b){this.children.push(b)}
  setAttribute(){}
  focus(){}
  setPointerCapture(){}
}
const el=id=>{
  if(!elements.has(id))elements.set(id,new Target(id));
  return elements.get(id);
};
const doc=el('document'),main=el('window');
doc.getElementById=el;doc.createElement=key=>new Target(key);
Object.assign(globalThis,{
  location:{hash:''},document:doc,innerWidth:960,innerHeight:540,devicePixelRatio:1,
  matchMedia:()=>({matches:false}),addEventListener:main.addEventListener.bind(main),
  setInterval:fn=>{interval=fn},setTimeout:(fn,ms)=>{timers.set(++id,{fn,at:clock.now+ms});return id},
  clearTimeout:i=>timers.delete(i)
});
Object.defineProperty(globalThis,'performance',{value:{now:()=>clock.now}});
const {music}=await import('../dist/music.js');
const s={active:true,tour:1,tilt:0,yaw:0},opts={sense:50,sound:true,musicSky:true};
el('world').dataset.stage='play';el('error').hidden=true;
const player=music({sound:{pluck:()=>plucks++,listen:noop},enableSound:noop,notify:noop,onClear:noop,
  state:()=>s,route:()=>({ride:'ride',stop:0}),hidden:()=>false,preferences:()=>opts});
const camera=controls(()=>s,()=>opts,{});
player.stageChanged();
function advance(ms){
  clock.now+=ms;
  for(const [n,t] of timers)if(clock.now>=t.at){timers.delete(n);t.fn()}
  if(interval)interval();
}
function pointer(target,type,x,y,pointerType='mouse'){
  const event={pointerType,target:el(target),pointerId:9,clientX:x,clientY:y,button:0};
  doc.send(type,event);el(target).send(type,event);
}
function look(){
  const before=s.yaw,count=plucks;
  for(const [hold,dx,kind] of [[0,0,'mouse'],[1100,0,'mouse'],[410,1,'mouse'],[2200,255,'mouse'],[550,140,'touch']]){
    pointer('land','pointerdown',200,200,kind);advance(hold);
    pointer('land','pointermove',200+dx,200,kind);
    camera.sample();pointer('land','pointerup',200+dx,200,kind);
    advance(1700);
  }
  assert(Math.abs(s.yaw-before-396*.0042)<1e-6,'fine adjustment and long drags must turn the camera');
  assert.equal(plucks,count,'looking around must never emit a note or an echo');
  player.snapshot(s);assert.deepEqual(s.chimes,[]);
}
look();
assert(!player.hasMusic());assert.equal(s.resonance,0);
el('musicToggle').onclick();assert(!el('instrument').hidden);
look();
pointer('instrument','pointerdown',10,4);
advance(120);pointer('instrument','pointermove',62,7);advance(120);
pointer('instrument','pointermove',95,8);pointer('instrument','pointercancel',95,8);
player.snapshot(s);assert.equal(s.chimes.length,3);
assert.equal(plucks,3);assert(player.hasMusic());
el('repeat').onclick();advance(150);assert(player.listening());
el('musicToggle').onclick();advance(3500);player.snapshot(s);
assert.equal(s.resonance,0);assert.deepEqual(s.chimes,[]);
assert(!player.listening()&&player.hasMusic(),'Done should keep the melody, with no pending playback');
look();
console.log('Camera-only holds, clicks, touch, drags, musical keys and stopping loops passed.');
