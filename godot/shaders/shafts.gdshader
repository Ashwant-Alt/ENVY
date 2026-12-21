shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,blend_add,fog_disabled;
uniform sampler2D noise_map : filter_linear_mipmap,repeat_enable;
uniform vec3 sunlight;
uniform float intensity;
uniform float clock;
uniform float dusk;
varying vec3 offset;
varying float opacity;
void vertex(){
 // Each strip follows the light in world space. Foreground scenery and
 // trees occlude the haze through the ordinary depth buffer.
 vec3 base=VERTEX;
 vec3 p=base+sunlight*(1.-UV.y)*133.;
 p.xz+=vec2(.627,.779)*sin(clock*.047+COLOR.r*8.)*2.9;
 offset=p-CAMERA_POSITION_WORLD;
 VERTEX=p;
 opacity=COLOR.g;
}
void fragment(){
 vec3 gaze=normalize(offset);
 float front=clamp(dot(gaze,sunlight),0.,1.);
 float edge=smoothstep(0.,.29,UV.x)*(1.-smoothstep(.71,1.,UV.x));
 float taper=smoothstep(.0,.29,UV.y)*(1.-smoothstep(.79,1.,UV.y));
 float x=UV.x+clock*.00136;
 float broad=texture(noise_map,vec2(x*.63,opacity+clock*.0019)).r;
 float fine=texture(noise_map,vec2(x*2.07,.583+opacity*.2+clock*.0025)).r;
 float shade=smoothstep(.29,.76,.66*broad+.34*fine);
 float depth=smoothstep(7.,32.,length(offset));
 ALBEDO=mix(vec3(1.,.805,.532),vec3(1.,.497,.253),dusk);
 ALPHA=intensity*opacity*depth*edge*taper*(.02+.14*shade)*pow(front,3.2);
}
