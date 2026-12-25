extends SceneTree
# Render a link preview from the actual valley. See README for font setup.
const ART = "res://../dist/art/"
const FONTS = "res://../.build/"
var game: Node3D
var title: CanvasLayer

func _init() -> void:
	call_deferred("run")

func word(content: String, top: int, size: int, spacing: int, color: Color, fontfile: String) -> void:
	var base := FontFile.new()
	base.data = FileAccess.get_file_as_bytes(FONTS+fontfile+".ttf")
	assert(not base.data.is_empty(), "Decode the bundled web fonts first.")
	var font := FontVariation.new()
	font.base_font = base
	font.spacing_glyph = spacing
	var label := Label.new()
	label.text = content
	label.add_theme_font_override("font",font)
	label.add_theme_font_size_override("font_size",size)
	label.add_theme_color_override("font_color",color)
	label.add_theme_color_override("font_shadow_color", Color("00131bb3"))
	label.add_theme_constant_override("shadow_outline_size",4)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.position = Vector2(14+spacing/2.,top)
	label.size = Vector2(600,1)
	title.add_child(label)

func typography() -> void:
	title = CanvasLayer.new()
	root.add_child(title)
	var shadow := TextureRect.new()
	var fade := GradientTexture2D.new()
	fade.gradient = Gradient.new()
	fade.gradient.colors = PackedColorArray([Color("031213d5"),Color("06161994"),Color("091b1f00")])
	fade.gradient.offsets = PackedFloat32Array([0.,.46,1.])
	fade.width = 768
	shadow.texture = fade
	shadow.size = Vector2(800,630)
	title.add_child(shadow)
	var emblem := TextureRect.new()
	var logo := Image.new()
	var code := FileAccess.get_file_as_string(ART+"crest.svg")
	logo.load_svg_from_string(code,3.)
	emblem.texture = ImageTexture.create_from_image(logo)
	emblem.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	emblem.size = Vector2(102,69)
	emblem.position = Vector2(263,156)
	title.add_child(emblem)
	word("ENVY",216,146,14,Color("fff7df"),"cinzel")
	word("PLAY THE VALLEY",389,23,8,Color("ffde97"),"inter")

func run() -> void:
	root.size = Vector2i(1200,630)
	root.msaa_3d = Viewport.MSAA_4X
	game = load("res://valley.tscn").instantiate()
	root.add_child(game)
	game.set_process(false)
	var s: Dictionary = game.native.s
	game.native.move_to(0)
	s.time = 26.
	s.quality = "crisp"
	game.native.tilt = .091
	s.night = .65
	s.dusk = .062
	s.resonance = .96
	s.trip = 1
	game._process(.016)
	game.eye.rotation.y += .323
	root.msaa_3d = Viewport.MSAA_4X
	var points := [
		Vector2(.471,.36),Vector2(.521,.494),Vector2(.576,.494),
		Vector2(.673,.402),Vector2(.799,.303),Vector2(.861,.431),Vector2(.943,.52)
	]
	for i in points.size():
		game.echoes.release(game.eye,points[i],s.time-1.7+i*.19,i==3,false)
	s.chimes = []
	game.echoes.update(s,game.eye)
	typography()
	await process_frame
	await process_frame
	await RenderingServer.frame_post_draw
	var image := root.get_texture().get_image()
	if image.get_size()!=Vector2i(1200,630):
		push_error("Unexpected cover dimensions "+str(image.get_size()))
		quit(1)
		return
	var status := image.save_jpg(ProjectSettings.globalize_path(ART+"envy-cover.jpg"),.96)
	print("ENVY preview ",image.get_size()," ",error_string(status))
	quit(status)
