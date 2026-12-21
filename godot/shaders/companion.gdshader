shader_type spatial;
render_mode diffuse_lambert_wrap,specular_disabled;
uniform float clock;
uniform float night;
void fragment(){
 float rim=pow(1.-max(0.,dot(NORMAL,VIEW)),2.1);
 float breath=.5+.5*sin(clock*2.);
 vec3 color=mix(COLOR.rgb*vec3(.53,.79,.8),vec3(.89,1.,.94),rim);
 ALBEDO=color;
 EMISSION=vec3(.37,.86,.71)*(.19+.16*night+.06*breath+rim*.63);
}
