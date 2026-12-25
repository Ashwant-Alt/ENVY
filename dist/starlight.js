import {tone,phraseTiming,phraseName} from './echo.js';

const tau=2*Math.PI,unit=v=>Math.max(0,Math.min(1,v));
const rand=id=>{const n=Math.sin(78.233+id*32.771)*43543.24;return n-Math.floor(n)};

function spark(c,x,y,r,ice=false,k=1){
  const l=c.createRadialGradient(x,y,0,x,y,r);
  l.addColorStop(0,'#fffbd6');
  l.addColorStop(.14,ice?'#a6fffa':'#fff1ac');
  l.addColorStop(.35,ice?'#64f3e99f':'#ffbe539f');
  l.addColorStop(1,ice?'#35dcc200':'#ff9b2100');
  c.save();c.globalAlpha*=k;c.fillStyle=l;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}

// The menu's paper lights are drawn at several distances. In the Godot scene
// the lanterns are lit meshes, so only the moment of contact is drawn here.
function paperLight(c,x,y,r,angle,ice,opacity){
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=opacity;
  c.globalCompositeOperation='lighter';
  spark(c,0,0,r*4.6,ice,.57);
  c.globalCompositeOperation='source-over';
  c.scale(r,r);
  const light=c.createLinearGradient(0,-1.1,0,1.2);
  light.addColorStop(0,ice?'#53b1b1':'#c75c22');light.addColorStop(.36,ice?'#b4fff6':'#ffcb68');
  light.addColorStop(.71,ice?'#f3ffff':'#fffbd9');light.addColorStop(1,ice?'#5dd3bf':'#fc8d26');
  c.beginPath();c.moveTo(-.66,-1.07);c.bezierCurveTo(-1.04,-.61,-1.05,.54,-.6,1.08);
  c.quadraticCurveTo(0,1.28,.6,1.08);c.bezierCurveTo(1.05,.54,1.04,-.61,.66,-1.07);
  c.quadraticCurveTo(0,-1.23,-.66,-1.07);c.fillStyle=light;c.fill();
  c.lineWidth=.065;c.strokeStyle=ice?'#298f936b':'#a7552275';c.stroke();
  c.beginPath();for(const side of [-1,1]){
    c.moveTo(side*.32,-1.04);c.quadraticCurveTo(side*.54,0,side*.32,1.09);
    c.moveTo(side*.47,1.1);c.lineTo(0,1.59);
  }
  c.stroke();c.beginPath();c.moveTo(0,1.55);c.lineTo(-.04,2.04);c.strokeStyle=ice?'#9dfffb':'#ffc76e';c.lineWidth=.115;c.stroke();
  c.fillStyle=ice?'#467d81':'#9a5124';c.fillRect(-.59,1.05,1.18,.119);
  c.fillStyle='#fff4bd';c.fillRect(-.26,1.17,.52,.072);
  c.globalCompositeOperation='lighter';spark(c,0,.38,1.74,ice,.39);c.restore();
}

