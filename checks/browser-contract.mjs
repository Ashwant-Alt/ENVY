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
for(const name of ['game','controls','lite','runtime','music','starlight','performance','frame-meter']){
 const js=readFileSync(file(name+'.js'),'utf8');
 for(const [,id] of js.matchAll(/(?:\$|getElementById)\('([\w-]+)'\)/g))
   assert(ids.includes(id),name+' refers to missing #'+id);
}
for(const [,src] of html.matchAll(/(?:src|href)="(?![?#]|https:|data:)([^"]+)"/g))
 assert(existsSync(file(src)),'Missing '+src);
const coverURL=new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
const publicURL=new URL(html.match(/rel="canonical" href="([^"]+)"/)[1]);
assert.equal(publicURL.href,'https://ashwant-alt.github.io/ENVY/');
assert.equal(html.match(/property="og:url" content="([^"]+)"/)[1],publicURL.href);
assert.equal(coverURL.href,new URL('art/envy-cover.jpg',publicURL).href);
assert.equal(html.match(/name="twitter:image" content="([^"]+)"/)[1],coverURL.href);
const cover=readFileSync(file(coverURL.pathname.slice(publicURL.pathname.length)));
assert.equal(cover.readUInt16BE(0),0xffd8);
const marker=[0xc0,0xc1,0xc2].map(b=>cover.indexOf(Buffer.from([0xff,b]))).find(offset=>offset>=0);
assert(marker,'missing JPEG dimensions');
assert.equal(cover.readUInt16BE(marker+5),630);
assert.equal(cover.readUInt16BE(marker+7),1200);
for(const [name,size] of Object.entries(sizes)){
 const bytes=gunzipSync(readFileSync(file(name+'.bin')));
 assert.equal(bytes.length,size);
 if(name.endsWith('.wasm'))await WebAssembly.compile(bytes);
 else assert.equal(bytes.subarray(0,4).toString(),'GDPC');
}
console.log('Verified shell, WebAssembly module and compressed Godot pack.');

{
  // Simulate missing menu dependencies without contacting the network. A page
  // reload is the sole automatic retry. The next failure must offer a button.
  const boot=html.match(/<script type="module" id="startValley">([\s\S]*?)<\/script>/)[1];
  const startup=new Function('document','sessionStorage','location','navigator','setTimeout','clearTimeout','openGame','console',
    boot.replace("import('./game.js').then","return openGame().then"));
  const cache=new Map();
  const storage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
  function simulate(openGame,store=storage,online=true){
    const state={starts:0,ready:false,cleared:false,removed:false};
    const elements={
      world:{removeAttribute:key=>{assert.equal(key,'data-starting');state.ready=true}},
      startStatus:{},retryStart:{hidden:true},startNotice:{remove:()=>{state.removed=true}}
    };
    const location={pathname:'/ENVY/',reload:()=>state.starts++};
    const result=startup({getElementById:id=>elements[id]},store,location,{onLine:online},
      f=>{state.wait=f;return 1},()=>{state.cleared=true},openGame,{error(){}});
    return {result,state,...elements};
  }
  const unavailable=()=>Promise.reject(new TypeError('Failed to fetch dynamically imported module'));
  const once=simulate(unavailable);
  await once.result;
  assert.equal(once.state.starts,1);
  const twice=simulate(unavailable);
  await twice.result;
  assert.equal(twice.state.starts,0);
  assert.equal(twice.retryStart.hidden,false);
  twice.retryStart.onclick();
  assert.equal(twice.state.starts,1);
  const deferred=Promise.withResolvers();
  const recovered=simulate(()=>deferred.promise);
  recovered.state.wait();
  assert.equal(recovered.retryStart.hidden,false);
  deferred.resolve();
  await recovered.result;
  assert(recovered.state.ready&&recovered.state.removed&&recovered.state.cleared);
  assert.equal(cache.size,0);
  for(const test of [simulate(unavailable,storage,false),simulate(unavailable,{getItem(){throw Error('storage disabled')}}),simulate(()=>Promise.reject(new SyntaxError('syntax')))]){
    await test.result;
    assert.equal(test.state.starts,0);
    assert.equal(test.retryStart.hidden,false);
  }
  console.log('Verified one automatic retry, manual recovery, slow startup, offline and storage-disabled visits.');
}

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
   assert.equal(this.cfg.canvasResizePolicy,0,'Godot must use the bounded drawing surface');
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

