export class Atmosphere {
 constructor(){this.context=null;this.vol=.75;this.thunder=.35;this.rainVol=.35;this.music=0;this.mute=false;}
 boot(){
  if(this.context){this.context.resume().catch(()=>{});return;}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const c=this.context=new AC();c.resume().catch(()=>{});
  this.master=c.createGain();this.master.gain.value=0;const limiter=c.createDynamicsCompressor();limiter.threshold.value=-18;limiter.ratio.value=3;this.master.connect(limiter).connect(c.destination);
  this.thGain=c.createGain();this.thGain.connect(this.master);
  const sr=c.sampleRate, n=sr*5;this.buffers={};
  for(const kind of ['white','pink','brown']){
   const b=c.createBuffer(1,n,sr),a=b.getChannelData(0);let p=0, q=0, v=0;
   for(let i=0;i<n;i++){const z=Math.random()*2-1;p=.972*p+.028*z;q=.994*q+.006*z;v=(v+.021*z)/1.021;a[i]=kind==='white'?z:kind==='pink'?.28*z+p*1.2+q*1.3:v*3.2;}
   // A short edge crossfade prevents a click at the loop boundary.
   for(let i=0;i<256;i++){let k=i/256;a[i]=a[n-257+i]*(1-k)+a[i]*k;}
   this.buffers[kind]=b;
  }
  this.rain=this.loop('white','lowpass',3000);this.wind=this.loop('brown','lowpass',530);
  this.river=this.loop('pink','bandpass',490,.54,true);this.roll=this.loop('pink','bandpass',180,.74);
  this.drips=this.loop('white','highpass',4900);
  this.musicGain=c.createGain();this.musicGain.gain.value=0;this.musicGain.connect(this.master);
  // The playable strings are audible on the title screen as well as in 3D.
  // Their short, filtered reflections are separate from the background music.
  this.strings=c.createGain();this.strings.connect(limiter);
  this.strings.gain.value=this.mute?0:.78;
  const chamber=c.createBiquadFilter();chamber.type='lowpass';chamber.frequency.value=2300;
  const delay=c.createDelay(.7),feedback=c.createGain();delay.delayTime.value=.368;feedback.gain.value=.21;
  this.strings.connect(delay).connect(chamber).connect(feedback);
  feedback.connect(delay);feedback.connect(limiter);
 }
 pluck({frequency,pan,band},reply=false){
  if(!this.strings||this.mute)return;
  const c=this.context,t=c.currentTime+.004;
  const placement=c.createStereoPanner?.();
  if(placement){placement.pan.value=pan;placement.connect(this.strings)}
  const root=reply?frequency*.5:frequency;
  const peak=(reply?.049:.117)*(root>780?.68:1);
  const voices=[[1,1,1.85],[2.002,.29,1.15],[3.006,.115,.47],[4.018,band===2?.08:.036,.23],[.5,band===0?.37:.13,1.12]];
  for(const [ratio,level,seconds] of voices){
   const osc=c.createOscillator(),amp=c.createGain();
   const hz=root*ratio,end=t+seconds*(reply?1.34:1);
   osc.frequency.setValueAtTime(hz*1.003,t);
   osc.frequency.exponentialRampToValueAtTime(hz,t+.04);
   amp.gain.setValueAtTime(.00001,t);
   amp.gain.exponentialRampToValueAtTime(peak*level,t+(reply?.035:.009));
   amp.gain.exponentialRampToValueAtTime(.00001,end);
   osc.connect(amp).connect(placement||this.strings);osc.start(t);osc.stop(end+.01);
  }
 }
 listen(on){if(this.strings)this.set(this.strings.gain,on&&!this.mute?.78:0,.025)}
 loop(kind, type,frequency,Q=.58,pan=false){const c=this.context;const source=c.createBufferSource();source.buffer=this.buffers[kind];source.loop=true;const filter=c.createBiquadFilter();filter.type=type;filter.frequency.value=frequency;filter.Q.value=Q;const g=c.createGain();g.gain.value=0;source.connect(filter).connect(g);let p=null;if(pan&&c.createStereoPanner){p=c.createStereoPanner();g.connect(p).connect(this.master);}else g.connect(this.master);source.start(0,Math.random()*3);return {filter,g,p};}
 set(g,v,d=.40){if(this.context)g.setTargetAtTime(v,this.context.currentTime,d);}
 update({rain,wind,shelter,river,pan,speed,bike,wet,running}){
  if(!this.context)return;this.set(this.master.gain,this.mute||!running?0:this.vol);this.set(this.thGain.gain,this.thunder);
  this.set(this.rain.g.gain,rain*this.rainVol*(shelter?.061:.105));this.set(this.rain.filter.frequency,shelter?380:1490);
  this.set(this.drips.g.gain,rain*this.rainVol*(shelter?.003:.01));this.set(this.wind.g.gain,wind*(shelter?.056:.10));
  this.set(this.river.g.gain,river*(shelter?.12:.088));if(this.river.p)this.set(this.river.p.pan,pan);
  this.set(this.roll.g.gain,bike?Math.min(1,speed/7)*(.018+wet*.044):0,.15);
  this.set(this.musicGain.gain,this.music*.12);
 }
 pulse(kind,strength=1){if(!this.context||this.mute)return;const c=this.context,t=c.currentTime;
  const thunder=kind==='thunder',bird=kind==='bird';const len=kind==='oar'?.69:thunder?5.8:bird?.48:kind==='puddle'?.35:kind==='hoof'?.20:.13;
  const g=c.createGain();g.gain.value=.0001;
  let f=c.createBiquadFilter();f.type=thunder?'lowpass':'bandpass';f.frequency.value=kind==='oar'?817:thunder?112:kind==='puddle'?2350:kind==='hoof'?295:490;f.Q.value=thunder?.63:.75;
  if(kind==='oar')f.frequency.exponentialRampToValueAtTime(336,t+.58);
  if(bird){f=null;const o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(1550+Math.random()*500,t);o.frequency.linearRampToValueAtTime(2530,t+.090);o.frequency.exponentialRampToValueAtTime(1280,t+.23);o.connect(g);o.start(t);o.stop(t+len);}
  else{const b=c.createBufferSource();b.buffer=this.buffers[thunder?'brown':kind==='hoof'?'pink':'white'];b.loop=thunder;b.connect(f).connect(g);b.start(t,Math.random()*3);b.stop(t+len);}
  g.connect(thunder?this.thGain:this.master);const peak=(thunder?.54:bird?.025:kind==='puddle'?.089:kind==='hoof'?.128:.08)*strength;
  g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+(thunder?.40:kind==='oar'?.118:.014));if(thunder){g.gain.exponentialRampToValueAtTime(peak*.34,t+1.3);g.gain.exponentialRampToValueAtTime(peak*.58,t+2.06);}
  g.gain.exponentialRampToValueAtTime(.0001,t+len-.012);
 }
 note(step){if(!this.context||this.music<.01||this.mute)return;const c=this.context,t=c.currentTime;const tones=[0,7,12,14,4,9,11,16];const root=step%8<4?146.832:130.813;
  for(const [offset,delay,volume] of [[0,0,.20],[12,.011,.042],[-12,0,.070]]){const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=root*Math.pow(2,(tones[step%8]+offset)/12);o.connect(g).connect(this.musicGain);g.gain.value=.0001;g.gain.exponentialRampToValueAtTime(volume,t+.078+delay);g.gain.exponentialRampToValueAtTime(.0001,t+3.16);o.start(t+delay);o.stop(t+3.2);}
 }
}
