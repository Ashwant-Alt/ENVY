extends RefCounted
# The river dragon. The spine bends from the root toward the tail.
# Membrane panels share a deformation with the spars that support them.
const T=preload("res://terrain.gd")
const G=preload("res://geometry.gd")
const X=Vector3.RIGHT
const Y=Vector3.UP
const Z=Vector3.BACK
const JADE=Color("205850")
const VERDIGRIS=Color("317465")
const PALE=Color("acbd86")
const FIN=Color("78b49a")
const CREST=Color("23635f")
const INK=Color("163830")
const HORN=Color("e5cf99")
const GOLD=Color("dcab54")
const FANG=Color("fcf1c0")
const DARK=Color("1c2724")
var root
var spine
var neck
var head
var tail=[]
var feet=[]
var wing=ShaderMaterial.new()
var mats
var bank=0.
var last_angle=0.
var was_flying=false
var roost=T.at(-24.,-62.,.14)
var seat=Transform3D.IDENTITY

func _init(materials):
	mats=materials.duplicate()
	wing.shader=load("res://shaders/wing.gdshader")
	mats["wing"]=wing
	var enamel=StandardMaterial3D.new()
	enamel.vertex_color_use_as_albedo=true
	enamel.vertex_color_is_srgb=true
	enamel.rim_enabled=true
	enamel.rim=.19
	enamel.rim_tint=.77
	enamel.roughness=.44
	mats["scales"]=enamel

func antler(m,p,side):
	var q=p+Vector3(side*.127,.118,.225)
	var r=q+Vector3(side*.031,.189,.238)
	m.tube(p,q,.077,.051,Color("987449"),10)
	m.tube(q,r,.052,.023,HORN,9)
	m.tube(r,r+Vector3(side*.021,.09,.222),.023,.001,FANG,7)
	var elbow=q+Vector3(side*.081,.15,.023)
	m.tube(q,elbow,.035,.022,HORN,7)
	m.tube(elbow,elbow+Vector3(side*.034,.116,.127),.023,.001,FANG,7)
	m.tube(r,r+Vector3(-side*.034,.149,.063),.02,.001,FANG,6)

func make_head():
	var m=G.new(mats)
	m.use("scales")
	m.loft(Vector3.ZERO,[[-.12,.261,.29],[.077,.204,.185,0,-.061],[.302,.153,.174,0,-.201],[.555,.148,.143,0,-.346],[.626,.134,.114,0,-.39]],JADE,16)
	m.loft(Vector3(0,-.045,-.08),[[-.103,.192,.216],[.104,.154,.124,0,-.105],[.358,.105,.094,0,-.228],[.496,.082,.088,0,-.362]],PALE,14)
	for i in range(6):
		var k=Vector3(0,.027+i*.088,.203-i*.076)
		m.tube(k,k+Vector3(0,.176,.198-.012*i),.066,.003,FIN,7)
	neck=m.place(spine,"Throat",Vector3(0,1.23,-.82))
	m=G.new(mats)
	m.use("scales")
	m.oval(Vector3.ZERO,Vector3(.235,.217,.318),JADE,18,11)
	m.loft(Vector3(0,-.014,-.16),[[-.102,.14,.25,0,-.061],[-.055,.178,.307,0,-.096],[.045,.16,.326,0,-.088],[.143,.103,.24,0,-.052]],VERDIGRIS,14)
	m.oval(Vector3(0,-.124,-.277),Vector3(.173,.067,.296),PALE,15,7)
	m.oval(Vector3(0,-.084,-.346),Vector3(.167,.019,.239),DARK,15,6)
	m.oval(Vector3(0,.004,-.511),Vector3(.156,.089,.102),JADE,15,8)
	for a in [-1.,1.]:
		m.use("scales")
		m.oval(Vector3(.179*a,-.014,-.031),Vector3(.104,.149,.21),VERDIGRIS,11,8)
		antler(m,Vector3(.142*a,.137,.089),a)
		for i in range(4):
			var p=Vector3(.186*a,.097-i*.064,.06-i*.025)
			m.tube(p,p+Vector3(a*(.17-.016*i),.142-i*.054,.289-.04*i),.073,.005,FIN,8)
		var eye=Vector3(.193*a,.053,-.19)
		m.oval(eye,Vector3(.061,.055,.064),INK,11,6)
		m.tube(eye+Vector3(-a*.052,.029,-.085),eye+Vector3(a*.054,.086,.117),.033,.04,JADE,7)
		m.oval(Vector3(.085*a,.059,-.566),Vector3(.026,.018,.034),INK,9,6)
		m.use("lamp")
		m.oval(eye+Vector3(.018*a,.004,-.027),Vector3(.044,.034,.051),GOLD,10,6)
		m.use("plain")
		m.oval(eye+Vector3(.047*a,.004,-.048),Vector3(.015,.031,.012),DARK,10,6)
		for j in range(3):
			m.tube(Vector3(.135*a,-.059,-.486+j*.079),Vector3(.149*a,-.127+j*.008,-.459+j*.079),.017,.001,FANG,7)
		var p=Vector3(.127*a,-.039,-.516)
		for j in range(1,10):
			var f=j/9.
			var q=Vector3((.127+sin(f*2.41)*.39)*a,-.039-.182*f+.101*sin(f*TAU),-.516+f*f*.94)
			m.tube(p,q,.015-.011*f,.014-.013*f,HORN,6,false)
			p=q
	m.use("metal")
	m.oval(Vector3(0,.177,-.175),Vector3(.039,.035,.135),GOLD,8,5)
	m.use("aqua")
	m.oval(Vector3(0,.205,-.141),Vector3(.033,.026,.073),Color("7be1ba"),8,4)
	head=m.place(neck,"CrownedHead",Vector3(0,.586,-.423))

