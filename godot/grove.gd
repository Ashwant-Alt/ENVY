extends RefCounted
const G=preload("res://geometry.gd")
const T=preload("res://terrain.gd")
var mats
var rng=RandomNumberGenerator.new()
var crowd={}
var colliders=[]
var data
var templates={}
var distant_meshes={}
var landscape

func _init(lib,layout,land):
	mats=lib
	data=layout
	landscape=land
	rng.seed=371011

func roll(a,b):return rng.randf_range(a,b)

func blocked(x,z,r=0.0):
	for o in data.homes:
		if absf(x-o[0])<o[2]*.5+r and absf(z-o[1])<o[3]*.5+r:return true
	for o in data.caps:
		if Vector2(x-o[0],z-o[1]).length()<o[2]*.44+r:return true
	if Vector2((x-73.75)/5.45,(z+97.45)/3.83).length()<1.05:return true
	for jetty in T.DOCKS:
		if absf(x-T.river(jetty)+11.22)<3.25+r and absf(z-jetty)<1.67+r:return true
	if absf(x-18)<3.5+r and absf(z+79)<3.2+r:return true
	if Vector2(x+43,z+16).length()<2.2+r:return true
	if Vector2(x+24,z+62).length()<2.7+r:return true
	return false

func add(k,p,scale,angle):
	var sz=25. if k in ["grass","flowers","ferns"] else 58.
	var key=k+"_"+str(floori(p.x/sz))+"_"+str(floori(p.z/sz))
	if not crowd.has(key):crowd[key]=[k,[]]
	var basis=Basis(Vector3.UP,angle).scaled(scale)
	crowd[key][1].append(Transform3D(basis,p))

func spruce(variant):
	var b=G.new(mats)
	# Bake a second mesh from the very same branch positions. Keep the
	# silhouette and needle textures while dropping twigs smaller than a pixel.
	var far_tree=G.new(mats)
	far_tree.use("bark",.56)
	far_tree.tube(Vector3(0,-.6,0),Vector3(0,10.3,0),.22,.027,Color("ada194"),5,false)
	far_tree.use("spruce")
	b.use("bark",.56)
	b.tube(Vector3(0,-.6,0),Vector3(0,10.3,0),.22,.027,Color("ada194"),8)
	var shade=[Color("315638"),Color("405b36"),Color("35533c")][variant]
	for ring in range(13):
		var f=ring/13.
		var n=5 if ring<9 else 3
		var y=1.7+ring*.65+roll(-.16,.16)
		var radius=pow(1.-f,.73)*2.33
		for j in range(n):
			var a=j*TAU/n+ring*1.57+roll(-.34,.34)
			var r=Vector3(cos(a),0,sin(a))
			var u=Vector3(-sin(a),0,cos(a))
			var p=Vector3(0,y,0)
			var length_b=radius*roll(.64,1.13)
			var end=p+r*length_b+Vector3.UP*length_b*(f*.49-roll(.18,.52))
			var w=length_b*.37+.26
			var color=shade*roll(.75,1.22)*(.72+.50*f)
			if ring<6 and j%2==0:
				b.use("bark")
				b.tube(p,p.lerp(end,.73),.066,.013,Color("776456"),4,false)
			b.use("spruce")
			for sign_x in [-1,1]:
				var side=u*(.89*sign_x)+Vector3.UP*.62
				var norm=(r*.49+Vector3.UP*.82+side*.3).normalized()
				b.quad(p-side*w*.72,end-side*w,end+side*w,p+side*w*.72,color,norm,Vector2.ONE)
				if (sign_x>0)==((j+ring)%2==0):
					far_tree.quad(p-side*w*.84,end-side*w*1.07,end+side*w*1.07,p+side*w*.84,color,norm,Vector2.ONE)
	# Young, tightly clustered leader shoots at the top.
	for i in range(4):
		var d=Vector3(cos(i*.785),0,sin(i*.785))*.48
		var p=Vector3.UP*9.28
		b.quad(p-d,p+Vector3.UP*1.46-d*.5,p+Vector3.UP*1.46+d*.5,p+d,shade,Vector3.UP,Vector2.ONE)
		if i%2==0:
			far_tree.quad(p-d,p+Vector3.UP*1.46-d*.5,p+Vector3.UP*1.46+d*.5,p+d,shade,Vector3.UP,Vector2.ONE)
	distant_meshes["spruce"+str(variant)]=far_tree.mesh()
	return b.mesh()