// Soften the moving aurora on a compact canvas before scaling it to the
// display. Integer columns avoid high-DPI seams between neighbouring ribbons.
function skyVeil(c,w,h,clock,energy,veil){
  if(energy<.01)return;
  c.save();
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#081531e5');shade.addColorStop(.49,'#10335ba6');shade.addColorStop(1,'#11214245');
  c.globalAlpha=energy;c.fillStyle=shade;c.fillRect(0,0,w,h);
  c.globalCompositeOperation='screen';
  const {width,height}=veil.canvas;
  veil.clearRect(0,0,width,height);
  for(let x=0;x<width;x++){
    const i=x/width*112,y=height*(.632+.139*Math.sin(i*.135+clock*.43)+.104*Math.cos(i*.056-clock*.24));
    const g=veil.createLinearGradient(x,0,x,y);
    g.addColorStop(0,'#6964cc21');g.addColorStop(.57,'#6dcfe664');g.addColorStop(.83,'#46efc7a8');g.addColorStop(1,'#67dfce00');
    veil.globalAlpha=.68+.17*Math.sin(i*1.16+clock*.74)+.1*Math.sin(i*2.56+clock*.32);veil.fillStyle=g;
    veil.fillRect(x,0,1,y);
  }
  c.drawImage(veil.canvas,0,0,w,h*.34);
  c.restore();
}
export function lightField(canvas){
  const c=canvas.getContext('2d',{alpha:true});
  const gentle=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const events=[];
  const ribbon=document.createElement('canvas');
  ribbon.width=208;ribbon.height=96;
  const veil=ribbon.getContext('2d');
  let w=0,h=0,painted=false,hover=null;
  function hit(note,reply,now,repeating=false){
    events.push({x:note.x/63,y:note.y/63,reply,birth:now,repeating});
    if(events.length>40)events.shift();
  }
  function move(x,y){hover=[x,y]}
  function clear(){events.length=0;hover=null}
  function draw(t,stage,energy,godot){
    if(!c)return;
    const home=stage==='intro'||stage==='loading';
    const low=stage==='play'&&!godot;
    while(events.length&&t-events[0].birth>(home||low?5.8:1.18))events.shift();
    if(!home&&!events.length&&(!low||energy<.012)&&!painted)return;
    if(w!==canvas.clientWidth||h!==canvas.clientHeight){
      w=canvas.clientWidth;h=canvas.clientHeight;
      const px=Math.min(devicePixelRatio||1,1.8,2000/Math.max(w,h));
      canvas.width=Math.max(1,Math.round(w*px));canvas.height=Math.max(1,Math.round(h*px));
      c.setTransform(px,0,0,px,0,0);
    }
    c.clearRect(0,0,w,h);
    painted=home||!!events.length||(low&&energy>=.012);
    const clock=gentle?0:t;
    if((home||low)&&veil)skyVeil(c,w,h,clock,energy*(home?.81:.61),veil);
    if(home){
      const portrait=w<680&&w<h||w/h<=.67;
      // The arc leads from the water towards the tree line, clear of the rider.
      const anchors=portrait?[[.066,.33,.87],[.174,.285,.57],[.295,.184,.39],[.866,.143,.43],[.935,.236,.59]]:
        w/h<1.32?[[.434,.762,.78],[.492,.63,.4],[.55,.542,.57],[.559,.399,.39],[.588,.252,.28],[.5,.168,.43],[.421,.098,.32]]:
        [[.422,.735,.78],[.484,.616,.43],[.549,.554,.57],[.607,.425,.39],[.648,.211,.28],[.908,.314,.49],[.952,.214,.32]];
      const scale=Math.min(24,Math.max(11,Math.min(w*.026,h*.026)));
      for(let i=0;i<anchors.length;i++){
        const [u,v,k]=anchors[i];
        const x=w*u+Math.sin(clock*.4+i*2.71)*7,y=h*v+Math.cos(clock*.62+i*1.73)*6;
        const active=hover&&Math.hypot(x-hover[0],y-hover[1])<45;
        paperLight(c,x,y,scale*k*(active?1.24:1),Math.sin(clock*.76+i)*.071,false,.95);
        c.globalCompositeOperation='lighter';
        for(let j=0;j<8;j++){
          const seed=j*7+i*63+2,f=(clock*.2+rand(seed))%1;
          spark(c,x+(rand(seed+3)-.5)*scale*3.4*f,y+scale*k+f*scale*3.7,1+rand(seed+2)*2.1,false,(1-f)*.81);
        }
        c.globalCompositeOperation='source-over';
      }
    }
    for(const [index,ev] of events.entries()){
      const age=t-ev.birth,x=w*ev.x,y=h*ev.y;
      const life=unit(1-age/1.17),ice=ev.reply;
      if(life>0){
        c.save();c.globalCompositeOperation='lighter';
        const r=gentle?24:6+64*(1-life**3);
        c.strokeStyle=ice?'#74ffec':'#ffe0a2';c.lineWidth=1.2;
        c.globalAlpha=life*life*.62;c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
        c.globalAlpha=life*.79;spark(c,x,y,27*life+6,ice,.82);
        const prev=events[index-1];
        if(prev&&ev.birth-prev.birth<.83&&!gentle){
          c.beginPath();c.moveTo(prev.x*w,prev.y*h);
          c.quadraticCurveTo((x+prev.x*w)/2,Math.min(y,prev.y*h)-25,x,y);
          c.globalAlpha=life*.46;c.lineWidth=.95;c.stroke();
        }
        if(!gentle)for(let j=0;j<21;j++){
          const a=rand(j*7+3)*tau;
          const d=(.39+rand(j+7)*1.04)*(1-life**2)*68;
          spark(c,x+Math.cos(a)*d,y+Math.sin(a)*d-27*age,1.7+rand(j+1)*3.6,ice,life);
        }
        c.restore();
      }
      const duration=ev.repeating?3.2:5.8;
      if((home||low)&&age<duration){
        const size=Math.min(21,Math.max(13,h*.023))*(ice?.66:1)*unit(age/.22)*(ev.repeating?.69:1);
        const wind=gentle?0:Math.sin(age*1.2+ev.x*6)*11+age*5;
        const rise=gentle?0:age*28+age*age*3.2;
        paperLight(c,x+wind,y-rise,size,.095*Math.sin(clock+ev.y*7),ice,unit((duration-age)*.73));
      }
    }
  }
  return {draw,hit,move,clear};
}

