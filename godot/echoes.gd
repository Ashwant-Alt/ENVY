extends RefCounted
## Paper lanterns released by a note. Positions are in the world, so players can
## orbit them, pass underneath them or see them reflected in the river.
const Terrain = preload("res://terrain.gd")
const Geometry = preload("res://geometry.gd")
const LIMIT := 42
const DURATION := 10.5

class Lantern:
	var base: Vector3
	var birth: float
	var phase: float
	var forward: Vector3
	var size: float
	var color: Color
	var wind: float
	var lifetime: float = DURATION

var lights: Array[Lantern] = []
var batch := MultiMesh.new()
var glow := ShaderMaterial.new()
var sea: ShaderMaterial
var earth: ShaderMaterial
var sky: ShaderMaterial
var waves: Array[Vector4] = [Vector4(0,0,-99,0),Vector4(0,0,-99,0),Vector4(0,0,-99,0)]
var emitted: int = 0
var previous_trip: int = 0
var previous_reset: int = 0

func build(parent: Node3D, lights_manager: RefCounted) -> void:
	sea = lights_manager.mats.river
	earth = lights_manager.mats.terrain
	sky = lights_manager.sky
	var paper := StandardMaterial3D.new()
	paper.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	paper.vertex_color_use_as_albedo = true
	paper.vertex_color_is_srgb = true
	paper.cull_mode = BaseMaterial3D.CULL_DISABLED
	glow.shader = preload("res://shaders/embers.gdshader")
	var m := Geometry.new({"paper":paper,"embers":glow})
	m.use("paper")
	var bands := [[-.26,.147,"ef7636"],[-.19,.186,"ffb054"],[-.073,.211,"fff5bc"],
		[.104,.213,"ffe093"],[.21,.176,"ffa841"],[.25,.145,"c75b31"]]
	for i in 12:
		var a := Vector3(cos(i*TAU/12.),0,sin(i*TAU/12.))
		var b := Vector3(cos((i+1)*TAU/12.),0,sin((i+1)*TAU/12.))
		for j in bands.size()-1:
			var r: Array = bands[j]
			var t: Array = bands[j+1]
			var v: Vector3 = a*r[1]+Vector3.UP*r[0]
			var w: Vector3 = a*t[1]+Vector3.UP*t[0]
			var shade := Color(r[2]).lerp(Color(t[2]),.5).darkened(.046*(i%2))
			m.quad(v,b*r[1]+Vector3.UP*r[0],b*t[1]+Vector3.UP*t[0],w,shade)
			if i%3==0:
				m.beam(v,w,.007,Color("a94d23"))
	m.tube(Vector3.UP*.245,Vector3.UP*.268,.149,.147,Color("c2612f"),12)
	m.tube(Vector3.DOWN*.269,Vector3.DOWN*.245,.149,.155,Color("6e402d"),12)
	m.oval(Vector3.DOWN*.255,Vector3(.086,.06,.086),Color("fffbc5"),8,5)
	for sign_x in [-1,1]:
		var end := Vector3(sign_x*.049,-.398,.0)
		m.beam(Vector3(.127*sign_x,-.25,.0),end,.012,Color("e3913c"))
		m.beam(end,Vector3(sign_x*.058,-.505,.036),.02,Color("ffaf51"))
	m.use("embers")
	m.quad(Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Color.WHITE,Vector3.BACK,Vector2.ONE)
	batch.transform_format = MultiMesh.TRANSFORM_3D
	batch.use_colors = true
	batch.mesh = m.mesh()
	batch.instance_count = LIMIT
	batch.visible_instance_count = 0
	var holder := MultiMeshInstance3D.new()
	holder.name = "SongLanterns"
	holder.multimesh = batch
	holder.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(holder)

