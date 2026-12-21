shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx, cull_disabled;
uniform sampler2D skin : filter_linear_mipmap, repeat_enable;
uniform sampler2D grain : filter_linear_mipmap, repeat_enable;
uniform float wetness;
uniform float night;
varying vec3 p;
varying vec3 outward;
void vertex(){
 p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 outward=normalize(mat3(MODEL_MATRIX)*NORMAL);
}
void fragment(){
 vec2 planar=p.xz+.52*p.y;
 vec2 pores=texture(grain,planar*.35).rg-.5;
 float fleck=texture(skin,planar*.24+pores*.024).r;
 float patches=texture(skin,planar*.079).g;
 float freckles=smoothstep(.54,.79,fleck)*smoothstep(.24,.62,patches);
 float rim=pow(1.-abs(dot(NORMAL,VIEW)),2.2);
 float underside=1.-smoothstep(-.76,.12,outward.y);
 vec3 pigment=COLOR.rgb*vec3(.92,.91,.82)*(.58+.44*patches+.71*fleck);
 pigment=mix(pigment,vec3(.944,.779,.613),.36*freckles);
 pigment=mix(pigment,vec3(.716,.465,.342)*(.63+.45*fleck),.62*underside);
 ALBEDO=pigment*(1.-.145*wetness);
 EMISSION=pigment*(.04+.19*night)*(.52*rim+.85*underside+.62*freckles);
 NORMAL=normalize(NORMAL+vec3(pores*.42,.0));
 SPECULAR=.28+.16*wetness;
 ROUGHNESS=.87-.39*wetness;
 RIM=.17;RIM_TINT=.81;
}
