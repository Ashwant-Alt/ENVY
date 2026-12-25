shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform sampler2D meadow : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D trail : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D loam : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D stone : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D grass_n : filter_linear_mipmap, repeat_enable;
uniform sampler2D trail_n : filter_linear_mipmap, repeat_enable;
uniform sampler2D stormsky : source_color, filter_linear_mipmap, repeat_enable;
uniform vec4 rider = vec4(0.);
uniform bool economy=false;
uniform float altitude=0.;
uniform float wetness = .5;
uniform float rain = 0.;
uniform float night = 0.;
uniform float clock = 0.;
uniform vec4 echo0=vec4(0.,0.,-99.,0.);
uniform vec4 echo1=vec4(0.,0.,-99.,0.);
uniform vec4 echo2=vec4(0.,0.,-99.,0.);
float touch_wave(vec4 beat,vec2 point){
 float t=clock-beat.z;
 float d=length(point-beat.xy);
 float ring=abs(d-t*6.);
 return beat.w*(1.-smoothstep(.0,2.6,t))*(1.-smoothstep(.02,.32+t*.6,ring));
}
varying vec3 world;
float hash(vec2 p) {
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void vertex(){world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 p=world.xz;
 vec3 field=texture(meadow,p*.31).rgb;
 vec3 path=texture(trail,p*.21).rgb;
 vec3 soil=texture(loam,p*.33).rgb;
 vec3 rock=texture(stone,(p+world.y*vec2(.45,.8))*.073).rgb;
 float scatter=noise(p*.21)*.58;
 if(economy){scatter+=.42*clamp(.17+field.g*.62+soil.r*.5,0.,1.);}
 else{scatter+=noise(p*.95)*.27+noise(p*5.3)*.15;}
 float route=smoothstep(.19,.79,COLOR.r+(scatter-.5)*.61+(field.g-.45)*.26);
 float gravel=1.-smoothstep(.045,.36,abs(route-.5));
 float coast=smoothstep(.18,.92,COLOR.g+(scatter-.5)*.46);
 float slab=smoothstep(.12,.8,COLOR.b+(scatter-.5)*.68);
 float pasture=noise(p*.051)+.34*scatter;
 vec3 grass=field*mix(vec3(.33,.55,.31),vec3(.825,1.01,.55),pasture*.85);
 grass*=.82+.33*texture(meadow,p*.072).g;
 vec3 dirt=mix(soil*vec3(1.14,1.08,.95),path*vec3(1.16,1.25,1.24),.66+.34*(economy?scatter:noise(p*.14)));
 vec3 base=mix(grass,dirt,route);
 base=mix(base,soil,gravel*.65);
 base=mix(base,mix(soil,rock*.87,scatter),coast);
 base=mix(base,rock*vec3(.59,.69,.74),slab);
 float up_axis=clamp((mat3(INV_VIEW_MATRIX)*NORMAL).y,0.,1.);
 float snowline=world.y+scatter*15.+(rock.r-.5)*22.+up_axis*18.;
 float snow=smoothstep(71.,97.,snowline)*smoothstep(.22,.91,up_axis);
 base=mix(base,vec3(.86,.89,.9)*(.64+.63*rock.b),snow);
 base*=mix(.73,1.24,scatter);
 vec2 normal=mix(texture(grass_n,p*.31).xy,texture(trail_n,p*.21).xy,route)*2.-1.;
 float lens=clamp((wetness-.14)*1.42,0.,1.);
 float water=smoothstep(.42,.63,scatter+.10*(economy?soil.g:noise(p*8.)))*lens*route;
 float ripples=0.;
 if(rain>.01){
   vec2 cell=p*3.8;
   float phase=fract(hash(floor(cell))+clock*1.54);
   float ring=(1.-smoothstep(.015,.053,abs(length(fract(cell)-.5)-phase*.47)))*(1.-phase);
   ripples=rain*ring;
 }
 NORMAL=normalize(NORMAL+mat3(VIEW_MATRIX)*vec3(normal.x,0.,-normal.y)*mix(.6,.07,water)+vec3(.05,.18,.0)*ripples);
 EMISSION=vec3(0.);
 if(water>.001){
   float rim=pow(1.-clamp(dot(NORMAL,VIEW),0.,1.),2.);
   vec3 V=normalize(world-CAMERA_POSITION_WORLD);
   vec3 R=reflect(V,normalize(vec3(normal.x*.13,1.,normal.y*.13)));
   vec3 sky=textureLod(stormsky,vec2(atan(R.x,-R.z)*.159155+.45,.5-asin(clamp(R.y,-1.,1.))*.31831),2.).rgb;
   EMISSION=(sky*(.08+rim*.46)+ripples*.26)*water*(1.-night*.85);
 }
 vec2 offset=p-rider.xy;
 vec2 aim=vec2(sin(rider.z),-cos(rider.z));
 float ds=length(vec2(dot(offset,aim),dot(offset,vec2(aim.y,-aim.x))*(1.+rider.w*.64)));
 float contact=(1.-smoothstep(.06,mix(.58,1.57,rider.w),ds))*(1.-smoothstep(.1,3.,altitude));
 float shade=mix(1.,.42,contact)*COLOR.a;
 // Low patches of cloud shadow slide over the mountain folds.
 float cloudmask=smoothstep(.29,.71,noise(p*.014+clock*vec2(.003,.0015)));
 shade*=mix(.84,1.035,cloudmask);
 EMISSION+=vec3(.057,.064,.076)*snow*(1.-night*.85);
 ALBEDO=base*(1.-.16*wetness-water*.43)*.885*shade;
 EMISSION*=shade;
 if(clock-echo0.z<2.6){
   float rip=touch_wave(echo0,p)+touch_wave(echo1,p)+touch_wave(echo2,p);
   EMISSION+=vec3(1.,.68,.22)*rip*(.25+.76*scatter)*(.45+.55*night);
 }
 ROUGHNESS=clamp(.91-.32*wetness-.48*water,.12,1.);
 SPECULAR=.11+.46*water;
}
