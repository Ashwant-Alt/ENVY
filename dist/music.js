import {Phrase,tone,decodeEcho,encodeEcho,phraseName} from './echo.js';
import {drawPhrase,drawCard,lightField} from './starlight.js';
import {setIcon} from './icons.js';
const $=id=>document.getElementById(id);
const seconds=()=>performance.now()*.001;
const blockedTarget=el=>el.closest('button, a, dialog, input, select, #stick, #photoTools');
const places={ride:'Willow Ridge',fly:'Dragon Lookout',drift:'Willowbank River',walk:'Willowbank Valley'};
export const invitation=decodeEcho(location.hash);
// A second melody link can open in the very same tab. Begin a fresh session
// when its score changes, just as when it opens in another tab.
addEventListener('hashchange',()=>{
  if(decodeEcho(location.hash)||(!location.hash&&invitation))location.reload();
});

export function music({sound,enableSound,notify,onClear,state,route,openSheet,closeSheet,hidden,preferences}){
  const field=lightField($('lights')),phrase=new Phrase(invitation?.notes);
  const gentle=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touches=new Map(),heldKeys=new Map(),events=[];
  const keys=$('instrument'),toggle=$('musicToggle'),buttons=[];
  let expanded=false,resetNumber=0;
  let energy=0,lastStrike=-10,shareURL='',shareTitle='',preview=false,undo=null,undoTimer,autoLoop=false,previousIndex=-2;
  let answered=false,answerTimer,invited=!!invitation,inviteFrom=0;
  let previousTime=seconds(),previousPaint=0,previousStage='',pausedAt=0;
  const stage=()=>$('world').dataset.stage;
  const modal=()=>$('panel').open;
  const quiet=()=>document.hidden||modal()&&!preview||state().photo;
  const ignore=()=>modal()||state().photo||hidden()||!$('error').hidden;
  const listening=()=>phrase.loop||phrase.reply;
  const name=()=>phraseName(phrase.notes);
  const fragment=()=>{
    if(!phrase.notes.length)return '';
    const {ride,stop}=route();
    return encodeEcho(phrase.notes,ride,stop);
  };
  const modeLink=mode=>location.pathname+'?'+mode+'=1'+fragment();
  let lastMuted=-10;
  function soundGesture(){
    enableSound();
    if(!preferences().sound&&seconds()-lastMuted>8){
      notify('Sound is off. Tap the speaker to listen.');
      lastMuted=seconds();
    }
  }
  const intensity=()=>preferences().musicSky?energy:0;

  function sync(){
    const empty=!phrase.notes.length,playing=phrase.loop;
    clearTimeout(answerTimer);
    $('valleyName').classList.remove('answering');
    $('valleyName').textContent=name();
    const inWorld=stage()==='play';
    const open=inWorld&&expanded;
    $('phrase').hidden=empty||(inWorld&&!open);
    $('tryNote').hidden=!empty||inWorld;
    $('echoDeck').classList.toggle('expanded',open);
    $('world').classList.toggle('playingKeys',open);
    keys.hidden=!open;toggle.hidden=!inWorld;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.querySelector('span').textContent=open?'Done':'Play music';
    toggle.title=open?'Stop and close music (T)':'Play music (T)';
    setIcon(toggle.firstElementChild,open?'close':'notes');
    $('padHint').hidden=!open||!empty;
    $('tryNote').querySelector('span').textContent=stage()==='loading'?'Play a note':'Tap the lights to make music';
    $('repeat').setAttribute('aria-pressed',String(playing));
    $('repeat').querySelector('span').textContent=playing?'Stop':'Loop';
    $('repeat').title=$('repeat').ariaLabel=playing?'Stop loop (L)':'Loop melody (L)';
    setIcon($('repeat').firstElementChild,playing?'stop':'loop');
    $('sendPause').textContent=empty?'Share game':'Share melody';
    $('erase').disabled=empty;
    $('liveMusic').textContent=empty?'':phraseName(phrase.notes)+(playing?' playing on loop':'');
    previousIndex=phrase.current;
    drawPhrase($('score'),phrase);
  }
  function strike(note,reply,now,manual=false){
    if(!note)return;
    sound.pluck(tone(note),reply);
    if(preview)return;
    const x=note.x/63,y=note.y/63;
    energy=Math.min(1,energy+(reply?.065:manual?.265:.2));
    field.hit(note,reply,now,phrase.loop);
    if(expanded){
      const button=buttons[note.x>>3];
      clearTimeout(button.releaseLight);
      button.classList.add('lit');
      button.classList.toggle('reply',reply);
      button.releaseLight=setTimeout(()=>button.classList.remove('lit','reply'),260);
    }
    events.push([x,y,reply]);
    if(events.length>5)events.shift();
  }
  function play(x,y){
    const now=seconds();
    if(ignore()||now-lastStrike<.064)return;
    lastStrike=now;soundGesture();
    const note=phrase.tap(x,y,now);
    strike(note,false,now,true);
    invited=false;
    autoLoop=false;sync();
  }
  function repeat(){
    if(!phrase.notes.length)return;
    if(phrase.loop)phrase.stop();
    else{
      if(stage()==='play')expanded=true;
      soundGesture();phrase.repeat(seconds());
    }
    sync();
  }
  function resumeLink(){
    if(!phrase.loop&&phrase.notes.length)repeat();
  }
  function clear(){
    if(!phrase.notes.length)return;
    invited=false;
    undo=phrase.notes.slice();clearTimeout(undoTimer);
    $('restoreNote').hidden=false;
    undoTimer=setTimeout(()=>{undo=null;$('restoreNote').hidden=true},5100);
    phrase.clear();energy=0;events.length=0;autoLoop=false;resetNumber++;
    field.clear();onClear();sync();
  }
  $('restoreNote').onclick=()=>{
    if(undo){phrase.restore(undo);sync()}
    undo=null;$('restoreNote').hidden=true;
  };
  function toggleSheet(){
    const {ride}=route(),has=!!phrase.notes.length;
    shareTitle=has?phraseName(phrase.notes)+' · ENVY':'ENVY · Willowbank Valley';
    const origin=location.origin+location.pathname;
    shareURL=origin+fragment();
    $('shareNote').textContent=has?'This link plays your melody. Anyone who opens it can listen and add their own notes.':'Share a visit to Willowbank Valley. Anyone with the link can play.';
    $('copyResult').textContent='';$('linkText').value=shareURL;
    $('linkText').ariaLabel=has?'Melody link':'Game link';
    $('copyLink').querySelector('span').textContent=has?'Copy melody link':'Copy game link';
    $('deviceShare').hidden=typeof navigator.share!=='function';
    $('previewMelody').hidden=!has;
    $('previewMelody').textContent='Listen';
    $('saveCard').hidden=!has;
    preview=false;autoLoop=phrase.loop;phrase.stop();sync();
    drawCard($('songArt'),phrase.notes,ride==='walk'?places.walk:places[ride]+'   ·   Willowbank Valley');
    $('songArt').ariaLabel=shareTitle;
    openSheet();
  }
  function endSheet(){
    if(preview){phrase.stop();preview=false}
    if(autoLoop)phrase.repeat(seconds());
    autoLoop=false;pausedAt=0;sync();
  }
  $('linkText').onclick=e=>e.currentTarget.select();
  $('copyLink').onclick=async()=>{
    try{
      if(!navigator.clipboard?.writeText)throw Error();
      await navigator.clipboard.writeText(shareURL);
      $('copyResult').textContent='Link copied';
    }catch{
      const input=$('linkText');input.focus();input.select();
      let copied=false;try{copied=document.execCommand('copy')}catch{}
      $('copyResult').textContent=copied?'Link copied':'Select and copy the link above.';
    }
  };
  $('deviceShare').onclick=async()=>{
    try{await navigator.share({title:shareTitle,url:shareURL,text:phrase.notes.length?'Listen to my melody in ENVY, then play your own.':'Explore Willowbank Valley in ENVY.'})}
    catch(e){if(e.name!=='AbortError')$('copyResult').textContent='Use Copy link to share instead.'}
  };
  $('saveCard').onclick=()=>{
    const a=document.createElement('a');
    a.href=$('songArt').toDataURL('image/png');a.download='ENVY-'+phraseName(phrase.notes).replaceAll(' ','-')+'.png';
    a.click();$('copyResult').textContent='Share the link alongside your card to include sound.';
  };
  $('previewMelody').onclick=()=>{
    if(!preferences().sound){
      $('copyResult').textContent='Sound is off. Close this panel and tap the speaker to listen.';
      return;
    }
    preview=!preview;pausedAt=0;
    $('previewMelody').textContent=preview?'Stop':'Listen';
    if(preview){enableSound();phrase.repeat(seconds())}else phrase.stop();
  };
  $('backMusic').onclick=closeSheet;
  $('send').onclick=$('sendPause').onclick=toggleSheet;
  $('repeat').onclick=repeat;$('erase').onclick=clear;
  $('tryNote').onclick=()=>play(.56,.4);
  // The landscape belongs solely to the camera. No timeout, tap test or
  // pointer-up handler on the game canvas can trigger a note.
  const reset=()=>{touches.clear();heldKeys.clear()};
  function stopEffects(){
    phrase.stop();autoLoop=false;field.clear();events.length=0;energy=0;resetNumber++;
    clearTimeout(undoTimer);undo=null;$('restoreNote').hidden=true;
    for(const b of buttons){clearTimeout(b.releaseLight);b.classList.remove('lit','reply')}
    reset();
  }
  function finish(){
    expanded=false;stopEffects();sync();
  }
  function stageChanged(){
    reset();
    // Keep a deliberately started loop, including an incoming invitation.
    // Unfinished echoes and queued lights never leak in from the title.
    if(stage()==='play'){
      expanded=phrase.loop;
      if(!expanded&&!preview)stopEffects();
    }else expanded=false;
    previousStage=stage();sync();
  }
  function toggleKeys(){
    if(ignore()||stage()!=='play')return;
    if(expanded)finish();
    else{expanded=true;sync()}
    $('land').focus({preventScroll:true});
  }
  toggle.onclick=toggleKeys;
  function playKey(index){
    if(stage()==='play'&&!expanded){expanded=true;sync()}
    play((index+.5)/8,.525-.12*Math.sin(Math.PI*(index+.5)/8));
  }
  for(let i=0;i<8;i++){
    const b=document.createElement('button');
    b.type='button';b.textContent=String(i+1);
    b.setAttribute('aria-label','Play note '+(i+1));
    b.style.setProperty('--bar',Math.round(9+14*i/7)+'px');
    b.onclick=e=>{if(e.detail===0&&expanded)playKey(i)};
    buttons.push(b);keys.append(b);
  }
  function slideKey(e){
    if(!expanded||ignore())return;
    const box=keys.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width,y=e.clientY-box.top;
    if(x<0||x>=1||y<0||y>box.height)return;
    const index=Math.floor(x*8);
    if(index===heldKeys.get(e.pointerId))return;
    heldKeys.set(e.pointerId,index);playKey(index);
  }
  keys.addEventListener('pointerdown',e=>{
    if(e.button!==0||!expanded||ignore())return;
    keys.setPointerCapture(e.pointerId);
    slideKey(e);
  });
  keys.addEventListener('pointermove',e=>{if(heldKeys.has(e.pointerId))slideKey(e)});
  // The illustrated menu and wait screen are playgrounds of their own.
  for(const surface of [$('intro'),$('loading')]){
    surface.addEventListener('pointerdown',e=>{
      if(e.button!==0||stage()==='play'||ignore()||blockedTarget(e.target))return;
      const x=e.clientX,y=e.clientY;
      touches.set(e.pointerId,{x,y,at:seconds()});
      surface.setPointerCapture(e.pointerId);
      play(x/innerWidth,y/innerHeight);
    });
    surface.addEventListener('pointermove',e=>{
      if(stage()==='play')return;
      field.move(e.clientX,e.clientY);
      const p=touches.get(e.pointerId);
      if(!p||ignore())return;
      const r=Math.hypot(e.clientX-p.x,e.clientY-p.y);
      if(seconds()-p.at<.106||r<Math.max(16,Math.min(innerWidth,innerHeight)*.046))return;
      p.x=e.clientX;p.y=e.clientY;p.at=seconds();play(p.x/innerWidth,p.y/innerHeight);
    });
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(event,e=>{touches.delete(e.pointerId);heldKeys.delete(e.pointerId)},true);
  }
  addEventListener('blur',reset);
  document.addEventListener('visibilitychange',()=>{reset();sound.listen(!document.hidden)});
  addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||ignore())return;
    if(e.code==='KeyT'&&stage()==='play'){e.preventDefault();toggleKeys()}
    if(/^Digit[1-8]$/.test(e.code)){e.preventDefault();playKey(Number(e.code.slice(-1))-1)}
    if(e.code==='KeyL'){e.preventDefault();repeat()}
  },true);
  function answer(){
    if(answered||!preferences().sound||stage()==='loading')return;
    answered=true;
    if(stage()==='play'){notify('The valley answers');return}
    $('valleyName').classList.add('answering');
    $('valleyName').textContent='The valley answers';
    $('liveMusic').textContent='The valley answers your melody.';
    answerTimer=setTimeout(sync,2100);
  }
  function update(now){
    const dt=Math.min(.42,now-previousTime);previousTime=now;
    if(quiet()){if(!pausedAt)pausedAt=now;return}
    if(pausedAt){
      const delta=Math.max(0,now-pausedAt);pausedAt=0;
      if(phrase.loop)phrase.start+=delta;
      if(phrase.loop||phrase.reply)phrase.next+=delta;
    }
    energy=Math.max(0,energy-dt*.087);
    if(previousStage!==stage())stageChanged();
    const event=phrase.poll(now);
    if(event){
      strike(event.note,event.reply,now);
      if(event.reply)answer();
      if(invited&&!preview&&stage()==='play'&&phrase.loop&&preferences().sound){
        if(!inviteFrom)inviteFrom=now;
        if(now-inviteFrom>=1.5){invited=false;notify('Play a key to add your own note')}
      }
    }
    if(phrase.current!==previousIndex){previousIndex=phrase.current;drawPhrase($('score'),phrase)}
    if(!preview&&now-previousPaint>(gentle?.062:.023)){
      previousPaint=now;
      field.draw(now,stage(),intensity(),$('world').dataset.engine==='godot');
    }
  }
  // Keep short musical phrases in time even in embedded views that throttle
  // animation callbacks. No audio or animation is generated in a hidden tab.
  setInterval(()=>update(seconds()),25);
  function snapshot(s){
    s.chimes=events.splice(0);s.lampReset=resetNumber;
    s.resonance=intensity();
    s.gentle=gentle;s.repeating=phrase.loop;
    s.aspect=innerWidth/Math.max(1,innerHeight);
  }
  sync();
  return {name,modeLink,snapshot,resumeLink,stageChanged,finish,endSheet,listening,hasMusic:()=>phrase.notes.length>0};
}