func tree(variant):
	var b=G.new(mats)
	var far_tree=G.new(mats)
	far_tree.use("bark",.55)
	var base=Vector3(0,-.58,0)
	var lean=Vector3(roll(-.42,.42),3.7,roll(-.2,.4))
	b.use("bark",.55)
	b.tube(base,lean,.29,.17,Color("b9b4a0"),9)
	far_tree.tube(base,lean,.29,.17,Color("b9b4a0"),5,false)
	for i in range(6):
		var angle=i*TAU/6.
		var end=Vector3(cos(angle),-.14,sin(angle))*.96
		b.tube(Vector3.UP*.64,end,.16,.042,Color("a39c87"),6,false)
	var tint=[Color("657a39"),Color("3b603b"),Color("819549")][variant]
	for j in range(11):
		var angle=j*2.39
		var side=Vector3(cos(angle),0,sin(angle))
		var p=lean*.72+Vector3(0,j*.17,0)
		var elbow=p+side*roll(.57,1.04)+Vector3.UP*.71
		var tip=elbow+side*roll(.5,1.28)+Vector3.UP*(.51+j*.18)
		b.use("bark",.7)
		b.tube(p,elbow,.14,.084,Color("ad9e88"),6)
		b.tube(elbow,tip,.086,.026,Color("968473"),6)
		b.tube(elbow,tip.lerp(elbow,.36)+Vector3.UP*.75-side*.45,.06,.012,Color("998c70"),5,false)
		b.use("crown")
		far_tree.use("bark",.7)
		far_tree.tube(p,tip,.134,.024,Color("ad9e88"),3,false)
		far_tree.use("crown")
		for k in range(8):
			var theta=roll(0,TAU)
			var n=Vector3(cos(theta),roll(-.51,1.6),sin(theta)).normalized()
			var u=n.cross(Vector3.UP).normalized()*roll(.66,1.42)
			var v=n.cross(u)*roll(.83,1.18)
			var center=tip+n*roll(.31,1.0)
			var col=tint*(.73+j*.029)*roll(.77,1.12)
			b.quad(center-u-v,center+u-v,center+u+v,center-u+v,col,n,Vector2.ONE)
			if k<6:
				far_tree.quad(center-u-v,center+u-v,center+u+v,center-u+v,col,n,Vector2.ONE)
	distant_meshes["tree"+str(variant)]=far_tree.mesh()
	return b.mesh()

func distant():
	var b=G.new(mats)
	b.use("silverfir")
	for i in range(3):
		var dir=Vector3(cos(i*PI/3),0,sin(i*PI/3))*2.51
		var a=Vector3.DOWN*.64
		var c=Vector3.UP*10.67
		b.quad(a-dir,a+dir,c+dir,c-dir,Color("203931"),Vector3(.32,.84,.45).normalized(),Vector2.ONE)
	return b.mesh()