// OffscreenCanvas branch. A background renderer must receive the first valid
// pose, accept a delayed ready signal and draw only one pose per request.
let worker,actions=[],stopWorker;
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,addEventListener(){},removeEventListener(){}});
document.addEventListener=()=>{};document.removeEventListener=()=>{};
globalThis.OffscreenCanvas=class {};
globalThis.Worker=class {
 constructor(uri){assert(uri.pathname.endsWith('/valley-worker.js'));worker=this}
 postMessage(msg){actions.push(msg)}
 emit(type,data){this.onmessage?.({data:{type,data}})}
 terminate(){stopWorker=true}
};
const offscreen=new OffscreenCanvas();
canvas.transferControlToOffscreen=()=>offscreen;
loaded='';
let confirmFallback,chooseLite,issue,presented;
const fallbackReady=new Promise(resolve=>{confirmFallback=resolve});
await launch({...callbacks,requested:new Promise(()=>{}),offerLite:fn=>{chooseLite=fn},notice:value=>{issue=value},presented:id=>{presented=id},ready:mode=>{
  callbacks.ready(mode);
  if(mode!=='godot')confirmFallback();
}});
assert.equal(loaded,'');
assert.equal(actions[0].canvas,offscreen);
assert.equal(actions[0].view.width,1280);
assert.equal(actions[0].view.pixelsX,1200);
assert.equal(actions[0].view.pixelsY,675);
assert.equal(actions[0].sizes,sizes);
assert.equal(JSON.parse(actions[0].pose).horse,true);
worker.emit('progress',.89);assert.equal(progress,.89);
worker.emit('ready','[[2,1,0.4]]');
assert.deepEqual(sent,[[2,1,.4]]);
worker.emit('presented',3);
assert.equal(presented,3);
worker.emit('frame');
assert.equal(loaded,'godot');
assert.equal(actions.length,2);
assert.equal(actions[1].type,'pose');
assert.equal(JSON.parse(actions[1].pose).active,true);
let swapped=false;
canvas.cloneNode=()=>({dataset:{},getContext:canvas.getContext});
canvas.replaceWith=()=>{swapped=true};
const stale=worker.onmessage;
worker.emit('failed','simulated loss of graphics context');
assert.equal(issue,'lost');
assert.equal(programs,0,'a renderer error must not quietly open Lite');
await chooseLite();
await fallbackReady;
assert(swapped&&stopWorker);
assert.equal(loaded,'webgl');
stale({data:{type:'ready',data:'[]'}});
assert.equal(loaded,'webgl','a late response cannot replace a working fallback');
// Leave the synthetic page hidden so the timed frame fallback goes idle.
document.hidden=true;
assert.equal(programs,3,'the fallback initializes once');
programs=0;linked=0;
jobs.clear();
console.log('Verified worker start, pose transfer, canvas replacement and explicit context loss recovery.');

// A blocked worker should try the same Godot build in the page first.
let directReady;
const recovered=new Promise(resolve=>{directReady=resolve});
const originalCanvas=canvas;
canvas.cloneNode=()=>originalCanvas;
loaded='';
await launch({...callbacks,notice:v=>{issue=v},ready:mode=>{callbacks.ready(mode);directReady()}});
worker.emit('failed','worker cannot create a WebGL2 surface');
await recovered;
assert.equal(issue,'retry');
assert.equal(loaded,'godot');
assert.equal(programs,0);
delete globalThis.Worker;delete globalThis.OffscreenCanvas;
const oldCreate=document.createElement;
document.createElement=()=>({getContext:()=>null});
loaded='';
await launch({...callbacks,notice:v=>{issue=v}});
assert.equal(issue,'unsupported');
assert.equal(loaded,'','unsupported devices choose what to open');
document.createElement=oldCreate;
console.log('Verified direct Godot retry and the unsupported-browser choice.');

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
