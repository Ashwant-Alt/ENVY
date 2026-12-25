import {clamp} from './world.js';
import {joystickVector} from './movement.js';
const $=id=>document.getElementById(id);
export function controls(state,preferences,events){
  const keys=new Set();
  let drag=null,stick=null,forward=0,right=0,braking=false,fast=false;
  const dot=$('stick').querySelector('i');
  function clear(){keys.clear();drag=null;stick=null;forward=right=0;braking=fast=false;dot.style.transform='';$('sprint').setAttribute('aria-pressed','false')}
  function sample(){
    const key=(...k)=>+k.some(code=>keys.has(code));
    if(drag&&state().tour)state().tourLook=3.2;
    return {forward:clamp(forward+key('KeyW','ArrowUp')-key('KeyS','ArrowDown'),-1,1),
      right:clamp(right+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),-1,1),
      turn:key('KeyE')-key('KeyQ')+(state().photo?key('ArrowRight')-key('ArrowLeft'):0),stop:braking||key('Space'),fast:fast||key('ShiftLeft','ShiftRight')};
  }
  const actions={KeyM:events.map,KeyV:events.view,KeyR:events.dragon,KeyB:events.ride,KeyF:events.board,KeyP:events.photo,KeyH:events.minimal,Escape:events.pause};
  const menuButtons=()=>Array.from($('choices').children).filter(el=>!el.hidden);
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const s=state(),code=e.code;
    if($('panel').open)return;
    if(!s.active){
      if(!$('loading').hidden){if(code==='Escape')$('cancel').click();return}
      const buttons=menuButtons(),i=buttons.indexOf(document.activeElement);
      if(['ArrowUp','KeyW','ArrowDown','KeyS'].includes(code)){
        e.preventDefault();
        const n=buttons.length,j=(code==='ArrowUp'||code==='KeyW')?-1:1;
        buttons[(i<0?(j>0?0:n-1):(i+n+j)%n)].focus();
      }
      if(code==='Enter'&&!e.repeat&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();$('enter').click()}
      return;
    }
    if(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(code))return;
    if(s.photo){
      if(['Escape','KeyP'].includes(code)){e.preventDefault();if(!e.repeat)events.photo()}
      if(code==='Enter'||code==='Space'){e.preventDefault();if(!e.repeat)events.capture()}
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ','KeyE','KeyW','KeyS'].includes(code)){
        e.preventDefault();keys.add(code);
      }
      if(code==='KeyV'&&!e.repeat)events.landscape();
      if(code==='Equal'||code==='Minus'){e.preventDefault();events.zoom(code==='Equal'?-.06:.06)}
      return;
    }
    if(actions[code]){e.preventDefault();if(!e.repeat)actions[code]();return}
    if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyQ','ShiftLeft','ShiftRight','Space'].includes(code)){
      e.preventDefault();keys.add(code);
    }
  },true);
  addEventListener('keyup',e=>keys.delete(e.code),true);
  addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{clear();events.visibility()});
  document.addEventListener('pointerdown',e=>{
    if(e.target.id!=='land'||e.button!==0||!state().active||$('panel').open||drag!==null)return;
    e.target.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  },true);
  document.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    const k=preferences().sense*.000084,s=state();
    if(e.pointerType==='touch'&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<2)return;
    drag.moved=true;
    if(s.tour)s.tourLook=3.2;
    s.yaw+=(e.clientX-drag.x)*k;s.tilt=clamp(s.tilt-(e.clientY-drag.y)*k,-.92,.75);
    drag.x=e.clientX;drag.y=e.clientY;
  },true);
  function joystick(e){
    const r=$('stick').getBoundingClientRect();
    const v=joystickVector(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2,r.width*.39);
    forward=v.forward;right=v.right;
    dot.style.transform='translate('+right*32+'px,'+-forward*32+'px)';
  }
  $('stick').onpointerdown=e=>{stick=e.pointerId;e.currentTarget.setPointerCapture(stick);joystick(e)};
  $('stick').onpointermove=e=>{if(stick===e.pointerId)joystick(e)};
  $('brake').onpointerdown=e=>{braking=true;e.currentTarget.setPointerCapture(e.pointerId)};
  $('sprint').onclick=()=>{fast=!fast;$('sprint').setAttribute('aria-pressed',String(fast))};
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(name,e=>{if(drag?.id===e.pointerId)drag=null},true);
    $('stick').addEventListener(name,e=>{if(stick===e.pointerId){stick=null;forward=right=0;dot.style.transform=''}});
    $('brake').addEventListener(name,()=>braking=false);
  }
  document.addEventListener('wheel',e=>{if(!state().active||$('panel').open)return;e.preventDefault();events.zoom(.06*Math.sign(e.deltaY))},{capture:true,passive:false});
  return {clear,sample};
}
