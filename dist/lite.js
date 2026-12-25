import {clamp,mix,landings,river,road,ground,travelHeight,blocked,sheltered,makeWorld,traveler,Mesh} from './world.js';


import { softwareRenderer } from './software.js';
import {renderSize,initialDetail} from './performance.js';
import {skiffMesh,dragonMesh,spiritMesh,princeMesh,roost} from './creatures.js';
import {scenicTrail,overlook} from './trail.js';

const $=id=>document.getElementById(id);
let canvas=$('land'),gl=null;
const compatible=new URLSearchParams(location.search).get('compat')==='1';
const baseDetail=initialDetail(globalThis.navigator,globalThis.matchMedia?.('(pointer:coarse)').matches);
if(!compatible)try{gl=canvas.getContext('webgl',{antialias:baseDetail>=2,preserveDrawingBuffer:false,alpha:false,powerPreference:'high-performance'});}catch{}
function showError(e){console.error(e);$('error').hidden=false;}

const lookMat=(x,y,z,a,p)=>{
 const cy=Math.cos(a),sy=Math.sin(a),cp=Math.cos(p),sp=Math.sin(p);
 const r=[cy,0,sy],u=[-sy*sp,cp,cy*sp],b=[-sy*cp,-sp,cy*cp];
 const dot=(v)=>v[0]*x+v[1]*y+v[2]*z;
 return new Float32Array([r[0],u[0],b[0],0,r[1],u[1],b[1],0,r[2],u[2],b[2],0,-dot(r),-dot(u),-dot(b),1]);
};
function proj(aspect,fov=.94){const f=1/Math.tan(fov/2), n=.08,F=700;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0]);}
function shader(t,s){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;}
function program(v,f){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;}
const nv=`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noi(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fb(vec2 p){return .52*noi(p)+.27*noi(p*2.05+6.)+.13*noi(p*4.24-8.)+.065*noi(p*9.16);}
`;
const V=`
attribute vec3 aPos,aNorm,aCol;attribute float aMat;uniform mat4 uView,uProj;uniform vec3 uOrigin,uEye;uniform float uModel,uLeg,uRoll,uTime,uStorm;
varying vec3 vPt,vNorm,vCol;varying float vMat,vDistance;
void main(){vec3 p=aPos,n=aNorm;float c=cos(uModel),s=sin(uModel);
p.yz=mat2(cos(uLeg),sin(uLeg),-sin(uLeg),cos(uLeg))*p.yz;n.yz=mat2(cos(uLeg),sin(uLeg),-sin(uLeg),cos(uLeg))*n.yz;
p.xy=mat2(cos(uRoll),sin(uRoll),-sin(uRoll),cos(uRoll))*p.xy;n.xy=mat2(cos(uRoll),sin(uRoll),-sin(uRoll),cos(uRoll))*n.xy;
p=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c)+uOrigin;n=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);
if((aMat>1.5&&aMat<2.5)||(aMat>5.5&&aMat<6.5)){float v=.07+.14*uStorm;p.x+=sin(uTime*2.2+p.z*.58)*v;p.z+=.07*cos(uTime*1.2+p.x*.6);}
if(aMat>10.5&&aMat<11.5){p.y+=sin(uTime*.52+uOrigin.x+aPos.x)*.18;p.x+=sin(uTime*.36+aPos.z)*.18;}
vPt=p;vNorm=n;vCol=aCol;vMat=aMat;vDistance=distance(p,uEye);gl_Position=uProj*uView*vec4(p,1.);}
`;
const F=`
precision highp float;
varying vec3 vPt,vNorm,vCol;varying float vMat,vDistance;
uniform float uStorm,uRain,uTime,uFlash,uWet,uAtlasOn,uNight,uDusk;uniform sampler2D uAtlas;uniform vec3 uEye;
${nv}
void main(){
vec3 n=normalize(vNorm);if(!gl_FrontFacing)n=-n;
vec3 sund=normalize(vec3(-.52,.47,-.64));float s=max(dot(n,sund),0.);
vec3 amb=mix(vec3(.77,.88,.83),vec3(.50,.61,.64),uStorm);
vec3 co=vCol*(amb+s*mix(vec3(.67,.57,.36),vec3(.28,.30,.31),uStorm))+uFlash*.09;
float texture=fb(vPt.xz*.76+vPt.y*1.43)-.5;
co *= 1.0+.34*texture;
float material=0.;vec2 muv=vPt.xz*.44;
if(vMat>6.5&&vMat<7.5){material=1.;muv=vec2(vPt.x*n.z+vPt.z*n.x,vPt.y)*.42;vec2 bricks=muv*vec2(4.,11.);bricks.x+=mod(floor(bricks.y),2.)*.47;vec2 e=fract(bricks);float mortar=min(min(e.x,1.-e.x),min(e.y,1.-e.y));co*=.67+.37*smoothstep(.015,.085,mortar);}
if(vMat>7.5&&vMat<8.5){material=2.;muv=vec2(vPt.x,vPt.z)*.52;co*=.73+.30*smoothstep(.02,.17,fract(vPt.z*4.4+.065*sin(vPt.x*3.)));}
if(vMat>8.5&&vMat<9.5){material=3.;muv=vPt.xz*.53;co*=.84+.18*noi(vPt.xz*7.);}
if(uAtlasOn>.5&&material>.5){
vec2 cell=material<1.5?vec2(0.,0.5):material<2.5?vec2(.5,.5):vec2(0.,0.);
vec3 tx=texture2D(uAtlas,cell+.018+fract(muv)*.464).rgb;
float grain=dot(tx,vec3(.299,.587,.114)); co*=.68+.77*grain;
}
if(vMat>.5&&vMat<1.5){
 vec2 uv=vec2(vPt.x*.84,vPt.z*.71-uTime*.43);
 float a=fb(uv*vec2(1.1,2.8)),b=sin(vPt.z*3.+uTime*1.8+sin(vPt.x*1.2)*1.6)*.5+.5;
 float r=pow(max(0.,1.-abs(sin((a*2.5+b*.35)*15.0))),9.);
 float edge=1.-abs(dot(n,normalize(uEye-vPt)));
 vec3 water=mix(vec3(.11,.35,.33),vec3(.12,.22,.25),uStorm);
 co=water*.79+(.18*a+.21*edge)*mix(vec3(.76,.88,.78),vec3(.66,.78,.83),uStorm)+r*(.06+.1*(1.-uStorm));
 if(uRain>.22){vec2 z=fract(uv*3.-.5)-.5;float w=fract(uTime*1.3+hash(floor(uv*3.)));co+=vec3(.08)*smoothstep(.095,.01,abs(length(z)-w*.45))*(1.-w)*uRain;}
}
if(vMat>2.5&&vMat<3.5){float p=fb(vPt.xz*.57)+.17*noi(vPt.xz*4.);float puddle=smoothstep(.48,.69,p)*uWet;
 co=mix(co,vec3(.23,.31,.31)+.12*texture,puddle*.77);
 co+=uWet*pow(max(dot(reflect(-sund,n),normalize(uEye-vPt)),0.),18.)*.12;}
if(vMat>9.5&&vMat<10.5){
 float rip=fb(vec2(vPt.x*4.1,vPt.y*.52+uTime*.95));co=mix(vec3(.32,.54,.57),vec3(.76,.87,.84),smoothstep(.28,.73,rip));co+=vec3(.08,.10,.095)*(1.-uStorm);
}
if(vMat>10.5&&vMat<11.5)co=vCol*(.88+uStorm*.16)+vec3(.14,.07,.01);
if(vMat>4.5&&vMat<5.5){co=vCol*(.87+.21*abs(n.y))+vec3(.10,.21,.16);}
else if(vMat>3.5&&vMat<4.5){co=mix(co,vec3(.99,.60,.21),.30+uStorm*.55); }
vec3 haze=mix(vec3(.68,.77,.70),vec3(.42,.52,.57),uStorm);
float fog=1.-exp(-vDistance*mix(.0036,.0088,uStorm));co=mix(co,haze,fog*.78);
co*=mix(vec3(1.),vec3(.94,.76,.68),uDusk); if(abs(vMat-4.)>.5&&abs(vMat-5.)>.5&&abs(vMat-11.)>.5)co*=mix(vec3(1.),vec3(.265,.38,.52),uNight);gl_FragColor=vec4(co,1.);
}
`;
const SV=`attribute vec2 aXY;varying vec2 vUV;void main(){vUV=aXY;gl_Position=vec4(aXY,0.,1.);}`;
const SF=`
precision highp float;varying vec2 vUV;uniform vec3 uR,uU,uB;uniform float uAspect,uTime,uStorm,uFlash,uRain,uShelter,uNight,uDusk,uHalf;uniform vec2 uScreen;
${nv}
void main(){vec3 ray=normalize(-uB + uHalf*(vUV.x*uAspect*uR+vUV.y*uU));float h=max(0.,ray.y);vec3 twilight=mix(vec3(.78,.87,.77),vec3(.49,.60,.62),uStorm);vec3 zen=mix(vec3(.21,.58,.73),vec3(.17,.28,.35),uStorm);vec3 c=mix(twilight,zen,min(1.,h*1.96));
vec3 sun=normalize(vec3(-.52,.47,-.64));float d=max(0.,dot(ray,sun));
c+=vec3(.30,.19,.08)*(pow(d,10.)+pow(d,75.))*(1.-.79*uStorm);
if(ray.y>-.04){vec2 p=ray.xz/max(.082,ray.y+.13)*1.75+vec2(uTime*.023,uTime*.013);
float v=fb(p+vec2(noi(p*.35),noi(p*.25+3.))*1.65),s=smoothstep(.38-.15*uStorm,.61,v);
float rim=smoothstep(.07,.32,clamp((v-fb(p+vec2(.17,.1)))*1.7+.12,0.,1.));vec3 cloud=mix(vec3(.92,.92,.83),vec3(.235,.33,.39),uStorm*.95)+rim*vec3(.18,.15,.095);
c=mix(c,cloud,s*smoothstep(-.035,.14,ray.y));}
c+=vec3(.72,.83,1.)*uFlash*.27;
c=mix(c,c*vec3(1.,.63,.76),uDusk);c=mix(c,vec3(.03,.055,.13)+.115*c,uNight);gl_FragColor=vec4(c,1.);
}`;
const RV=`attribute vec2 aXY;varying vec2 vUV;void main(){vUV=aXY;gl_Position=vec4(aXY,0.,1.);}`;
const RF=`
precision highp float;varying vec2 vUV;uniform float uRain,uTime,uShelter,uAspect;
${nv}
void main(){vec2 p=(vUV+1.)/2.;p.x*=uAspect;
float sum=0.;for(int i=0;i<3;i++){float k=float(i);vec2 uv=vec2(p.x+(p.y*.19),p.y)*vec2(37.+13.*k,13.+5.*k);
uv+=vec2(uTime*(.53+k*.44),uTime*(8.0+k*6.));
vec2 z=floor(uv);float H=hash(z+31.*k);
vec2 f=fract(uv);float f1=1.-smoothstep(.006,.040,abs(f.x-(.14+H*.72)));
float f2=smoothstep(.06,.14,f.y)*(1.-smoothstep(.38+H*.19,.62+H*.16,f.y));
sum+=f1*f2*step(.24,H)*(.38-k*.07);}
float mid=1.-uShelter*.86;gl_FragColor=vec4(.79,.88,.90,sum*uRain*mid);
}
`;
export function makeLite(){
 const w=makeWorld(),extension=scenicTrail();
 for (const v of extension.arr) w.structures.arr.push(v);
 const boat=skiffMesh(),animal=traveler(),wyrm=dragonMesh(),spirit=spiritMesh(),prince=princeMesh();
 let fallback=null;
 let hull,oar,meshProgram,sky,rainP,att,u,su,ru,sAtt,rAtt,model,batches,horseBody,horseLegs,quad,bindQuad,bindMesh,wyrmBody,wyrmRider,wyrmWings,spiritObj,princeObj,princeLegs,atlas,atlasReady=false;
 if(gl){
 try{meshProgram=program(V,F);sky=program(SV,SF);rainP=program(RV,RF);}catch(e){
  console.warn('Switching to compatibility graphics.',e);
  const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;gl=null;
 }
 }if(gl){
 att=Object.fromEntries(['aPos','aNorm','aCol','aMat'].map(n=>[n,gl.getAttribLocation(meshProgram,n)]));
 const uni=(g,n)=>Object.fromEntries(n.split(' ').map(k=>[k,gl.getUniformLocation(g,k)]));
 u=uni(meshProgram,'uView uProj uOrigin uEye uModel uLeg uRoll uTime uStorm uRain uWet uFlash uAtlas uAtlasOn uNight uDusk');
 su=uni(sky,'uR uU uB uAspect uTime uStorm uFlash uRain uShelter uScreen uNight uDusk uHalf');ru=uni(rainP,'uAspect uTime uRain uShelter');
 sAtt=gl.getAttribLocation(sky,'aXY');rAtt=gl.getAttribLocation(rainP,'aXY');
 model=(m)=>{const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.arr),gl.STATIC_DRAW);return {buf,num:m.arr.length/10};};
 function gridBatch(mesh){
 const S=22,m=new Map(),aa=mesh.arr;
 for(let i=0;i<aa.length;i+=30){
   const x=(aa[i]+aa[i+10]+aa[i+20])/3,z=(aa[i+2]+aa[i+12]+aa[i+22])/3;
   const X=Math.floor(x/S),Z=Math.floor(z/S),key=X+','+Z;
   let b=m.get(key);if(!b){b={arr:[],x:X*S+S/2,z:Z*S+S/2,r:24};m.set(key,b)}
   for(let k=0;k<30;k++)b.arr.push(aa[i+k]);
 }
 return Array.from(m.values(),b=>({...model(b),x:b.x,z:b.z,r:b.r}));
 }
 batches=[...gridBatch(w.land),...gridBatch(w.structures),...gridBatch(w.water)];hull=model(boat.hull);oar=model(boat.oar);horseBody=model(animal.body);horseLegs=animal.legs.map(o=>({...o,model:model(o.mesh)}));wyrmBody=model(wyrm.body);wyrmRider=model(wyrm.rider);wyrmWings=wyrm.legs.map(o=>({...o,model:model(o.mesh)}));spiritObj=model(spirit);princeObj=model(prince.body);princeLegs=prince.legs.map(o=>({...o,model:model(o.mesh)}));
 quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 bindQuad=a=>{gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(a);};
 bindMesh=m=>{gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);for(const [n,j,l] of [['aPos',0,3],['aNorm',3,3],['aCol',6,3],['aMat',9,1]]){gl.enableVertexAttribArray(att[n]);gl.vertexAttribPointer(att[n],l,gl.FLOAT,false,40,j*4);}gl.drawArrays(gl.TRIANGLES,0,m.num);};
 atlas=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,atlas);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));
 const tile=new Image();
 tile.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,atlas);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);atlasReady=true;};
 tile.src='art/materials.webp';
 gl.clearColor(.28,.38,.39,1);
 }else fallback=softwareRenderer(canvas,w,animal,wyrm,spirit,prince,boat);

 return {canvas, renderer:gl?'webgl':'canvas',draw(state){
 const {x:pX,y:pY,z:pZ,cx:camX,cy:camY,cz:camZ,yaw,pitch,heading:rideHeading,time:clockT,
  rain:wRain,storm:wStorm,wet,flash,shelter:shelterFade,horse:bike,flight:flying,alt,speed,
  gait:gaitPhase,power:gaitPower,quality,gx:ghostX,gy:ghostY,gz:ghostZ,night,dusk,zoom,spirit:showSpirit}=state;
 const thirdPerson=!state.hidePlayer,look=yaw,P=pitch,started=true,shelter=shelterFade>.45,roostDist=Math.hypot(pX-roost.x,pZ-roost.z);
  const detail=state.detail??(quality==='crisp'?4:quality==='smooth'?1:baseDetail);
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const cpuScale=Math.min(1,[460,608,720,864,1024][detail]/Math.max(1,w,h));
  const [Wd,Ht]=gl?renderSize(w,h,devicePixelRatio||1,detail):[Math.max(1,Math.round(w*cpuScale)),Math.max(1,Math.round(h*cpuScale))];
  if(canvas.width!==Wd||canvas.height!==Ht){canvas.width=Wd;canvas.height=Ht;}
  const aspect=Wd/Ht,V=lookMat(camX,camY,camZ,look,P),Pr=proj(aspect,zoom);
  if(gl){
  gl.viewport(0,0,Wd,Ht);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.useProgram(sky);gl.uniform1f(su.uHalf,Math.tan(zoom/2));gl.uniform1f(su.uNight,night);gl.uniform1f(su.uDusk,dusk);
  gl.uniform3f(su.uR,V[0],V[4],V[8]);gl.uniform3f(su.uU,V[1],V[5],V[9]);gl.uniform3f(su.uB,V[2],V[6],V[10]);gl.uniform1f(su.uAspect,aspect);gl.uniform1f(su.uTime,clockT);gl.uniform1f(su.uStorm,wStorm);gl.uniform1f(su.uFlash,flash);bindQuad(sAtt);
  gl.enable(gl.DEPTH_TEST);gl.useProgram(meshProgram);gl.uniform1f(u.uNight,night);gl.uniform1f(u.uDusk,dusk);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.uniform1i(u.uAtlas,0);gl.uniform1f(u.uAtlasOn,atlasReady?1:0);gl.uniformMatrix4fv(u.uView,false,V);gl.uniformMatrix4fv(u.uProj,false,Pr);gl.uniform3f(u.uEye,camX,camY,camZ);gl.uniform3f(u.uOrigin,0,0,0);gl.uniform1f(u.uModel,0);gl.uniform1f(u.uLeg,0);gl.uniform1f(u.uRoll,0);gl.uniform1f(u.uTime,clockT);gl.uniform1f(u.uRain,wRain);gl.uniform1f(u.uStorm,wStorm);gl.uniform1f(u.uWet,wet);gl.uniform1f(u.uFlash,flash);
  const depthLimit=[123,145,210,245,245][detail], sn=Math.sin(look),cs=Math.cos(look),span=Math.tan(zoom/2)*aspect;
  for(const m of batches){const X=m.x-camX,Z=m.z-camZ;const d=X*sn-Z*cs,l=X*cs+Z*sn;
    if(d>-m.r&&d<depthLimit&&Math.abs(l)<Math.max(0,d)*span+m.r*1.6)bindMesh(m);}

  if(bike&&thirdPerson){const gait=gaitPhase,move=gaitPower,bob=(1-Math.cos(gait*2))*.037*move;const heading=rideHeading,c=Math.cos(heading),s=Math.sin(heading);gl.uniform1f(u.uModel,heading);gl.uniform3f(u.uOrigin,pX,pY+bob,pZ);bindMesh(horseBody);for(let i=0;i<horseLegs.length;i++){const l=horseLegs[i];gl.uniform3f(u.uOrigin,pX+l.x*c-l.z*s,pY+.91+bob,pZ+l.x*s+l.z*c);gl.uniform1f(u.uLeg,Math.sin(gait+([0,3.16,3.47,.31][i]))*move*.47);bindMesh(l.model);}}
  function dyn(obj,X,Y,Z,H,A=0,R=0){gl.uniform1f(u.uModel,H);gl.uniform1f(u.uLeg,A);gl.uniform1f(u.uRoll,R);gl.uniform3f(u.uOrigin,X,Y,Z);bindMesh(obj);}
  const dyad=flying||alt>.65;
  if((dyad&&thirdPerson)||(!dyad&&roostDist<46)){
   const X=dyad?pX:roost.x,Y=dyad?pY:travelHeight(roost.x,roost.z),Z=dyad?pZ:roost.z,H=dyad?rideHeading:.24,c=Math.cos(H),s=Math.sin(H);
   dyn(wyrmBody,X,Y,Z,H);if(dyad)dyn(wyrmRider,X,Y,Z,H);
   for(const l of wyrmWings){const flap=dyad?Math.sin(clockT*4.25)*(.41-.10*Math.min(1,speed/9.)):.53+Math.sin(clockT*1.6)*.035;
      dyn(l.model,X+l.x*c-l.z*s,Y+l.y,Z+l.x*s+l.z*c,H,0,Math.abs(l.s)*flap*l.s);}
  }
  for(const q of landings){
    const on=state.boat&&state.mooring===q.index;
    const X=on?pX:q.end+1.22,Y=on?pY:-.46,Z=on?pZ:q.z,A=on?rideHeading:0;
    if(Math.abs(Z-pZ)>91)continue;
    dyn(hull,X,Y,Z,A);
    for(const side of [-1,1]){
      const sweep=on?.72*Math.sin(state.paddle)*state.power:1.23;
      dyn(oar,X+.75*side*Math.cos(A),Y+.61,Z+.75*side*Math.sin(A),A+(side<0?Math.PI:0)+sweep*side,0,-.31-(on?.19*Math.cos(state.paddle)*state.power:0));
    }
    if(on&&thirdPerson)dyn(princeObj,pX,pY-.22,pZ,A);
  }
  if(started&&thirdPerson&&!dyad&&!bike&&!state.boat){
   const H=rideHeading,c=Math.cos(H),s=Math.sin(H),gait=gaitPhase,move=gaitPower,B=(1-Math.cos(gait*2))*move*.017;
   dyn(princeObj,pX,pY+B,pZ,H);
   for(let i=0;i<princeLegs.length;i++){const l=princeLegs[i];dyn(l.model,pX+l.x*c-l.z*s,pY+l.y+B+Math.max(0,Math.cos(gait+i*Math.PI))*.073*move,pZ+l.x*s+l.z*c,H,Math.sin(gait+i*Math.PI)*move*.39);}
  }
  if(showSpirit&&!state.hideSpirit)dyn(spiritObj,ghostX,ghostY,ghostZ,yaw+3.14+Math.sin(clockT*.7)*.28,0,Math.sin(clockT*1.7)*.09);
  for(const j of Object.values(att))gl.disableVertexAttribArray(j);
  if(wRain>.012){gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(rainP);gl.uniform1f(ru.uAspect,aspect);gl.uniform1f(ru.uTime,clockT);gl.uniform1f(ru.uRain,wRain);gl.uniform1f(ru.uShelter,shelterFade);bindQuad(rAtt);gl.disable(gl.BLEND);}
  }else fallback({x:camX,y:camY,z:camZ,a:look,p:P,W:Wd,H:Ht,time:clockT,storm:wStorm,rain:wRain,wet,flash,shelter,ride:bike&&thirdPerson,hx:pX,hy:pY,hz:pZ,heading:rideHeading,speed,gaitPhase,gaitPower,dragon:thirdPerson&&(flying||alt>.65),near:roostDist<46&&!flying,quality:detail<=1?'smooth':quality,inBoat:state.boat,mooring:state.mooring,visible:thirdPerson,paddle:state.paddle,walk:started&&thirdPerson&&!state.boat&&!bike&&!flying&&alt<=.65,roostX:roost.x,roostY:travelHeight(roost.x,roost.z),roostZ:roost.z,night,dusk,zoom,spirit:showSpirit&&!state.hideSpirit?{x:ghostX,y:ghostY,z:ghostZ}:null});
 }};
}