func tuft(flowers):
	var b=G.new(mats)
	b.use("tuft")
	for j in range(3):
		var side=Vector3(cos(j*PI/3),0,sin(j*PI/3))*.54
		b.quad(-side-Vector3.UP*.04,side-Vector3.UP*.04,side+Vector3.UP*.49,-side+Vector3.UP*.49,Color("6f863c")*roll(.88,1.19),Vector3.UP,Vector2.ONE)
	if flowers:
		b.use("flower")
		for j in range(7):
			var c=Vector3(roll(-.43,.43),roll(.31,.61),roll(-.38,.38))
			var origin=Vector3(c.x*.7,0,c.z*.7)
			var stem=Color("557134")
			var stem_d=Vector3(.005,0,.003)
			b.quad(origin-stem_d,origin+stem_d,c+stem_d*.44,c-stem_d*.44,stem,Vector3.UP)
			var petal=[Color("f4deb6"),Color("e8af4f"),Color("b6a2cb"),Color("f1eacb")][j%4]
			var tilt=Basis(Vector3.UP,j*2.16)*Basis(Vector3.RIGHT,.47+sin(6.89*j)*.37)
			var n=tilt.y
			var side=tilt.x
			var up=tilt.z
			var leaves=5+j%3
			var radius=.027+.006*sin(j*3.31)
			for k in range(leaves):
				var a=TAU*k/leaves
				var dir=(side*cos(a)+up*sin(a))
				var cross_dir=dir.cross(n)*radius*.29
				var mid=c+dir*radius*.64+n*.004
				var edge=c+dir*radius+n*.009
				b.quad(c,mid-cross_dir,edge,mid+cross_dir,petal*(.92+.081*sin(a)),n)
			b.tri(c-side*.009+up*.007+n*.005,c+side*.009+up*.007+n*.005,c-up*.011+n*.005,Color("ce8c24"),n)
	return b.mesh()

func fern() -> ArrayMesh:
	var b=G.new(mats)
	b.use("frond")
	for i in range(12):
		var a=TAU*i/12.
		var side=Vector3(cos(a),0,sin(a))
		var across=Vector3(-sin(a),0,cos(a))
		var h=roll(.28,.56)
		var l=roll(.28,.57)
		var tint=Color("688236")*roll(.74,1.29)
		var w=across*l*.28
		for j in range(5):
			var t=j*.25
			var p=side*(l*t*(.34+.66*t))+Vector3.UP*h*(2.37*t-1.67*t*t)
			var axis=side*l*(.34+1.32*t)+Vector3.UP*h*(2.37-3.34*t)
			var n=across.cross(axis).normalized()
			var k=b.current.pos.size()
			b.vertex(p-w,n,Vector2(0,1.-t),tint*(.68+.39*t))
			b.vertex(p+w,n,Vector2(1,1.-t),tint*(.74+.42*t))
			if j>0:b.current.tris.append_array([k-2,k,k-1,k-1,k,k+1])
	return b.mesh()

func plant_tree(x,z,h,fir):
	var p=T.at(x,z,-.06)
	var k=("spruce" if fir else "tree")+str(rng.randi_range(0,2))
	add(k,p,Vector3(h*roll(.88,1.14),h,h),roll(0,TAU))
	colliders.append([snappedf(x,.01),snappedf(z,.01),snappedf(h*(.22 if fir else .32),.01)])

