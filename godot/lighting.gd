extends RefCounted

var env=Environment.new()
var solar=DirectionalLight3D.new()
var sky=ShaderMaterial.new()
var shafts=ShaderMaterial.new()
var sunbreak: MeshInstance3D
var rain_shader=ShaderMaterial.new()
var shower=ColorRect.new()
var mirror_view=SubViewport.new()
var mirror=Camera3D.new()
var camera
var world
var mats
var root
var quality=""
var profile=1
var previous_size=Vector2i()
var reflection_time=0.
var reflected=false
var last_settings=""
var exposure=1.
var scenes=[]
var song_glow := OmniLight3D.new()
var lantern_nodes=[]
var lantern_points=[]
var frame_accum=0.
var ticks=0
var render_scale=1.

func build(game,scene,cam,data):
	root=game.get_viewport()
	camera=cam
	world=scene
	mats=world.get_meta("materials")
	var sky_node=WorldEnvironment.new()
	env.background_mode=Environment.BG_SKY
	env.sky=Sky.new()
	env.sky.radiance_size=Sky.RADIANCE_SIZE_64
	env.sky.process_mode=Sky.PROCESS_MODE_REALTIME
	sky.shader=load("res://shaders/sky.gdshader")
	for entry in {"clear_sky":"sky","monsoon":"rain","twilight":"dusk","veil":"clouds"}.keys():
		var image={"clear_sky":"sky","monsoon":"rain","twilight":"dusk","veil":"clouds"}[entry]
		sky.set_shader_parameter(entry,load("res://textures/"+image+".webp"))
	env.sky.sky_material=sky
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.reflected_light_source=Environment.REFLECTION_SOURCE_DISABLED
	env.ambient_light_color=Color("cbdfe6")
	env.ambient_light_energy=.64
	env.fog_enabled=true
	env.fog_mode=Environment.FOG_MODE_EXPONENTIAL
	env.fog_light_color=Color("aac4c9")
	env.fog_density=.0052
	env.fog_sky_affect=0.
	env.fog_sun_scatter=.034
	env.adjustment_enabled=true
	env.adjustment_saturation=.92
	env.adjustment_contrast=1.105
	env.adjustment_brightness=.95
	sky_node.environment=env
	game.add_child(sky_node)
	solar.name="Sun"
	solar.light_color=Color("fff0c2")
	solar.shadow_enabled=true
	solar.shadow_bias=.038
	solar.shadow_normal_bias=1.08
	solar.directional_shadow_max_distance=64
	solar.directional_shadow_mode=DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	solar.directional_shadow_split_1=.32
	solar.directional_shadow_blend_splits=true
	solar.light_angular_distance=.36
	game.add_child(solar)
	shafts.shader=preload("res://shaders/shafts.gdshader")
	shafts.set_shader_parameter("noise_map",world.get_meta("noise"))
	var geometry=preload("res://geometry.gd").new({"haze":shafts})
	geometry.use("haze")
	var cross_valley=Vector3(.627,0,.779)
	for entry in [[-18.,2.,16.,20.,.84],[12.,1.,19.,17.,.74],[-41.,0.,-33.,23.,.91],[24.,0.,-49.,26.,.97],[52.,6.,-82.,14.,.69],[-28.,1.,-4.,8.,.67]]:
		var foot=Vector3(entry[0],entry[1],entry[2])
		var edge=cross_valley*entry[3]
		geometry.quad(foot-edge,foot+edge,foot+edge,foot-edge,Color(entry[4],entry[4],0.),Vector3.UP,Vector2.ONE)
	sunbreak=geometry.place(game,"BreaksInTheClouds")
	sunbreak.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	sunbreak.extra_cull_margin=140.
	sunbreak.layers=16
	var blocking=CanvasLayer.new()
	game.add_child(blocking)
	rain_shader.shader=load("res://shaders/rain.gdshader")
	shower.material=rain_shader
	blocking.add_child(shower)
	shower.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shower.mouse_filter=Control.MOUSE_FILTER_IGNORE
	mirror_view.name="Reflection"
	mirror_view.size=Vector2i(384,216)
	mirror_view.render_target_update_mode=SubViewport.UPDATE_DISABLED
	mirror_view.positional_shadow_atlas_size=0
	mirror_view.disable_3d=false
	mirror_view.world_3d=game.get_world_3d()
	game.add_child(mirror_view)
	mirror.cull_mask=1
	mirror.near=.12
	mirror.far=235.
	mirror_view.add_child(mirror)
	mirror.current=true
	mats.river.set_shader_parameter("picture",mirror_view.get_texture())
	lantern_points=world.get_meta("lamps",[])
	# Light from nearby floating lanterns falls across the rider and river.
	# A single unshadowed source keeps the cost independent of the melody.
	song_glow.name = "LanternGlow"
	song_glow.light_color = Color("ffd597")
	song_glow.omni_range = 7.85
	song_glow.light_specular = .34
	song_glow.omni_attenuation = 1.02
	song_glow.visible = false
	game.add_child(song_glow)
	for i in 3:
		var bulb=OmniLight3D.new()
		bulb.light_color=Color("ffac51")
		bulb.omni_range=5.9
		bulb.omni_attenuation=1.46
		bulb.light_specular=.43
		game.add_child(bulb)
		lantern_nodes.push_back(bulb)
	for child in scene.get_children():
		if child is MultiMeshInstance3D:scenes.append(child)

