shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, fog_disabled;
varying vec3 tint;
void vertex(){
 vec4 p=MODELVIEW_MATRIX*vec4(0.,0.,0.,1.);
 float s=length(MODEL_MATRIX[0].xyz);
 tint=COLOR.rgb;
 p.xy+=(UV-.5)*3.4*s;
 p.z+=.23*s;
 POSITION=PROJECTION_MATRIX*p;
}
void fragment(){
 float r=2.*length(UV-.5);
 float flare=.42*pow(max(0.,1.-r),3.)+.29*exp(-r*r*30.);
 ALBEDO=mix(vec3(1.,.43,.135),vec3(.18,.96,.82),step(.12,tint.g-tint.r));
 ALPHA=flare;
}