func build(world):
	for i in range(3):
		templates["tree"+str(i)]=tree(i)
		templates["spruce"+str(i)]=spruce(i)
	templates.silhouette=distant()
	templates.grass=tuft(false)
	templates.flowers=tuft(true)
	templates.ferns=fern()
	for p in [[-28.,43.,1.2],[-29.,49.,1.34],[-17.3,56.9,1.52],[-6.,31.,.86],
			[15.,25.,1.01],[18.,8.,1.15],[-4.3,-5.,1.07],[18.,-20.,1.19],
			[22.,-27.,1.02],[12.,-51.,1.4],[49.,-34.,.98],[-29.,-62.,1.25]]:
		plant_tree(p[0],p[1],p[2],false)
	var points=[]
	for i in range(970):
		var x=roll(-96,97)
		var z=roll(-112,83)
		var p=Vector2(x,z)
		if T.path(x,z)<1.82 or absf(x-T.river(z))<13.6 or blocked(x,z,2.1):continue
		if x>-17 and x<22 and z>-19 and z<44:continue
		if x> -31 and x<1 and z>22 and z<59:continue
		if x>46 and x<81 and z< -51:continue
		if p.distance_to(Vector2(-38,-7))<11 or p.distance_to(Vector2(-24,-58))<8:continue
		if p.distance_to(Vector2(18,-79))<6 or abs(z+43)<4.4 and x>12:continue
		var clash=false
		for other in points:
			if other.distance_to(p)<3.26:
				clash=true
				break
		if clash:continue
		points.append(p)
		var h=roll(.51,1.47)
		if i%3==0 and absf(x)>46:
			add("silhouette",T.at(x,z),Vector3.ONE*h,roll(0,TAU))
		else:
			plant_tree(x,z,h,roll(0,1)>.2)
	for i in range(3300):
		var x=roll(-184,184)
		var z=roll(-205,163)
		if absf(x)<94 and absf(z+14.)<97:continue
		if absf(x-T.river(z))<13:continue
		var y=landscape.mountain(x,z)
		if y>49 or y< -1:continue
		var height=roll(.42,1.15)
		add("silhouette",Vector3(x,y-1.48,z),Vector3.ONE*height,roll(0,TAU))
	for i in range(24100):
		var x=roll(-93,93)
		var z=roll(-110,81)
		if i<6500:
			z=roll(-95,61)
			x=(T.road(z) if i<4100 else T.river(z)-12.7)+roll(-5.8,5.8)
		if i<2100:
			z=roll(41,57)
			x=roll(-34,-8)
		var edge=T.path(x,z)
		var bank=absf(x-T.river(z))
		if edge<.12 or bank<11.2 or blocked(x,z,.12):continue
		var size=roll(.62,1.69)*(.91+sin(x*.38+z*.32)*.23)
		if edge<1.22:size*=.71
		if bank<13:size*=1.52
		var k="flowers" if rng.randf()<(.21 if edge<2.5 else .06) else "grass"
		if i%23==0:k="ferns"
		add(k,T.at(x,z,-.049),Vector3(size*1.4,size*.81,size*1.35),roll(0,TAU))
	# Low foliage at the cascade and old firs against the skyline.
	for i in range(58):
		var x=roll(61.3,82.3)
		var z=roll(-101.,-91.)
		if x>68.35 and x<79.3:continue
		if T.path(x,z)<.16:continue
		add("ferns",T.at(x,z,-.09),Vector3.ONE*roll(1.42,3.32),roll(0,TAU))
	for entry in [[63.,-98.,.82],[66.,-101.,1.18],[62.15,-94.7,.68],[81.,-96.,.82],[79.,-98.,1.25],[80.4,-91.,.94]]:
		plant_tree(entry[0],entry[1],entry[2],true)
	for key in crowd:
		var name=crowd[key][0]
		var transforms=crowd[key][1]
		var mult=MultiMesh.new()
		mult.transform_format=MultiMesh.TRANSFORM_3D
		mult.mesh=templates[name]
		mult.instance_count=transforms.size()
		# Headless Godot has no render server buffer. Store the 3x4 rows with the
		# resource and submit one contiguous buffer when a real device is ready.
		var rows=PackedFloat32Array()
		for tr in transforms:
			var b=tr.basis
			var p=tr.origin
			rows.append_array([b.x.x,b.y.x,b.z.x,p.x,b.x.y,b.y.y,b.z.y,p.y,b.x.z,b.y.z,b.z.z,p.z])
		mult.set_meta("instances",rows)
		var obj=MultiMeshInstance3D.new()
		obj.multimesh=mult
		obj.name=key
		world.add_child(obj)
		if name in ["grass","ferns","flowers","silhouette"]:
			obj.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if name in ["grass","ferns","flowers"]:
			obj.visibility_range_end=69
			obj.layers=4
		elif name!="silhouette":obj.visibility_range_end=207
	world.set_meta("trunks",colliders)
	world.set_meta("distant_meshes",distant_meshes)
	print("ENVY planted ",colliders.size()," mature trees in ",crowd.size()," batches")
