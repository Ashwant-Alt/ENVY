import assert from 'node:assert/strict';
import {inputs,facing,modelForward,approachHeading,joystickVector} from '../dist/movement.js';
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);
for(const a of [0,Math.PI/2,-Math.PI/3,Math.PI])for(const [f,r] of [[1,0],[-1,0],[0,1],[0,-1],[1,1]]){
  const m=inputs(f,r,a,3),v=modelForward(facing(m.x,m.z)),norm=Math.hypot(f,r);
  close(v[0],m.x/3);close(v[1],m.z/3);
  close((m.x*Math.sin(a)-m.z*Math.cos(a))/3,f/norm);
  close((m.x*Math.cos(a)+m.z*Math.sin(a))/3,r/norm);
}
for(const [dx,dy,f,r] of [[0,-50,1,0],[0,50,-1,0],[50,0,0,1],[-50,0,0,-1],[.1,.1,0,0]]){
 const v=joystickVector(dx,dy);close(v.forward,f);close(v.right,r);
}
assert(approachHeading(Math.PI-.1,-Math.PI+.1,.5)>3.1);
console.log('WASD, touch axes, camera-relative inputs, diagonal speed, and visible heading agree.');
