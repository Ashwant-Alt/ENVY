// Each level uses the same Godot world. Bound BOTH the long edge and the
// pixel count, independently of the browser UI scale or a phone's pixel ratio.
const limits=[
  [736,  315000, 1],
  [976,  540000, 1.15],
  [1200, 810000, 1.35],
  [1440,1166400, 1.6],
  [2100,2500000, 2]
];
export function renderSize(w,h,ratio,detail){
  const width=Math.max(1,w),height=Math.max(1,h);
  const [edge,pixels,density]=limits[detail];
  const scale=Math.min(ratio||1,density,edge/Math.max(width,height),Math.sqrt(pixels/(width*height)));
  return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))];
}
export function initialDetail(device,touch=false){
  if(device?.deviceMemory<=2||device?.hardwareConcurrency<=2)return 0;
  if(touch||device?.deviceMemory<=4||device?.hardwareConcurrency<=4||device?.connection?.saveData)return 1;
  return 2;
}

// Aim for steady frames. A long hitch, opening a menu or rotating a phone
// shouldn't drop detail. Require much more evidence before moving back up.
export function adaptiveQuality(start,initial='balanced'){
  let quality,level,age,elapsed,count,slow,headroom,downAt,lockout;
  function clear(){count=elapsed=slow=0}
  function reset(next){
    quality=next;level=next==='crisp'?4:next==='smooth'?Math.min(1,start):start;
    age=headroom=lockout=0;downAt=-1;clear();
  }
  reset(initial);
  function resize(){age=headroom=0;clear()}
  function sample(s,hidden=false){
    if(s.quality!==quality)reset(s.quality);
    const dt=s.frameSeconds;
    if(!s.active||s.paused||s.photo||hidden||!Number.isFinite(dt)||dt<=0){
      resize();return level;
    }
    if(quality==='crisp')return level;
    age+=dt;lockout=Math.max(0,lockout-dt);
    if(age<.85)return level;
    // Keep one slow compile or a late OS wakeup from dominating a window.
    elapsed+=Math.min(.09,dt);count++;
    if(dt>.0355)slow++;
    if(elapsed<1.65)return level;
    const fps=count/elapsed;
    if((fps<40||slow>count*.25)&&level>0){
      const dropped=level;
      level=Math.max(0,level-(fps<21?2:1));
      lockout=dropped===downAt?68:22;
      downAt=dropped;
      resize();
    }else if(fps>=(level>=2?57:55)&&slow<=count*.025&&level<(quality==='smooth'?1:3)&&!lockout){
      headroom+=elapsed;
      if(headroom>=9){level++;resize()}
    }else headroom=0;
    clear();
    return level;
  }
  return {sample,resize,get level(){return level}};
}

// Never resize an HTML canvas after offscreen transfer. This helper runs
// only on the surface actually owned by the renderer.
export function sizeSurface(canvas,view){
  if(canvas.width!==view.pixelsX)canvas.width=view.pixelsX;
  if(canvas.height!==view.pixelsY)canvas.height=view.pixelsY;
}
