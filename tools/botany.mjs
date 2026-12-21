// Deterministic grayscale alpha masks for three-dimensional branch and tuft geometry.
// Regenerate with node tools/botany.mjs using sharp, then reimport in Godot.
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
let seed=59845712;
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function R(a,b){return a+(b-a)*rng()}
const n=x=>x.toFixed(1);
const grey=x=>'rgb('+[x,x,x].map(v=>Math.round(Math.min(255,Math.max(0,v)))).join(',')+')';
let shape=[];
function line(x,y,X,Y,r,col){
  shape.push('<path stroke="'+grey(col)+'" stroke-width="'+n(r)+'" d="M'+[x,y].map(n).join(' ')+'L'+[X,Y].map(n).join(' ')+'"/>')
}
function leaf(x,y,X,Y,w,col){
  const l=Math.max(.1,Math.hypot(X-x,Y-y)),u=(Y-y)*w/l,v=(x-X)*w/l;
  const t=[x,y].map(n).join(' '),m=(x+X)/2,h=(y+Y)/2;
  shape.push('<path fill="'+grey(col)+'" d="M'+t+'Q'+[m+u,h+v,X,Y].map(n).join(' ')+'Q'+[m-u,h-v,x,y].map(n).join(' ')+'Z"/>')
}
function fir(x,y,X,Y,size,depth,shade){
  line(x,y,X,Y,Math.max(.8,size*.027),shade*.54);
  const a=Math.atan2(Y-y,X-x);
  const count=depth===0?11:depth===1?8:16;
  for(let j=0;j<count;j++){
    const t=.03+.94*(j+R(.07,.84))/count;
    const px=x+(X-x)*t,py=y+(Y-y)*t;
    for(const sign of [-1,1]){
      const b=a+sign*R(.55,1.37)+(depth?.1:.06);
      const len=size*(1-t*.65)*(depth===2?.3:depth===1?.56:.53)*R(.62,1.3);
      let q=px+Math.cos(b)*len,r=py+Math.sin(b)*len;
      q=Math.max(3,Math.min(507,q));r=Math.max(2,Math.min(380,r));
      if(depth>0)fir(px,py,q,r,len,depth-1,shade*R(.83,1.14));
      else leaf(px,py,q,r,R(1.3,4),shade*R(.66,1.35));
    }
  }
}
function twig(x,y,X,Y,l,depth,shade){
  line(x,y,X,Y,.9+depth*1.26,shade*.31);
  const an=Math.atan2(Y-y,X-x);
  if(depth){
    for(let i=0;i<4;i++){
      let f=R(.12,.95),a=an+R(-1.35,1.35);
      let tx=x+(X-x)*f,ty=y+(Y-y)*f,L=l*R(.55,.86);
      twig(tx,ty,tx+Math.cos(a)*L,ty+Math.sin(a)*L,L,depth-1,shade*R(.75,1.24));
    }
  }
  for(let j=0;j<(depth?5:19);j++){
    const f=rng(),a=an+R(-2.1,2.1),tx=x+(X-x)*f,ty=y+(Y-y)*f,L=R(9,24);
    if(tx<14||tx>496||ty<14||ty>496)continue;
    leaf(tx,ty,tx+Math.cos(a)*L,ty+Math.sin(a)*L,R(6,15),shade*R(.69,1.34))
  }
}
async function save(name,w,h){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+shape.join('')+'</svg>';
  await sharp(Buffer.from(svg),{density:120,unlimited:true}).resize(w,h).webp({quality:86,alphaQuality:92}).toFile('godot/textures/'+name+'.webp');
  shape=[];console.log(name);
}
fir(3,211,496,157,462,2,178);fir(4,213,384,260,350,2,141);fir(7,213,325,121,326,2,180);
await save('spruce',512,384);
for(let j=0;j<12;j++){
  const a=j*Math.PI/6,L=R(115,169);
  twig(250,258,250+Math.cos(a)*L,255+Math.sin(a)*L,L*.6,2,R(120,215));
}
await save('crown',512,512);
for(let i=0;i<190;i++){
  const x=R(34,348),y=R(243,267),h=R(69,235)*(1-Math.pow((x-192)/220,2)*.5);
  const bend=R(-58,48)+(x-192)*.11;
  const start=x+(192-x)*.27,L=R(.52,.85),w=R(1,5.5);
  shape.push('<path fill="'+grey(R(82,252))+'" d="M'+n(start-w)+' '+n(y)+' Q'+[x-w,y-h*L,x+bend,y-h].map(n).join(' ')+' Q'+[x+w,y-h*L,start+w,y].map(n).join(' ')+'Z"/>');
  if(i%9===0)leaf(x+bend*.78,y-h+20,x+bend,y-h,3.4,222);
}
await save('tuft',384,256);
line(190,758,194,42,9,62);
for(let i=0;i<67;i++){
 const y=25+i*9+rng()*12;
 for(const sign of [-1,1]){
   const w=(12+Math.pow(i/67,.77)*172)*R(.57,1.08)*(i>58?.71:1),rise=R(-27,50)+w*.2;
   const x=192+sign*w,sy=y+rise;
   line(192,y,x,sy,R(1.4,4.2),R(64,108));
   for(let j=0;j<25;j++){
      const f=rng(),tx=192+(x-192)*f,ty=y+rise*f;
      const ll=(16+w*.21)*(1-.51*f)*R(.35,1.13);
      const hy=R(-.9,1.6)*ll;
      const ex=tx+ll*sign*.65;
      leaf(tx,ty,ex,ty+hy,6+ll*.24,R(67,182));
      for(let k=0;k<5;k++){
       const d=k*.2;
       leaf(tx+(ex-tx)*d,ty+hy*d,tx+(ex-tx)*d+R(4,18)*sign,ty+hy*d+R(-13,13),R(3,8),R(74,201))
      }
   }
 }
}
await save('silverfir',384,768);

// Rows of paired leaflets on an arched fern. Fold toward the tip and leave
// tiny openings between the leaflets to let afternoon light through.
line(96,388,96,16,4.8,167);
for(let k=0;k<22;k++){
  const f=k/22,base=332-306*f;
  for(const sign of [-1,1]){
    const l=(10+78*Math.pow(Math.sin(Math.PI*(f*.85+.145)),.73))*R(.86,1.04);
    const x=96+sign*l,y=base-10-l*R(.38,.56);
    const c=R(130,209);
    leaf(96,base,x,y,R(8,12),c);
    line(96,base,x,y,1.62,218);
    for(let j=1;j<=9;j++){
      const t=j*.095,sx=96+(x-96)*t,sy=base+(y-base)*t;
      const b=R(5,12)*(1.-t*.68);
      leaf(sx,sy,sx+sign*b*.43,sy-b,4.1,c*.93);
      leaf(sx,sy,sx+sign*b,sy+b*.43,4.1,c*.75);
    }
  }
}
leaf(96,51,96,2,9.7,207);
await save('frond',192,384);