func release(eye: Camera3D, point: Vector2, time: float, response: bool, gentle: bool, sparse: bool = false) -> void:
	var view := eye.get_viewport().get_visible_rect().size
	var ray := eye.project_ray_normal(view*point)
	var origin := eye.global_position
	var forward := -eye.global_transform.basis.z
	var hit := origin + ray*16.
	# Find the first visible surface. A ray above the horizon launches into air.
	for i in 70:
		var p := origin + ray*(1.6+i*.62)
		var floor_level := maxf(-.46,Terrain.floor_y(p.x,p.z))
		if p.y<=floor_level+.15:
			hit=Vector3(p.x,floor_level+.18,p.z)
			break
	var start := origin + ray*clampf(origin.distance_to(hit)*.85,3.25,19.)
	start.y=maxf(start.y,maxf(-.46,Terrain.floor_y(start.x,start.z))+.34)
	waves.pop_back()
	waves.push_front(Vector4(hit.x,hit.z,time,.48 if response else 1.))
	for mat in [sea,earth]:
		for i in 3:mat.set_shader_parameter("echo"+str(i),waves[i])
	for i in (1 if response or gentle or sparse else 3):
		emitted+=1
		var l := Lantern.new()
		l.birth=time+i*.113
		l.phase=emitted*2.39996
		l.size=(.88 if i==0 else .48)*clampf(origin.distance_to(start)*.102,.59,1.42)
		l.size*=.67 if response else 1.
		if sparse:
			l.size*=.72
			l.lifetime=4.35
		l.base=start+(eye.global_transform.basis.x*(1. if i==1 else -1.)*(.58+i*.18)+forward*i*.5 if i>0 else Vector3.ZERO)
		l.forward=forward
		l.wind=.29 if gentle else .92
		l.color=Color("8dfffa") if response else Color.WHITE.lerp(Color("ffd688"),point.x*.72)
		if lights.size()>=LIMIT:lights.pop_front()
		lights.push_back(l)

func update(s: Dictionary, eye: Camera3D) -> void:
	var time: float = s.time
	var trip: int = int(s.get("trip",0))
	var reset := int(s.get("lampReset",0))
	if trip!=previous_trip or reset!=previous_reset:
		lights.clear()
		previous_trip=trip
		previous_reset=reset
		for i in waves.size():
			waves[i]=Vector4(0,0,-99,0)
			for mat in [earth,sea]:mat.set_shader_parameter("echo"+str(i),waves[i])
	var charge: float = s.get("resonance",0.)
	sky.set_shader_parameter("song",charge)
	sea.set_shader_parameter("song",charge)
	# Keep the rider and horizon clear in portrait and during repeated scores.
	var sparse: bool = s.get("repeating",false) or s.get("aspect",1.6)<1.
	for event in s.get("chimes",[]):
		release(eye,Vector2(event[0],event[1]),time,event[2],s.get("gentle",false),sparse)
	while not lights.is_empty() and time-lights[0].birth>=DURATION:
		lights.pop_front()
	var visible := 0
	for l in lights:
		var age := time-l.birth
		if age<=0. or age>=l.lifetime:continue
		var phase := l.phase+age*.84
		var rise := (age*.84+.064*age*age)*l.wind
		var p := l.base+Vector3(sin(phase)*.52+.29*age,rise+.106*sin(phase*2.),cos(phase)*.36)*l.wind
		p+=l.forward*age*.55*l.wind
		p.y=maxf(p.y,Terrain.ground(p.x,p.z)+.47)
		var fade := smoothstep(2.,5.4,eye.global_position.distance_to(p))
		var size := l.size*fade*smoothstep(0.,.29,age)*(1.-smoothstep(l.lifetime*.69,l.lifetime,age))
		if size<.01:continue
		var spin := Basis.from_euler(Vector3(.08*cos(phase),l.phase+age*.24,.094*sin(phase)))
		batch.set_instance_transform(visible,Transform3D(spin.scaled(Vector3.ONE*size),p))
		batch.set_instance_color(visible,l.color)
		visible+=1
	batch.visible_instance_count=visible
