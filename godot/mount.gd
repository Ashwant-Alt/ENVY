extends RefCounted
# The horse faces -Z. All limb origins are joints, with independent lower
# legs, fetlocks, neck and tail. Legs are posed against the local terrain.
const G=preload("res://geometry.gd")
const T=preload("res://terrain.gd")
const BAY=Color("70402b")
const DARK=Color("49271b")
const LEATHER=Color("442919")
const LIGHT=Color("8a5934")
const HAIR=Color("211817")
const SHADOW=Color("170f0e")
const BRASS=Color("c09145")
const LINEN=Color("a88655")
const GREEN=Color("204d40")
const X=Vector3.RIGHT
const Y=Vector3.UP
const Z=Vector3.BACK
var mats
var root
var body
var neck
var tail
var legs=[]

func _init(lib):
	mats=lib.duplicate()
	var coat=ShaderMaterial.new()
	coat.shader=preload("res://shaders/coat.gdshader")
	coat.set_shader_parameter("hair",preload("res://textures/bark_n.webp"))
	mats.plain=coat
func build(parent):
	root=Node3D.new()
	root.name="Juniper"
	parent.add_child(root)
	var m=G.new(mats)
	# A single swept torso joins the chest, barrel and hindquarters.
	m.loft(Vector3.ZERO,[
		[-.946,.087,.112,0,-1.19],[-.855,.243,.274,0,-1.227],
		[-.68,.338,.373,0,-1.284],[-.53,.367,.409,0,-1.29],
		[-.36,.399,.41,0,-1.26],[-.13,.417,.392,0,-1.224],
		[.05,.398,.368,0,-1.239],[.31,.332,.332,0,-1.285],
		[.49,.381,.335,0,-1.331],[.64,.399,.359,0,-1.313],
		[.82,.364,.354,0,-1.308],[.967,.274,.296,0,-1.316],[1.039,.156,.199,0,-1.309],
		[1.064,.026,.075,0,-1.322]],BAY,26,Basis(X,PI*.5))
	for side in [-1,1]:
		m.oval(Vector3(side*.213,1.22,.683),Vector3(.203,.413,.341),BAY,16,11,Basis(X,-.21))
		m.oval(Vector3(side*.203,1.213,-.58),Vector3(.157,.346,.22),BAY,14,9,Basis(X,.26))
	m.use("cloth")
	m.oval(Vector3(0,1.559,.024),Vector3(.418,.105,.565),GREEN,22,7)
	for side in [-1,1]:
		var x=.378*side
		m.box(Vector3(x,1.428,.038),Vector3(.061,.35,.934),GREEN,Basis(Z,side*.11))
		m.use("metal")
		m.box(Vector3(x*1.14,1.28,.038),Vector3(.018,.022,.91),BRASS)
		m.use("cloth")
		m.box(Vector3(x*1.094,1.38,.27),Vector3(.23,.34,.364),LEATHER)
		m.oval(Vector3(x*1.116,1.535,.27),Vector3(.141,.068,.194),LIGHT,12,7)
		for z in [.18,.363]:
			m.box(Vector3(x*1.42,1.397,z),Vector3(.034,.321,.031),DARK)
			m.use("metal")
			m.box(Vector3(x*1.46,1.398,z),Vector3(.018,.061,.048),BRASS)
			m.use("cloth")
		m.tube(Vector3(x,1.57,-.103),Vector3(x*1.16,1.06,-.253),.019,.022,LEATHER,6)
		m.use("metal")
		m.tube(Vector3(x*1.16,.998,-.329),Vector3(x*1.16,.998,-.153),.022,.022,BRASS,7)
		m.use("cloth")
	m.oval(Vector3(0,1.626,.015),Vector3(.347,.074,.357),LEATHER,15,6)
	m.oval(Vector3(0,1.659,.294),Vector3(.336,.11,.095),LIGHT,16,7)
	m.tube(Vector3(-.479,1.629,.526),Vector3(.479,1.629,.526),.116,.116,LINEN,16)
	for sx in [-.36,.36]:
		m.tube(Vector3(sx-.019,1.629,.526),Vector3(sx+.019,1.629,.526),.124,.124,LEATHER,14)
	body=m.place(root,"Barrel")
	build_neck()
	build_tail()
	for sx in [-1,1]:
		for fore in [true,false]:
			build_leg(sx,fore)
	return root

