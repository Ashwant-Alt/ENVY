extends Node3D
const T=preload("res://terrain.gd")
const Lights=preload("res://lighting.gd")
const Native=preload("res://native.gd")
var native
var horse
var skiffs=preload("res://skiff.gd").new()
var dragon
var traveler
var people=preload("res://neighbours.gd").new()
var air=preload("res://life.gd").new()
var echoes=preload("res://echoes.gd").new()
var env=Lights.new()
var eye=Camera3D.new()
var valley
var data
var bridge
var previous_capture=0
var pose
var warmup=true
var opening_trip=0

func _ready():
	data=JSON.parse_string(FileAccess.get_file_as_string("res://layout.json"))
	valley=load("res://valley.scn").instantiate()
	for child in valley.get_children():
		if child is MultiMeshInstance3D:
			var multi=child.multimesh
			var rows=multi.get_meta("instances")
			assert(rows.size()==12*multi.instance_count)
			multi.buffer=rows
	add_child(valley)
	eye.name="Camera"
	eye.near=.07
	eye.far=470
	add_child(eye)
	eye.current=true
	env.build(self,valley,eye,data)
	echoes.build(self,env)
	horse=preload("res://mount.gd").new(valley.get_meta("materials"))
	horse.build(self)
	traveler=preload("res://traveler.gd").new(valley.get_meta("materials"))
	traveler.build(self)
	dragon=preload("res://dragon.gd").new(valley.get_meta("materials"))
	dragon.build(self)
	air.build(self,valley,data)
	people.build(self,valley.get_meta("materials"),data)
	skiffs.build(self,valley.get_meta("materials"))
	if OS.has_feature("web"):
		bridge=JavaScriptBridge.get_interface("EnvyBridge")
	if bridge==null:
		native=Native.new(data,valley.get_meta("trunks"))
	print("ENVY ready with ",valley.get_child_count()," landscape nodes")

func _input(event):
	if native:native.handle(event)

func _process(delta):
	if bridge!=null:
		var raw=bridge.tick(delta)
		if not raw:return
		pose=JSON.parse_string(raw)
	else:
		pose=native.step(delta)
	if pose==null:return
	var s=pose
	var idle=s.paused or not s.active
	Engine.max_fps=12 if idle else 60
	if idle and not warmup:
		if visible and not s.active:visible=false
		return
	visible=true
	eye.position=Vector3(s.cx,s.cy,s.cz)
	eye.rotation=Vector3(s.pitch,-s.yaw,0)
	var aspect=float(get_viewport().size.x)/maxi(1,get_viewport().size.y)
	eye.fov=rad_to_deg(s.zoom)+clampf(1.22-aspect,0.,.85)*15.7
	env.update(s,delta)
	echoes.update(s,eye)
	air.step(s)
	people.step(s)
	horse.animate(s,Vector3(s.x,s.y,s.z),s.gait)
	dragon.animate(s,Vector3(s.x,s.y,s.z),delta)
	skiffs.animate(s,Vector3(s.x,s.y,s.z))
	traveler.animate(s,Vector3(s.x,s.y,s.z),horse,dragon,skiffs)
	valley.get_node("MillSails").rotation.z=-.4-s.time*.24-s.storm*.16
	if warmup:
		warmup=false
		if bridge!=null:finish_startup()
	if bridge!=null and s.get("opening",0)>0 and opening_trip!=s.opening:
		opening_trip=s.opening
		finish_opening(opening_trip)
	if s.capture>previous_capture and OS.has_feature("web"):
		previous_capture=s.capture
		save_photo()

func finish_startup():
	await RenderingServer.frame_post_draw
	bridge.ready(JSON.stringify(valley.get_meta("trunks")))

func finish_opening(id):
	# The initial engine warmup is a different view. Wait through the first
	# swap and any material compilation for the chosen ride before revealing it.
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	if opening_trip==id:bridge.presented(id)

func save_photo():
	await RenderingServer.frame_post_draw
	var image=get_viewport().get_texture().get_image()
	if image:
		var bytes=image.save_jpg_to_buffer(.96)
		JavaScriptBridge.download_buffer(bytes,"ENVY-Willowbank.jpg","image/jpeg")