func wing_surface(origin,tip1,tip2,u,v):
	var end=tip1.lerp(tip2,u)
	# Concave scallop and a rounded, inflated midsection.
	end=end.lerp(origin,.122*sin(PI*u))
	var p=origin.lerp(end,v)
	return p+Y*(.1*sin(v*PI)+.072*v*sin(PI*u)*(1.-v*1.85))

func make_wings():
	var m=G.new(mats)
	m.use("wing")
	for a in [-1.,1.]:
		var shoulder=Vector3(.231*a,1.168,-.52)
		var elbow=Vector3(.969*a,1.421,-.138)
		var wrist=Vector3(1.838*a,1.474,-.916)
		var ribs=[Vector3(4.47*a,1.351,.22),Vector3(3.61*a,1.19,1.09),Vector3(2.73*a,1.156,1.548),Vector3(1.729*a,1.081,1.679),Vector3(.789*a,.997,1.511),Vector3(.225*a,1.031,.885),shoulder,elbow]
		var directions=[Vector3(2.83*a,1.464,-.829),Vector3(3.76*a,1.383,-.411)]
		var panel=ribs.duplicate()
		panel.insert(0,directions[1])
		panel.insert(0,directions[0])
		for i in range(panel.size()-1):
			var steps=7 if i<7 else 4
			for j in range(steps):
				var u=j/float(steps)
				var u2=(j+1)/float(steps)
				for k in range(9):
					var v=k/9.
					var v2=(k+1)/9.
					var left=panel[i]
					var right=panel[i+1]
					var A=wing_surface(wrist,left,right,u,v)
					var B=wing_surface(wrist,left,right,u,v2)
					var C=wing_surface(wrist,left,right,u2,v2)
					var D=wing_surface(wrist,left,right,u2,v)
					var n=(B-A).cross(C-B).normalized()
					if n.y<0.:n=-n
					var tint=INK.lerp(Color("3c8978"),(.22+.62*sin(PI*(u+.072)))*(.7+v*.3))
					if k==8 and i>1 and i<7:tint=Color("dbb664")*.77
					tint.a=.44
					m.quad(A,B,C,D,tint,n,Vector2(.18,.19))
		m.tube(shoulder,elbow,.163,.099,JADE,10)
		m.tube(elbow,wrist,.109,.066,JADE,10)
		m.tube(wrist,directions[0],.076,.052,JADE,9)
		m.tube(directions[0],directions[1],.054,.032,JADE,8)
		m.tube(directions[1],ribs[0],.034,.004,GOLD,8)
		m.tube(wrist,wrist+Vector3(a*.22,.162,-.356),.065,.002,HORN,8)
		for i in range(6):
			var tip=ribs[i]
			for j in range(5):
				var p=wing_surface(wrist,tip,tip,0.,j*.2)
				var q=wing_surface(wrist,tip,tip,0.,(j+1)*.2)
				m.tube(p,q,.048-j*.007,.041-j*.007,JADE,6,false)
			m.tube(tip,tip+(tip-wrist).normalized()*.119,.017,.001,HORN,6)
	var skin=m.place(spine,"Wings")
	skin.extra_cull_margin=3.4

func make_tail():
	var parent=spine
	for i in range(11):
		var f=i/11.
		var m=G.new(mats)
		m.use("scales")
		var r=.242*pow(1.-f,1.7)+.026
		var end=.242*pow(1.-f-1./11.,1.7)+.026
		m.tube(-Z*.048,Z*.251,r,end,JADE.lerp(VERDIGRIS,f),12)
		m.tube(Y*r*.76,Y*(r+.174*(1.-f))+Z*.132,.055*(1.-f)+.01,.002,FIN,7)
		for side in [-1,1]:
			var p=Vector3(side*r*.719,r*.608,0.)
			m.tube(p,p+Vector3(side*.067,.042,.195),r*.271,.001,CREST.lerp(GOLD,.15),6)
		if i==10:
			for side in [-1,1]:
				var p=Vector3(.186*side,.042,.333)
				m.tri(Vector3.ZERO,p,Z*.583,FIN,Y)
				m.tube(Vector3.ZERO,p,.028,.002,GOLD,7)
			m.tube(Vector3.ZERO,Z*.602,.039,.001,HORN,9)
		parent=m.place(parent,"Tail"+str(i),Z*.211 if i>0 else Vector3(0,1.011,.806))
		tail.append(parent)

