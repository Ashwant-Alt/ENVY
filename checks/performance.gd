extends SceneTree
# Run with a real video driver to compare scene work at each web quality.
# Headless mode checks that every profile still uses the same scene and poses.
const T=preload("res://terrain.gd")
var game
var failures=0

func check(ok,label):
	if not ok:
		push_error(label)
		failures+=1

func _init():
	call_deferred("run")

func run():
	var headless=DisplayServer.get_name()=="headless"
	var path=ProjectSettings.globalize_path("res://../.build/performance/")
	DirAccess.make_dir_recursive_absolute(path)
	game=load("res://valley.tscn").instantiate()
	root.add_child(game)
	var native=game.native
	var s=native.s
	var terrain=game.valley.get_node("Terrain")
	var cells=0
	for tile in terrain.get_children():
		check(tile.layers==8 and tile.mesh.get_surface_count()==1,"Terrain tile configuration")
		cells+=tile.mesh.surface_get_array_index_len(0)/6
	check(cells==294*302,"The entire original terrain grid must be present")
	var forest=game.valley.get_meta("trunks").size()
	check(forest==356,"Full set of collision trunks")
	print("ENVY terrain: ",terrain.get_child_count()," tiles, ",cells*2," triangles, ",forest," trees")
	for route in ["ridge","skiff","flight"]:
		native.move_to(0 if route=="ridge" else 3 if route=="skiff" else 4)
		if route=="skiff":
			native.toggle_skiff()
			s.z=-63.
			s.x=T.river(s.z)
			native.tilt=.049
		if route=="flight":
			s.flight=true
			s.horse=false
			s.heading=2.57
			s.yaw=2.57
			s.alt=14.
		native.goal_rain=float(route=="skiff")
		s.rain=native.goal_rain
		for level in [4,3,2,1,0,2]:
			s.detail=level
			s.time=1.
			for n in 4:await process_frame
			check(game.env.profile==level,"Graphics selection")
			var simplified=0
			for stand in game.env.stands:
				if stand[4]:simplified+=1
			check(game.env.stands.size()>0,"Baked tree detail levels")
			check(simplified==0 if level==4 else simplified>0,"Distance-aware forest detail")
			check(game.env.solar.shadow_enabled==(level>=2),"Dynamic shadows")
			check(root.msaa_3d==(Viewport.MSAA_2X if level==4 else Viewport.MSAA_DISABLED),"MSAA")
			check(is_equal_approx(root.scaling_3d_scale,1.),"No second pass scaling on a managed surface")
			check(game.env.mirror_view.size.x<=625 and game.env.mirror_view.size.y<=625,"Reflection limit")
			check(game.eye.position.is_finite() and game.traveler.root.transform.is_finite(),"Camera and rider")
			if route=="skiff":
				check(s.boat and game.skiffs.boats[int(s.mooring)].visible,"The Godot skiff must remain visible")
				check(game.env.reflected==(level>0),"River reflections")
			if not headless:
				await RenderingServer.frame_post_draw
				var picture=root.get_texture().get_image()
				check(picture.save_jpg(path+route+str(level)+".jpg",.94)==OK,"Save performance sample")
				var triangles=0.
				var draws=0.
				for i in 18:
					await process_frame
					triangles+=Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)
					draws+=Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
				print("ENVY ",route," ",level," · ",roundi(triangles/18.)," triangles · ",roundi(draws/18.)," draws")
	print("ENVY 18 quality/route combinations, ",failures," failures")
	quit(1 if failures else 0)
