import {clamp,river,treeColliders} from './world.js';
import {Atmosphere} from './sound.js';
import {valleyMap,u,v} from './map.js';
import {drawIcons,setIcon,icon} from './icons.js';
import {locations} from './locations.js';
import {advance,createJourney,travel,changeMount,locationAt,atmosphere,updateCamera} from './journey.js';
import {toggleBoat,dockInReach,closestDock} from './river.js';
import {controls} from './controls.js';
import {launch} from './runtime.js';
import {frameMeter} from './frame-meter.js';
import {startRide,stopRide,launchFlight,launchDrift} from './scenic.js';
import {music,invitation} from './music.js';

const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const diagnostic=query.get('diagnostics')==='1';
const measure=diagnostic?frameMeter():null;
const prefsKey='willowbank-v1',saveKey='envy-trail-2';
function read(key){try{return JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{return {}}}
function write(key,o){try{localStorage.setItem(key,JSON.stringify(o))}catch{}}
const defaults={musicSky:true,amb:65,rainVol:52,thunder:35,music:0,sense:50,quality:'balanced',weather:'auto',day:'gold',flashes:false,mini:true,spirit:true,sound:true,sway:!matchMedia('(prefers-reduced-motion: reduce)').matches};
const opts={...defaults};
const journal=read(saveKey);
const completed=new Set(Array.isArray(journal.visited)?journal.visited.filter(i=>locations[i]):[]);
let s=createJourney(),ready=false,pending=false,selected=0,goal=null,controlsState,section='',timer=0;
let stepAt=0,thunderAt=17,thunderCue=-1,birdAt=4,tickNote=0,beat=0,lastPlace='',noteUntil=0,lastCheck=-1,phase='',mountState='',hintUntil=10,progress=0;
let startSpot=0,tripMode='ride',hiddenHUD=false,pressAt=null,performer=null;
let queuedMode='walk',sharedEntry=!!invitation?.notes.length,fromPause=false;
let trip=0,openLite=null,loadIssue='',nextHUD=0,nextMix=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function stage(name){
  $('world').dataset.stage=name;
  if(name==='play')$('hud').before($('lights'));
  else $(name).prepend($('lights'));
  performer?.stageChanged();
}
let requestStart;
const requested=new Promise(resolve=>{requestStart=resolve});
const panel=$('panel'),sound=new Atmosphere();
drawIcons();
const map=valleyMap($('map'),$('atlas'),$('bearing'));
const focusGame=()=>{if(s.active&&!panel.open)$('land').focus({preventScroll:true})};
const notify=msg=>{clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2350)};
for(let i=0;i<28;i++){
  const el=document.createElement('span');
  el.style.cssText='left:'+Math.random()*98+'%;top:'+(27+Math.random()*78)+'%;--life:'+(7+Math.random()*10)+'s;--start:-'+Math.random()*17+'s';
  $('motes').append(el);
}
function setOptions(values){
  for(const [id,d] of Object.entries(defaults)){
    const el=$(id),value=values[id]??d;
    if(typeof d==='boolean')el.checked=!!value;
    else {el.value=value;if(!el.value)el.value=d}
  }
  sync();
}
function graphicsInfo(){
  const mode=$('world').dataset.engine;
  const lite=mode==='webgl'||mode==='canvas';
  $('engineLabel').textContent=lite?'Lightweight version':loadIssue==='unsupported'?'Godot unavailable':'Godot 3D';
  $('qualityNote').textContent=opts.quality==='smooth'?'Lighter effects for slower devices.':opts.quality==='crisp'?'More detail for powerful devices.':'Adjusts detail as you play.';
  $('switchMode').textContent=lite?'Open Godot 3D':'Switch to lightweight version';
}
function sync(){
  for(const [id,d] of Object.entries(defaults)){
    const node=$(id);
    opts[id]=typeof d==='boolean'?node.checked:typeof d==='number'?Number(node.value):node.value;
    if($(id+'Out'))$(id+'Out').value=opts[id]?opts[id]+'%':'Off';
  }
  graphicsInfo();
  sound.vol=opts.amb/100;sound.music=opts.music/100;sound.rainVol=opts.rainVol/100;sound.thunder=opts.thunder/100;sound.mute=!opts.sound;
  if(sound.master)sound.set(sound.master.gain,sound.mute||!s.active||document.hidden?0:sound.vol,.08);
  sound.listen(!document.hidden);
  for(const b of [$('soundQuick'),$('muteGame')]){
    b.title=b.ariaLabel=opts.sound?'Mute audio':'Enable audio';setIcon(b.firstElementChild,opts.sound?'volume':'mute');
  }
  $('mapToggle').classList.toggle('compact',!opts.mini);write(prefsKey,opts);
}
function enableSound(){
  if(opts.sound)try{sound.boot()}catch{notify('Audio is unavailable on this device')}
}
setOptions(read(prefsKey));
for(const id of Object.keys(defaults))$(id).addEventListener('input',()=>{sync();if(id==='sound'&&s.active)enableSound()});
$('reset').onclick=()=>{setOptions(defaults);if(s.active)enableSound()};
$('muteGame').onclick=$('soundQuick').onclick=()=>{$('sound').checked=!opts.sound;sync();enableSound();focusGame()};
async function screen(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{if(!panel.open)notify('Full screen is unavailable here');else $('displayFull').textContent='Full screen unavailable'}
}
if(!document.fullscreenEnabled)$('full').hidden=$('displayFull').hidden=true;
$('full').onclick=$('displayFull').onclick=screen;
document.addEventListener('fullscreenchange',()=>{
  const on=!!document.fullscreenElement;
  setIcon($('full').firstElementChild,on?'collapse':'expand');
  $('displayFull').textContent=$('full').title=$('full').ariaLabel=on?'Exit full screen':'Full screen';
});
function tab(name){
  document.querySelectorAll('.settingsTab').forEach(el=>el.hidden=el.id!==name);
  document.querySelectorAll('[data-set]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.set===name)));
}
document.querySelectorAll('[data-set]').forEach(btn=>btn.onclick=()=>tab(btn.dataset.set));
function selectStop(i){
  selected=i;
  document.querySelectorAll('[data-stop]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.stop===i)));
  $('tourStart').hidden=s.active||i!==0;
  $('routeInfo').textContent=i===0&&!s.active?'Start here or let your horse follow the path to Lantern Falls.':locations[i].tip;
  $('pinBtn').textContent=goal===i?'Clear waypoint':'Set waypoint';
}
for(const [i,loc] of locations.entries()){
  const marker=document.createElement('button'),stop=document.createElement('button');
  marker.innerHTML=icon(loc.icon);
  marker.style.cssText='left:'+100*u(loc.x)+'%;top:'+100*v(loc.z)+'%';
  marker.title=marker.ariaLabel=loc.name;
  stop.innerHTML='<i>'+icon(loc.icon)+'</i>'+loc.name+'<small></small>';
  stop.firstElementChild.style='width:1.25rem;height:1.25rem;flex:none';
  for(const el of [marker,stop]){el.dataset.stop=i;el.onclick=()=>selectStop(i)}
  $('pins').append(marker);$('stops').append(stop);
}
function show(name){
  controlsState?.clear();section=name;panel.dataset.sub=name;
  const panels={sharing:performer?.hasMusic()?'Share your melody':'Share ENVY',options:'Settings',help:'How to Play',about:'Credits',routes:s.active?'Valley Map':'Choose Location',paused:'Journey Paused'};
  for(const k in panels)$(k).hidden=k!==name;
  $('panelName').textContent=panels[name];
  $('panelKicker').textContent=name==='routes'?'Willowbank':name==='paused'?($('world').dataset.engine==='godot'?'ENVY · Godot 3D':'ENVY · Lightweight'):'ENVY';
  if(name==='routes'){
    map.full(s,s.active,locations[goal]);$('pinBtn').hidden=!s.active;
    $('travel').textContent=s.active?'Travel here':'Begin here';
    $('stops').querySelectorAll('small').forEach((el,i)=>el.textContent=completed.has(i)?'Visited':'');
    selectStop(s.active?(goal??closest()):startSpot);
  }
  if(name==='options'){
    tab('scene');
    $('switchMode').href=performer.modeLink(ready&&$('world').dataset.engine!=='godot'?'full':'lite');
  }
  if(!panel.open)panel.showModal();panel.scrollTop=0;
  if(name==='paused'){
    $('returnGodot').hidden=$('world').dataset.engine==='godot';
    if(!$('returnGodot').hidden)$('returnGodot').href=performer.modeLink('full');
    $('minimal').textContent=hiddenHUD?'Show Controls':'Hide Controls';
    $('resume').focus();
  }
  if(s.active)s.paused=true;
}
function close(){
  if(section==='sharing')performer.endSheet();
  section='';if(panel.open)panel.close();s.paused=document.hidden;focusGame();
}
function back(){
  if(section==='sharing'&&fromPause){performer.endSheet();fromPause=false;return show('paused')}
  if(section==='about')return show('help');
  if(s.active&&['help','options'].includes(section))return show('paused');
  close();
}
$('dismiss').onclick=$('done').onclick=$('understood').onclick=back;
$('credits').onclick=()=>show('about');
$('pause').onclick=()=>show('paused');$('resume').onclick=close;
$('settings').onclick=()=>show('options');$('guide').onclick=()=>show('help');
$('choose').onclick=$('mapToggle').onclick=()=>show('routes');
document.querySelectorAll('[data-go]').forEach(el=>el.onclick=()=>show(el.dataset.go));
panel.addEventListener('cancel',e=>{e.preventDefault();back()});
panel.addEventListener('click',e=>{
  if(e.target!==panel)return;
  const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back();
});
panel.addEventListener('keydown',e=>{if(e.code==='KeyM'&&section==='routes'){e.preventDefault();close()}});
function closest(){
  return locations.reduce((j,p,i)=>Math.hypot(p.x-s.x,p.z-s.z)<Math.hypot(locations[j].x-s.x,locations[j].z-s.z)?i:j,0);
}
function remember(){
  write(saveKey,{visited:[...completed],dragon:s.unlocked||journal.dragon});
}
function go(i,mode='walk'){
  hiddenHUD=false;$('hud').hidden=!s.active;$('echoDeck').hidden=$('lights').hidden=false;
  startSpot=i;tripMode=mode;controlsState?.clear();
  travel(s,i);
  s.trip=++trip;nextHUD=nextMix=0;
  if(mode==='ride')startRide(s,opts.weather==='auto');
  if(mode==='fly')launchFlight(s);
  if(mode==='drift')launchDrift(s);
  if(reduced)stopRide(s);
  if(mode!=='ride'&&opts.weather==='auto')s.cycle=153;
  lastPlace='';lastCheck=-1;goal=null;hintUntil=s.time+6;
  $('hint').textContent=s.tour?'Drag to look · Move to steer':'WASD to move · Drag to look';
  if(s.active){completed.add(i);remember()}
  updateHUD();
}
$('pinBtn').onclick=()=>{
  goal=goal===selected?null:selected;close();notify(goal===null?'Waypoint cleared':'Marked '+locations[goal].name);
};
$('travel').onclick=()=>{close();if(s.active)go(selected);else begin(selected)};
function begin(i,mode='walk'){
  if(s.active)return;
  startSpot=i;queuedMode=mode;pending=true;enableSound();
  $('opening').textContent=mode==='fly'?'Above Willowbank':mode==='drift'?'Willowbank River':locations[i].name;
  const godot=$('world').dataset.engine==='godot';
  if(!ready||godot){
    $('loading').hidden=false;
    $('intro').inert=true;
    if($('world').dataset.stage!=='loading')stage('loading');
    $('cancel').focus({preventScroll:true});
    requestStart();
    if(!ready)return;
  }
  go(i,mode);
  atmosphere(s,opts,9);s.wet=Math.max(s.wet,.43);s.quality=opts.quality;s.spirit=opts.spirit;
  s.aspect=innerWidth/Math.max(1,innerHeight);
  s.snap=true;updateCamera(s,.016,false);s.snap=false;
  if(godot){
    // Keep controls and the simulation stopped until the selected scene
    // has actually been drawn. A cancelled start can't reveal a stale pose.
    s.opening=s.trip;
    $('boot').textContent='Godot 3D · Preparing your journey';
    $('fill').style.width='99%';
    $('liteLink').hidden=true;
    return;
  }
  reveal(s.trip);
}
function reveal(id){
  if(!pending||s.trip!==id)return;
  s.opening=0;
  pending=false;s.active=true;s.paused=document.hidden||panel.open;
  renderAt=performance.now();frames=0;baseline=renderAt;
  completed.add(startSpot);remember();
  $('intro').inert=false;
  $('loading').hidden=$('intro').hidden=true;$('hud').hidden=false;
  stage('play');focusGame();
}
function chooseJourney(mode){
  const index=mode==='fly'?4:mode==='drift'?3:0;
  if(panel.open)close();
  if(s.active){go(index,mode);focusGame()}else begin(index,mode);
}
function regularMenu(){
  sharedEntry=false;
  $('valleyName').textContent='Willowbank Valley';
  $('enter').querySelector('span').textContent='Ride the trail';
  setIcon($('enter').firstElementChild,'horse');
}
$('cancel').onclick=()=>{
  pending=false;s.opening=0;$('intro').inert=false;$('loading').hidden=true;
  stage('intro');$('enter').focus();
};
$('liteLink').onclick=$('resumeLite').onclick=()=>{
  if(!openLite||$('liteLink').disabled)return;
  $('liteLink').disabled=$('resumeLite').disabled=true;
  $('boot').textContent='Opening lightweight version';
  openLite();
};
$('enter').onclick=()=>{
  if(sharedEntry){
    performer.resumeLink();
    const {ride,stop}=invitation;
    if(ride==='walk')begin(stop);
    else chooseJourney(ride);
  }else chooseJourney('ride');
};
$('flyStart').onclick=$('flyPause').onclick=()=>chooseJourney('fly');
$('waterStart').onclick=$('waterPause').onclick=()=>chooseJourney('drift');
$('tourPause').onclick=$('tourStart').onclick=()=>chooseJourney('ride');
$('leave').onclick=()=>{
  close();controlsState.clear();s.active=false;s.photo=false;hiddenHUD=false;
  if(sound.master)sound.set(sound.master.gain,0,.1);
  $('hud').hidden=true;$('intro').hidden=false;$('toast').hidden=true;
  $('resumeHome').hidden=$('lights').hidden=$('echoDeck').hidden=false;regularMenu();stage('intro');$('resumeHome').focus();
};
$('resumeHome').onclick=()=>{
  s.active=true;s.paused=document.hidden;enableSound();
  $('intro').hidden=true;$('hud').hidden=false;stage('play');focusGame();
};
function takeOver(){
  stopRide(s);updateHUD();focusGame();
}
$('reins').onclick=takeOver;
function minimal(){
  if(panel.open)close();
  hiddenHUD=!hiddenHUD;
  if(hiddenHUD)performer?.finish();
  $('hud').hidden=$('echoDeck').hidden=$('lights').hidden=hiddenHUD;
  if(hiddenHUD)notify('Tap the view or press H to show controls');
  focusGame();
}
$('minimal').onclick=minimal;
document.addEventListener('pointerdown',e=>{
  if(hiddenHUD&&!s.photo&&!panel.open&&e.target.id==='land')pressAt=[e.pointerId,e.clientX,e.clientY];
},true);
document.addEventListener('pointerup',e=>{
  if(!pressAt||pressAt[0]!==e.pointerId)return;
  if(hiddenHUD&&!s.photo&&!panel.open&&Math.hypot(e.clientX-pressAt[1],e.clientY-pressAt[2])<7)minimal();
  pressAt=null;
},true);
function mount(dragon=false){
  if(s.tour)takeOver();
  const msg=changeMount(s,dragon);notify(msg);updateHUD();focusGame();
}
function board(){
  if(s.tour&&dockInReach(s))takeOver();
  const msg=toggleBoat(s);notify(msg);
  if(s.snap){lastPlace='';lastCheck=-1;hintUntil=0;updateHUD()}
  focusGame();
}
$('skiff').onclick=board;
function view(){
  s.third=!s.third;s.snap=true;s.zoom=.96;notify(s.third?'Third person':'First person');focusGame();
}
function landscape(){
  s.landscape=!s.landscape;
  s.hideSpirit=s.landscape;
  $('landscape').setAttribute('aria-pressed',String(s.landscape));focusGame();
}
$('landscape').onclick=landscape;
$('grid').onclick=()=>{
  const show=$('thirds').hidden;
  $('thirds').hidden=!show;
  $('grid').setAttribute('aria-pressed',String(show));focusGame();
};
function photo(){
  if(panel.open)close();
  controlsState.clear();s.photo=!s.photo;
  if(s.photo)performer.finish();
  $('echoDeck').hidden=$('lights').hidden=s.photo||hiddenHUD;
  $('hud').hidden=s.photo||hiddenHUD;$('photoTools').hidden=!s.photo;$('cinema').hidden=s.photo;
  $('toast').hidden=true;
  if(!s.photo){
    if(s.landscape)landscape();
    $('thirds').hidden=true;$('grid').setAttribute('aria-pressed','false');
    s.zoom=s.previousZoom;
  }else s.previousZoom=s.zoom;
  $('photoHint').textContent='Drag to compose · Scroll to zoom';focusGame();
}
function zoom(value){s.zoom=clamp(s.zoom+value,s.photo?.29:.58,1.27)}
function capture(){s.capture++;$('photoHint').textContent='Photograph requested';focusGame()}
$('photo').onclick=$('takePhoto').onclick=$('exitPhoto').onclick=photo;
$('plus').onclick=()=>zoom(-.09);$('minus').onclick=()=>zoom(.09);$('shutter').onclick=capture;
$('view').onclick=view;$('ride').onclick=()=>mount();$('dragon').onclick=()=>mount(true);
performer=music({sound,enableSound,notify,onClear:regularMenu,state:()=>s,preferences:()=>opts,hidden:()=>hiddenHUD,
  route:()=>({ride:pending?queuedMode:s.active?(s.boat?'drift':s.flight?'fly':s.horse?'ride':'walk'):sharedEntry?invitation.ride:tripMode,stop:sharedEntry&&!s.active?invitation.stop:startSpot}),
  openSheet(){fromPause=section==='paused';show('sharing')},closeSheet:back});
stage('intro');
if(sharedEntry){
  $('valleyName').textContent=performer.name();
  $('enter').querySelector('span').textContent='Play this melody';
  setIcon($('enter').firstElementChild,'notes');
}
controlsState=controls(()=>s,()=>opts,{map:()=>show('routes'),pause:()=>show('paused'),view,dragon:()=>mount(true),ride:()=>mount(),board,photo,capture,zoom,landscape,minimal,visibility(){
  s.paused=document.hidden||panel.open;
  renderAt=performance.now();
  if(document.hidden&&sound.master)sound.set(sound.master.gain,0,.06);
}});
function updateHUD(){
  const touring=!!s.tour;
  if($('reins').hidden===touring)$('reins').hidden=!touring;
  const controls=s.cruise==='fly'?'Steer dragon':s.cruise==='drift'?'Take the oars':'Take the reins';
  if($('reins').lastElementChild.textContent!==controls){
    $('reins').lastElementChild.textContent=controls;
    setIcon($('reins').firstElementChild,s.cruise==='fly'?'wing':s.cruise==='drift'?'boat':'horse');
  }
  if($('actions').hidden!==touring)$('actions').hidden=touring;
  const dock=dockInReach(s);
  const [place,tip]=s.boat?['Willowbank River','Nearest jetty · '+closestDock(s).name]:dock?[dock.name,'Board a skiff to explore the river.']:locationAt(s.x,s.z,s.flight);
  if(place!==lastPlace||s.boat&&tip!==$('placeNote').textContent){
    lastPlace=place;$('placeName').textContent=place;$('placeNote').textContent=tip;noteUntil=s.time+6;
  }
  const noteOpacity=s.time<noteUntil?'1':'0',hintOpacity=s.time<hintUntil?'1':'0';
  if($('placeNote').style.opacity!==noteOpacity)$('placeNote').style.opacity=noteOpacity;
  if($('hint').style.opacity!==hintOpacity)$('hint').style.opacity=hintOpacity;
  if(phase!==s.phase+'-'+(s.night>.6)+'-'+(s.resonance>.46)){
    phase=s.phase+'-'+(s.night>.6)+'-'+(s.resonance>.46);
    const labels=['Gathering clouds','Monsoon rain','Rain easing','Sunbreak','Morning mist'];
    const dark=s.night>.6&&s.phase===3;
    $('wxName').textContent=s.resonance>.46?'Aurora':dark?'Moonlight':labels[s.phase];
    setIcon($('wxIcon'),s.resonance>.46?'notes':dark?'moon':['cloud','rain','cloud','sun','mist'][s.phase]);
  }
  const key=[s.unlocked,s.horse,s.flight,s.boat,!!dock].join();
  if(key!==mountState){
    mountState=key;$('dragon').hidden=!s.unlocked||s.boat;
    $('skiff').hidden=!dock;
    $('skiff').querySelector('b').textContent=s.boat?'Dock skiff':'Board skiff';
    $('actions').classList.toggle('atPier',!!dock&&!s.boat);
    $('dragon').querySelector('b').textContent=s.flight?'Land':'Ride dragon';
    $('ride').hidden=s.flight||s.boat;$('ride').setAttribute('aria-pressed',String(s.horse));
    $('ride').querySelector('b').textContent=s.horse?'Dismount':'Mount';
  }
  if(s.time-lastCheck>.18){
    lastCheck=s.time;
    const near=closest(),q=locations[near],d=Math.hypot(q.x-s.x,q.z-s.z);
    if(d<6&&!s.flight&&!completed.has(near)){completed.add(near);remember()}
    if(goal!==null&&Math.hypot(locations[goal].x-s.x,locations[goal].z-s.z)<5){notify('Reached '+locations[goal].name);goal=null}
    const p=locations[goal];
    const waypoint=p?p.name+' · '+Math.round(Math.hypot(p.x-s.x,p.z-s.z))+' m':'';
    if($('waypoint').textContent!==waypoint)$('waypoint').textContent=waypoint;
  }
  if(!hiddenHUD)map.update(s,locations[goal],opts.mini);
}
function soundscape(){
  if(s.time>thunderAt){
    thunderAt=s.time+9+Math.random()*13;
    if(s.rain>.52){s.flash=opts.flashes?1:0;thunderCue=s.time+1.6+Math.random()*.85}
  }
  if(thunderCue>0&&s.time>thunderCue){sound.pulse('thunder',s.shelter>.5?.55:.9);thunderCue=-1}
  if(s.time>stepAt&&s.speed>.31&&!s.flight&&!s.boat&&s.alt<.32){
    stepAt=s.time+Math.PI/Math.max(5,s.horse?Math.min(14.4,s.speed*1.52+1.1):Math.min(13.3,s.speed*3.55));
    sound.pulse(s.horse?'hoof':'step',s.horse?.82:Math.min(.63,s.speed*.31));
    if(s.wet>.46&&Math.random()<.43)sound.pulse('puddle',.46);
  }
  if(s.boat&&s.speed>.34&&s.time>stepAt){
    stepAt=s.time+Math.PI*2/(3.14+.367*s.speed);sound.pulse('oar',.77);
  }
  if(s.time>birdAt){birdAt=s.time+4.1+Math.random()*7;if(s.rain<.31&&s.night<.36)sound.pulse('bird',.24+Math.random()*.38)}
  if(opts.music>0&&s.time>tickNote&&!performer.listening()&&!(s.resonance>.05)){tickNote=s.time+2.4+(beat%3)*.38;sound.note(beat++)}
  if(s.time<nextMix||!opts.sound)return;
  nextMix=s.time+.075;
  const rd=Math.abs(s.x-river(s.z));
  sound.update({rain:s.rain,wind:.26+s.storm*.6+Math.sin(s.time*.47)*.09+(s.flight?.3:0),shelter:s.shelter>.55,
    river:Math.max(.03,1-(rd-9)/36,1.4-Math.hypot(s.x-74,s.z+98)/22),
    pan:clamp((river(s.z)-s.x)*Math.cos(s.yaw)*.042,-.8,.8),speed:s.speed,bike:s.horse,wet:s.wet,running:!document.hidden});
}
let renderAt=performance.now(),baseline=renderAt,frames=0,fps=0;
function step(dt,canvas){
  const now=performance.now();
  s.frameSeconds=Math.min(.17,(now-renderAt)/1000);
  if(now-baseline>1000){fps=Math.round(1000*frames/(now-baseline));frames=0;baseline=now}
  frames++;
  dt=Math.min((now-renderAt)/1000,.14);renderAt=now;
  if(s.active&&!s.paused){
    if(!s.photo)performer.snapshot(s);else s.chimes=[];
    advance(s,controlsState.sample(),opts,dt);s.snap=false;
    if(!s.photo){
      soundscape();
      if(s.time>=nextHUD){nextHUD=s.time+.06;updateHUD()}
    }
  }else {s.chimes=[];s.quality=opts.quality}
  if(diagnostic){
    measure(canvas,s,now);
    Object.assign(canvas.dataset,{resonance:(s.resonance||0).toFixed(2),cruise:s.cruise||(s.tour?'ride':'free'),visibility:document.visibilityState,x:s.x.toFixed(2),z:s.z.toFixed(2),camera:s.yaw.toFixed(3),heading:s.heading.toFixed(3),dx:s.dx.toFixed(2),dz:s.dz.toFixed(2),mode:s.boat?'skiff':s.flight?'dragon':s.horse?'horse':'walk',time:s.time.toFixed(2),rain:s.rain.toFixed(2),night:s.night.toFixed(2),fps:String(fps),view:s.third?'third':'first'});
  }
  return s.opening?{...s,active:true,paused:false,frameSeconds:0}:s;
}
function loadingNotice(issue){
  loadIssue=issue;
  if(issue==='lost'&&s.active){
    if(panel.open)close();
    s.paused=true;controlsState.clear();
    if(sound.master)sound.set(sound.master.gain,0,.06);
    $('resumeLite').hidden=false;$('compatLink').hidden=true;
    $('errorText').textContent='Godot 3D was interrupted. Continue here with simpler graphics or restart Godot.';
    $('retryGodot').href=performer.modeLink('full');
    $('error').hidden=false;$('resumeLite').focus();
    return;
  }
  const blocked=issue==='unsupported'||issue==='failed'||issue==='lost';
  if(blocked){ready=false;s.opening=0}
  $('liteLink').hidden=issue==='retry';
  $('loadNote').textContent=issue==='slow'?'Godot 3D is still loading. Wait for the detailed valley or choose simpler graphics.':
    issue==='retry'?'Starting the same Godot world in this tab.':
    issue==='unsupported'?'Godot 3D needs a browser with WebGL 2. You can play here with simpler graphics.':
    'Godot 3D could not start. Retry the detailed valley or play with simpler graphics.';
  if(blocked){
    $('boot').textContent='Godot 3D unavailable';
    $('fill').parentElement.hidden=true;
    $('retryLoad').hidden=issue==='unsupported';
    $('retryLoad').href=performer.modeLink('full');
  }
  graphicsInfo();
}
launch({step,requested,presented:reveal,quality:()=>opts.quality,notice:loadingNotice,offerLite:fn=>{openLite=fn},colliders:treeColliders,progress(p){
  progress=Math.max(progress,p);$('fill').style.width=(progress*100)+'%';
  $('boot').textContent=progress>.92?'Godot 3D · Preparing scenery':'Loading Godot 3D · '+Math.round(progress*100)+'%';
},ready(mode){
  ready=true;loadIssue='';
  $('world').dataset.engine=mode;
  graphicsInfo();
  $('switchMode').href=performer.modeLink(mode==='godot'?'lite':'full');
  if(s.active){
    $('error').hidden=true;s.paused=document.hidden||panel.open;
    renderAt=performance.now();focusGame();notify('Using lightweight graphics');
  }
  if(pending)begin(startSpot,queuedMode);
},fail(message){
  $('intro').inert=false;$('loading').hidden=true;$('error').hidden=false;
  $('resumeLite').hidden=true;$('compatLink').hidden=false;
  if(diagnostic)$('errorText').textContent=message;
}}).catch(e=>{console.error(e);$('error').hidden=false});
