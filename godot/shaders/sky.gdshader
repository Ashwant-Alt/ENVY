shader_type sky;
render_mode use_debanding;
uniform sampler2D clear_sky:source_color,repeat_enable,filter_linear_mipmap;
uniform sampler2D monsoon:source_color,repeat_enable,filter_linear_mipmap;
uniform sampler2D twilight:source_color,repeat_enable,filter_linear_mipmap;
uniform sampler2D veil:source_color,repeat_enable,filter_linear_mipmap;
uniform vec3 sun=vec3(.73,.32,-.606);
uniform float storm=.1;
uniform float dusk=.0;
uniform float night=.0;
uniform float noon=.0;
uniform float lightning=.0;
uniform float clock=.0;
uniform float song=0.;
float hash(vec2 p){return fract(sin(dot(p,vec2(126.51,243.87)))*23712.1765);}
void sky(){
 vec3 d=normalize(EYEDIR);
 float h=max(.0,d.y);
 float yaw=atan(d.x,-d.z)*.159154943;
 float high=asin(clamp(h,0.,1.))*.3183099;
 vec2 m=vec2(yaw+.454,.48-high*1.235);
 vec3 blue=texture(clear_sky,m-vec2(0.,.033*noon)).rgb;
 vec3 cloud=texture(monsoon,m+vec2(.015+clock*.00059,0.)).rgb;
 vec3 hazy=texture(veil,m-vec2(.04+clock*.00031,0.)).rgb;
 vec3 twilight_col=texture(twilight,m).rgb;
 float glow=max(0.,dot(d,sun));
 float rim=pow(glow,16.);
 vec3 sunbeam=vec3(1.,.69,.31)*(.195*rim+.36*pow(glow,124.))*(1.-noon*.49);
 vec3 detail=texture(monsoon,vec2(yaw+.674-clock*.00047,.431-high*1.09)).rgb;
 float veil_shadow=smoothstep(.31,.85,detail.b);
 vec3 overcast=clamp((cloud-.55)*1.98+.31,0.,1.)*(.69+.45*veil_shadow);
 vec3 daylight=mix(blue*vec3(.84,.91,1.),overcast,.78-.41*noon);
 daylight=mix(daylight,hazy*vec3(.8,.92,1.),smoothstep(.1,.58,h)*.32);
 daylight+=sunbeam*(1.19-.55*veil_shadow);
 daylight=daylight/(1.+.32*max(vec3(0.),daylight-.33));
 daylight=mix(daylight,twilight_col*vec3(.91,.8,.88)+sunbeam*.72,dusk);
 vec3 color=mix(daylight,mix(cloud,hazy,.18)*vec3(.54,.63,.7),storm);
 vec3 lunar=vec3(.025,.061,.134)+vec3(.21,.246,.26)*pow(1.-h,4.);
 vec2 stars=d.xz/max(.04,h+.09)*186.;
 float star=step(.995,hash(floor(stars)))*(1.-smoothstep(.04,.23,length(fract(stars)-.5)));
 lunar+=star*vec3(.79,.85,.89)*smoothstep(.04,.4,h)*(1.-storm);
 float moon=smoothstep(.99967,.9998,glow);
 lunar+=vec3(.69,.79,.94)*(moon+.27*pow(glow,75.));
 lunar*=.59+cloud*.74;
 color=mix(color,lunar,night);
 float disc=smoothstep(.999815,.99996,glow)+.29*pow(glow,825.);
 color+=vec3(1.,.89,.59)*disc*(1.-storm)*(1.-night);
 if(song>.04 && h>.0){
   // Two twisting curtains wrap continuously over the mountains. Uneven,
   // slender folds move at different speeds along the magnetic horizon.
   float t=clock*.19;
   float a=yaw*6.2831853;
   float ridge=.24+.071*sin(a*4.-t)+.045*sin(a*7.+t*.71);
   float rays=a*13.+1.6*sin(a*7.+h*4.+t)+.42*sin(a*21.-t);
   float grain=.51+.23*cos(rays*5.+t)+.16*sin(rays*13.)+.09*cos(rays*24.-t);
   float y=h-ridge-.036*sin(rays+.7*t);
   float swirl=smoothstep(-.014,.025,y)*exp(-max(0.,y)*(6.8-grain*2.6))*(.72+.28*sin(a*3.+t));
   float fringe=h-.127-.035*sin(5.*a-t*.82)-.021*sin(rays*1.43+t);
   float ribbon=smoothstep(-.015,.033,fringe)*exp(-max(.0,fringe)*11.);
   vec3 lights=mix(vec3(.09,.88,.68),vec3(.42,.29,.88),smoothstep(.0,.27,y));
   vec3 silk=lights*swirl*(.32+grain*.65)+vec3(.07,.46,.54)*ribbon*(.24+grain*.6);
   color+=silk*smoothstep(.02,.18,h)*song*(.46+.54*night);
 }
 COLOR=color+vec3(.34,.44,.57)*lightning;
}
