extends SceneTree
const G=preload("res://geometry.gd")
const Terrain=preload("res://terrain.gd")
const Land=preload("res://landscape.gd")
const Grove=preload("res://grove.gd")
var mats={}
var world=Node3D.new()

func custom(name,path,settings):
	var m=ShaderMaterial.new()
	m.resource_name=name
	m.shader=load("res://shaders/"+path+".gdshader")
	for k in settings:
		var value=settings[k]
		if value is String:value=load("res://textures/"+value+".webp")
		m.set_shader_parameter(k,value)
	mats[name]=m

func assign(node):
	for item in node.get_children():
		item.owner=world
		assign(item)

func _init():
	call_deferred("run")

func run():
	world.name="Valley"
	var data=JSON.parse_string(FileAccess.get_file_as_string("res://layout.json"))
	mats=G.library()
	custom("terrain","land",{"meadow":"meadow","trail":"road","loam":"earth","stone":"granite","grass_n":"meadow_n","trail_n":"road_n","stormsky":"clouds"})
	custom("cliff","cliff",{"stone":"granite","relief":"granite_n","moss":"meadow"})
	custom("cap","cap",{"skin":"plaster","grain":"plaster_n"})
	custom("river","river",{"sky":"rain","waves":"earth_n"})
	custom("falls","river",{"sky":"rain","waves":"earth_n","falls":1.})
	for t in [["tuft",.054,.34,49.,1.],["frond",.043,.29,39.,1.],["spruce",.048,.265,183.,0.],["crown",.092,.33,173.,0.],["silverfir",.016,.25,285.,0.]]:
		custom(t[0],"leaves",{"foliage":t[0],"amount":t[1],"cutout":t[2],"fade_at":t[3],"grass":t[4]})
	var land=Land.new(mats)
	land.build(world)
	var grove=Grove.new(mats,data,land)
	grove.build(world)
	land.ambient(data,grove.colliders)
	preload("res://village.gd").new(mats,data).build(world)
	var turbulence=FastNoiseLite.new()
	turbulence.seed=335
	turbulence.frequency=.046
	turbulence.fractal_octaves=5
	world.set_meta("noise",ImageTexture.create_from_image(turbulence.get_seamless_image(192,192,false,false,.11)))
	world.set_meta("materials",mats)
	assign(world)
	var packed=PackedScene.new()
	var err=packed.pack(world)
	if err==OK:err=ResourceSaver.save(packed,"res://valley.scn",ResourceSaver.FLAG_COMPRESS)
	print("ENVY baked ",world.get_child_count()," scene nodes. Result ",error_string(err))
	world.free()
	quit(err)
