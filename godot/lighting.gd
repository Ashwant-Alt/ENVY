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
var last_photo=0
var reflected=false
var scenes=[]
var stands=[]
var last_grove=Vector3.INF
var song_glow := OmniLight3D.new()
var lantern_nodes=[]
var lantern_points=[]
var lamp_origin=Vector3.INF
var lamp_count=0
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
	var lods=scene.get_meta("distant_meshes",{})
	for child in scene.get_children():
		if child is MultiMeshInstance3D:
			var key=child.name.get_slice("_",0)
			if lods.has(key):
				child.layers=32
				var multi=child.multimesh
				var rows:PackedFloat32Array=multi.get_meta("instances")
				var bounds=Rect2(Vector2(rows[3],rows[11]),Vector2.ZERO)
				for j in range(12,rows.size(),12):
					bounds=bounds.expand(Vector2(rows[j+3],rows[j+11]))
				stands.append([multi,bounds,multi.mesh,lods[key],false])
			scenes.append(child)

func update_groves(eye:Vector3):
	if last_grove.distance_squared_to(eye)<4.:return
	last_grove=eye
	var reach=[27.,39.,56.,79.,1000.][profile]
	for stand in stands:
		var box:Rect2=stand[1]
		var dx=eye.x-clampf(eye.x,box.position.x,box.end.x)
		var dz=eye.z-clampf(eye.z,box.position.y,box.end.y)
		# A different return threshold prevents flicker around a boundary.
		var boundary=reach+(-4. if stand[4] else 4.)
		var distant=dx*dx+dz*dz>boundary*boundary
		if distant!=stand[4]:
			stand[0].mesh=stand[3] if distant else stand[2]
			stand[4]=distant

func adjust(s):
	var new_size=Vector2i(root.get_visible_rect().size)
	# A browser already resized the actual drawing surface. Keep the engine's
	# scale at 1 there, otherwise the scene is filtered and scaled twice.
	var managed=s.has("detail")
	var level=clampi(int(s.get("detail",1 if s.quality=="smooth" else 4 if s.quality=="crisp" else 3)),0,4)
	if new_size==previous_size and level==profile and quality==s.quality:return
	quality=s.quality
	profile=level
	last_grove=Vector3.INF
	previous_size=new_size
	var long_edge=maxi(1,maxi(new_size.x,new_size.y))
	render_scale=1. if managed else minf(1.,[736.,864.,1200.,1376.,2176.][profile]/float(long_edge))
	root.scaling_3d_scale=render_scale
	root.msaa_3d=Viewport.MSAA_2X if profile==4 else Viewport.MSAA_DISABLED
	solar.shadow_enabled=profile>=2
	solar.directional_shadow_max_distance=[25.,30.,38.,56.,84.][profile]
	solar.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL if profile<=2 else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	solar.directional_shadow_blend_splits=profile>=3
	var side=[160.,240.,336.,416.,625.][profile]
	mirror_view.size=Vector2i(maxi(64,roundi(side*new_size.x/long_edge)),maxi(64,roundi(side*new_size.y/long_edge)))
	mirror.far=[65.,83.,105.,164.,235.][profile]
	# Trees use the 32 bit. The lower profiles still reflect the bridge,
	# buildings and characters, without a second forest pass.
	mirror.cull_mask=1 if profile<=1 else 33
	reflected=false
	for obj in scenes:
		if obj.layers==4:
			var small=obj.name.begins_with("flowers") or obj.name.begins_with("ferns")
			obj.visibility_range_end=[22.,29.,37.,48.,70.][profile] if small else [28.,37.,48.,61.,75.][profile]
			var density=[.52,.76,1.,1.,1.][profile]
			obj.multimesh.visible_instance_count=-1 if profile>=2 else maxi(1,ceili(obj.multimesh.instance_count*density))
		elif obj.layers==32:
			obj.visibility_range_end=[116.,137.,166.,194.,207.][profile]
	for item in ["tuft","frond"]:
		mats[item].set_shader_parameter("fade_at",[18.,24.,34.,42.,57.][profile] if item=="tuft" else [15.,19.,24.,32.,39.][profile])
	for item in ["crown","spruce"]:
		mats[item].set_shader_parameter("fade_at",[99.,120.,150.,172.,183.][profile])
	mats.terrain.set_shader_parameter("economy",profile<=1)
	rain_shader.set_shader_parameter("layers",2 if profile<=1 else 3)

func update(s,dt):
	adjust(s)
	update_groves(camera.position)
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
	sky.set_shader_parameter("clock",t)
	sky.set_shader_parameter("sun",sun)
	sky.set_shader_parameter("storm",storm)
	sky.set_shader_parameter("night",night)
	sky.set_shader_parameter("dusk",dusk)
	sky.set_shader_parameter("noon",noon)
	sky.set_shader_parameter("lightning",flash)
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
	var bank=s.cx-preload("res://terrain.gd").river(s.cz)
	var facing=bank*sin(s.yaw)
	var interest=absf(bank)<15. or (absf(bank)<42. and facing<3.) or (s.flight and facing<3. and profile>=2)
	reflection_time+=s.get("frameSeconds",dt)
	if profile>0 and interest and s.active:
		var refresh=[1.,.105,.075,.057,.041][profile]
		if not reflected or reflection_time>=refresh or s.capture!=last_photo:
			last_photo=s.capture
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
	# Keep nearest-light selection off the hot path. Lighting still animates
	# every frame and teleports rebuild the list immediately.
	var count=mini(profile+1,lantern_nodes.size())
	if lamp_origin.distance_squared_to(player)>.64 or lamp_count!=count:
		lamp_origin=player
		lamp_count=count
		var pool=lantern_points.duplicate()
		for i in lantern_nodes.size():
			var light=lantern_nodes[i]
			light.visible=false
			if i>=count:continue
			var closest=-1
			var nearest=25.*25.
			for j in pool.size():
				var d=player.distance_squared_to(pool[j])
				if d<nearest:
					closest=j
					nearest=d
			if closest>=0:
				light.position=pool.pop_at(closest)
				light.visible=true
	for i in count:
		var light=lantern_nodes[i]
		if light.visible:
			var best=player.distance_squared_to(light.position)
			light.light_energy=brightness*(1.16+.1*sin(t*1.83+i*3.5))*(1.-smoothstep(15.,24.,sqrt(best)))
