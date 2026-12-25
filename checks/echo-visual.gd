extends SceneTree
# Exercise the same cue stream used by the web bridge. Omit --headless for renders.
var game: Node3D
var native: RefCounted
var elapsed: float = 0.
var out := ProjectSettings.globalize_path("res://../.build/echo-views/")

func _init() -> void:
	call_deferred("run")

func pose(place: int, tick: float, darkness: float) -> void:
	native.move_to(place)
	var s: Dictionary=native.s
	if place==4:
		s.flight=true
		s.horse=false
		s.x=-11
		s.z=32
		s.heading=.92
		s.yaw=.92
		s.alt=9.
		native.tilt=-.105
	if place==3:
		native.toggle_skiff()
		s.z=-64.
		s.x=preload("res://terrain.gd").river(s.z)
		native.tilt=.049
	s.time=tick
	s.night=darkness
	s.dusk=.19*(1.-darkness)
	s.resonance=.91
	s.trip=place+1

func run() -> void:
	DirAccess.make_dir_recursive_absolute(out)
	game=load("res://valley.tscn").instantiate()
	root.add_child(game)
	native=game.native
	for place in [0,3,4,6]:
		pose(place,26.,.78)
		await process_frame
		for i in 9:
			native.notes.append([.158+.082*i,.424+.11*sin(i*1.42),i%4==3])
			native.s.time+=.176
			await process_frame
		native.s.time+=.39
		await process_frame
		if game.echoes.batch.visible_instance_count<17 or game.echoes.batch.visible_instance_count>42:
			push_error("Unexpected lantern count")
			quit(1)
			return
		for i in game.echoes.batch.visible_instance_count:
			if not game.echoes.batch.get_instance_transform(i).is_finite():
				quit(1)
				return
		if DisplayServer.get_name()!="headless":
			await RenderingServer.frame_post_draw
			var image:=root.get_texture().get_image()
			image.save_jpg(out+str(place)+".jpg",.96)
		print("Place ",place," shows ",game.echoes.batch.visible_instance_count," lanterns.")
	native.s.time+=15.
	await process_frame
	await process_frame
	if game.echoes.batch.visible_instance_count!=0:
		quit(1)
		return
	print("ENVY lanterns pass in the valley, skiff, sky and waterfall.")
	quit()
