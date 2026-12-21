import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createJourney,travel,changeMount,advance} from '../dist/journey.js';
import {toggleBoat} from '../dist/river.js';
import sizes from '../dist/runtime/sizes.js';

const file=name=>new URL('../dist/'+name,import.meta.url);
const html=readFileSync(file('index.html'),'utf8');
const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size,'DOM ids must be unique');
for(const name of ['game','controls','lite','runtime']){
 const js=readFileSync(file(name+'.js'),'utf8');
 for(const [,id] of js.matchAll(/(?:\$|getElementById)\('([\w-]+)'\)/g))
   assert(ids.includes(id),name+' refers to missing #'+id);
}
for(const [,src] of html.matchAll(/(?:src|href)="(?![?#]|https:|data:)([^"]+)"/g))
 assert(existsSync(file(src)),'Missing '+src);
for(const [name,size] of Object.entries(sizes)){
 const bytes=gunzipSync(readFileSync(file(name+'.bin')));
 assert.equal(bytes.length,size);
 if(name.endsWith('.wasm'))await WebAssembly.compile(bytes);
 else assert.equal(bytes.subarray(0,4).toString(),'GDPC');
}
console.log('Verified shell, WebAssembly module and compressed Godot pack.');

const jobs=new Map();
let counter=0,programs=0,meshes=0,paint=0,linked=0;
const stub=(props={})=>new Proxy(props,{get:(o,k)=>k in o?o[k]:()=>{}});
const ctx=stub({
 createLinearGradient:()=>stub(),createRadialGradient:()=>stub(),
 getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}},
 putImageData(image){assert(image.data.some(v=>v>0),'software renderer emitted geometry pixels');paint++},
 fill(){paint++},fillRect(){paint++}
});
const gl=stub({
 createProgram:()=>({type:'WebGLProgram',id:++programs}),
 getShaderParameter:()=>true,getProgramParameter:()=>true,
 getAttribLocation:(_,n)=>['aPos','aNorm','aCol','aMat'].indexOf(n),
 useProgram(p){
   assert.equal(p?.type,'WebGLProgram','useProgram must receive a shader program');
   linked=p.id;
 },
 uniform1f(loc,n){assert(Number.isFinite(n),'non-finite shader input')},
 uniform3f(loc,...v){assert(v.every(Number.isFinite))},
 drawArrays(type,i,count){
   assert(linked>0);
   if(count>4){meshes++;assert.equal(count%3,0)}
 }
});
const canvas={clientWidth:900,clientHeight:600,dataset:{},addEventListener(){},
 getContext:k=>k==='webgl'?gl:ctx};
globalThis.document={getElementById:id=>id==='intro'?{hidden:true}:canvas,hidden:false,
 createElement:name=>name==='canvas'?{getContext:()=>({getExtension:()=>null})}:{},
 head:{appendChild:sc=>sc.onload()}};
globalThis.location={search:''};
globalThis.devicePixelRatio=1;
globalThis.Image=class {};
globalThis.window=globalThis;
globalThis.requestAnimationFrame=fn=>{jobs.set(++counter,fn);return counter};
globalThis.cancelAnimationFrame=id=>jobs.delete(id);
let loaded='',sent=[],progress=0;
const mount=createJourney(0);
mount.active=true;
const callbacks={
 step:()=>mount,ready:mode=>{loaded=mode},colliders:data=>{sent=data},
 fail:reason=>assert.fail(reason),progress:k=>{progress=k}
};
const {launch,scheduleFrame}=await import('../dist/runtime.js');
globalThis.Engine=class {
 constructor(cfg){this.cfg=cfg}
 async init(exe){assert.equal(exe,'runtime/envy')}
 async preloadFile(file,dest){assert.equal(file,dest);assert.equal(file,'runtime/envy.pck')}
 async start({args}){
   assert.deepEqual(args.slice(0,2),['--main-pack','runtime/envy.pck']);
   assert.equal(this.cfg.executable,'runtime/envy');
   assert.equal(this.cfg.canvas,canvas);
   assert.deepEqual(this.cfg.fileSizes,sizes);
   this.cfg.onProgress(1,2);
   EnvyBridge.ready('[[1,2,0.3]]');
   const s=JSON.parse(EnvyBridge.tick(1/60));
   assert(s.active&&s.horse&&Number.isFinite(s.cx));
 }
};
await launch(callbacks);
assert.equal(loaded,'godot');assert.deepEqual(sent,[[1,2,.3]]);assert(progress>.4&&progress<.5);
jobs.clear();
let fired=0;
scheduleFrame(()=>fired++);
assert.equal(jobs.size,1);
const callback=jobs.get(counter);
callback(1000);callback(1010);jobs.clear();
assert.equal(fired,1,'late callbacks cannot duplicate a frame');
console.log('Verified Godot bridge, terrain hand-off and frame scheduling.');

function poses(draw){
 const s=createJourney(0);
 s.active=true;
 const input={forward:1,right:0,turn:0};
 const options={weather:'rain',day:'night',quality:'balanced',spirit:true};
 for(const index of [0,1,4,3]){
   travel(s,index);
   if(index===4)changeMount(s,true);
   if(index===3)toggleBoat(s);
   for(let i=0;i<26;i++)advance(s,input,options,1/60);
   draw(s);
 }
}
// Depth must win regardless of submission order and triangle winding.
const {surface}=await import('../dist/raster.js');
const target=surface(16,16),img={data:new Uint8ClampedArray(1024)};
for(const reverse of [false,true]){
 target.begin(img);
 const order=[.14,.5];
 if(reverse)order.reverse();
 for(const z of order){
   const tri=[[1,1,z],[15,1,z],[1,15,z]];
   target.polygon(reverse?tri.reverse():tri,z>.4?[1,0,0]:[0,1,0]);
 }
 assert.deepEqual([...img.data.slice(136,140)],[255,0,0,255]);
}
const {makeLite}=await import('../dist/lite.js');
const lite=makeLite();assert.equal(lite.renderer,'webgl');
poses(lite.draw);assert.equal(programs,3);assert(meshes>12);assert.equal(linked,3,'rain pass');
location.search='?compat=1';
const {makeLite:makeCompat}=await import('../dist/lite.js?compat');
const software=makeCompat();assert.equal(software.renderer,'canvas');
poses(software.draw);assert(paint>12);
console.log('Verified WebGL programs, mesh buffers and software drawing on foot, horseback, dragon and skiff.');
