shader_type spatial;
render_mode unshaded,blend_mix,cull_disabled,depth_draw_never,fog_disabled;
uniform float clock;
uniform float night;
uniform float storm;
uniform float mist;
uniform float dusk;
uniform sampler2D turbulence : filter_linear_mipmap,repeat_enable;
varying vec2 scroll;
varying float density;
varying vec3 tone;
void vertex(){
 vec3 p=VERTEX;
 float seed=COLOR.r;
 float size=COLOR.g;
 float kind=COLOR.a;
 float phase=fract(clock*(.105+.051*size)+seed*5.);
 vec2 scale=vec2(1.);
 tone=vec3(.73,.757,.787);
 float alpha=1.;
 if(kind<.25){
   // Woodsmoke loses density as the plume rises and drifts downwind.
   scale=vec2(.77+phase*2.33,.87+phase*2.7)*(.79+.42*size);
   p.y+=phase*4.9;
   p.x+=phase*(.24+phase*(1.29+2.3*storm))+.15*sin(clock+seed*41.);
   p.z+=sin(phase*5.+seed*2.)*.43;
   alpha=.23*smoothstep(.01,.12,phase)*(1.-smoothstep(.08,1.,phase))*(.92-storm*.51);
   tone=mix(vec3(.65,.7,.74),vec3(.88,.85,.78),size);
 }else if(kind<.65){
   // Waterfall spray.
   phase=fract(clock*(.326+.15*size)+seed*6.7);
   scale=vec2(1.31+phase*2.13)*(.87+size*.43);
   p+=vec3((seed-.52)*phase*2.17,phase*(2.39+size),phase*.95);
   alpha=.49*sin(phase*3.14159);
   tone=vec3(.76,.866,.94);
 }else{
   // Bands of mist collect in the lee of the hills and above the river.
   phase=fract(clock*.023+seed);
   vec3 delta=vec3(sin(clock*.086+seed*14.),cos(clock*.184+seed*5.)*.135,cos(clock*.098+size*5.));
   p+=delta*(2.+size*3.);
   scale=vec2(15.+size*22.,3.46+size*5.);
   alpha=(.128+.18*storm+.145*mist)*smoothstep(9.,26.,distance(p,CAMERA_POSITION_WORLD));
   alpha*=.71+.29*sin(6.283*phase);
   tone=mix(vec3(.76,.812,.839),vec3(.984,.736,.58),dusk*.62);
 }
 float d=distance(p,CAMERA_POSITION_WORLD);
 vec3 view_point=(VIEW_MATRIX*vec4(p,1.)).xyz;
 view_point.xy+=(UV-.5)*vec2(1.,-1.)*scale;
 POSITION=PROJECTION_MATRIX*vec4(view_point,1.);
 tone=mix(tone,vec3(.218,.297,.39),night)*(1.-storm*.26);
 density=alpha*(1.-smoothstep(84.,164.,d))*smoothstep(.62,2.15,d);
 scroll=UV*vec2(.705,.539)+vec2(seed*9.+clock*.017,phase*.39+clock*.017);
}
void fragment(){
 float n=texture(turbulence,scroll).r;
 float f=texture(turbulence,scroll*2.12-clock*.022).g;
 float mask=1.-smoothstep(.01,.51,length((UV-.5))+(.51-f)*.17);
 ALBEDO=tone;
 ALPHA=density*mask*smoothstep(.18,.817,.49*n+.51*f);
}
