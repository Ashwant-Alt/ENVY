// A phrase lives entirely in the link fragment. Each note takes three characters:
// horizontal position, vertical position and the interval from the preceding note.
const symbols='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const rides=['ride','fly','drift','walk'];
export const capacity=24, quantum=.125;
const limit=(v,a,b)=>Math.min(b,Math.max(a,v));
const quantize=v=>limit(Math.round(v*63),0,63);

export function tone(note){
  const band=note.y<21?2:note.y<43?1:0;
  const step=(note.x>>3)+band*5;
  const halfSteps=[0,2,4,7,9][step%5]+12*Math.floor(step/5);
  return {band,step,frequency:146.83238*Math.pow(2,halfSteps/12),pan:(note.x/63-.5)*1.22};
}
export function encodeEcho(notes,ride='ride',stop=0){
  const mode=rides.indexOf(ride);
  if(!Array.isArray(notes)||!notes.length||mode<0||!Number.isInteger(stop)||stop<0||stop>7||notes.length>capacity)return '';
  if(notes.some((n,i)=>!n||![n.x,n.y,n.d].every(Number.isInteger)||
    n.x<0||n.x>63||n.y<0||n.y>63||n.d>12||(i===0?n.d!==0:n.d<1)))return '';
  return '#echo=1'+symbols[mode*8+stop]+notes.map(n=>symbols[n.x]+symbols[n.y]+symbols[n.d]).join('');
}
export function decodeEcho(hash){
  if(typeof hash!=='string'||!/^#echo=1[\w-]{4,73}$/.test(hash))return null;
  const data=hash.slice(7);
  const code=symbols.indexOf(data[0]);
  if(code<0||code>31||data.length%3!==1)return null;
  const notes=[];
  for(let i=1;i<data.length;i+=3){
    const x=symbols.indexOf(data[i]),y=symbols.indexOf(data[i+1]),d=symbols.indexOf(data[i+2]);
    if(d>12||(i===1?d!==0:d<1))return null;
    notes.push({x,y,d});
  }
  return {ride:rides[code>>3],stop:code%8,notes};
}
const first=['Willow','Amber','Moonlit','Silver','Quiet','Ember','Twilight','Misty','Firefly','Velvet','Wild','Golden','Autumn','Opal','Summer','Midnight'];
const second=['Tide','Wings','Drift','Chorus','Cascade','Mist','Rain','Light','Lullaby','River','Waltz','Bloom','Breeze','Sky','Lanterns','Grove'];
export function phraseName(notes){
  if(!notes.length)return 'Willowbank Valley';
  const id=notes.reduce((id,n)=>Math.imul(id^((n.x<<10)+(n.y<<4)+n.d),16777619),271);
  return first[(id>>>12)&15]+' '+second[(id>>>5)&15];
}
export function phraseTiming(notes){
  let tick=0;
  const events=notes.map(n=>(tick+=n.d)*quantum);
  return {events,period:Math.max(12,Math.ceil((tick+6)/4)*4)*quantum};
}

// The valley answers the end of a phrase with a quieter descending reflection.
// The reply never records itself or changes the shared composition.
export class Phrase {
  constructor(notes=[]){
    this.notes=notes.map(n=>({...n}));
    this.last=-Infinity;
    this.stop();
  }
  stop(){
    this.loop=false;
    this.reply=false;
    this.cursor=0;
    this.next=Infinity;
    this.current=-1;
  }
  clear(){this.stop();this.notes.length=0;this.last=-Infinity}
  restore(previous){
    if(!previous.length)return;
    this.stop();
    // Joining two phrases requires a gap at the seam, even after a new tap.
    const extra=this.notes.map((note,i)=>i?note:{...note,d:4});
    this.notes=[...previous,...extra].slice(-capacity);
    this.notes[0]={...this.notes[0],d:0};
  }
  tap(x,y,now){
    this.stop();
    const d=this.notes.length?limit(Math.round((now-this.last)/quantum),1,12):0;
    const note={x:quantize(x),y:quantize(y),d};
    if(this.notes.length>=capacity){this.notes.shift();this.notes[0].d=0}
    this.notes.push(note);
    this.last=now;
    this.reply=true;this.next=now+1.48;
    this.current=this.notes.length-1;
    return note;
  }
  repeat(now){
    this.stop();
    if(!this.notes.length)return;
    this.loop=true;
    this.timing=phraseTiming(this.notes);
    this.start=this.next=now;
  }
  // Catch up to the current beat after a stalled frame without playing a burst.
  poll(now){
    if(now<this.next)return null;
    if(this.loop){
      if(now>=this.start+this.timing.period){
        const cycles=Math.floor((now-this.start)/this.timing.period);
        this.start+=cycles*this.timing.period;
        this.cursor=0;
      }
      const beats=this.timing.events;
      while(this.cursor+1<beats.length&&this.start+beats[this.cursor+1]<=now)this.cursor++;
      this.current=this.cursor++;
      if(this.cursor===beats.length){
        this.start+=this.timing.period;this.cursor=0;
      }
      this.next=this.start+beats[this.cursor];
      return {note:this.notes[this.current],reply:false};
    }
    if(this.reply){
      const source=this.notes[this.notes.length-1-this.cursor++];
      const note={x:63-source.x,y:Math.max(4,source.y-10),d:0};
      this.next=now+limit(source.d,2,4)*quantum;
      if(this.cursor===Math.min(5,this.notes.length))this.stop();
      return {note,reply:true};
    }
    return null;
  }
}