func build_neck():
	var m=G.new(mats)
	m.loft(Vector3.ZERO,[
		[-.18,.262,.396,0,.04],[.013,.289,.398,0,.036],[.199,.266,.371,0,-.029],
		[.382,.226,.323,0,-.103],[.55,.171,.248,0,-.194],
		[.716,.129,.195,0,-.291],[.81,.137,.155,0,-.38]],BAY,19)
	# The poll, cheek and nasal bridge are distinct volumes.
	m.loft(Vector3(0,.748,-.437),[
		[-.56,.112,.11,0,-.237],[-.49,.114,.116,0,-.221],
		[-.303,.116,.131,0,-.142],[-.19,.145,.171,0,-.093],
		[-.082,.163,.199,0,-.036],[.038,.157,.171,0,0],
		[.114,.111,.131,0,.008],[.146,.061,.068,0,.024]],BAY,18,Basis(X,.27))
	m.oval(Vector3(0,.291,-.812),Vector3(.131,.129,.138),DARK,16,9)
	m.oval(Vector3(0,.245,-.832),Vector3(.117,.069,.126),HAIR,13,7)
	for sign_x in [-1,1]:
		var x=sign_x*.135
		m.oval(Vector3(x*.63,.644,-.395),Vector3(.091,.135,.157),BAY,12,8)
		m.oval(Vector3(x*1.08,.699,-.54),Vector3(.035,.041,.052),HAIR,11,7)
		m.oval(Vector3(x*1.25,.707,-.552),Vector3(.012,.019,.026),SHADOW,9,6)
		m.oval(Vector3(x*1.328,.719,-.557),Vector3.ONE*.006,LINEN,6,4)
		m.oval(Vector3(x*.687,.317,-.9),Vector3(.028,.048,.036),SHADOW,9,6)
		m.loft(Vector3(x*.648,.838,-.399),[[0,.041,.055],[.084,.05,.066,sign_x*.023,-.013],[.173,.026,.044,sign_x*.04,-.024],[.218,.004,.007,sign_x*.052,-.033]],DARK,9)
		m.oval(Vector3(x*.89,.966,-.468),Vector3(.018,.073,.016),HAIR,8,5,Basis(Z,-sign_x*.19))
		var bit=Vector3(x*.98,.331,-.76)
		m.use("cloth")
		m.tube(bit,Vector3(x*1.26,.722,-.399),.0145,.017,LEATHER,6)
		m.tube(Vector3(x*1.26,.722,-.399),Vector3(x*.96,.847,-.345),.018,.02,LEATHER,6)
		m.tube(bit,Vector3(x*1.49,.283,-.337),.011,.011,DARK,5)
		m.tube(Vector3(x*1.49,.283,-.337),Vector3(x*1.68,.548,.328),.011,.011,DARK,5)
		m.use("metal")
		m.oval(bit,Vector3(.023,.042,.042),BRASS,8,6)
		m.oval(Vector3(x*1.28,.72,-.4),Vector3.ONE*.022,BRASS,7,4)
		m.use("plain")
	m.tube(Vector3(-.119,.377,-.847),Vector3(.119,.377,-.847),.021,.021,LEATHER,8)
	m.oval(Vector3(0,.686,-.626),Vector3(.031,.104,.016),LINEN,9,6,Basis(X,.41))
	# Fine layered locks, tapered at the ends.
	for j in range(26):
		var t=j/25.
		var c=Vector3(.02*sin(j*6.3),.87-t*.53,-.343+.592*t)
		var k=c+Vector3(.058+.05*sin(j*2.47),-.054,.069)
		var d=c+Vector3(.159+sin(j*2.02)*.04,-.24-.076*cos(j*2.78),.131)
		m.tube(c,k,.042,.051,HAIR,6,false)
		m.tube(k,d,.051,.006,HAIR*clampf(.95+.28*sin(j*3.41),.64,1.17),6,false)
	m.oval(Vector3(0,.803,-.553),Vector3(.087,.12,.053),HAIR,10,7,Basis(X,.24))
	neck=m.place(body,"Neck",Vector3(0,1.296,-.68))

func build_tail():
	var m=G.new(mats)
	for i in range(17):
		var a=i*2.4
		var col=HAIR*(.76+.19*sin(i*.73))
		var p=Vector3(.052*cos(a),0,.048*sin(a))
		for j in range(1,7):
			var t=j/6.
			var end=Vector3(.063*cos(a)+.046*t*cos(a+t*3.4),-t*(1.14+.115*sin(a)),.26*(1.-exp(-t*8.))+.06*sin(a)+t*.1)
			m.tube(p,end,.044*(1.-.6*t),.042*(1.-.99*t*t),col,5,false)
			p=end
	tail=m.place(body,"Tail",Vector3(0,1.53,.978))

