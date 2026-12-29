import {homes, shops, caps, lanterns} from './locations.js';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,k)=>a+(b-a)*k;
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const river=z=>38+7*Math.sin((z+27)*.021)+3*Math.sin(z*.056);
export const road=z=>Math.min(river(z)-13.5, mix(Math.sin((z-18)*.042)*6,-24.1+Math.sin(z*.2)*1.1,ss(23,53,z))+Math.max(0, Math.min(1,(14-z)/75))*22);
export const ground=(x,z)=>{
 const h=.34*Math.sin(.195*x+.032*z)+.43*Math.cos(z*.13)+.19*Math.sin(.16*x+.25*z);
 const rd=Math.abs(x-river(z)),bank=ss(8,15,rd);
 const rise=8*ss(58,106,Math.abs(x+10)) +6*ss(70,118,-z);
 const town=ss(4,15,Math.abs(x-road(z)));
 const ridge=15.5*ss(29,55,z)*(1-ss(-23,6,x));
 const hill=4.5*Math.exp(-((x+43)**2+(z+15)**2)/570);
 const fold=1.3*Math.sin(z*.087+x*.032)*Math.cos(x*.139-z*.021)*ss(19,48,Math.abs(x));
 const h0=mix(-1.4,h*.4+h*.6*town+rise+ridge+hill+fold,bank);
 const bridge=(1-ss(14.3,18.5,Math.abs(x-river(-43))))*(1-ss(2.75,4.5,Math.abs(z+43)))*ss(10.1,13,rd);
 const land=mix(h0,.702,bridge);
 if(z> -91||x<65||x>82)return land;
 const edge=Math.hypot((x-73.75)/5.45,(z+97.45)/3.83);
 return mix(mix(5.81,7.12,ss(.67,1.04,edge)),land,ss(1.04,1.42,edge));
};
// The central arch is high enough to pass a skiff underneath.
export const deckHeight=x=>.75+2.32*(1-ss(1.6,12.7,Math.abs(x-river(-43))));
export const landings=[[-79,'The Boathouse'],[10,'Willowbank Quay'],[55,'South Landing']].map(([z,name],i)=>{
 const start=river(z)-14.3;
 return {z,name,start,end:start+6.18,x:start-1.04,y:ground(start,z)+.095,index:i};
});
export function pierAt(x,z,margin=0){
 return landings.find(q=>Math.abs(z-q.z)<1.05+margin&&x>q.start-.33-margin&&x<q.end-.17+margin);
}
export function pierHeight(q,x){return mix(q.y,.21,clamp((x-q.start)/(q.end-q.start),0,1))}
const seed=(n)=>()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296};
const rng=seed(18230), G=()=>rng(), ran=(a,b)=>mix(a,b,G());
const palette={grass:[.28,.43,.29],path:[.55,.52,.40],stone:[.30,.37,.35],dark:[.16,.24,.24],plaster:[.63,.57,.39],wood:[.30,.24,.17],roof:[.39,.28,.20],red:[.48,.26,.20],blue:[.26,.42,.46],leaf:[.32,.48,.24],pine:[.19,.36,.25]};
const cc=(c,k)=>c.map(v=>clamp(v*k,0,1));
const rgb=(c,k)=>{const out=c.slice();for(let i=0;i<3;i++)out[i]=clamp(out[i]+k,0,1);return out};
const norm=(a,b,c)=>{const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]); let x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
export function rounded(m,x,y,z,rx,ry,rz,c,n=12,k=8,mat=0){
 function v(a,b){const u=Math.sin(b),X=Math.sin(a)*u,Y=Math.cos(b),Z=Math.cos(a)*u;const nv=[X/rx,Y/ry,Z/rz],d=Math.hypot(...nv)||1;return [[x+X*rx,y+Y*ry,z+Z*rz],nv.map(f=>f/d)];}
 for(let j=0;j<k;j++)for(let i=0;i<n;i++){
  const A=i*2*Math.PI/n,B=(i+1)*2*Math.PI/n,P=j*Math.PI/k,Q=(j+1)*Math.PI/k;
  for(const [a,b] of [[A,P],[B,Q],[B,P],[A,P],[A,Q],[B,Q]]){const [p,N]=v(a,b);m.arr.push(...p,...N,...c,mat);}
 }
}
export class Mesh {
 constructor(){this.arr=[]}
 tri(a,b,c,col,m=0,n){n=n||norm(a,b,c);for(const v of [a,b,c])this.arr.push(...v,...n,...col,m);}
 quad(a,b,c,d,col,m=0,n){this.tri(a,b,c,col,m,n);this.tri(a,c,d,col,m,n);}
 cube(x,y,z,w,h,d,c,a=0,m=0){
  let v=[];for(const vY of [0,1])for(const [u,vZ] of [[-1,-1],[1,-1],[1,1],[-1,1]])v.push([x+u*w/2*Math.cos(a)+vZ*d/2*Math.sin(a),y+vY*h,z+vZ*d/2*Math.cos(a)-u*w/2*Math.sin(a)]);
  for(const [i,j,k,l] of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])this.quad(v[i],v[j],v[k],v[l],c,m);
 }
 cylinder(x,y,z,r,rt,h,c,count=8,sx=0,sz=0,m=0){
  const v=(i,s)=>{const a=(i/count)*Math.PI*2;return [x+Math.cos(a)*(s?rt:r)+(s?sx:0),y+(s?h:0),z+Math.sin(a)*(s?rt:r)+(s?sz:0)]};
  for(let i=0;i<count;i++){const a=v(i,0),b=v(i+1,0),d=v(i,1),e=v(i+1,1);this.quad(a,d,e,b,cc(c,.94+.12*(i%3)/2),m);this.tri([x+sx,y+h,z+sz],e,d,c,m)}
 }
 segment(a,b,r,c,sides=6,m=0){
  const axis=b.map((v,k)=>v-a[k]);const l=Math.hypot(...axis);if(l<.0001)return;const u=axis.map(v=>v/l);
  const n=norm([0,0,0],u,Math.abs(u[1])>.92?[1,0,0]:[0,1,0]);const v=norm([0,0,0],u,n);
  const vertex=(o,i)=>o.map((o,k)=>o+r*(Math.cos(i*2*Math.PI/sides)*n[k]+Math.sin(i*2*Math.PI/sides)*v[k]));
  for(let i=0;i<sides;i++)this.quad(vertex(a,i),vertex(a,i+1),vertex(b,i+1),vertex(b,i),c,m);
 }
 rock(x,y,z,w,h,d,c,top=.72,jitter=.4){
  const n=7;let rings=[];
  for(let r=0;r<3;r++){let layer=[];for(let i=0;i<n;i++){let a=i*2*Math.PI/n+(r===2?.15:0),w0=(r===0?.83:r===1?1:top)*ran(1-jitter,1+jitter);layer.push([x+Math.cos(a)*w*w0+(r===2?w*.17:0),y+h*(r===0?0:r===1?ran(.26,.51):ran(.79,1.10)),z+Math.sin(a)*d*w0]);}rings.push(layer)}
  for(let r=0;r<2;r++)for(let i=0;i<n;i++){let j=(i+1)%n;this.tri(rings[r][i],rings[r+1][i],rings[r][j],cc(c,ran(.86,1.12)));this.tri(rings[r][j],rings[r+1][i],rings[r+1][j],cc(c,ran(.83,1.18)));}
  for(let i=1;i<n-1;i++)this.tri(rings[2][0],rings[2][i+1],rings[2][i],cc(c,1.1))
 }
 patch(x,z,w,d,c,m=0,yOff=.023) {
  const y=(a,b)=>ground(a,b)+yOff;this.quad([x-w,y(x-w,z-d),z-d],[x-w,y(x-w,z+d),z+d],[x+w,y(x+w,z+d),z+d],[x+w,y(x+w,z-d),z-d],c,m,[0,1,0]);
 }
}
const trees=[];
const obstacles=homes.map(([x,z,w,d])=>({x,z,w:w/2+.05,d:d/2+.05}));
const solid=[[65.77,-95.35,.47],[79.77,-95.88,.47],[-8.6,19.6,1.17],[-43,-16,2.25],...caps.map(([x,z,r])=>[x,z,r*.55]),...lanterns.map(([x,z])=>[x,z,.17])];
// Index each trunk in every 4 m cell touched by its collision envelope.
// Camera sweeps and small movement substeps only test the current cell.
const trunkCells=new Map();
const cell=(x,z)=>Math.floor(x/4)+Math.floor(z/4)*128;
export function treeColliders(data){
 trunkCells.clear();
 for(const item of data){
  const [x,z,r]=item;
  for(let i=Math.floor((x-r-.36)/4);i<=Math.floor((x+r+.36)/4);i++)
   for(let j=Math.floor((z-r-.36)/4);j<=Math.floor((z+r+.36)/4);j++){
    const k=i+j*128;
    if(!trunkCells.has(k))trunkCells.set(k,[]);
    trunkCells.get(k).push(item);
   }
 }
}
function trunkAt(x,z,extra){
 const list=trunkCells.get(cell(x,z));
 if(list)for(const [a,b,r] of list)if((x-a)**2+(z-b)**2<(r+extra)**2)return true;
 return false;
}
export function occlusion(x,z){
 if(trunkAt(x,z,.20))return 5.1;
 for(const [a,b] of shops)if(Math.abs(x-a)<1.62&&Math.abs(z-b)<1.13)return 2.69;
 for(const o of obstacles)if(Math.abs(x-o.x)<o.w+.52&&Math.abs(z-o.z)<o.d+.62)return 5.5;
 if(Math.hypot(x+43,z+16)<2.7)return 10;
 for(const [a,b,s] of caps)if(Math.hypot(x-a,z-b)<s*.56)return s*1.42;
 return 0;
}
const decorations=(m,x,z,s,c)=>{for(let i=0;i<5;i++){let dx=ran(-.5,.5)*s,dz=ran(-.5,.5)*s;let X=x+dx,Z=z+dz,y=ground(X,Z);m.tri([X-.12*s,y,Z],[X+.13*s,y,Z+.025],[X+ran(-.46,.46)*s,y+ran(.27,.64)*s,Z+ran(-.2,.22)*s],cc(c,ran(.8,1.24)),2,[0,1,0]);}};
function tree(m,x,z,s,pine=false){
 const y=ground(x,z);const g=pine?palette.pine:palette.leaf;
 m.cylinder(x,y,z,.19*s,.091*s,s*3.2,palette.wood,7,.28*s,0);
 if(pine){for(let i=0;i<4;i++)m.cylinder(x+.18*s,y+(1.2+i*.67)*s,z,s*(1.5-i*.28),.02,s*(1.76-i*.11),cc(g,.75+i*.13),8,.12*s,0,6);}
 else {for(let i=0;i<4;i++) {const a=i*1.618,dx=Math.sin(a)*s*.9,dz=Math.cos(a)*s*.85;m.segment([x,y+s*1.76,z],[x+dx,y+s*2.87,z+dz],.067*s,palette.wood);m.rock(x+dx,y+s*(2.2+i*.22),z+dz,s*1.12,s*1.6,s*1.03,cc(g,.85+i*.13),.44,.14);}}
 trees.push({x,z,s});
}
function lamp(m,x,z){
 const y=ground(x,z);m.cylinder(x,y,z,.17,.09,2.75,palette.dark);m.cube(x,y+2.45,z,.38,.4,.38,[.97,.62,.20],0,4);m.cylinder(x,y+2.84,z,.31,.02,.24,palette.dark);m.patch(x,z,.62,.62,[.38,.41,.3],0,.034);
}
function house(m,x,z,w,d,h,opt={}) {
 const {wall=palette.plaster,roof=palette.roof,kind='dwelling'}=opt,y=ground(x,z)-.17;

 m.cube(x,y,z,w+.25,.42,d+.22,palette.stone);
 m.cube(x,y+.39,z,w,h,d,wall,0,7);
 m.cube(x,y+.42,z,w+.08,.24,d+.08,palette.wood);
 const a=w/2+.5,b=d/2+.6,ey=y+h+.50,top=ey+1.56*w/5;
 m.quad([x-a,ey,z-b],[x-a,ey,z+b],[x,top,z+b],[x,top,z-b],roof,8);
 m.quad([x,top,z-b],[x,top,z+b],[x+a,ey,z+b],[x+a,ey,z-b],cc(roof,.86),8);
 for (const dz of [-b+.12,b-.12])m.tri([x-a+.49,ey-.15,z+dz],[x,top,z+dz],[x+a-.49,ey-.15,z+dz],wall);
 for(let i=1;i<11;i++){const zz=z-b+2*b*i/11;m.segment([x-a,ey+.025,zz],[x,top+.025,zz],.032,cc(roof,.72));m.segment([x,top+.025,zz],[x+a,ey+.025,zz],.032,cc(roof,.85));}
 m.cube(x+w*.24,y+h+.64,z-d*.2,.55,1.58,.55,palette.stone);m.cube(x+w*.24,y+h+2.16,z-d*.2,.68,.16,.66,palette.dark);
 for(const side of [-1,1]){
   const Z=z+side*(d/2+.04);m.cube(x,y+.43,Z,.94,1.94,.12,palette.wood);
   for(const X of [x-w*.29,x+w*.30]){
    m.cube(X,y+1.46,Z,.96,.85,.15,palette.wood);m.cube(X,y+1.53,Z+side*.09,.75,.66,.04,[.94,.63,.28],0,4);
    m.cube(X,y+1.53,Z+side*.14,.04,.66,.03,palette.wood);m.cube(X,y+1.83,Z+side*.14,.75,.045,.03,palette.wood);
    m.cube(X,y+1.36,Z+side*.19,.96,.15,.36,roof);
   }
 }
 for(const s of [-1,1])for(const p of [-.22,.22]){const X=x+s*(w/2+.03),Z=z+d*p;m.cube(X,y+1.5,Z,.13,.88,.91,palette.wood);m.cube(X+s*.08,y+1.57,Z,.04,.69,.69,[.84,.64,.36],0,4);m.cube(X+s*.11,y+1.56,Z,.05,.68,.045,palette.wood);}
 if(kind==='store'){m.cube(x,y+2.36,z+d/2+.77,w*.77,.17,1.6,roof);for (const s of [-1,1])m.cube(x+s*w*.34,y+.40,z+d/2+1.36,.11,2.1,.12,palette.wood);}
}
const under=(x,z)=>Math.abs(z+43)<2.5 && x>river(-43)-14.4 && x<river(-43)-7.6;
export function blocked(x,z){
 if(!Number.isFinite(x+z)||Math.abs(x)>88||z>76||z<-105)return true;
 const cross=Math.abs(z+43)<2.11;
 if(Math.abs(x-river(z))<11.65&&!cross&&!pierAt(x,z))return true;
 if(!cross&&Math.abs(x-river(-43))<14.6&&Math.abs(z+43)<3.21)return true;
 if(shops.some(([a,b])=>Math.abs(x-a)<1.46&&Math.abs(z-b)<.8))return true;
 if(solid.some(([a,b,s])=>(x-a)**2+(z-b)**2<(s+.23)**2))return true;
 if(trunkAt(x,z,.22))return true;
 if((z< -98&&Math.abs(x-74)<6.5)||(z< -93&&Math.hypot((x-73.75)/5.45,(z+97.45)/3.83)<1.02))return true;
 return obstacles.some(o=>Math.abs(x-o.x)<o.w+.36 && Math.abs(z-o.z)<o.d+.36)
}
export function sheltered(x,z){return (Math.abs(z+79)<3&&Math.abs(x-18)<3.4)||under(x,z);}
export function makeWorld(){
 trees.length=0;
 const land=new Mesh(),water=new Mesh(),structures=new Mesh();
 const yMill=ground(-43,-16);
 structures.cylinder(-43,yMill-.4,-16,2.4,1.4,8.4,[.75,.67,.49],14,0,0,7);
 structures.cylinder(-43,yMill+8,-16,1.83,.12,2.25,[.32,.19,.13],14,0,0,8);
 for(const s of [-1,1]){structures.segment([-43+s*5.2,yMill+6.48-2.4,-13.7],[-43-s*5.2,yMill+6.48+2.4,-13.7],.13,palette.wood);structures.segment([-43+s*2.4,yMill+6.48+5.2,-13.7],[-43-s*2.4,yMill+6.48-5.2,-13.7],.1,palette.wood);}

 for(let z=-144;z<105;z+=2.4)for(let x=-123;x<128;x+=2.4){
  const s=2.4;const v=(x,z)=>[x,ground(x,z),z];
  const d=Math.abs(x-river(z)),R=Math.abs(x-road(z));const H=ground(x,z); 
  let co=palette.grass,mt=0;
  if(d<10)co=[.25,.31,.22];else if(d<13)co=[.45,.47,.32];
  else if((R<2.5&&d>13&&z>-88)||(Math.abs(z+43)<1.65&&x>road(-43)-2&&x<river(-43)+36)){co=palette.path;mt=3;}
  else if(d>=13&&d<15){co=[.48,.52,.35];mt=3;}
  else if(H>7.5)co=[.28,.38,.32];
  if(mt===0&&d>12)mt=9;
  const noise=ran(-.035,.038)+.024*Math.sin(z*.37+x*.36);
  let a=v(x,z),b=v(x,z+s),c=v(x+s,z+s),e=v(x+s,z);land.tri(a,b,c,rgb(co,noise),mt);land.tri(a,c,e,rgb(co,noise+ran(-.018,.013)),mt);
 }
 for(let z=-141;z<107;z+=2){
  const v=(o,z)=>[river(z)+o,-.42,z];
  water.quad(v(-10.8,z),v(-10.8,z+2),v(10.8,z+2),v(10.8,z),[.16,.37,.36],1,[0,1,0]);
 }
 // Willows, pines, reeds and meadow flowers form irregular bands rather than a grid.
 for(let i=0;i<2650;i++){
  const x=ran(-90,104),z=ran(-121,80),d=Math.abs(x-river(z));
  if(d<10.4||Math.abs(x-road(z))<3.05||Math.abs(z+43)<3.1&&x>road(z))continue;
  const town=x>-15&&x<23&&z>-17&&z<30;
  if(!town&&G()<.105&&d>15)tree(structures,x,z,ran(.65,1.85),G()<.72);
  else if(G()<.63){const s=ran(.42,1.05);decorations(structures,x,z,s,G()<.23?[.47,.55,.26]:palette.leaf);
   if(G()<.065){const h=ground(x,z)+.24;structures.cube(x,h,z,.10,.06,.103,G()<.45?[.74,.55,.76]:[.85,.72,.30],0,2);}
  }else if(G()<.22)structures.rock(x,ground(x,z)-.13,z,ran(.26,.95),ran(.38,1.1),ran(.25,.82),palette.stone,.52,.23);
 }
 for (const [x,z,s] of [[-4,-7,1.05],[15,27,1.25],[19,-2,1.45],[16,-23,1.35],[-11,37,1.3],[28,-18,1.5],[23,-67,1.34],[57,-58,1.5],[-24,16,1.4],[18,10,1.2]])tree(structures,x,z,s,false);
 for(const [x,z,w,d,h,t] of [[-9,12,6.3,5,3.5,'red'],[10,13,6,5,3.5,'blue'],[-9,1,6.5,5.6,3.9,'roof'],[12,1,5.7,5,3.7,'red'],[-7,-13,5.3,4.3,3.4,'blue'],[-2.2,-17,5.6,5.1,3.5,'roof'],[-13,26,6,4.1,3.4,'roof'],[10,34,5.8,5,3.4,'red'],[58,-49,5,5,3.6,'blue'],[61,-37,5,4,3,'roof']]){
  house(structures,x,z,w,d,h,{wall:ran(0,1)>.8?[.50,.61,.56]:rgb(palette.plaster,ran(-.09,.075)),roof:palette[t],kind:t==='red'?'store':'dwelling'});
 }
 // Morning market square: two embroidered awnings, fruit trays, baskets and a fountain.
 for(const [x,z,c] of [[-5.6,18,[.54,.34,.22]],[3.9,19,[.30,.51,.53]],[4,23,[.46,.50,.32]]]){
  const Y=ground(x,z);
  for(const a of [-1,1])for(const b of [-1,1])structures.cube(x+a*1.12,Y,z+b*.68,.10,2.45,.10,palette.wood);
  for(let j=0;j<8;j++){let l=x-1.32+j*.33,k=l+.334,co=j%2?c:[.73,.66,.48];structures.quad([l,Y+2.59,z-.85],[l,Y+2.43,z+.85],[k,Y+2.43,z+.85],[k,Y+2.59,z-.85],co);structures.cube(l+.164,Y+2.26,z+.78,.33,.17,.10,co);}
  structures.cube(x,Y+.53,z,2.13,.24,.86,palette.wood);
  for(let j=0;j<5;j++){const q=x-.83+j*.414;structures.cube(q,Y+.76,z+.03,.34,.11,.47,[.51,.35,.19]);for(let k=0;k<5;k++)structures.rock(q+ran(-.13,.13),Y+.85,z+ran(-.18,.20),.065,.12,.064,j%2?[.72,.48,.18]:[.52,.34,.22],.63,.1);}
 }
 const fX=-8.6,fZ=19.6,fY=ground(fX,fZ);structures.cylinder(fX,fY,fZ,1.17,1.23,.34,palette.stone,12);structures.cylinder(fX,fY+.30,fZ,1.07,1.07,.05,[.22,.42,.44],14,0,0,1);
 structures.cylinder(fX,fY+.22,fZ,.23,.11,1.05,palette.stone,9);structures.cylinder(fX,fY+1.23,fZ,.46,.29,.17,palette.stone,9);
 // A low stone lookout and warm beacons mark the river dragon roost.
 const hX=-24,hZ=-62,hY=ground(hX,hZ); 
 structures.cylinder(hX,hY-.1,hZ,2.55,2.45,.21,palette.stone,13);structures.cylinder(hX,hY+.08,hZ,2.42,2.44,.10,[.49,.53,.38],13);
 for(let i=0;i<7;i++){const a=(i+1)*.39;structures.rock(hX+Math.cos(a)*2.32,hY,hZ+Math.sin(a)*2.32,.31,.73,.35,palette.stone,.65,.13);}
 lamp(structures,hX-2.21,hZ-.85);lamp(structures,hX+2.12,hZ-1.72);
 // The old stone bridge spans the river. Deck and arches are actual geometry.
 const Z=-43,X=river(Z);
 for(let j=0;j<50;j++){
   const a=X-14.8+j*.592,b=a+.592,A=deckHeight(a),B=deckHeight(b);
   structures.quad([a,A,Z-2.74],[a,A,Z+2.74],[b,B,Z+2.74],[b,B,Z-2.74],palette.stone,0,[0,1,0]);
   const arch=x=>{
     const n=clamp(Math.round((x-X)/8),-1,1),d=clamp((x-X-n*8)/3.62,-1,1);
     return -.93+(n===0?3.28:1.36)*Math.sqrt(1-d*d);
   };
   structures.quad([a,arch(a),Z-2.74],[b,arch(b),Z-2.74],[b,arch(b),Z+2.74],[a,arch(a),Z+2.74],cc(palette.stone,.68));
   for(const s of [-1,1]){
     const z=Z+s*2.59;
     structures.quad([a,A,z],[a,arch(a),z],[b,arch(b),z],[b,B,z],cc(palette.stone,.92+(j%3)*.05));
     structures.cube((a+b)/2,Math.min(A,B)-.07,z,.61,.81,.39,palette.stone);
     structures.cube((a+b)/2,Math.min(A,B)+.73,z,.62,.16,.51,cc(palette.stone,1.21));
   }
 }
 for(const q of landings)for(let j=0;j<24;j++){
   const x=q.start+j*.27,y=pierHeight(q,x);
   structures.cube(x,y-.148,q.z,.26,.148,2.85,cc(palette.wood,.78+.14*(j%3)));
   if(j%5===0)for(const a of [-1,1])structures.cylinder(x,-1.8,q.z+a*1.23,.119,.097,y+2.24,palette.wood);
 }
 for (const [x,z] of [[X-15,-43],[X+15,-43],[-5.2,21.92],[6.25,15.97],[-4,5],[3,-4],[12,-33],[23,-66],[14.3,-85.18]])lamp(structures,x,z+2.48);
 // Covered western landing: a dry place on the bridge to listen to the river.
 for(const x of [X-14.2,X-8.1])for(const z of [Z-2.50,Z+2.50])structures.cube(x,.74,z,.22,3.4,.24,palette.wood);
 structures.cube(X-11.15,4.1,Z,7.05,.19,5.63,palette.blue);
 structures.quad([X-14.7,4.29,Z-2.99],[X-7.61,4.29,Z-2.99],[X-7.61,5.36,Z],[X-14.7,5.36,Z],palette.blue);
 structures.quad([X-14.7,5.36,Z],[X-7.61,5.36,Z],[X-7.61,4.29,Z+2.99],[X-14.7,4.29,Z+2.99],cc(palette.blue,.76));
 // Open boathouse lookout that softens rain when you step beneath it.
 const x=18,z=-79,y=ground(x,z);for(const a of [-1,1])for(const b of [-1,1])structures.cube(x+a*3.05,y,z+b*2.55,.27,3.2,.27,palette.wood);
 structures.cube(x,y+3.13,z,6.85,.25,6.1,palette.blue);
 structures.quad([x-3.5,y+3.30,z-3.1],[x-3.5,y+3.30,z+3.1],[x,y+4.47,z+3.1],[x,y+4.47,z-3.1],palette.blue);
 structures.quad([x,y+4.47,z-3.1],[x,y+4.47,z+3.1],[x+3.5,y+3.30,z+3.1],[x+3.5,y+3.30,z-3.1],cc(palette.blue,.83));
 for(const [x,z] of [[15,-24],[18,-62],[49,-37],[15,-76],[4,11],[-4,15]]){const y=ground(x,z);structures.cube(x,y+.47,z,2.07,.12,.54,palette.wood);structures.cube(x,y+.58,z-.22,2.07,.37,.11,palette.wood);for(const s of [-1,1])structures.cube(x+s*.73,y,z,.11,.49,.32,palette.dark);}
 // Sporelight Bluffs: an original cluster of fantasy caps, rich plant life, and a moss-covered boardwalk.
 const blooms=caps.map((q,i)=>[...q,[.15,.42,.19,.67,.51,.08][i]]);
 for(const [x,z,size,t] of blooms){
  const y=ground(x,z), p=t<.26?[.61,.28,.53]:t<.55?[.48,.30,.62]:[.68,.45,.32];
  structures.cylinder(x,y,z,size*.19,size*.13,size*.89,[.53,.46,.36],12,size*.13,-.16);
  const sy=y+size*.76, sx=x+size*.12;
  for(let g=0;g<5;g++){
    const r1=size*(.98-.075*g-.017*g*g), r2=size*(.98-.075*(g+1)-.017*(g+1)*(g+1));
    structures.cylinder(sx,sy+size*g*.126,z,Math.max(.08,r1),Math.max(.025,r2),size*.131,cc(p,.98+g*.055),18,0,0,0);
  }
  structures.cylinder(sx,sy-.036,z,size*.85,size*.94,.08,[.59,.47,.47],16);
  for(let j=0;j<13;j++){
    const a=j*Math.PI*.382, rr=size*(.63+.19*Math.sin(j*.71)), dx=rr*Math.cos(a),dz=rr*Math.sin(a),q=sy+size*.25+.19*Math.cos(j*.6)*size;
    structures.rock(sx+dx,q,z+dz,size*ran(.057,.129),size*.054,size*ran(.043,.083),[.81,.73,.70],.52,.08);
  }
  for(let k=0;k<6;k++){
    const q=x+ran(-1.4,1.4)*size,b=z+ran(-1.4,1.4)*size;if(Math.abs(q-river(b))>13.4)decorations(structures,q,b,ran(.65,1.13),[.58,.58,.25]);
  }
 }
 for(let j=0;j<170;j++){
   const z=ran(-90,12),x=river(z)+(G()>.52?-1:1)*ran(12.8,20.5);
   if(blocked(x,z)||Math.abs(z+43)<4||Math.abs(road(z)-x)<3.6)continue;
   const Y=ground(x,z),h=ran(.19,.50),r=ran(.12,.25),c=G()<.42?[.59,.30,.42]:G()<.53?[.69,.53,.18]:[.47,.48,.70];
   structures.segment([x,Y,z],[x+.02,Y+h,z],.025,[.33,.49,.23],5,2);
   for(let k=0;k<4;k++){const a=k*1.571;structures.rock(x+r*Math.cos(a)*.38,Y+h-.035,z+r*Math.sin(a)*.38,r*.52,r*.33,r*.54,c,.62,.14);}
 }
 // Lantern towers are built as 3D timber balconies around the tallest caps.
 for(const [x,z,r] of caps.slice(0,4)){
    const y=ground(x,z),h=r*.61,capY=y+r*.75;
    // Timber doorhouse, a ring balcony, support beams and windows below each cap.
    structures.cylinder(x,y+.10,z,r*.30,r*.24,h,[.44,.33,.24],14,0,0,7);
    structures.cube(x,y+.06,z+r*.29,r*.154,r*.29,.07,[.21,.27,.25],0,7);
    structures.cube(x,y+h*.70,z+r*.25,r*.164,r*.14,.15,[.36,.68,.72],0,4);
    structures.cube(x,y+h*.70,z-r*.26,r*.164,r*.14,.15,[.36,.60,.73],0,4);
    const deckY=y+r*.38;
    structures.cylinder(x,deckY,z,r*.48,r*.51,.10,palette.wood,18,0,0,8);
    for(let j=0;j<11;j++){
      const a=(j/11)*Math.PI*2,b=(j+1)*Math.PI*2/11,A=x+Math.cos(a)*r*.495,B=z+Math.sin(a)*r*.495,C=x+Math.cos(b)*r*.495,D=z+Math.sin(b)*r*.495;
      structures.cube(A,deckY+.08,B,.09,.46,.09,palette.wood,0,8);
      structures.segment([A,deckY+.54,B],[C,deckY+.54,D],.039,[.43,.32,.24],5,8);
      if(j%2===0)structures.segment([A,deckY,B],[x+(A-x)*.45,y+h*.20,z+(B-z)*.45],.045,palette.wood);
      if(j%3===0){structures.segment([A,capY-.02,B],[A,capY-.55,B],.019,palette.wood,5);structures.cylinder(A,capY-.79,B,.119,.117,.25,[.98,.59,.29],8,0,0,4);}
    }
 }
 // A short plank quay and warm guide lanterns turn the far-bank landmark into a recognizable destination.
 for(let i=0;i<27;i++){
   const z=-54-i*.7,constX=58+.14*i+Math.sin(i*.23)*1.25;
   const g=ground(constX,z);
   structures.cube(constX,g+.09,z,2,.12,.64,i%4===0?[.53,.36,.22]:[.47,.35,.22],.08,8);
   if(i%7===0)lamp(structures,constX+1.4,z);
 }
 // Escarpments frame the valley in staggered planes, with boulders and light-catching ledges.
 for(let j=0;j<37;j++){
  const side=j%2?1:-1;const z=ran(-134,-41),x=side*ran(63,125)+(side===1?12:-9);
  const w=ran(6,16),d=ran(6,15),h=ran(10,34);
  structures.rock(x,ground(x,z)-1,z,w,h,d,cc(palette.stone,ran(.70,1.14)),ran(.39,.82),.22);
  if(G()<.73) structures.rock(x-w*.2,ground(x,z)+h*.69,z+d*.16,w*.66,h*.24,d*.66,cc(palette.pine,1.06),.47,.17);
 }
 for(let j=0;j<14;j++){const x=ran(-98,107),z=ran(-151,-122);structures.rock(x,ground(x,z)-2,z,ran(9,24),ran(16,52),ran(8,23),[.27,.39,.36],.65,.24);}
 return {land,water,structures,trees};
}
export function travelHeight(x,z){
 let X=river(-43);let zD=Math.abs(z+43);
 if(zD<2.54&&Math.abs(x-X)<14.8)return deckHeight(x);
 const q=pierAt(x,z,.27);if(q)return pierHeight(q,x);
 return ground(x,z)
}
export function traveler(){
 const m=new Mesh(), legs=[],hide=[.37,.22,.15],brown=[.46,.27,.16],deep=[.20,.14,.10],mane=[.12,.09,.075],saddle=[.24,.36,.31],coat=[.73,.53,.29];
 rounded(m,0,1.28,.06,.44,.40,1.04,brown,14,9);
 rounded(m,0,1.24,-.51,.37,.39,.49,hide,13,8);
 rounded(m,0,1.23,.63,.42,.40,.44,brown,13,8);
 m.segment([0,1.24,-.43],[0,1.98,-.94],.205,brown,9);
 rounded(m,0,1.96,-1.13,.213,.247,.345,hide,13,8);
 rounded(m,0,1.79,-1.40,.179,.142,.275,deep,13,8);
 m.segment([0,2.10,-1.33],[0,1.84,-1.52],.034,[.70,.55,.41],6);
 for(const side of [-1,1]){
   rounded(m,side*.17,1.81,-1.56,.026,.023,.05,[.084,.060,.048],8,6);
   m.segment([side*.18,1.90,-1.356],[side*.18,1.92,-1.00],.015,[.36,.32,.24],5);
 }

 m.segment([0,1.42,-.56],[0,2.07,-.93],.105,mane,8);
 m.segment([0,1.26,.88],[0,1.03,1.29],.074,mane,7);
 m.segment([0,1.03,1.29],[.12,.67,1.47],.077,mane,7);
 for(const s of [-1,1]){
   m.segment([s*.12,2.00,-1.02],[s*.17,2.26,-1.00],.057,hide,5);
   m.rock(s*.17,1.93,-1.16,.034,.057,.029,[.045,.035,.029],.58,.08);
   m.segment([s*.32,1.99,-.23],[s*.13,1.93,-1.22],.013,deep,4);
 }
 m.cube(0,1.47,.22,.72,.085,.72,saddle);
 m.cube(0,1.545,.21,.60,.09,.53,deep);
 m.cylinder(0,1.62,.19,.14,.23,.58,coat,9,0,-.09);
 rounded(m,0,2.33,.10,.141,.153,.134,[.60,.44,.32],14,9);
 rounded(m,0,2.37,.146,.149,.103,.103,[.14,.10,.076],12,7);
 m.cylinder(0,2.37,.09,.18,.13,.11,[.21,.36,.35],9,0,-.025);
 m.cube(0,1.81,.26,.28,.31,.22,[.30,.42,.29]);
 m.quad([-.22,2.16,.23],[.22,2.16,.23],[.26,1.59,.49],[-.26,1.59,.49],[.23,.40,.32]);
 m.segment([-.26,1.59,.49],[.26,1.59,.49],.025,[.78,.56,.26],7);
 for(const s of [-1,1]){m.segment([s*.15,2.08,.07],[s*.30,1.99,-.23],.069,coat);m.segment([s*.27,1.64,.19],[s*.38,1.27,-.05],.082,[.20,.29,.25]);m.segment([s*.38,1.27,-.05],[s*.35,1.11,.06],.056,deep);}
 for(const x of [-.23,.23])for(const z of [-.56,.58]){
   const k=new Mesh();k.segment([0,0,0],[0,-.39,z<0?.08:-.13],.104,hide,7);k.segment([0,-.39,z<0?.08:-.13],[.00,-.79,.03],.060,brown,7);k.rock(0,-.92,.035,.082,.15,.126,mane,.80,.03);legs.push({mesh:k,x,z});
 }
 return {body:m,legs};
}
