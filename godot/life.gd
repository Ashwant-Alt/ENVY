extends RefCounted
const T=preload("res://terrain.gd")
const G=preload("res://geometry.gd")
var rng=RandomNumberGenerator.new()
var air=ShaderMaterial.new()
var glow=ShaderMaterial.new()
var sky_life
var air_node
var twilight
var birds=[]
var swifts
var wings
var mats
var root

func puff(m,p,k):
	# The vertex program expands this anchor in view space.
	var color=Color(rng.randf(),rng.randf(),0.,k)
	m.quad(p,p,p,p,color,Vector3.BACK,Vector2.ONE)

func build(parent,valley,data):
	root=parent
	rng.seed=334
	mats=valley.get_meta("materials").duplicate()
	air.shader=preload("res://shaders/air.gdshader")
	air.set_shader_parameter("turbulence",valley.get_meta("noise"))
	glow.shader=preload("res://shaders/glow.gdshader")
	mats["air"]=air
	mats["glow"]=glow
	var m=G.new(mats)
	m.use("air")
	for stack in valley.get_meta("chimneys"):
		for j in range(8):puff(m,stack,.0)
	for i in range(56):
		var x=rng.randf_range(69.73,78.17)
		puff(m,Vector3(x,6.88,rng.randf_range(-98.65,-97.72)),.44)
	for i in range(34):
		var z=rng.randf_range(-110.,79.)
		var x=(T.river(z)+rng.randf_range(-7.,7.)) if i<17 else rng.randf_range(-85.,83.)
		puff(m,Vector3(x,maxf(.55,T.ground(x,z))+.62,z),1.)
	air_node=m.place(parent,"DriftingMist")
	air_node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	air_node.layers=16
	air_node.extra_cull_margin=13.
	m=G.new(mats)
	m.use("glow")
	for p in valley.get_meta("lamps"):puff(m,p,0.)
	puff(m,Vector3.UP*1.61,.33)
	for cap in data.caps:
		for j in range(30):
			var a=j*2.397
			var r=cap[2]*rng.randf_range(.72,1.67)
			puff(m,T.at(cap[0]+r*cos(a),cap[1]+r*sin(a),rng.randf_range(.28,cap[2]*1.3)),.63)
	for i in range(72):
		puff(m,Vector3(rng.randf_range(66.,80.),rng.randf_range(7.47,15.3),rng.randf_range(-98.,-91.)),.66)
	for i in range(112):
		puff(m,Vector3(rng.randf_range(-12.,12.),rng.randf_range(.22,5.3),rng.randf_range(-12.,12.)),1.)
	twilight=m.place(parent,"LanternsAndPollen")
	twilight.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	twilight.layers=16
	twilight.extra_cull_margin=100.
	flyers()

func flyers():
	# One shared gliding form and two articulated wings per bird.
	var c=Color("2b363c")
	var m=G.new(mats)
	m.oval(Vector3.ZERO,Vector3(.041,.052,.164),c,8,5)
	m.oval(Vector3(0,.026,-.122),Vector3(.051,.051,.079),c,8,5)
	m.tube(Vector3(0,.02,-.182),Vector3(0,.019,-.234),.023,.001,Color("87735a"),6)
	for a in [-1.,1.]:
		m.tri(Vector3(0,.022,.097),Vector3(a*.084,0,.296),Vector3(0,0,.196),c,Vector3.UP)
	swifts=m.mesh()
	m=G.new(mats)
	var p=Vector3(0,0,-.099)
	var q=Vector3(.194,.046,-.12)
	var r=Vector3(.246,.022,.062)
	var tip=Vector3(.482,-.033,.195)
	m.quad(p,q,r,Vector3(0,0,.104),Color("425053"),Vector3.UP)
	m.tri(q,tip,r,c,Vector3.UP)
	wings=m.mesh()
	sky_life=Node3D.new()
	sky_life.name="Swifts"
	root.add_child(sky_life)
	for i in range(12):
		var body=MeshInstance3D.new()
		body.mesh=swifts
		body.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		sky_life.add_child(body)
		var scale_bird=rng.randf_range(1.02,1.76)
		body.scale=Vector3.ONE*scale_bird
		var pair=[]
		for a in [-1.,1.]:
			var w=MeshInstance3D.new()
			w.mesh=wings
			w.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			w.scale.x=a
			body.add_child(w)
			pair.push_back(w)
		birds.append([body,pair[0],pair[1],i*.377,rng.randf_range(0.,TAU)])

func step(s):
	var t=s.time
	for m in [air,glow]:
		m.set_shader_parameter("clock",t)
		m.set_shader_parameter("night",s.night)
		m.set_shader_parameter("storm",s.storm)
		m.set_shader_parameter("dusk",s.dusk)
	air.set_shader_parameter("mist",s.get("mist",0.))
	glow.set_shader_parameter("companion",Vector3(s.gx,s.gy,s.gz))
	glow.set_shader_parameter("rider",Vector3(s.x,s.y,s.z))
	glow.set_shader_parameter("guide",1. if s.spirit and not s.get("hideSpirit",false) else 0.)
	sky_life.visible=s.night<.74 and s.storm<.91
	if not sky_life.visible:return
	for i in birds.size():
		var a=birds[i]
		var bird=a[0]
		var q=a[3]
		var seed=a[4]
		var theta=t*(.193 if i<7 else -.247)+q*.22+seed*.089
		var p=Vector3(9,16,12) if i<7 else Vector3(39,11,-51)
		var r=24.+3.3*sin(seed*26.)
		bird.position=p+Vector3(r*cos(theta),sin(t*.61+q)*.76+sin(seed*34.)*1.7,.73*r*sin(theta))
		bird.rotation.y=atan2(sin(theta),-.73*cos(theta))+(0. if i<7 else PI)
		bird.rotation.z=.14+.127*sin(theta*2.)
		var flapping=smoothstep(.24,.84,sin(t*1.44+seed))
		var lift=.18+.09*sin(t*5.+q)+.669*flapping*sin(t*22.+seed)
		a[1].rotation.z=-lift
		a[2].rotation.z=lift