func build_leg(side,front):
	var m=G.new(mats)
	var length_upper=.637 if front else .697
	var length_lower=.553 if front else .564
	var offset=Vector3(side*(.223 if front else .243),1.229 if front else 1.24,-.603 if front else .68)
	var sign_z=-1 if front else 1
	m.loft(Vector3.ZERO,[[-length_upper,.068,.072],[-length_upper+.078,.076,.073],
		[-.366,.08 if front else .119,.102 if front else .136,0,-.093*sign_z],
		[-.219,.12 if front else .158,.143 if front else .211,0,-.135*sign_z],
		[.04,.146,.179],[.116,.111,.139]],BAY,12)
	m.oval(Vector3(0,-length_upper,0),Vector3(.073,.095,.085),DARK)
	var upper=m.place(root,"Fore" if front else "Hind",offset)
	upper.set_meta("origin",offset)
	m=G.new(mats)
	m.loft(Vector3.ZERO,[[-length_lower,.049,.066,0,-.019],[-length_lower+.092,.064,.074,0,.039],
		[-length_lower+.16,.042,.059,0,.035],[-.21,.046,.051,0,.023],[-.032,.066,.068],[.052,.059,.067]],DARK,10)
	if side>0 or front:m.tube(Vector3(0,-length_lower+.083,.027),Vector3(.0,-length_lower,-.019),.063,.067,Color("bcab8d"))
	var lower=m.place(upper,"Cannon",Vector3.DOWN*length_upper)
	m=G.new(mats)
	m.loft(Vector3.ZERO,[[-.075,.088,.111,0,-.06],[-.026,.081,.101,0,-.045],[.038,.062,.069,0,-.016]],Color("302826"),11)
	var foot=m.place(lower,"Hoof",Vector3.DOWN*length_lower)
	legs.push_back([upper,lower,foot,length_upper,length_lower,offset,front,side])

func animate(s,p,phase):
	root.visible=s.horse and not s.hidePlayer
	if not root.visible:return
	mats.plain.set_shader_parameter("wetness",s.wet)
	mats.plain.set_shader_parameter("light",1.-s.night*.77-s.storm*.12)
	root.position=p
	root.rotation.y=-s.heading
	var power=s.power
	var a=phase
	var slope=clampf((T.floor_y(p.x+sin(s.heading)*.67,p.z-cos(s.heading)*.67)-T.floor_y(p.x-sin(s.heading)*.67,p.z+cos(s.heading)*.67))/1.34,-.59,.59)
	var bob=-.033*power*cos(a*2.)+.006*sin(s.time*2.28)
	# Rotate around the barrel. A pivot at ground level pulled the saddle
	# away from the hoof positions on a steep descent.
	body.rotation.x=.75*atan(slope)+.017*power*sin(a)
	body.position=Y*(bob+1.24)-body.basis*(Y*1.24)
	neck.rotation.x=.06*sin(a*2.)*power-.032*sin(s.time*1.63)
	neck.rotation.y=.058*sin(s.time*.83)*(1.-power)
	tail.rotation.x=-.05-.37*power-.086*sin(a*2.)*power
	tail.rotation.z=.091*sin(s.time*3.23)+.053*sin(s.time*4.07)
	for leg in legs:
		var upper=leg[0]
		var low=leg[1]
		var hoof=leg[2]
		var A=leg[3]
		var B=leg[4]
		var origin=body.transform*leg[5]
		var fore=leg[6]
		var stride=a+(PI if leg[7]<0 else 0.)+(.0 if fore else 3.31)
		var swing=sin(stride)*(.49+.032*s.speed)*power
		var lift=maxf(0.,cos(stride))*.294*power
		var tip=Vector3(leg[5].x,0,leg[5].z-swing)
		var where=root.transform*tip
		var elevation=clampf(T.floor_y(where.x,where.z)-p.y,-.72,.72)
		var down=origin.y-(elevation+.075+lift)
		var fwd=origin.z-tip.z
		var dist=clampf(Vector2(down,fwd).length(),.38,A+B-.001)
		var angle=atan2(fwd,down)
		var bend=acos(clampf((A*A+dist*dist-B*B)/(2.*A*dist),-1.,1.))*(1. if fore else -1.)
		var knee=acos(clampf((A*A+B*B-dist*dist)/(2.*A*B),-1.,1.))-PI
		upper.position=origin
		upper.rotation.x=angle+bend
		low.rotation.x=knee*(1. if fore else -1.)
		hoof.rotation.x=-upper.rotation.x-low.rotation.x+lift*.52
		hoof.position.y=-B-maxf(0.,sqrt(down*down+fwd*fwd)-dist)
