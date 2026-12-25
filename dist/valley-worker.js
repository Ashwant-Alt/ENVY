// Run the unmodified single-threaded Godot web engine on a dedicated canvas.
// Input, music, menus and the simulation stay on the page during shader setup.
// Only a single outstanding pose is requested, so a busy GPU cannot build a
// backlog of animations or replay old taps.
'use strict';
let surface,pose,ready=false,waiting=false,active=false,hidden=false;
const send=(type,data)=>postMessage({type,data});
const report=e=>send('failed',String(e?.message||e).slice(0,280));
const area=()=>({x:0,y:0,top:0,left:0,width:innerWidth,height:innerHeight,right:innerWidth,bottom:innerHeight});
function resize({width,height,ratio,visible,pixelsX,pixelsY}){
  if(surface.width!==pixelsX)surface.width=pixelsX;
  if(surface.height!==pixelsY)surface.height=pixelsY;
  Object.assign(self,{innerWidth:width,innerHeight:height,devicePixelRatio:ratio,screen:{width,height}});
  hidden=!visible;
}
// The web template looks up its canvas and installs keyboard handlers on a
// document. The HTML shell already handles all controls and accessibility.
function bindSurface(target){
  surface=target;
  const parent=new EventTarget();
  parent.appendChild=()=>{};
  const empty=()=>{};
  Object.assign(surface,{style:{},tabIndex:0,id:'land',focus:empty,parentElement:parent,
    getBoundingClientRect:area,insertAdjacentElement:empty});
  self.window=self;
  self.HTMLCanvasElement=OffscreenCanvas;
  self.document=Object.assign(new EventTarget(),{
    head:parent,body:parent,activeElement:surface,
    querySelector:q=>q==='#land'||q==='canvas'?surface:null,
    getElementById:id=>id==='land'?surface:null,
    getElementsByTagName:name=>name==='canvas'?[surface]:[],
    createElement(tag){
      if(tag==='canvas')return new OffscreenCanvas(2,2);
      const control=Object.assign(new EventTarget(),{
        style:{},focus:empty,blur:empty,remove:empty,setAttribute:empty,
        parentElement:parent,getBoundingClientRect:area,
      });
      if(tag==='a')control.click=()=>{
        if(control.download==='ENVY-Willowbank.jpg'&&control.href?.startsWith('blob:')){
          fetch(control.href).then(r=>r.blob()).then(blob=>send('photo',blob)).catch(()=>send('photo',null));
        }
      };
      return control;
    }
  });
  const raf=self.requestAnimationFrame?.bind(self);
  // Certain embedded views support worker canvas rendering but suspend its
  // animation clock while the page itself is visible.
  let misses=0,last=0;
  self.requestAnimationFrame=fn=>{
    if(!raf||hidden)return setTimeout(()=>fn(performance.now()),hidden?250:16);
    let done=false;
    const id=raf(t=>{
      if(done)return;
      done=true;clearTimeout(deadline);misses=0;last=performance.now();fn(t);
    });
    const deadline=setTimeout(()=>{
      if(done)return;
      done=true;self.cancelAnimationFrame?.(id);misses++;last=performance.now();fn(last);
    },misses>=2?Math.max(5,31-(performance.now()-last)):40);
    return id;
  };
  surface.addEventListener('webglcontextlost',()=>report('Graphics context interrupted'));
}
self.EnvyBridge={
  frame(callback){
    if(ready&&!active)setTimeout(()=>requestAnimationFrame(callback),hidden?400:45);
    else requestAnimationFrame(callback);
  },
  tick(){
    if(ready&&!waiting){waiting=true;send('frame')}
    if(!pose)return '';
    const current=pose;pose=null;
    return current;
  },
  ready(trees){ready=true;send('ready',trees)},
  presented(id){send('presented',id)}
};
async function boot(data){
  bindSurface(data.canvas);
  resize(data.view);
  pose=data.pose;
  importScripts('runtime/envy.js');
  const executable='runtime/envy',pack=executable+'.pck';
  const engine=new self.Engine({executable,canvas:surface,canvasResizePolicy:0,focusCanvas:false,
    virtualKeyboard:false,fileSizes:data.sizes,persistentPaths:[],
    onPrint:()=>{},onPrintError:(...args)=>console.warn(...args),
    onProgress:(n,m)=>send('progress',m?Math.min(.93,n/m*.94):.04),
    onExit:()=>report('Engine exited')});
  await Promise.all([engine.init(executable),engine.preloadFile(pack,pack)]);
  send('progress',.96);
  await engine.start({args:['--main-pack',pack,'--audio-driver','Dummy']});
}
self.onmessage=({data})=>{
  if(data.type==='boot')boot(data).catch(report);
  if(data.type==='view')resize(data.view);
  if(data.type==='pose'){waiting=false;pose=data.pose;active=data.active}
};
self.onunhandledrejection=e=>report(e.reason);