func build(parent):
	root=Node3D.new()
	root.name="RiverDragon"
	parent.add_child(root)
	var m=G.new(mats)
	m.use("scales")
	m.oval(Vector3(0,.982,-.021),Vector3(.413,.371,1.151),JADE,20,13)
	m.oval(Vector3(0,1.058,-.531),Vector3(.423,.437,.53),VERDIGRIS,18,10)
	m.oval(Vector3(0,.897,-.36),Vector3(.362,.289,.806),PALE,17,9)
	for i in range(6):
		var f=i*.14
		m.oval(Vector3(0,.729+.088*cos(f*6),-.782+f),Vector3(.271,.112,.118),PALE*.853,10,6)
	for a in [-1.,1.]:
		for i in range(9):
			var p=Vector3(a*(.409-i*.011),1.115,-.523+i*.143)
			m.oval(p,Vector3(.065,.091,.156),VERDIGRIS.lerp(INK,i*.085),9,6,Basis(X,-.18))
			m.tube(p,p+Vector3(.049*a,.044,.165),.035,.004,FIN,6)
	m.use("cloth")
	m.oval(Vector3(0,1.302,.022),Vector3(.367,.099,.467),Color("713d2c"),16,8)
	m.oval(Vector3(0,1.368,.024),Vector3(.268,.081,.333),Color("513328"),16,7)
	m.use("metal")
	for a in [-1,1]:
		m.oval(Vector3(a*.347,1.305,.005),Vector3(.031,.037,.192),GOLD,9,6)
	spine=m.place(root,"Spine")
	for a in [-1.,1.]:
		for front in [true,false]:
			m=G.new(mats)
			m.use("scales")
			var elbow=Vector3(a*.176,-.419,.117 if front else -.151)
			var palm=Vector3(a*.21,-.807,-.092 if front else .092)
			m.tube(Vector3.ZERO,elbow,.175,.092,JADE,12)
			m.oval(elbow,Vector3(.093,.115,.106),VERDIGRIS,10,6)
			m.tube(elbow,palm,.085,.063,JADE,11)
			m.oval(palm,Vector3(.107,.073,.162),VERDIGRIS,10,7)
			for i in [-1,0,1]:
				var p=palm+Vector3(i*.071,0,-.086)
				m.tube(p,p+Vector3(i*.038,-.045,-.168),.037,.002,HORN,7)
			feet.append(m.place(spine,"Talons",Vector3(.256*a,.91,-.592 if front else .588)))
	make_head()
	make_tail()
	make_wings()

func animate(s,p,delta):
	var flying=s.flight or s.alt>.6
	root.visible=not s.hidePlayer if flying else p.distance_squared_to(roost)<120.*120.
	if not root.visible:return
	var t=s.time
	if s.photo:delta=0.
	if was_flying!=flying:
		was_flying=flying
		bank=0.
		last_angle=s.heading
	var delta_angle=angle_difference(last_angle,s.heading)
	last_angle=s.heading
	var intent=clampf(delta_angle/maxf(.012,delta)*-.14,-.57,.57) if flying else .0
	bank=lerpf(bank,intent,1.-exp(-delta*4.7))
	var open=smoothstep(.05,3.2,s.alt) if flying else .0
	var restful=1.-open
	var glide=smoothstep(.06,.69,sin(t*.857)+.26)*smoothstep(4.,11.,s.speed)*open
	var beat=t*4.76
	var wingbeat=(1.-glide)*open
	root.position=p if flying else roost
	root.rotation.y=-s.heading if flying else 2.38
	spine.rotation=Vector3(-open*(.072+.033*sin(beat))+.012*restful*sin(t*1.12),0,bank)
	spine.position.y=.027*sin(t*1.96)*restful-.131*wingbeat*cos(beat-.11)
	seat=root.transform*spine.transform*Transform3D(Basis.IDENTITY,Y*1.46)
	neck.rotation.x=-.53*open+.071*sin(t*1.77)
	neck.rotation.y=restful*(.32*sin(t*.72)-.47)+bank*.7
	head.rotation.y=.215*sin(t*1.41)*restful
	head.rotation.x=-neck.rotation.x*.47-.12+.065*cos(t*1.3)
	for foot in feet:foot.rotation.x=-(1.13+.079*sin(t*3.+foot.position.z))*open
	for i in tail.size():
		var part=tail[i]
		part.rotation.y=restful*(-.24+.057*sin(t*1.91-.4*i))+open*(sin(t*3.01-i*.63)*.099+.17*bank)
		part.rotation.x=restful*(.202 if i<3 else -.105 if i<8 else -.026)+open*(.017+.047*sin(t*2.42-.44*i))
	wing.set_shader_parameter("clock",t)
	wing.set_shader_parameter("open",open)
	wing.set_shader_parameter("beat",beat)
	wing.set_shader_parameter("bank",bank)
	wing.set_shader_parameter("glide",glide)
