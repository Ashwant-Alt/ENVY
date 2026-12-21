extends SceneTree
# Automated in-engine benchmark and sample renders. Run with a real 3D driver.
# Use --headless for a deterministic sweep through the scene without a GPU.
var game
var output=ProjectSettings.globalize_path("res://../.build/renders/")
var dummy
var count=0
func _init():
	call_deferred("review")

func review():
	dummy=DisplayServer.get_name()=="headless"
	DirAccess.make_dir_recursive_absolute(output)
	game=load("res://valley.tscn").instantiate()
	root.add_child(game)
	var initial=Time.get_ticks_msec()
	var native=game.native
	var s=native.s
	print("Test target ",root.size," on ",RenderingServer.get_video_adapter_name())
	var file=FileAccess.open(output+"trunks.json",FileAccess.WRITE)
	file.store_string(JSON.stringify(native.trees))
	file.close()
	for tag in ["ridge","town","bridge","dock","roost","bluffs","falls","mill","glide","rain","moon","smooth","skiff","arch","landing"]:
		var index=count if count<8 else [4,1,5,0,3,3,3][count-8]
		native.move_to(index)
		s.time=.47
		s.quality="smooth" if tag=="smooth" else "balanced"
		s.night=float(tag=="moon")
		native.goal_rain=float(tag=="rain")
		s.rain=native.goal_rain
		if tag in ["skiff","arch","landing"]:
			native.toggle_skiff()
			s.z={"skiff":-63.,"arch":-45.,"landing":-2.}[tag]
			s.x=preload("res://terrain.gd").river(s.z)
		if tag=="glide":
			s.flight=true
			s.heading=2.57
			s.yaw=2.57
			native.tilt=-.13
			s.alt=14.
		for n in (3 if dummy else 9):await process_frame
		if not dummy:
			await RenderingServer.frame_post_draw
			var pic=root.get_texture().get_image()
			pic.save_png(output+tag+".png")
		var start=Time.get_ticks_usec()
		var frames=6 if dummy else (85 if tag in ["ridge","town","glide","smooth"] else 18)
		for n in frames:
			await process_frame
			if not (game.eye.position.is_finite() and game.horse.root.transform.is_finite() and game.traveler.root.transform.is_finite() and game.dragon.root.transform.is_finite()):
				push_error("Invalid pose in "+tag)
				quit(1)
				return
			if s.flight:native.s.heading+=.005
		var elapsed=Time.get_ticks_usec()-start
		print("%s  %.2f fps   draws %s   triangles %s   %.2f scale" % [tag,1000000.*frames/maxi(1,elapsed),Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME),root.scaling_3d_scale])
		count+=1
	print("Finished ",count," shots in ",(Time.get_ticks_msec()-initial)*.001," s")
	quit()
