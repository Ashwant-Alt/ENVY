import {ground,river,road,landings} from './world.js';
import {surface} from './raster.js';
// Reuse the same world coordinates, projection and motion as the 3D game.
export function softwareRenderer(canvas,w,animal,wyrm,ghost,prince,boat){
 const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});if(!g)throw new Error('No canvas renderer');
 const buckets=new Map(),water=[];
 function set(m,wtr=false){
  const a=m.arr;
  for(let i=0;i<a.length;i+=30){
   const x=(a[i]+a[i+10]+a[i+20])/3,y=(a[i+1]+a[i+11]+a[i+21])/3,z=(a[i+2]+a[i+12]+a[i+22])/3;
   const f={a:[a[i],a[i+1],a[i+2]],b:[a[i+10],a[i+11],a[i+12]],c:[a[i+20],a[i+21],a[i+22]],x,y,z,co:[a[i+6],a[i+7],a[i+8]],lit:Math.max(0,a[i+3]*-.52+a[i+4]*.47+a[i+5]*-.64),mat:a[i+9]};
   const [ax,ay,az]=f.a;
   const u=f.b[0]-ax,v=f.b[1]-ay,t=f.b[2]-az,j=f.c[0]-ax,k=f.c[1]-ay,l=f.c[2]-az;
   f.area=Math.hypot(v*l-t*k,t*j-u*l,u*k-v*j);
   if(wtr)water.push(f);else{
   if(f.mat===2&&(i/30)%4!==0)continue;
   const k=Math.floor(x/12)+','+Math.floor(z/12);
   if(!buckets.has(k))buckets.set(k,{x:Math.floor(x/12)*12+6,z:Math.floor(z/12)*12+6,a:[]});buckets.get(k).a.push(f);}
  }
 }
 set(w.structures);set(w.water,true);
 const tiles=[];
 for(let z=-143;z<104;z+=4)for(let x=-123;x<128;x+=4){
   const X=x+2,Z=z+2,d=Math.abs(X-river(Z)),r=Math.abs(X-road(Z)),Y=ground(X,Z);
   const mat=d<11?0:((r<3&&d>12&&z>-88)||(d>=12&&d<15)||Math.abs(Z+43)<2.1&&X>road(-43)-2&&X<river(-43)+36)?3:0;
   const l=.025*Math.sin(x*.43-z*.81)+.018*Math.cos(z*.36+x*.19);
   const co=(mat===3?[.56,.53,.40]:d<11?[.25,.33,.23]:d<15?[.45,.48,.31]:Y>6?[.28,.40,.33]:[.29,.46,.28]).map(v=>v+l);
   const a=[x,ground(x,z),z],b=[x,ground(x,z+4),z+4],c=[x+4,ground(x+4,z+4),z+4],d0=[x+4,ground(x+4,z),z];
   tiles.push({a,b,c,d:d0,x:X,y:Y,z:Z,co,lit:.57,mat});
 }
 const convertDynamic=m=>{const a=m.arr,arr=[];for(let i=0;i<a.length;i+=30)arr.push({a:[a[i],a[i+1],a[i+2]],b:[a[i+10],a[i+11],a[i+12]],c:[a[i+20],a[i+21],a[i+22]],co:[a[i+6],a[i+7],a[i+8]],lit:Math.abs(a[i+4])*.55,mat:a[i+9]});return arr;};
 const hull=convertDynamic(boat.hull),oar=convertDynamic(boat.oar);
 const horse=convertDynamic(animal.body),legs=animal.legs.map(l=>({...l,tris:convertDynamic(l.mesh)}));
 const dragonBody=convertDynamic(wyrm.body), dragonRider=convertDynamic(wyrm.rider), dragonWings=wyrm.legs.map(l=>({...l,tris:convertDynamic(l.mesh)})), spirit=convertDynamic(ghost),royal=convertDynamic(prince.body),royalLegs=prince.legs.map(l=>({...l,tris:convertDynamic(l.mesh)}));
 let frame;
 const lerp=(a,b,t)=>a+(b-a)*t;
 const cstr=(co)=>'rgb('+co.map(v=>Math.round(Math.max(0,Math.min(1,v))*255)).join(',')+')';
 const hash=x=>{const k=Math.sin(x*101.7+45.3)*41537.125;return k-Math.floor(k);};
 function draw({x,y,z,a,p,W,H,time,storm,rain,wet,flash,shelter,ride,hx,hy,hz,heading,speed,gaitPhase,gaitPower,dragon,near,quality,walk,roostX,roostY,roostZ,night=0,dusk=0,zoom=.96,inBoat=false,mooring=0,visible=true,paddle=0,spirit:ghostInfo}){
  const sr=Math.sin(a),cr=Math.cos(a),sp=Math.sin(p),cp=Math.cos(p), focal=H*.5/Math.tan(zoom/2);
  const horiz=H*.5+Math.tan(p)*focal;
  const sky=g.createLinearGradient(0,0,0,Math.max(H*.28,Math.min(H*.85,horiz)));
  sky.addColorStop(0,cstr([lerp(.20,.15,storm)+flash*.20,lerp(.58,.25,storm)+flash*.20,lerp(.71,.34,storm)+flash*.19]));
  sky.addColorStop(1,cstr([lerp(.72,.38,storm)+flash*.16,lerp(.80,.48,storm)+flash*.16,lerp(.70,.54,storm)+flash*.16]));
  g.fillStyle=sky;g.fillRect(0,0,W,H);
  g.save();
  for(let i=0;i<23;i++){
   const ox=((hash(i)*W*1.8+time*(1.6+hash(i+2)*2)-a*130)%(1.8*W)+1.8*W)%(1.8*W)-.39*W;
   const oy=hash(i+51)*Math.max(20,horiz*.61)+Math.min(0,horiz*.20),r=H*(.075+hash(i+22)*.16);
   g.save();g.translate(ox,oy);g.scale(2.10+hash(i)*1.2,.35+hash(i+3)*.34);
   const cloud=g.createRadialGradient(0,0,r*.12,0,0,r);
   cloud.addColorStop(0,cstr([lerp(.83,.24,storm),lerp(.86,.35,storm),lerp(.80,.43,storm)]));cloud.addColorStop(1,'rgba(128,153,150,0)');g.globalAlpha=.42+storm*.26;g.fillStyle=cloud;g.fillRect(-r,-r,r*2,r*2);g.restore();
  }g.restore();
  if(dusk+night>.01){
    g.fillStyle='rgba(218,115,97,'+(.49*dusk)+')';g.fillRect(0,0,W,H);
    g.fillStyle='rgba(8,23,46,'+(.92*night)+')';g.fillRect(0,0,W,H);
    if(night>.48&&storm<.39){
      g.fillStyle='rgba(245,248,241,.72)';
      for(let i=0;i<140;i++)g.fillRect(((hash(i)*W-a*focal)%W+W)%W,hash(851+i)*horiz,1,1);
    }
  }
  const cam=v=>{let X=v[0]-x,Y=v[1]-y,Z=v[2]-z,l=X*sr-Z*cr;return [X*cr+Z*sr,Y*cp-l*sp,l*cp+Y*sp];};
  const frameImage=g.getImageData(0,0,W,H);
  if(!frame||frame.width!==W||frame.height!==H)frame=surface(W,H);
  frame.begin(frameImage);
  let halo=null;
  function doFace(f,dist){
   let pts=[cam(f.a),cam(f.b),cam(f.c)];
   if(f.d)pts.push(cam(f.d));
   if(pts.some(q=>q[2]<.24)){
     const clipped=[];
     for(let i=0;i<pts.length;i++){
       const A=pts[i],B=pts[(i+1)%pts.length];
       if(A[2]>=.24)clipped.push(A);
       if((A[2]>=.24)!==(B[2]>=.24)){
         const t=(.24-A[2])/(B[2]-A[2]);
         clipped.push([lerp(A[0],B[0],t),lerp(A[1],B[1],t),.24]);
       }
     }
     pts=clipped;
   }
   if(pts.length<3)return;
   let bits=15;
   for(const v of pts){
     v[2]=1/v[2];v[0]=W*.5+v[0]*focal*v[2];v[1]=H*.5-v[1]*focal*v[2];
     bits&=(v[0]<0?1:v[0]>W?2:0)|(v[1]<0?4:v[1]>H?8:0);
   }
   if(bits)return;
   let fog=Math.min(.91,(1-Math.exp(-Math.max(1,dist)*(.004+storm*.0045)))*.92);
   let col=f.co.map((v,i)=>lerp(v*(.71+f.lit*.55-storm*.23)+flash*.07,[.59-storm*.16,.70-storm*.18,.62-storm*.07][i],fog));
   if(f.mat===10)col=[.55,.75,.75].map((v,i)=>lerp(v+.06*Math.sin(time*7+f.x*14+f.y*.78),col[i],fog*.82));
   if(f.mat===11)col=[.89,.57,.32].map((v,i)=>lerp(v,col[i],fog*.44));
   if((f.mat===7||f.mat===8)&&f.x!==undefined){const grain=.93+.105*Math.sin(f.x*5.+f.z*3.+f.y*14.);col=col.map(v=>v*grain);}
   if(f.mat===5)col=f.co.map((v,i)=>lerp(v*(.88+f.lit*.47)+[.10,.21,.16][i],col[i],fog*.67));
   if(f.mat===4)col=[.99,.55,.22].map((v,i)=>lerp(v,col[i],fog*.67));
   if(f.mat===1){const wave=Math.sin(f.z*1.8+time*2)*.017+Math.cos(time*.87-f.x*.31)*.019;col=[.18,.39,.38].map((v,i)=>lerp(v*(1-storm*.25)+wave+(i===2?storm*.03:0),[.44,.53,.55][i],fog));}
   if(f.mat===3&&wet>.07){const shine=(.5+.5*Math.sin(f.x*1.44+f.z*.63))*wet*.30;col=col.map((v,i)=>lerp(v,[.19,.29,.30][i],shine));}
   if(![4,5,11].includes(f.mat)&&(night+dusk>.01))col=col.map((v,i)=>v*lerp(1,[.24,.38,.58][i],night)*lerp(1,[1.06,.77,.69][i],dusk));
   frame.polygon(pts,col);
  }
  const valid=(X,Z,extra=9)=>{const F=(X-x)*sr-(Z-z)*cr,L=(X-x)*cr+(Z-z)*sr;return F>-extra&&F<176&&Math.abs(L)<Math.max(.31,W/H*Math.tan(zoom/2))*F+extra;};
  for(const f of tiles)if(valid(f.x,f.z,6))doFace(f,Math.hypot(f.x-x,f.z-z));
  for(const f of water)if(valid(f.x,f.z,13))doFace(f,Math.hypot(f.x-x,f.z-z));
  for(const B of buckets.values())if(valid(B.x,B.z,18)){
   const dd=Math.hypot(B.x-x,B.z-z);
   const cutoff=Math.max(0,dd-6)**2/(focal*focal)*(quality==='smooth'?3.8:1.5);
   for(const f of B.a){if(f.area<cutoff)continue;if(f.mat===2&&dd>(quality==='smooth'?23:48))continue;if(quality==='smooth'&&f.y<1.3&&dd>52)continue;if(dd>81&&f.y<1.5)continue;if(valid(f.x,f.z,f.y>8?18:7))doFace(f,dd);}
  }
  if(ride){
   const cs=Math.cos(heading),sn=Math.sin(heading),mv=gaitPower;
   const tr=(v,X,Y,Z,swing=0)=>{const c=Math.cos(swing),s=Math.sin(swing),Y0=v[1]*c-v[2]*s,Z0=v[1]*s+v[2]*c;return [hx+(v[0]+X)*cs-(Z0+Z)*sn,hy+Y0+Y,hz+(v[0]+X)*sn+(Z0+Z)*cs];};
   const bob=(1-Math.cos(gaitPhase*2))*.031*mv;
   function drawDin(f,X=0,Y=0,Z=0,s=0){doFace({...f,a:tr(f.a,X,Y+bob,Z,s),b:tr(f.b,X,Y+bob,Z,s),c:tr(f.c,X,Y+bob,Z,s)},5);}
   for(const f of horse)drawDin(f);
   for(let i=0;i<legs.length;i++){const l=legs[i],s=Math.sin(gaitPhase+i*2.1)*mv*.43;for(const f of l.tris)drawDin(f,l.x,.91,l.z,s);}
  }
  function creature(tris,X,Y,Z,H,roll=0,D=8){
   const cg=Math.cos(H),sg=Math.sin(H),cr=Math.cos(roll),sr=Math.sin(roll);
   const tx=v=>{const vx=v[0]*cr-v[1]*sr;return [X+vx*cg-v[2]*sg,Y+v[0]*sr+v[1]*cr,Z+vx*sg+v[2]*cg];};
   for(const f of tris)doFace({...f,a:tx(f.a),b:tx(f.b),c:tx(f.c)},D);
  }
  if(dragon||near){
   const X=dragon?hx:roostX,Y=dragon?hy:roostY,Z=dragon?hz:roostZ,H=dragon?heading:.24,c=Math.cos(H),s=Math.sin(H),D=Math.hypot(X-x,Z-z);
   creature(dragonBody,X,Y,Z,H,0,D);if(dragon)creature(dragonRider,X,Y,Z,H,0,D);
   for(const v of dragonWings){const roll=(dragon?Math.sin(time*4.25)*(.41-.10*Math.min(1,speed/9.)):.53+Math.sin(time*1.6)*.035)*v.s;creature(v.tris,X+v.x*c-v.z*s,Y+v.y,Z+v.x*s+v.z*c,H,roll,D);}
  }
  for(const q of landings){
    const on=inBoat&&mooring===q.index,X=on?hx:q.end+1.22,Y=on?hy:-.46,Z=on?hz:q.z,A=on?heading:0;
    if(Math.abs(Z-z)>46)continue;
    creature(hull,X,Y,Z,A);
    for(const side of [-1,1]){
      const sweep=on?.72*Math.sin(paddle)*gaitPower:1.23;
      creature(oar,X+.75*side*Math.cos(A),Y+.61,Z+.75*side*Math.sin(A),A+(side<0?Math.PI:0)+sweep*side,-.31-(on?.19*Math.cos(paddle)*gaitPower:0));
    }
    if(on&&visible)creature(royal,hx,hy-.22,hz,A);
  }
  if(walk){
    const H=heading,c=Math.cos(H),s=Math.sin(H),mv=gaitPower,gait=gaitPhase,B=(1-Math.cos(gait*2))*mv*.017;
    creature(royal,hx,hy+B,hz,H,0,4);
    for(let i=0;i<royalLegs.length;i++){const l=royalLegs[i];
      const sw=Math.sin(gait+i*Math.PI)*mv*.39,cs=Math.cos(sw),sn=Math.sin(sw);
      const lift=v=>[v[0],v[1]*cs-v[2]*sn,v[1]*sn+v[2]*cs];
      const tris=l.tris.map(f=>({...f,a:lift(f.a),b:lift(f.b),c:lift(f.c)}));
      creature(tris,hx+l.x*c-l.z*s,hy+l.y+B+Math.max(0,Math.cos(gait+i*Math.PI))*.073*mv,hz+l.x*s+l.z*c,H,0,4);
    }
  }
  if(ghostInfo){
   const {x:X,y:Y,z:Z}=ghostInfo;
   const u=cam([X,Y,Z]);if(u[2]>.52){
     const px=W*.5+u[0]*focal/u[2],py=H*.5-u[1]*focal/u[2],R=Math.min(60,.49*focal/u[2]);
     halo=()=>{const glow=g.createRadialGradient(px,py,0,px,py,R);glow.addColorStop(0,'rgba(132,246,201,.17)');glow.addColorStop(1,'rgba(132,246,201,0)');g.fillStyle=glow;g.fillRect(px-R,py-R,R*2,R*2)};
   }
   creature(spirit,X,Y,Z,a+3.14+Math.sin(time*.7)*.28,Math.sin(time*1.7)*.09,Math.hypot(X-x,Z-z));
  }
  g.putImageData(frameImage,0,0);
  halo?.();
  if(rain>.015){g.strokeStyle='rgba(200,217,221,'+(rain*(shelter?.053:.23))+')';g.lineWidth=1.05;g.beginPath();
   for(let i=0;i<Math.min(520,W*H/1600);i++){const x=((hash(i*1.32)*W+time*(45+hash(i)*67))%W),y=(hash(i*1.51)*H+time*(240+hash(i)*380))%H,l=7+hash(i+8)*17;g.moveTo(x,y);g.lineTo(x+3+storm*2,y+l);}g.stroke();}

 }
 return draw;
}
