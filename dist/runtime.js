import {adaptiveQuality,initialDetail,renderSize,sizeSurface} from './performance.js';
// The HTML shell owns accessible menus, sound and input. Godot requests one
// coherent simulation snapshot per frame. Lite uses exactly the same snapshots.
const params=new URLSearchParams(location.search);
const forceSoftware=params.get('compat')==='1';
const forceLight=forceSoftware||params.get('lite')==='1';

// In some embedded views a visible canvas receives just one animation callback
// per second. Use a single timed frame only when that callback is late. The
// browser's normal paint clock wins everywhere else. Never tick hidden pages.
let timedFrames=0,starved=0,lastFrame=0;
export function scheduleFrame(callback){
  if(document.hidden||!document.getElementById('intro').hidden){
    starved=0;
    requestAnimationFrame(callback);
    return;
  }
  let settled=false;
  const token=requestAnimationFrame(t=>{
    if(settled)return;
    settled=true;clearTimeout(deadline);
    starved=0;lastFrame=performance.now();callback(t);
  });
  const deadline=setTimeout(()=>{
    if(settled||document.hidden)return;
    settled=true;cancelAnimationFrame(token);timedFrames++;
    starved++;lastFrame=performance.now();callback(lastFrame);
  // If the host is throttling visible frames, include rendering time in
  // the fallback interval. Let the regular animation clock resume at once.
  },starved>=2?Math.max(5,30-(performance.now()-lastFrame)):38);
}
export async function launch({step,ready,progress,fail,colliders,offerLite,presented=()=>{},notice=()=>{},quality=()=>'balanced',requested=Promise.resolve()}){
  let canvas=document.getElementById('land'),engine,mode='',finished=false,timer;
  let disposeWorker=null,stopResize=null;
  const device=globalThis.navigator,diagnostic=params.get('diagnostics')==='1';
  const budget=adaptiveQuality(initialDetail(device,globalThis.matchMedia?.('(pointer:coarse)').matches),quality());
  const view=()=>{
    const width=globalThis.innerWidth||canvas.clientWidth||1,height=globalThis.innerHeight||canvas.clientHeight||1;
    const [pixelsX,pixelsY]=renderSize(width,height,globalThis.devicePixelRatio||1,budget.level);
    return {width,height,pixelsX,pixelsY,ratio:pixelsX/width,visible:!document.hidden};
  };
  let resize=null;
  function watch(send){
    resize=()=>send(view());
    const change=()=>{budget.resize();resize()};
    globalThis.addEventListener?.('resize',change);
    document.addEventListener?.('visibilitychange',change);
    stopResize=()=>{
      globalThis.removeEventListener?.('resize',change);
      document.removeEventListener?.('visibilitychange',change);
      resize=null;
    };
  }
  function snapshot(dt){
    const s=step(dt,canvas);
    const prev=budget.level;
    s.detail=budget.sample(s,document.hidden);
    if(diagnostic&&canvas.dataset.tier!==String(s.detail))canvas.dataset.tier=String(s.detail);
    if(prev!==s.detail)resize?.();
    return s;
  }
  function savePhoto(blob){
    if(!blob||!blob.size)return;
    const link=document.createElement('a');link.download='ENVY-Willowbank.jpg';
    link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  }
  const error=e=>{console.error(e);fail(String(e?.message||e))};
  const loaded=()=>{finished=true;clearTimeout(timer);canvas.dataset.renderer=mode;ready(mode)};
  function release(){
    stopResize?.();stopResize=null;
    if(!engine&&!disposeWorker)return;
    try{engine?.requestQuit()}catch{}
    disposeWorker?.();disposeWorker=null;engine=null;
    const clean=canvas.cloneNode(false);
    clean.removeAttribute?.('style');
    canvas.replaceWith(clean);canvas=clean;
  }
  // A slow connection is not a graphics failure. A fallback always requires
  // a player's explicit choice and never replaces a working Godot session.
  function unavailable(reason,err){
    if(mode!=='godot')return;
    if(diagnostic&&err)console.warn('Godot startup',String(err?.message||err));
    clearTimeout(timer);mode='unavailable';release();
    notice(finished?'lost':reason);
  }
  async function light(){
    if(mode==='lite'||mode==='canvas'||mode==='webgl')return;
    mode='lite';clearTimeout(timer);
    try{
      release();
      colliders([]);
      const {makeLite}=await import('./lite.js');
      const lite=makeLite();
      canvas=lite.canvas;mode=lite.renderer;
      let last=performance.now(),prevCapture;
      function tick(t){
        try{
          const s=snapshot(Math.min((t-last)/1000,.1));last=t;
          if(s.active&&!s.paused){
            lite.draw(s);
            if(prevCapture!==undefined&&s.capture!==prevCapture)canvas.toBlob(savePhoto,'image/jpeg',.96);
            prevCapture=s.capture;
          }
          scheduleFrame(tick);
        }catch(e){error(e)}
      }
      loaded();scheduleFrame(tick);
    }catch(e){error(e)}
  }
  offerLite?.(light);
  if(forceLight)return light();
  mode='godot';
  requested.then(()=>{
    if(mode==='godot'&&!finished)timer=setTimeout(()=>{
      if(!finished&&mode==='godot')notice('slow');
    },15000);
  });
  // Honour Data Saver without changing the game. Wait for a journey choice
  // before downloading on a metered connection.
  if(!params.has('full')&&(device?.connection?.saveData||['slow-2g','2g'].includes(device?.connection?.effectiveType)))await requested;
  if(mode!=='godot')return;
  if(!window.WebAssembly||!window.DecompressionStream)return unavailable('unsupported');
  let probe;
  try{
    probe=document.createElement('canvas').getContext('webgl2');
    if(!probe)return unavailable('unsupported');
    if(diagnostic){
      const debug=probe.getExtension('WEBGL_debug_renderer_info');
      if(debug)canvas.dataset.graphics=probe.getParameter(debug.UNMASKED_RENDERER_WEBGL);
    }
    probe.getExtension('WEBGL_lose_context')?.loseContext();
  }catch(e){return unavailable('unsupported',e)}
  probe=null;
  const godotReady=(data,background=false)=>{
    if(mode!=='godot'||finished)return;
    if(diagnostic){
      canvas.dataset.loaded=(performance.now()/1000).toFixed(2);
      canvas.dataset.background=String(background);
    }
    colliders(JSON.parse(data));loaded();
  };
  // OffscreenCanvas may be advertised by a browser which cannot create
  // a WebGL 2 context in a worker. Retry this same engine on the main page.
  if(globalThis.Worker&&globalThis.OffscreenCanvas&&canvas.transferControlToOffscreen&&!params.has('direct')){
    let worker;
    const failed=err=>{
      if(mode!=='godot'||!disposeWorker)return;
      if(finished)return unavailable('lost',err);
      if(diagnostic)console.warn('Retrying Godot in this tab',String(err?.message||err));
      release();notice('retry');return direct();
    };
    try{
      const {default:sizes}=await import('./runtime/sizes.js');
      if(mode!=='godot')return;
      worker=new Worker(new URL('valley-worker.js',import.meta.url),{name:'Willowbank'});
      disposeWorker=()=>{worker.onmessage=worker.onerror=null;worker.terminate()};
      worker.onerror=e=>failed(e.message);
      worker.onmessage=({data:{type,data}})=>{
        if(mode!=='godot'||!disposeWorker)return;
        try{
          if(type==='progress')progress(data);
          else if(type==='failed')failed(data);
          else if(type==='photo')savePhoto(data);
          else if(type==='ready')godotReady(data,true);
          else if(type==='presented')presented(data);
          else if(type==='frame'){
            const state=snapshot(0);
            worker.postMessage({type:'pose',pose:JSON.stringify(state),active:state.active&&!state.paused});
          }
        }catch(e){failed(e)}
      };
      const target=canvas.transferControlToOffscreen();
      const first=JSON.stringify(snapshot(0));
      worker.postMessage({type:'boot',canvas:target,sizes,pose:first,view:view()},[target]);
      watch(data=>worker.postMessage({type:'view',view:data}));
      return;
    }catch(e){
      if(worker)return failed(e);
    }
  }
  return direct();

  async function direct(){
    try{
      window.EnvyBridge={
        frame:scheduleFrame,
        ready(data){godotReady(data)},
        presented(id){if(mode==='godot')presented(id)},
        tick(dt){
          if(diagnostic)canvas.dataset.timed=String(timedFrames);
          return mode==='godot'?JSON.stringify(snapshot(dt)):'';
        }
      };
      const [{default:fileSizes}]=await Promise.all([import('./runtime/sizes.js'),new Promise((resolve,reject)=>{
        const sc=document.createElement('script');sc.src='runtime/envy.js';sc.onload=resolve;sc.onerror=()=>reject(Error('Runtime unavailable'));document.head.appendChild(sc);
      })]);
      if(mode!=='godot')return;
      watch(data=>sizeSurface(canvas,data));
      resize();
      const config={executable:'runtime/envy',canvas,canvasResizePolicy:0,focusCanvas:false,fileSizes,persistentPaths:[],
        args:['--audio-driver','Dummy'],onPrint:(...args)=>{if(diagnostic)console.info(...args)},
        onProgress:(n,m)=>{if(mode==='godot')progress(m?Math.min(.93,n/m*.94):.04)},
        onPrintError:(...args)=>console.warn(...args),
        onExit:()=>unavailable('failed')
      };
      engine=new window.Engine(config);
      const pack=config.executable+'.pck';
      await Promise.all([engine.init(config.executable),engine.preloadFile(pack,pack)]);
      if(mode!=='godot')return;
      progress(.94);
      await requested;
      if(mode!=='godot')return;
      progress(.96);
      await new Promise(resolve=>{
        const deadline=setTimeout(resolve,95);
        requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(deadline);resolve()}));
      });
      if(mode!=='godot')return;
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();e.stopImmediatePropagation?.();unavailable('lost')},{once:true});
      await engine.start({args:['--main-pack',pack,...config.args]});
    }catch(e){unavailable('failed',e)}
  }
}
