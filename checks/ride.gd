extends SceneTree
# Replay the browser journey's actual poses, including weather and camera.
class Replay:
	var s: Dictionary
	func handle(_event):pass
	func step(_dt):return s

func _init():
	call_deferred("review")

func review():
	var path=ProjectSettings.globalize_path("res://../.build/")
	var snapshots=JSON.parse_string(FileAccess.get_file_as_string(path+"ride.json"))
	var game=preload("res://valley.tscn").instantiate()
	root.add_child(game)
	var replay=Replay.new()
	game.native=replay
	DirAccess.make_dir_recursive_absolute(path+"renders/")
	for index in [0,5,10,16,23,32,43,58,64,67,70,73,79,84,91,99,104,109]:
		replay.s=snapshots[index]
		for j in range(3):await process_frame
		await RenderingServer.frame_post_draw
		var pic=root.get_texture().get_image()
		var output=path+"renders/tour"+str(index)+".png"
		if pic.save_png(output)!=OK:
			quit(1)
			return
	print("ENVY scenic ride frames saved.")
	quit()
