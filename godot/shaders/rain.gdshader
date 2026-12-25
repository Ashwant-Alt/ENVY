shader_type canvas_item;
render_mode unshaded;
uniform int layers=3;
uniform float clock;
uniform float strength;
uniform float flash;
uniform float night;
uniform float aspect;
uniform float yaw;
float hash(vec2 p) {
 vec3 q=fract(p.xyx*.1031);
 q+=dot(q,q.yxz+33.33);
 return fract((q.x+q.y)*q.z);
}
void fragment(){
 vec2 xy=vec2(UV.x*aspect,UV.y);
 float streak=0.;
 float drift=.11*sin(yaw+.59)+.052*sin(clock*.53);
 for(int i=0;i<3;i++){
    if(i>=layers)break;
    float f=float(i);
    vec2 p=vec2(xy.x-drift*xy.y,xy.y)*vec2(59.-f*13.,27.-f*7.);
    p.y-=clock*(20.+f*7.);
    p.x+=f*13.+yaw;
    vec2 cell=floor(p);
    float seed=hash(cell);
    vec2 uv=fract(p);
    float line=1.-smoothstep(.002,.047,abs(uv.x-.13-seed*.71));
    float length_drop=(1.-smoothstep(.05,.4,abs(uv.y-.51)))*.8;
    streak+=line*length_drop*step(.36,seed)*(.29-.017*f);
 }
 float dim=1.-night*.52;
 COLOR=vec4(vec3(.77,.88,.92)*dim+flash*.7,clamp(streak*strength+.12*flash,0.,.6));
}
