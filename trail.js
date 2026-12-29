import {Mesh,ground,river,road,rounded} from './world.js';
export const overlook={x:49.6,z:-54.8,yaw:.63,pitch:-.027};
const stops=[[41,-42.9],[48,-43],[48.2,-49],[50.3,-54],[52.1,-60],[55.6,-67.8],[59.3,-72.6],[63.2,-78.4],[65.2,-86]];
export const lanternTrail=stops;
const tip=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const mix=(a,b,t)=>a+(b-a)*t;
let Z=87106;
const rng=()=>{Z=(Math.imul(Z,1664525)+1013904223)|0;return (Z>>>0)/4294967296;};
export function scenicTrail(){
 Z=87106;
 const m=new Mesh(), stone=[.43,.48,.43], moss=[.31,.48,.27], gold=[.88,.65,.30];
 function post(x,z,s=1){
  const h=ground(x,z);m.cylinder(x,h,z,.105*s,.078*s,1.37*s,[.29,.30,.27],8);
  m.cylinder(x,h+1.23*s,z,.23*s,.19*s,.34*s,[.91,.63,.27],8,0,0,4);
  m.cylinder(x,h+1.57*s,z,.26*s,.02*s,.20*s,[.35,.29,.23],8);
 }
 function plant(x,z,r,shade){
   const y=ground(x,z);
   for(let j=0;j<5;j++){const a=j*1.26+r;const A=[x,y+.06,z],B=[x+Math.cos(a)*r*.75,y+r*.52,z+Math.sin(a)*r*.75],C=[x+Math.cos(a)*r,y+r*.73,z+Math.sin(a)*r];const u=-Math.sin(a)*r*.19,v=Math.cos(a)*r*.19;
     m.tri(A,[B[0]+u,B[1],B[2]+v],C,shade,2,[0,1,0]);m.tri(A,C,[B[0]-u,B[1],B[2]-v],shade.map(c=>c*.86),2,[0,1,0]);
   }
 }
 for(let idx=1;idx<stops.length;idx++){
   const a=stops[idx-1],b=stops[idx],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),u=-dz/length,v=dx/length;
   for(let j=0;j<Math.ceil(length/.56);j++){
    const t=(j+.5)*.56/length; if(t>1)continue;
    const [x,z]=tip(a,b,t);
    for(let k=-1;k<=1;k++){
      const q=x+u*k*.57,zz=z+v*k*.57,h=ground(q,zz);
      if(zz< -45||q>river(zz)+15){
       const c=stone.map(v=>v*(.81+rng()*.31));
       m.cube(q,h-.075,zz,.55+rng()*.14,.13+rng()*.085,.52+rng()*.14,c,.24+idx*.13+rng()*.21,7);
      }
    }
    if(j%4===0&&z<-47){
       for(const d of [-1,1]){const x1=x+d*u*(1.78+rng()),z1=z+d*v*(1.67+rng());
         plant(x1,z1,.58+rng()*.39,j%2===0?moss:[.38,.49,.27]);
         if((idx+j)%3===0){const Y=ground(x1,z1);m.rock(x1,Y-.12,z1,.35+rng()*.42,.28+rng()*.5,.33+rng()*.38,stone,.57,.21);}
       }
    }
    if(j===3&&z<-47)post(x+u*1.53,z+v*1.53,.83+(idx%2)*.33);
   }
 }
 // A carved overlook frames the waterfall without blocking the adjacent passable path.
 for(const x of [62.2,66.8]){
   const z=-88.4,y=ground(x,z);m.rock(x,y-.11,z,.63,1.81,.54,stone,.48,.13);post(x,z+.84,.87);
 }
 const cx=74.1,cz=-103,h=ground(cx,cz);
 for(let i=0;i<6;i++){
   const x=cx+(i-2.45)*2.35,z=cz-1.4-Math.cos(i*.8)*1.1;
   m.rock(x,ground(x,z)-.72,z,2.2+(i%2)*.7,10.2+Math.sin(i*.78)*3.1,3.1,[.40,.48,.46],.60,.10);
   m.rock(x+.24,ground(x,z)+7.2,z+.37,1.6,2.1,1.55,moss,.7,.10);
 }
 // Moving highlights are drawn by both renderers from the fall's actual 3D surface.
 for(let i=0;i<22;i++){
   const x=cx+(i-11)*.19, y=h+2.12+(i%4)*.13;
   const o=1- Math.abs(i-11)*.035;
   const z=cz+3.15+Math.abs(i-11)*.04;
   m.quad([x,y,z+.52],[x+.19,y-.09,z+.59],[x+.17,h+11.74,z-.30],[x,h+11.83,z-.31],
     [.55*o,.73*o,.76*o],10,[0,0,1]);
 }
 for(let i=0;i<13;i++){
   const x=cx+mix(-4,4,rng()),z=cz+3.2+rng()*5.5,y=ground(x,z)+.21;
   rounded(m,x,y,z,.43+rng()*.45,.069,.30+rng()*.31,[.48,.68,.70],8,5,10);
 }
 // Wildflowers, paper-light seeds and banks of reeds fill the focal view around the landmark.
 for(let i=0;i<68;i++){
   const z=mix(-89,-59,rng()),x=mix(53,78,rng());const y=ground(x,z);
   if(i%3===0){plant(x,z,.42+rng()*.68,[.30,.52,.27]);continue;}
   const sy=.16+rng()*.25,c=i%3===1?[.75,.48,.29]:[.57,.43,.63];
   m.segment([x,y,z],[x+.03,y+sy,z],.014,[.34,.50,.29],5,2);
   for(let j=0;j<4;j++){
     const a=j*Math.PI/2;
     rounded(m,x+.058*Math.cos(a),y+sy,z+.058*Math.sin(a),.059,.022,.052,c,6,4,2);
   }
 }
 for(const [x,z,y,r] of [[54,-66,8,.30],[60,-82,11,.32],[65,-76,12.8,.40],[71,-96,15,.34],[49,-78,14,.28],[55,-103,17,.36]]){
   rounded(m,x,y,z,r,r*1.21,r,[.90,.56,.32],12,7,11);
   m.cube(x,y-r*1.32,z,.17,.19,.18,[.47,.31,.24],0,11);
 }
 return m;
}
