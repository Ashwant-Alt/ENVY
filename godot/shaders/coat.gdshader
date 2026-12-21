shader_type spatial;
render_mode diffuse_burley,specular_schlick_ggx,cull_disabled;
uniform sampler2D hair:filter_linear_mipmap,repeat_enable;
uniform float wetness=.42;
uniform float light=1.;
varying vec3 object_position;
void vertex(){object_position=VERTEX;}
void fragment(){
 vec3 p=object_position;
 vec2 uv=vec2(p.z+p.x*.7,p.y+p.x*.4);
 vec2 direction=texture(hair,uv*vec2(.68,1.25)).rg-.5;
 float grain=texture(hair,(uv+direction*.009)*vec2(2.13,5.55)).g;
 float coat=mix(1.,.88,wetness);
 vec3 tint=mix(vec3(.87,.73,.7),vec3(1.24,1.16,1.09),clamp(grain+.52*direction.x,0.,1.));
 float sheen=pow(1.-max(.0,dot(NORMAL,VIEW)),2.);
 float dapple=texture(hair,uv*vec2(.48,.79)).r;
 ALBEDO=COLOR.rgb*coat*tint*mix(.83,1.23,dapple);
 EMISSION=COLOR.rgb*vec3(.29,.27,.26)*(.52+sheen)*(.78+grain*.49)*light;
 NORMAL=normalize(NORMAL+vec3(direction*.16,0.));
 SPECULAR=.37+.18*wetness;
 ROUGHNESS=.54-.22*wetness;
 RIM=.52;
 RIM_TINT=.53;
}