// Small playback strip. Its contour and timing are taken from the actual notes.
export function drawPhrase(canvas,phrase){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,n=phrase.notes;
  c.clearRect(0,0,w,h);
  if(!n.length)return;
  const {events,period}=phraseTiming(n);
  c.lineCap='round';
  const width=Math.max(3,Math.min(8,w/period*.08));
  for(const [i,note] of n.entries()){
    const x=8+events[i]/period*(w-12),r=h*(.08+tone(note).step*.019);
    c.strokeStyle=i===phrase.current?'#b2ffed':'#f5d48d';
    c.lineWidth=width;c.beginPath();c.moveTo(x,h/2-r);c.lineTo(x,h/2+r);c.stroke();
  }
}

// A small printable score. Folded ridges follow the recorded pitch contour.
export function drawCard(canvas,notes,location){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  c.save();c.scale(w/1200,h/630);
  const grad=c.createLinearGradient(0,0,0,630);
  grad.addColorStop(0,'#081621');grad.addColorStop(.51,'#1c555a');grad.addColorStop(.8,'#ca8e55');grad.addColorStop(1,'#143f46');
  c.fillStyle=grad;c.fillRect(0,0,1200,630);
  for(let i=1;i<145;i++){
    const x=rand(i)*1200,y=rand(i+12)*364;
    spark(c,x,y,rand(i+8)*2.5+1,i%2===0,.28+.6*rand(i+15));
  }
  for(let k=0;k<5;k++){
    c.beginPath();c.moveTo(0,630);
    for(let i=0;i<=200;i++){
      const x=i*6,t=i*.051+k;
      const y=343+k*39+43*Math.sin(t*1.37)+19*Math.sin(t*3)+10*Math.sin(t*7)+rand(i*3+k)*12;
      c.lineTo(x,y);
    }
    c.lineTo(1200,630);c.closePath();
    c.fillStyle=['#3e6667','#255256','#163e45','#0c3038','#081e26'][k];c.fill();
  }
  const score=notes.length?notes:[{x:0,y:45,d:0},{x:18,y:33,d:3},{x:29,y:46,d:3},{x:49,y:28,d:4},{x:56,y:17,d:3}];
  const {events}=phraseTiming(score);
  const points=score.map((n,i)=>[score.length===1?600:102+996*events[i]/events.at(-1),351-tone(n).step*9.6]);
  c.strokeStyle='#fdde9880';c.lineWidth=2;
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
  for(const [i,[x,y]] of points.entries()){
    spark(c,x,y,25,false,.9);
    if(i%Math.max(1,Math.ceil(score.length/7))===0)paperLight(c,x,y,11+.5*tone(score[i]).band,i%2?-.06:.07,false,1);
  }
  c.textAlign='center';c.fillStyle='#ffdfa1';c.font='500 28px Cinzel, Georgia';c.fillText('E N V Y',600,74);
  c.font='500 76px Cinzel, Georgia';c.fillStyle='#fff4dc';c.fillText(phraseName(notes),600,171,1060);
  c.font='500 27px Inter, sans-serif';c.fillText(location,600,560,1090);
  c.lineWidth=1.2;c.strokeStyle='#ffde9759';c.strokeRect(21,21,1158,588);c.restore();
}
