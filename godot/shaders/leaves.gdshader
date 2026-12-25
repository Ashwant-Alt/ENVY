shader_type spatial;
render_mode cull_disabled,diffuse_lambert_wrap,specular_disabled;
uniform sampler2D foliage:filter_linear_mipmap,repeat_disable;
uniform float wind=.14;
uniform float clock=.0;
uniform float amount=.05;
uniform float cutout=.36;
uniform float backlit=.13;
uniform float fade_at=135.;
uniform float grass=0.;
uniform vec3 rider=vec3(0.);
varying float visibility;
void vertex(){
 vec3 world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 float sway=sin(clock*1.1+world.z*.41+world.x*.63)+.6*sin(clock*1.9+world.z*.75);
 float height=1.-UV.y;
 vec3 move=vec3(sway,.11,.33*sway)*(.35+wind)*amount;
 if(grass>.5){
   vec2 away=world.xz-rider.xz;
   if(dot(away,away)<256.){
     vec2 path=rider.xz-CAMERA_POSITION_WORLD.xz;
     float ahead=clamp(dot(away+path,path)/max(.001,dot(path,path)),0.,1.);
     vec2 near_path=away+(1.-ahead)*path;
     float brush=(1.-smoothstep(.21,1.16,length(near_path)))*(1.-smoothstep(.4,2.9,abs(world.y-mix(CAMERA_POSITION_WORLD.y,rider.y,ahead))));
     float press=max(brush,1.-smoothstep(.18,1.08,length(away)));
     move.xz+=clamp(mix(away,near_path,brush),vec2(-.66),vec2(.66))*press*.72;
     move.y-=press*.30;
   }
 }
 VERTEX+=transpose(mat3(MODEL_MATRIX))*move*mix(.26,1.,height)/max(.06,dot(MODEL_MATRIX[1].xyz,MODEL_MATRIX[1].xyz));
 float dist=distance(world,CAMERA_POSITION_WORLD);
 visibility=(1.-smoothstep(fade_at*.78,fade_at,dist))*smoothstep(.67,grass>.5?2.26:1.65,dist);
}
void fragment(){
 vec4 a=texture(foliage,UV);
 ALPHA=a.a*visibility;
 ALPHA_SCISSOR_THRESHOLD=cutout;
 vec3 leaf=COLOR.rgb*mix(.24,1.31,a.r);
 if(grass>.5)leaf*=mix(.46,1.14,1.-UV.y);
 ALBEDO=leaf;
 NORMAL=normalize(mat3(VIEW_MATRIX)*vec3(.06,.99,.03)+NORMAL*.65);
 ROUGHNESS=.93;
 BACKLIGHT=leaf*backlit;
}
