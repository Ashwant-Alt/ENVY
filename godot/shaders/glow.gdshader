shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,fog_disabled;
uniform float clock;
uniform float night;
uniform float dusk;
uniform float storm;
uniform vec3 companion;
uniform float guide;
uniform vec3 rider;
varying vec3 color;
varying float intensity;
varying float hotspot;
void vertex(){
 vec3 p=VERTEX;
 float seed=COLOR.r;
 float k=COLOR.a;
 float size=1.;
 float alpha=1.;
 float t=clock*(.68+seed*.49)+seed*102.;
 float offset=.0;
 float low_light=max(night,.57*dusk+.34*storm);
 hotspot=0.;
 if(k<.22){
   // A halo biased just in front of the glass, with normal depth testing.
   size=1.3+low_light*1.37;
   alpha=(.19+.69*low_light)*(.919+.068*sin(t*4.31)+.033*sin(t*6.66));
   color=vec3(1.,.556,.159);
   offset=.189;
 }else if(k<.5){
   size=1.043;
   alpha=guide*(.24+.39*low_light+.049*sin(clock*2.));
   p=companion+vec3(0.,.034,0.);
   color=vec3(.29,1.,.89);
   offset=.06;
 }else if(k<.79){
   p+=vec3(sin(t*.51)*.79,.42*cos(t*1.37),cos(t*.78)*.67);
   size=.31+.17*seed;
   alpha=(.25+.62*low_light)*(.34+.58*abs(sin(t*.924)))*(1.-smoothstep(25.,61.,distance(p,CAMERA_POSITION_WORLD)));
   color=mix(vec3(.2,.89,.85),vec3(1.,.77,.32),step(.5,seed));
   hotspot=1.;
 }else{
   // Recycle pollen in world space around the traveller.
   p.xz=rider.xz+mod(p.xz-rider.xz+vec2(12.),vec2(24.))-vec2(12.);
   p.y+=rider.y;
   p+=vec3(sin(t*.704)*.48,.47*cos(t*1.27),cos(t*.551)*.67);
   float d=length(rider.xz-p.xz);
   size=.14+seed*.108;
   alpha=(.29+.42*low_light)*(.26+.71*abs(sin(t*.731)))*(1.-smoothstep(7.,11.,d))*(1.-storm);
   color=mix(vec3(1.,.81,.47),vec3(.87,1.,.59),night);
   hotspot=1.;
 }
 float d=distance(p,CAMERA_POSITION_WORLD);
 vec3 view_point=(VIEW_MATRIX*vec4(p,1.)).xyz;
 view_point.xy+=(UV-.5)*size;
 view_point.z+=offset;
 POSITION=PROJECTION_MATRIX*vec4(view_point,1.);
 intensity=alpha*smoothstep(.48,1.19,d)*(1.-smoothstep(52.,124.,d));
}
void fragment(){
 float r=length(UV-.5)*2.;
 float halo=pow(max(0.,1.-r),3.)+.83*exp(-r*r*64.);
 halo+=hotspot*2.2*(1.-smoothstep(.033,.127,r));
 ALBEDO=color;
 ALPHA=intensity*halo;
}
