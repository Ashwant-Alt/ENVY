shader_type spatial;
render_mode cull_disabled, specular_schlick_ggx;
uniform sampler2D picture : filter_linear, repeat_disable;
uniform sampler2D sky : source_color,filter_linear_mipmap,repeat_enable;
uniform sampler2D waves : filter_linear_mipmap,repeat_enable;
uniform float clock=.0;
uniform float storm=.1;
uniform float rain=.0;
uniform float night=.0;
uniform float song=.0;
uniform vec4 echo0=vec4(0.,0.,-99.,0.);
uniform vec4 echo1=vec4(0.,0.,-99.,0.);
uniform vec4 echo2=vec4(0.,0.,-99.,0.);
float touch_wave(vec4 beat,vec2 point){
 float t=clock-beat.z;
 float d=length(point-beat.xy)-t*5.43;
 float crest=1.-smoothstep(.01,.31,abs(d));
 float ripples=(.5+.5*cos(12.7*d))*(1.-smoothstep(.1,1.7,abs(d)));
 return beat.w*(1.-smoothstep(.0,2.6,t))*(crest+.41*ripples);
}
uniform vec4 skiff=vec4(0.);
uniform float reflection=.0;
uniform float falls=.0;
uniform vec3 sun=vec3(.72,.35,-.6);
varying vec3 wp;
float hash(vec2 p){
 vec3 q=fract(p.xyx*.1031);
 q+=dot(q,q.yxz+33.33);
 return fract((q.x+q.y)*q.z);
}
void vertex(){
 wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 if(falls<.5)VERTEX.y+=.022*sin(wp.z*1.3+wp.x*.34-clock*1.3)+.012*sin(wp.x*2.33+clock*1.6);
}
void fragment(){
 vec2 p=wp.xz;
 float t=clock*.048;
 vec2 ua=p*vec2(.077,.17)+vec2(t*.43,-t);
 vec2 ub=p*vec2(.17,.29)+vec2(-t,t*1.6);
 vec2 wave=texture(waves,ua).rg+texture(waves,ub).rg-1.;
 float ring=0.;
 if(rain>.01){
   vec2 cell=p*2.25+wave*.06;
   float phase=fract(hash(floor(cell))+clock*1.39);
   vec2 radial=fract(cell)-.5;
   ring=(1.-smoothstep(.012,.044,abs(length(radial)-phase*.46)))*(1.-phase)*rain;
   wave+=ring*radial*2.5;
 }
 vec3 N=normalize(vec3(wave.x*.33,1.,wave.y*.41));
 vec3 V=normalize(CAMERA_POSITION_WORLD-wp);
 float fresnel=pow(1.-max(0.,dot(N,V)),3.);
 vec3 R=reflect(-V,N);
 vec2 uv=vec2(atan(R.x,-R.z)*.15915+.44,.5-asin(clamp(R.y,-1.,1.))*.31831);
 vec3 sky_color=texture(sky,uv).rgb*mix(vec3(1.,1.,.93),vec3(.45,.56,.64),storm)*(1.-night*.78);
 vec3 reflected=sky_color;
 if(reflection>.5&&wp.y<2.){
    vec2 projected=vec2(SCREEN_UV.x,1.-SCREEN_UV.y)+wave*vec2(.032,.062);
    reflected=texture(picture,clamp(projected,vec2(.002),vec2(.998))).rgb;
 }
 float sparkle=pow(max(0.,dot(R,sun)),185.);
 float bank=smoothstep(.47,.795,abs(UV.x*2.-1.));
 vec3 tint=mix(vec3(.022,.138,.152),vec3(.123,.263,.244),bank);
 float foam=smoothstep(.25,.52,wave.x+wave.y)*bank;
 ALBEDO=tint*(1.-fresnel*.45)+foam*.3;
 EMISSION=mix(reflected,sky_color,.19)*(.29+.37*fresnel)+vec3(.98,.82,.61)*sparkle*(1.-storm)*(1.-night)*.29+ring*.15;
 if(falls<.5 && clock-echo0.z<2.6){
   vec2 perturbed=p+wave*.06;
   float rip=touch_wave(echo0,perturbed)+touch_wave(echo1,perturbed)+touch_wave(echo2,perturbed);
   EMISSION+=rip*vec3(.17,.96,.86)*(.91+.32*wave.x);
 }
 EMISSION+=vec3(.05,.39,.43)*smoothstep(.23,.65,wave.x-wave.y)*song*.62;
 NORMAL=normalize(mat3(VIEW_MATRIX)*N);
 SPECULAR=.17;
 ROUGHNESS=.327+.22*storm;
 if(skiff.w>.01&&wp.y<2.&&dot(p-skiff.xy,p-skiff.xy)<55.){
   vec2 v=vec2(sin(skiff.z),-cos(skiff.z));
   vec2 d=wp.xz-skiff.xy;
   float trail=-dot(d,v);
   float cross_d=abs(dot(d,vec2(-v.y,v.x)));
   float crest=abs(cross_d-.58-.328*trail+.31*wave.x+.062*sin(6.3*trail-clock*4.));
   float wake=(1.-smoothstep(.032,.22+.052*trail,crest))*smoothstep(-1.46,.56,trail)*(1.-smoothstep(.8,6.15,trail));
   float current=.52+.43*sin(17.*trail-clock*10.+wave.y*19.);
   float churn=(1.-smoothstep(.25,1.49,cross_d))*smoothstep(.96,2.07,trail)*(1.-smoothstep(2.3,4.27,trail));
   float foam_band=clamp(skiff.w*(.59*wake+.47*churn)*(.39+current*.69+wave.x*.6),0.,1.);
   ALBEDO=mix(ALBEDO,vec3(.67,.86,.84),foam_band);
   EMISSION+=vec3(.14,.18,.20)*foam_band*(1.-night*.75);
 }
 if(wp.y>3.&&falls<.5){
   vec2 q=vec2((wp.x-73.95)*.47,(wp.z+98.47)*.79);
   float r=length(q);
   float surge=.5+.5*sin(20.*r-5.7*clock+wave.x*2.);
   float bubbles=(1.-smoothstep(.48,1.66,r+.39*wave.y))*(.69+.22*surge);
   ALBEDO=mix(vec3(.075,.29,.27),vec3(.87,.94,.89),bubbles);
   EMISSION=sky_color*(.09+.26*fresnel)+.13*bubbles*(1.-night);
 }
 if(falls>.5){
   float vert=clamp((wp.y-6.82)/13.,0.,1.);
   float speed=sqrt(max(.001,1.-vert));
   vec2 st=vec2(wp.x*.41,speed*1.55-clock*.876);
   float threads=texture(waves,st*vec2(1.66,.18)).g-.5;
   float streaks=texture(waves,st*vec2(.63,.27)).r*.67+texture(waves,st*vec2(1.11,.29)).g*.33;
   float chop=sin(wp.x*23.+threads*12.+speed*4.1+sin(wp.x*7.+clock*1.32));
   float froth=clamp(.46+.54*smoothstep(.31,.71,streaks+wave.x*.08)+.25*threads+.076*chop-.18*vert+.28*pow(1.-vert,2.6),0.,1.);
   ALBEDO=mix(vec3(.11,.29,.39),vec3(.865,.94,1.),froth);
   NORMAL=normalize(mat3(VIEW_MATRIX)*normalize(vec3(wave.x*.26, .09+pow(vert,7.),1.)));
   EMISSION=vec3(.32,.392,.43)*froth*(1.-night*.86);
   ROUGHNESS=.48;
 }
}