func adjust(q,dt,running):
	var new_size=Vector2i(root.get_visible_rect().size)
	var resize=new_size!=previous_size or quality!=q
	if resize:
		quality=q
		profile=["smooth","balanced","crisp"].find(q)
		profile=clampi(profile,0,2)
		previous_size=new_size
		solar.directional_shadow_max_distance=[33.,57.,84.][profile]
		solar.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL if profile==0 else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
		root.msaa_3d=[Viewport.MSAA_DISABLED,Viewport.MSAA_DISABLED,Viewport.MSAA_2X][profile]
		var width=[224,400,625][profile]
		mirror_view.size=Vector2i(width,maxi(64,int(width*float(new_size.y)/maxi(1,new_size.x))))
		for obj in scenes:
			if obj.layers==4:obj.visibility_range_end=[39.,61.,75.][profile]
		mats.tuft.set_shader_parameter("fade_at",[26.,44.,57.][profile])
		render_scale=minf(1.,[864.,1376.,2176.][profile]/float(maxi(1,maxi(new_size.x,new_size.y))))
		root.scaling_3d_scale=render_scale
		frame_accum=0.
		ticks=0
	if running and profile==1:
		# Hysteresis prevents isolated shader compilation hitches from changing quality.
		frame_accum+=minf(dt,.14)
		ticks+=1
		if frame_accum>3.2:
			var fps=ticks/frame_accum
			var cap=minf(1.,1376./float(maxi(1,maxi(new_size.x,new_size.y))))
			if fps<32 and render_scale>.6*cap:
				render_scale=maxf(cap*.6,render_scale-.12)
				root.scaling_3d_scale=render_scale
				if fps<24:root.msaa_3d=Viewport.MSAA_DISABLED
			elif fps>54 and render_scale<cap:
				render_scale=minf(cap,render_scale+.05)
				root.scaling_3d_scale=render_scale
			frame_accum=0.
			ticks=0

