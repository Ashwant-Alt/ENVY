// Optional local measurements. Nothing is sent to the network.
// Measure the interval between real engine requests, including missed frames.
export function frameMeter(){
  const samples=[],spans=[];
  let previous=0,trip=-1,age=0,elapsed=0;
  return function record(canvas,s,now){
    if(!s.active||s.paused||s.photo||document.hidden||s.trip!==trip){
      previous=0;
      if(s.trip!==trip){
        trip=s.trip;age=elapsed=0;samples.length=0;spans.length=0;
        delete canvas.dataset.windows;delete canvas.dataset.p95;
      }
      return;
    }
    if(previous){
      const ms=now-previous;
      if(age>=1500){
        samples.push(ms);elapsed+=ms;
        if(elapsed>=5000){
          const times=samples.sort((a,b)=>a-b),duration=times.reduce((x,y)=>x+y,0);
          const pct=p=>Math.round(times[Math.max(0,Math.ceil(p*times.length)-1)]*10)/10;
          const fps=Math.round(10000*times.length/duration)/10;
          const p95=pct(.95);
          const report={fps,p50:pct(.5),p95,over50:times.filter(t=>t>50).length,frames:times.length,tier:s.detail??s.quality};
          spans.push(report);
          Object.assign(canvas.dataset,{p95:String(p95),windows:JSON.stringify(spans.slice(-12))});
          elapsed=0;samples.length=0;
          if(spans.length>=12)spans.shift();
        }
      }else age+=ms;
    }
    previous=now;
  };
}
