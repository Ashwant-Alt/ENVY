shader_type spatial;
render_mode diffuse_burley,cull_disabled;
uniform float clock;
uniform float flutter;
uniform sampler2D fabric:filter_linear_mipmap,repeat_enable;
varying vec2 coords;
void vertex(){
 float v=smoothstep(.0,1.12,-VERTEX.y);
 float p=VERTEX.x*10.6+VERTEX.y*5.8+clock*4.1;
 VERTEX.z+=sin(p)*v*(.023+.078*flutter);
 VERTEX.x+=v*cos(clock*3.1+v)*(.018+.053*flutter);
 NORMAL.x+=v*.26*cos(p);
 coords=VERTEX.xy;
}
void fragment(){
 vec2 grain=texture(fabric,coords*1.2).rg-.5;
 float metallic_thread=step(.53,COLOR.r);
 ALBEDO=COLOR.rgb*(1.+grain.y*.22);
 float embroidery=sin(coords.x*41.+coords.y*5.4)+sin(coords.y*110.);
 ALBEDO*=1.+.032*embroidery;
 NORMAL=normalize(NORMAL+vec3(grain*.22,0.));
 SPECULAR=.29;
 RIM=.26;
 RIM_TINT=.69;
 METALLIC=metallic_thread*.38;
 ROUGHNESS=.87-metallic_thread*.44;
}
