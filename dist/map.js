import {ground,river,road,landings} from './world.js';
import {locations,homes} from './locations.js';
import {lanternTrail} from './trail.js';

export const u=x=>(x+98)/196, v=z=>(z+115)/196;
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function valleyMap(mini,atlas,bearing){
  const W=atlas.width,tile=document.createElement('canvas');tile.width=tile.height=W;
  const g=tile.getContext('2d'),a=atlas.getContext('2d'),b=mini.getContext('2d'),h=bearing.getContext('2d');
  const field=g.createImageData(W,W),d=field.data;
  let seed=372;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let j=0;j<W;j+=2) for(let i=0;i<W;i+=2){
    const x=i*196/W-98,z=j*196/W-115,e=ground(x,z),L=ground(x-.8,z-1)-e;
    const k=5*random()+16*L+e*.98-(Math.abs(e/1.25-Math.round(e/1.25))<.034?10:0);
    for(const o of [0,1,W,W+1]){
      const n=4*(j*W+i+o);
      d[n]=45+k;d[n+1]=75+k*.86;d[n+2]=61+k*.66;d[n+3]=255;
    }
  }
  g.putImageData(field,0,0);g.lineJoin='round';g.lineCap='round';
  function line(pts,width,col){
    g.beginPath();
    pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](u(x)*W,v(z)*W));g.lineWidth=width;g.strokeStyle=col;g.stroke();
  }
  const path=f=>Array.from({length:200},(_,i)=>[f(i-117),i-117]);
  for(let i=0;i<2350;i++){
    const x=random()*196-98,z=random()*196-115;
    if(Math.abs(x-road(z))<5||Math.abs(river(z)-x)<14||Math.abs(x)<17&&Math.abs(z-9)<27)continue;
    if(Math.sin(x*.17+z*.037)*.5+Math.sin(z*.14+x*.21)*.3+random()*.5<.38)continue;
    const r=1.1+random()*3;
    line([[x-r*.42,z],[x,z-r],[x+r*.42,z]],2.1,'#1c372fc2');
  }
  for(const [width,color] of [[105,'#92a68e'],[101,'#527f7b'],[90,'#356364'],[70,'#285057']])line(path(river),width,color);
  for(const j of [-5,0,3])line(path(z=>river(z)+j+Math.sin(z*.28)),1,'#91c3c055');
  for(const [w,c] of [[11,'#25382f'],[6,'#d6c092']])line(path(road).filter(p=>p[1]>-87),w,c);
  line([[road(-43),-43],[61,-43]],8,'#d6c092');
  line([[river(-43)-14,-43],[river(-43)+14,-43]],14,'#f2dfad');
  line([[-2,20],[-16,16],[-32,6],[-40,-13],[-37,-32],[-24,-62],[road(-59),-59]],3,'#c1ae83');
  line(lanternTrail,4,'#d7bc7c');
  for(const q of landings){
    line([[q.start-1,q.z],[q.end,q.z]],9,'#dcc389');
    line([[q.end,q.z-1.35],[q.end,q.z+1.35]],6,'#e2cd99');
  }
  for(const [x,z,w,f] of homes){g.fillStyle='#b99769';g.fillRect(u(x-w/2)*W,v(z-f/2)*W,w*W/196,f*W/196)}
  g.font='500 30px Cinzel,Georgia';g.fillStyle='#f8ebc3';g.textAlign='center';g.fillText('N',W-51,49);
  line([[83,-94],[87,-102],[91,-94]],3,'#e2d4a9');
  for (const s of locations){g.beginPath();g.arc(u(s.x)*W,v(s.z)*W,9,0,2*Math.PI);g.fillStyle='#192e27';g.fill();g.strokeStyle='#e5d09d';g.lineWidth=4;g.stroke()}
  function player(ctx,x,y,yaw,scale){
    ctx.save();ctx.translate(x,y);ctx.rotate(yaw);ctx.scale(scale,scale);
    ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(12,12);ctx.lineTo(0,6);ctx.lineTo(-12,12);ctx.closePath();ctx.fillStyle='#ffdc83';ctx.strokeStyle='#162724';ctx.lineWidth=3;ctx.fill();ctx.stroke();ctx.restore();
  }
  function target(ctx,x,y){
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle='#fff4c5';ctx.strokeStyle='#62451c';ctx.lineWidth=2.5;ctx.fillRect(-7,-7,14,14);ctx.strokeRect(-7,-7,14,14);ctx.restore();
  }
  function full(s,active,goal){
    a.drawImage(tile,0,0);
    if(active)player(a,u(s.x)*W,v(s.z)*W,s.yaw,1.9);
    if(goal)target(a,u(goal.x)*W,v(goal.z)*W);
  }
  let last=-1;
  function update(s,goal,showMini=true){
    if(s.time>=last && s.time-last<.06)return;
    last=s.time;
    if(showMini){
      const cx=u(s.x)*W,cy=v(s.z)*W,R=mini.width/2;
      b.fillStyle='#142523';b.fillRect(0,0,R*2,R*2);
      b.drawImage(tile,R-cx,R-cy);player(b,R,R,s.yaw,1.5);
      b.fillStyle='#f5e9c0';b.font='600 24px Inter';b.textAlign='center';b.fillText('N',R,33);
      if(goal){const x=u(goal.x)*W-cx,y=v(goal.z)*W-cy,r=Math.min(1,(R-15)/Math.hypot(x,y));target(b,R+x*r,R+y*r)}
    }
    h.clearRect(0,0,700,110);
    const fade=h.createLinearGradient(0,0,700,0);
    fade.addColorStop(0,'#fff3d300');fade.addColorStop(.17,'#fff3d3bd');fade.addColorStop(.83,'#fff3d3bd');fade.addColorStop(1,'#fff3d300');
    h.strokeStyle=fade;h.lineWidth=2;h.beginPath();h.moveTo(0,66);h.lineTo(700,66);
    h.font='500 29px Cinzel,Georgia';h.textAlign='center';h.fillStyle=fade;
    for(let j=0;j<32;j++){
      const x=350+angle(j*Math.PI/16-s.yaw)*250;
      if(x<0||x>700)continue;
      h.moveTo(x,66);h.lineTo(x,j%4?56:48);
      if(j%8===0)h.fillText('NESW'[j/8],x,40);
    }
    h.stroke();h.fillStyle='#ffedbf';h.beginPath();h.moveTo(341,85);h.lineTo(350,72);h.lineTo(359,85);h.fill();
    if(goal)target(h,350+Math.max(-323,Math.min(323,angle(Math.atan2(goal.x-s.x,s.z-goal.z)-s.yaw)*250)),66);
  }
  return {full,update};
}