func update(s,dt):
	adjust(s.quality,s.get("frameSeconds",dt),s.active and not s.paused)
	var t:float=s.time
	var storm:float=s.storm
	var wet:float=s.wet
	var rain:float=s.rain
	var night:float=s.night
	var dusk:float=s.dusk
	var noon:float=s.noon
	var mist:float=s.get("mist",0.)
	var flash:float=s.flash
	var player=Vector3(s.x,s.y,s.z)
	var sun=Vector3(.779,.308+noon*.82-dusk*.131,-.627).normalized()
	var beams=(1.-smoothstep(.16,.71,storm))*(1.-night)*(1.-noon*.59)*(1.-dusk*.37)
	sunbreak.visible=beams>.015 and profile>0
	if sunbreak.visible:
		shafts.set_shader_parameter("clock",t)
		shafts.set_shader_parameter("sunlight",sun)
		shafts.set_shader_parameter("intensity",beams)
		shafts.set_shader_parameter("dusk",dusk)
	solar.look_at(-sun,Vector3.UP)
	solar.light_color=Color("ffe3a6").lerp(Color("fffbeb"),noon).lerp(Color("ffb184"),dusk).lerp(Color("c2dbf7"),storm).lerp(Color("9abfff"),night)
	solar.light_energy=(1.075+noon*.08-dusk*.345)*(1.-storm*.74)*(1.-night*.7)+flash*1.1
	solar.shadow_opacity=(.88-storm*.32)*(1.-night*.11)
	env.ambient_light_color=Color("c2d2e6").lerp(Color("c7c6ea"),dusk).lerp(Color("a8c7dc"),storm).lerp(Color("6384bd"),night)
	env.ambient_light_energy=(.549+noon*.045+storm*.022)*(1.-night*.4)+flash*.33
	env.fog_light_color=Color("869aa4").lerp(Color("edbdab"),dusk).lerp(Color("8ba8b6"),storm).lerp(Color("233f69"),night)
	env.fog_density=.0029+storm*.0068+mist*.022
	env.fog_light_energy=1.02-night*.28
	env.fog_height=2.
	env.fog_height_density=.0+.026*mist
	for k in ["clock","sun","storm","night","dusk","noon","lightning"]:
		sky.set_shader_parameter(k,{"clock":t,"sun":sun,"storm":storm,"night":night,"dusk":dusk,"noon":noon,"lightning":flash}[k])
	for k in ["spruce","crown","silverfir","tuft","frond"]:
		mats[k].set_shader_parameter("wind",storm*.88+.15)
		mats[k].set_shader_parameter("clock",t)
	mats.tuft.set_shader_parameter("rider",player)
	mats.frond.set_shader_parameter("rider",player)
	mats.cliff.set_shader_parameter("wetness",wet)
	mats.cliff.set_shader_parameter("night",night)
	mats.cap.set_shader_parameter("wetness",wet)
	mats.cap.set_shader_parameter("night",night)
	mats.terrain.set_shader_parameter("wetness",wet)
	mats.terrain.set_shader_parameter("rider",Vector4(s.x,s.z,s.heading,1. if s.horse or s.flight else 0.))
	mats.terrain.set_shader_parameter("altitude",s.alt)
	for k in ["terrain","river","falls"]:
		mats[k].set_shader_parameter("night",night)
		mats[k].set_shader_parameter("clock",t)
		mats[k].set_shader_parameter("rain",rain)
	for k in ["falls","river"]:
		mats[k].set_shader_parameter("sun",sun)
		mats[k].set_shader_parameter("storm",storm)
	shower.visible=rain>.016 or flash>.01
	if shower.visible:
		rain_shader.set_shader_parameter("clock",t)
		rain_shader.set_shader_parameter("strength",rain*(1.-s.shelter*.91))
		rain_shader.set_shader_parameter("aspect",float(previous_size.x)/maxi(1,previous_size.y))
		rain_shader.set_shader_parameter("night",night)
		rain_shader.set_shader_parameter("yaw",s.yaw)
		rain_shader.set_shader_parameter("flash",flash)
	var interest=absf(s.x-preload("res://terrain.gd").river(s.z))<39. or s.flight
	reflection_time+=dt
	if profile>0 and interest and s.active:
		if not reflected or reflection_time>.052 or s.photo:
			mirror.fov=camera.fov
			mirror.global_position=Vector3(s.cx,-.96-s.cy,s.cz)
			mirror.rotation=Vector3(-s.pitch,-s.yaw,0)
			mirror_view.render_target_update_mode=SubViewport.UPDATE_ONCE
			reflected=true
			reflection_time=0.
	else:reflected=false
	mats.river.set_shader_parameter("reflection",1. if reflected else 0.)
	mats.river.set_shader_parameter("skiff",Vector4(s.x,s.z,s.heading,s.power if s.boat else 0.))
	var energy: float = s.get("resonance",0.)
	song_glow.visible = energy>.035 and profile>0
	if song_glow.visible:
		var offset := Vector3(2.05+.33*sin(t*.75),3.8+.26*cos(t*1.27),1.42)
		song_glow.position = Vector3(s.x,s.y,s.z)+offset.rotated(Vector3.UP,-s.yaw)
		song_glow.light_energy = (.87+.054*sin(t*2.46))*energy*energy*(.48+.65*night)
	var brightness=.22+.24*storm+.35*dusk+.52*night
	mats.glass.emission_energy_multiplier=brightness
	mats.lamp.emission_energy_multiplier=.8+brightness*.42
	mats.aqua.emission_energy_multiplier=.31+night*.6
	var pool=lantern_points.duplicate()
	for i in lantern_nodes.size():
		var light=lantern_nodes[i]
		var closest=-1
		var best=24.*24.
		for j in range(pool.size()):
			var d=player.distance_squared_to(pool[j])
			if d<best:
				closest=j
				best=d
		light.visible=closest>=0
		if closest>=0:
			light.position=pool.pop_at(closest)
			light.light_energy=brightness*(1.16+.1*sin(t*1.83+i*3.5))*(1.-smoothstep(15.,24.,sqrt(best)))
