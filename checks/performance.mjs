import assert from 'node:assert/strict';
import {renderSize,initialDetail,adaptiveQuality,sizeSurface} from '../dist/performance.js';
import {frameMeter} from '../dist/frame-meter.js';

for(const [w,h,dpr] of [[390,844,3],[844,390,3],[1366,768,1.25],[1920,1080,2],[5120,1440,2],[1024,1024,3]]){
  let prev=0;
  for(let level=0;level<=4;level++){
    const [x,y]=renderSize(w,h,dpr,level);
    assert(x*y>=prev);
    assert(x*y<=[315000,540000,810000,1166400,2500000][level]+2100);
    assert(Math.max(x,y)<=[736,976,1200,1440,2100][level]);
    assert(Math.abs(x*h-y*w)<=Math.max(w,h),'preserve aspect in either orientation');
    prev=x*y;
  }
}
const min=renderSize(0,0,3,0);
assert.deepEqual(min,[1,1]);
assert.equal(initialDetail({hardwareConcurrency:16,deviceMemory:8},false),2);
assert.equal(initialDetail({hardwareConcurrency:8,deviceMemory:8},true),1);
assert.equal(initialDetail({deviceMemory:2},true),0);
assert.equal(initialDetail({connection:{saveData:true}}),1);
let changes=0;
const surface={get width(){return 390},get height(){return 844},set width(v){changes++},set height(v){changes++}};
sizeSurface(surface,{pixelsX:390,pixelsY:844});
assert.equal(changes,0,'no reallocations at a fixed size');

const state={quality:'balanced',frameSeconds:1/60,active:true,paused:false,photo:false,trip:1};
const gpu=adaptiveQuality(2);
function play(fps,seconds,overrides={}){
  for(let i=0;i<fps*seconds;i++)gpu.sample({...state,frameSeconds:1/fps,...overrides});
  return gpu.level;
}
assert.equal(play(60,2),2);
gpu.sample({...state,frameSeconds:.17});
assert.equal(play(60,3),2,'one isolated slow frame should not reduce the scene');
assert.equal(play(10,5,{paused:true}),2);
assert.equal(play(10,5,{photo:true}),2);
for(let i=0;i<50;i++)gpu.sample({...state,frameSeconds:.1},true);
assert.equal(gpu.level,2,'hidden pages do not affect quality');
assert.equal(play(33,3),1);
assert.equal(play(18,4),0);
assert.equal(play(60,18),0,'avoid switching back and forth');
assert.equal(play(60,17),1,'recover one stage at a time');
assert.equal(play(60,30),3,'allow recovery after sustained good performance');
assert.equal(play(7,4,{quality:'crisp'}),4,'respect a forced high-detail mode');
assert.equal(play(60,30,{quality:'smooth'}),1);
assert.equal(play(13,5,{quality:'smooth'}),0);
assert.equal(play(30,1),2,'changing quality clears old timing');
gpu.resize();
assert.equal(play(16,1.2),2,'do not downgrade during rotation');

globalThis.document={hidden:false};
const meter=frameMeter(),canvas={dataset:{}};
for(let i=1;i<=450;i++)meter(canvas,state,i*1000/60);
const win=JSON.parse(canvas.dataset.windows)[0];
assert.equal(win.fps,60);
assert.equal(win.p95,16.7);
assert.equal(win.over50,0);
meter(canvas,{...state,paused:true},8000);
meter(canvas,state,20000);
assert.equal(JSON.parse(canvas.dataset.windows).length,1,'ignore paused time');
meter(canvas,state,26000);
meter(canvas,state,26016);
assert.equal(JSON.parse(canvas.dataset.windows).length,2,'a single stall cannot invent extra windows');
meter(canvas,{...state,trip:2},26032);
assert.equal(canvas.dataset.windows,undefined);
console.log('Verified phone, tablet and desktop sizing, quality recovery, pauses and timing windows.');
