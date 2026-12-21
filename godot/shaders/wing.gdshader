shader_type spatial;
render_mode cull_disabled,diffuse_lambert_wrap,specular_schlick_ggx;
uniform float clock;
uniform float open;
uniform float glide;
uniform float beat;
uniform float bank;
varying float silk;
varying float sheen;

vec3 flex_wing(vec3 p){
 float s=sign(p.x);
 float x=abs(p.x);
 float f=clamp((x-.32)/4.23,0.,1.);
 float trail=clamp((p.z+.77)*.45,0.,1.);
 float theta=beat-f*1.42-trail*.63;
 float wave=sin(theta)+.125*sin(2.*theta);
 float arch=(1.-glide)*wave*.57+.081+.083*sin(clock*1.74-f*1.82)*glide;
 float flap=arch+s*bank*.27;
 float reach=.29+(x-.29)*cos(flap);
 float lift=sin(flap)*(x-.28)+sin(f*3.14159)*.27;
 float tuck=sin(f*2.69);
 vec3 flying=vec3(s*reach,p.y+lift,p.z+.22*f*wave);
 vec3 resting=vec3(s*(.35+.25*tuck+.14*f+.1*trail),1.05+.52*tuck+.23*f-.57*trail+p.y-1.16, .42*p.z+f*2.03-.12);
 resting.y+=.05*sin(clock*1.46-f*1.9)*f;
 return mix(resting,flying,open);
}
void vertex(){
 float s=sign(VERTEX.x);
 vec3 n=NORMAL;
 vec3 point=flex_wing(VERTEX);
 vec3 tu=normalize(flex_wing(VERTEX+vec3(.009,0.,0.))-point);
 vec3 tv=normalize(flex_wing(VERTEX+vec3(0.,0.,.009))-point);
 vec3 normal=normalize(cross(tv,tu));
 NORMAL=normalize(tu*n.x+normal*n.y+tv*n.z);
 sheen=clamp(abs(VERTEX.x)*.215,0.,1.);
 silk=COLOR.a;
 VERTEX=point;
}
void fragment(){
 float veins=smoothstep(.93,1.,sin((UV.x*4.+.19*sin(UV.y*4.))*33.));
 vec3 base=COLOR.rgb;
 if(silk<.8){
  base*=1.-.14*veins;
  base+=vec3(.023,.09,.071)*sheen;
  BACKLIGHT=base*.51;
 }
 ALBEDO=base;
 ROUGHNESS=.47;
 RIM=.24;
 RIM_TINT=.43;
}
