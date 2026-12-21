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
export async function launch({step,ready,progress,fail,colliders,requested=Promise.resolve()}){
  let canvas=document.getElementById('land'),engine,mode='',finished=false,timer;
  const error=e=>{console.error(e);fail(String(e?.message||e))};
  const loaded=()=>{finished=true;clearTimeout(timer);canvas.dataset.renderer=mode;ready(mode)};
  async function light(){
    if(mode==='lite'||mode==='canvas'||mode==='webgl')return;
    mode='lite';clearTimeout(timer);
    try{
      if(engine){try{engine.requestQuit()}catch{};const clean=canvas.cloneNode(false);canvas.replaceWith(clean);canvas=clean}
      colliders([]);
      const {makeLite}=await import('./lite.js');
      const lite=makeLite();
      canvas=lite.canvas;mode=lite.renderer;
      let last=performance.now(),prevCapture=0;
      function tick(t){
        try{
          const s=step(Math.min((t-last)/1000,.1),canvas);last=t;
          if(s.active&&!s.paused){
            lite.draw(s);
            if(s.capture!==prevCapture){
              prevCapture=s.capture;
              canvas.toBlob(blob=>{
                if(!blob)return;
                const link=document.createElement('a');link.download='ENVY-Willowbank.jpg';
                link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
              },'image/jpeg',.96);
            }
          }
          scheduleFrame(tick);
        }catch(e){error(e)}
      }
      loaded();scheduleFrame(tick);
    }catch(e){error(e)}
  }
  if(forceLight||!window.WebAssembly||!window.DecompressionStream)return light();
  try{
    const probe=document.createElement('canvas').getContext('webgl2');
    if(!probe)return light();
    const debug=probe.getExtension('WEBGL_debug_renderer_info');
    if(debug&&params.has('diagnostics'))canvas.dataset.graphics=probe.getParameter(debug.UNMASKED_RENDERER_WEBGL);
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    mode='godot';
    window.EnvyBridge={
      frame:scheduleFrame,
      ready(data){
        if(mode!=='godot')return;
        if(params.has('diagnostics'))canvas.dataset.loaded=(performance.now()/1000).toFixed(2);
        colliders(JSON.parse(data));
        loaded();
      },
      tick(dt){
        if(params.has('diagnostics'))canvas.dataset.timed=String(timedFrames);
        return mode==='godot'?JSON.stringify(step(dt,canvas)):''}
    };
    const [{default:fileSizes}]=await Promise.all([import('./runtime/sizes.js'),new Promise((resolve,reject)=>{
      const sc=document.createElement('script');sc.src='runtime/envy.js';sc.onload=resolve;sc.onerror=()=>reject(Error('Runtime unavailable'));document.head.appendChild(sc);
    })]);
    const config={executable:'runtime/envy',canvas,canvasResizePolicy:2,focusCanvas:false,fileSizes,persistentPaths:[],
      args:['--audio-driver','Dummy'],onPrint:(...args)=>{if(params.has('diagnostics'))console.info(...args)},onProgress:(n,m)=>progress(m?Math.min(.93,n/m*.94):.04),
      onPrintError:(...args)=>console.warn(...args),
      onExit:()=>{if(mode==='godot')light()}
    };
    engine=new window.Engine(config);
    // Fetch and decompress while the menu is open. Start the 3D context
    // only once the player has picked a destination. The two paints let
    // the loading view appear before a cold shader compilation.
    requested.then(()=>{
      if(mode==='godot'&&!finished)timer=setTimeout(()=>{if(!finished)light()},55000);
    });
    const pack=config.executable+'.pck';
    await Promise.all([engine.init(config.executable),engine.preloadFile(pack,pack)]);
    progress(.94);
    await requested;
    if(mode!=='godot')return;
    progress(.96);
    await new Promise(resolve=>{
      const deadline=setTimeout(resolve,95);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(deadline);resolve()}));
    });
    if(mode!=='godot')return;
    await engine.start({args:['--main-pack',pack,...config.args]});
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();light()},{once:true});
  }catch(e){console.warn('Starting lightweight graphics.',e);return light()}
}
