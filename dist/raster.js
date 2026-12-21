// Scan-convert clipped polygons for browsers with no WebGL. Reciprocal
// depth interpolates linearly after projection, including near-plane cuts.
const channel=x=>Math.round(Math.max(0,Math.min(1,x))*255);
export function surface(width,height){
  const zBuffer=new Float32Array(width*height);
  let target;
  function begin(image){
    zBuffer.fill(0);
    target=new Uint32Array(image.data.buffer,image.data.byteOffset,width*height);
  }
  function triangle(a,b,c,ink){
    const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1];
    const det=dx*ey-dy*ex;
    if(Math.abs(det)<.29)return;
    const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5));
    const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5));
    const x1=Math.min(width-1,Math.floor(Math.max(a[0],b[0],c[0])-.5));
    const y1=Math.min(height-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
    if(x0>x1||y0>y1)return;
    const ux=ey/det,uy=-ex/det,vx=-dy/det,vy=dx/det;
    const zb=b[2]-a[2],zc=c[2]-a[2];
    for(let y=y0;y<=y1;y++){
      let u=(x0+.5-a[0])*ux+(y+.5-a[1])*uy;
      let v=(x0+.5-a[0])*vx+(y+.5-a[1])*vy;
      let at=width*y+x0;
      for(let x=x0;x<=x1;x++,at++,u+=ux,v+=vx){
        if(u<-.00001||v<-.00001||u+v>1.00001)continue;
        const z=a[2]+u*zb+v*zc;
        if(z>zBuffer[at]){zBuffer[at]=z;target[at]=ink}
      }
    }
  }
  function polygon(points,color){
    const ink=channel(color[0])|(channel(color[1])<<8)|(channel(color[2])<<16)|0xff000000;
    for(let i=2;i<points.length;i++)triangle(points[0],points[i-1],points[i],ink);
  }
  return {width,height,begin,polygon};
}
