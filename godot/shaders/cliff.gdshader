shader_type spatial;
render_mode cull_disabled,diffuse_burley,specular_schlick_ggx;
uniform sampler2D stone : source_color,filter_linear_mipmap,repeat_enable;
uniform sampler2D moss : source_color,filter_linear_mipmap,repeat_enable;
uniform sampler2D relief : filter_linear_mipmap,repeat_enable;
uniform float wetness;
uniform float night;
varying vec3 p;
varying vec3 orientation;
void vertex(){
 p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 orientation=normalize(mat3(MODEL_MATRIX)*NORMAL);
}
void fragment(){
 // High-frequency grains over larger slabs. World-space projection keeps the
 // seams between neighbouring outcrops continuous, even near vertical walls.
 vec3 w=pow(abs(orientation),vec3(4.));
 w/=max(.001,w.x+w.y+w.z);
 vec2 side1=p.zy*vec2(.12,.246)+p.z*.036;
 vec2 side2=p.xy*vec2(.132,.227)+p.x*.041;
 vec2 ledge=p.xz*.184;
 vec3 slab=texture(stone,side1).rgb*w.x+texture(stone,ledge).rgb*w.y+texture(stone,side2).rgb*w.z;
 vec2 uv=vec2(p.x+.51*p.z,.51*p.y-.23*p.x+.21*p.z);
 vec3 oxide=texture(stone,uv*.078).rgb;
 vec2 bumps=texture(relief,uv*.315).xy-.5;
 vec3 green=texture(moss,uv*.24).rgb;
 float runs=texture(relief,vec2(uv.x*.284,p.y*.036)).r;
 float cracks=smoothstep(.12,.56,slab.r*.74+oxide.r*.48);
 float streaks=smoothstep(.28,.79,runs+.3*oxide.b);
 float growth=smoothstep(.34,.89,orientation.y*.51+oxide.g*.65+.39*runs+green.r*.34-.15);
 vec3 granite=slab*COLOR.rgb*vec3(1.,1.13,1.18)*(.92+.76*oxide.r);
 granite*=mix(.63,1.12,cracks)*(1.-.19*wetness*streaks);
 vec3 clumps=green*vec3(.52,.83,.31)*(.77+.36*streaks);
 ALBEDO=mix(granite,clumps,growth);
 EMISSION=ALBEDO*vec3(.096,.104,.113)*(1.-night*.91);
 NORMAL=normalize(NORMAL+vec3(bumps*.65,0.));
 SPECULAR=.085+.17*wetness*streaks;
 ROUGHNESS=clamp(.9-.29*streaks*wetness+.16*growth,.36,1.);
}
