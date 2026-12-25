extends RefCounted
# Articulated local figures. Stall keepers follow a nearby traveller with their
# gaze and the deer lift their heads when a rider approaches the meadow.
const T=preload("res://terrain.gd")
const G=preload("res://geometry.gd")
const X=Vector3.RIGHT
const Y=Vector3.UP
const Z=Vector3.BACK
const EYE=Color("271f1b")
const LEATHER=Color("503423")
const LINEN=Color("ecdcb7")
const TRIM=Color("ca9d52")
const INK=Color("403125")
var mats
var root
var residents=[]
var deer=[]

func build(parent,materials,data):
	mats=materials
	root=Node3D.new()
	root.name="ValleyLife"
	parent.add_child(root)
	for i in data.shops.size():
		var q=data.shops[i]
		villager(i,T.at(q[0]+(.31 if i==1 else -.11),q[1]-.674),PI)
	villager(3,T.at(-2.,7.1),.48)
	villager(4,T.at(7.92,-4.),2.17)
	villager(5,T.at(51.2,-41.),.98)
	for point in [[-38.4,-6.6,1.41],[-39.63,-7.73,4.17],[-32.22,-8.43,3.74],[8.21,-65.2,.72],[9.94,-67.2,4.9],[-25.9,32.74,.42],[-27.,33.82,2.713]]:
		hind(point[0],point[1],point[2],deer.size())

func villager(i,pos,yaw):
	var actor=Node3D.new()
	root.add_child(actor)
	actor.name="Resident"+str(i)
	actor.position=pos
	actor.rotation.y=yaw
	actor.scale=Vector3.ONE*[1.04,1.,.968,.926,.96,1.07][i]
	var tunic=[Color("6b4266"),Color("896544"),Color("497989"),Color("815047"),Color("29465c"),Color("466047")][i]
	var skin=[Color("965e40"),Color("d59a74"),Color("e1b08e"),Color("b98761"),Color("925b40"),Color("bc8560")][i]
	var hair=[Color("33201b"),Color("3b2317"),Color("927360"),Color("653c25"),Color("1e201e"),Color("6a574b")][i]
	var scarf=[Color("e3c882"),Color("9c3e2a"),Color("792e36"),Color("e3a952"),Color("7babb3"),Color("be7433")][i]
	var m=G.new(mats)
	m.loft(Vector3.ZERO,[[.731,.211,.175],[.884,.172,.141],[.972,.16,.133],[1.222,.222,.149],[1.323,.223,.142],[1.409,.141,.092]],tunic,14)
	m.loft(Vector3.ZERO,[[.833,.191,.149],[.917,.179,.149]],LEATHER,14)
	m.box(Vector3(0,.878,-.151),Vector3(.082,.063,.016),TRIM)
	m.pole(Y*1.374,.078,.077,.166,skin,11)
	m.oval(Vector3(0,1.361,0),Vector3(.189,.062,.15),scarf,13,6)
	if i%3!=1:
		m.loft(Vector3.ZERO,[[.136,.298,.258],[.195,.301,.266],[.536,.224,.222],[.825,.184,.132]],tunic*.86,16)
		m.loft(Vector3.ZERO,[[.149,.304,.261],[.181,.304,.267]],scarf,16)
		for j in range(-4,4):
			var a=Vector3(.144*j/4,.84,-.167+.0038*j*j)
			var b=Vector3(.179*j/4,.286,-.26+.0045*j*j)
			m.quad(a,b,b+X*.045,a+X*.036,LINEN*(.87+.056*sin(j*2.95)),Vector3.FORWARD)
	else:
		m.oval(Vector3(.173,.777,-.091),Vector3(.067,.092,.069),LEATHER,8,6)
		m.tube(Vector3(-.189,1.31,-.11),Vector3(.148,.918,-.114),.024,.031,LEATHER,6)
	for k in range(3):
		m.oval(Vector3(0,1.272-.093*k,-.143),Vector3.ONE*.017,TRIM,7,4)
	if i==3 or i==5:
		m.oval(Vector3(0,1.112,.221),Vector3(.224,.231,.129),LEATHER)
		m.tube(Vector3(-.207,1.326,.211),Vector3(.207,1.326,.211),.084,.084,LINEN,9)
	var torso=m.place(actor,"Tunic")
	m=G.new(mats)
	m.loft(Vector3.ZERO,[[-.132,.074,.063,0,-.034],[-.063,.103,.122],[.022,.119,.134],[.104,.096,.12],[.145,.067,.082]],skin,14)
	m.oval(Vector3(0,-.021,-.126),Vector3(.024,.038,.026),skin,8,6)
	m.tube(Vector3(-.028,-.067,-.126),Vector3(.03,-.068,-.126),.005,.005,Color("773b32"),6)
	m.oval(Vector3(0,.092,.019),Vector3(.137,.099,.147),hair,14,7)
	m.oval(Vector3(0,.016,.089),Vector3(.129,.134,.069),hair,14,7)
	for a in [-1.,1.]:
		m.oval(Vector3(a*.11,-.018,.012),Vector3(.021,.037,.028),skin,8,6)
		m.oval(Vector3(a*.052,.018,-.123),Vector3(.013,.01,.009),EYE,8,5)
		m.tube(Vector3(a*.036,.044,-.131),Vector3(a*.074,.046,-.111),.007,.006,hair,6)
		m.oval(Vector3(a*.112,.05,.0),Vector3(.029,.062,.061),hair,7,5)
	if i%3==1:
		m.oval(Vector3(0,-.109,-.077),Vector3(.095,.101,.077),hair)
		for a in [-1.,1.]:
			m.tube(Vector3(a*.092,-.041,-.033),Vector3(a*.059,-.139,-.073),.039,.054,hair,7)
		m.pole(Y*.1,.207,.206,.023,scarf,16)
		m.pole(Y*.111,.134,.101,.122,tunic,14)
		m.pole(Y*.124,.141,.128,.035,LEATHER,14)
	elif i%3==0:
		m.oval(Vector3(0,.136,.058),Vector3(.149,.105,.16),scarf,16,7)
		m.oval(Vector3(.0,.102,.191),Vector3(.077,.092,.066),hair)
	else:
		for a in [-1.,1.]:
			for k in range(6):
				m.oval(Vector3(a*.11,.06-.044*k,.016+.014*k),Vector3(.044-.003*k,.052,.047),hair,7,5)
		m.pole(Y*.072,.147,.142,.032,scarf,14)
	var head=m.place(torso,"Head",Y*1.54)
	var arms=[]
	var legs=[]
	for a in [-1.,1.]:
		m=G.new(mats)
		m.loft(Vector3.ZERO,[[-.289,.053,.063],[-.215,.083,.089],[-.046,.101,.095],[.047,.076,.087]],tunic)
		m.pole(Y*-.265,.079,.081,.04,scarf,9)
		var humerus=m.place(torso,"Sleeve",Vector3(a*.217,1.308,0))
		m=G.new(mats)
		m.tube(Vector3.ZERO,Y*-.243,.063,.041,LINEN,9)
		m.oval(Y*-.284,Vector3(.043,.065,.044),skin,8,6)
		var hand=m.place(humerus,"Hand",Y*-.272)
		arms.append([humerus,hand,a])
		m=G.new(mats)
		m.tube(Vector3.ZERO,Y*-.448,.101,.076,INK,9)
		m.tube(Y*-.41,Y*-.746,.082,.051,LEATHER,9)
		m.oval(Vector3(0,-.769,-.043),Vector3(.074,.069,.126),LEATHER)
		legs.append(m.place(actor,"Boot",Vector3(a*.094,.83,.0)))
	residents.append([actor,torso,head,arms,legs,yaw,pos,i])

func hind(x,z,yaw,i):
	var fur=Color("9f6440")*(.85+.09*sin(i*3.91))
	var brown=Color("684122")
	var pale=Color("eed7ab")
	var m=G.new(mats)
	m.oval(Vector3(0,.789,-.031),Vector3(.189,.211,.551),fur,15,9)
	m.oval(Vector3(0,.711,-.019),Vector3(.147,.154,.402),pale,13,7)
	m.oval(Vector3(0,.842,.337),Vector3(.164,.182,.223),fur,12,7)
	m.oval(Vector3(0,.814,.51),Vector3(.119,.111,.049),pale)
	for a in [-1.,1.]:
		for j in range(11):
			var dz=.37-.057*j
			var h=.921+.041*cos(j*2.87)
			var width=.192*sqrt(clampf(1.-pow((h-.789)/.211,2.)-pow(dz/.58,2.),.07,1.))
			m.oval(Vector3(a*width,h,dz),Vector3(.015,.013,.021),pale,6,4)
		for f in [1.,-1.]:
			var joint=Vector3(a*.118,.783,f*.32)
			var knee=Vector3(a*.139,.381,f*.413+a*.024)
			var hoof=Vector3(a*.145,.058,f*.395+a*.067)
			m.oval(joint,Vector3(.086,.21,.134),fur,11,7)
			m.tube(joint,knee,.086,.038,fur,8)
			m.oval(knee,Vector3(.041,.057,.049),brown,7,5)
			m.tube(knee,hoof,.036,.021,brown,8)
			m.oval(hoof-Z*.025,Vector3(.033,.055,.064),EYE,8,5)
	var body=m.place(root,"FallowDeer",T.at(x,z))
	body.rotation.y=yaw
	body.scale=Vector3.ONE*(1.08 if i%3==0 else .88)
	m=G.new(mats)
	m.tube(Vector3.ZERO,Vector3(0,.169,.123),.044,.024,fur,8)
	var tail=m.place(body,"Tail",Vector3(0,.867,.506))
	m=G.new(mats)
	m.loft(Vector3.ZERO,[[-.137,.13,.175],[.017,.124,.175],[.158,.096,.113,0,-.063],[.443,.061,.085,0,-.238],[.511,.086,.091,0,-.272]],fur,12)
	m.tube(Vector3(0,-.016,-.116),Vector3(0,.45,-.311),.061,.048,pale,9)
	var neck=m.place(body,"Neck",Vector3(0,.866,-.368))
	m=G.new(mats)
	m.oval(Vector3.ZERO,Vector3(.096,.118,.156),fur,11,7)
	m.tube(Vector3(0,-.041,-.068),Vector3(0,-.103,-.24),.083,.047,fur,10)
	m.oval(Vector3(0,-.096,-.241),Vector3(.047,.041,.044),EYE,9,6)
	for a in [-1.,1.]:
		m.oval(Vector3(a*.082,.013,-.072),Vector3(.023,.019,.021),EYE,9,6)
		m.oval(Vector3(a*.124,.091,.04),Vector3(.049,.119,.034),fur,9,6,Basis(Z,-a*.86))
		m.oval(Vector3(a*.131,.101,.023),Vector3(.031,.092,.022),pale,8,5,Basis(Z,-a*.86))
		if i%3==0:
			var tip=Vector3(a*.081,.067,.027)
			for j in range(4):
				var end=tip+Vector3(a*(.071-j*.015),.097,.048)
				m.tube(tip,end,.023-.004*j,.019-.004*j,LINEN,6)
				if j>0:m.tube(tip,tip+Vector3(a*.015,.115,-.083),.014,.002,LINEN,5)
				tip=end
	var head=m.place(neck,"Head",Vector3(0,.509,-.267))
	deer.append([body,neck,head,tail,x,z,i])

func step(s):
	var detail=clampi(int(s.get("detail",3)),0,4)
	var range_people=[25.,34.,45.,62.,68.][detail]
	var range_deer=[21.,30.,40.,51.,55.][detail]
	var t=s.time
	var player=Vector3(s.x,s.y,s.z)
	for person in residents:
		var body=person[0]
		var i=person[7]
		var d=body.position.distance_to(player)
		body.visible=d<range_people and not (s.night>.79 and i>=3)
		if not body.visible:continue
		var phase=t*1.34+i*3.21
		var glance=body.basis.inverse()*(player-body.position)
		var look=clampf(atan2(-glance.x,-glance.z),-.93,.93)*(1.-smoothstep(2.5,6.,d))
		person[2].rotation.y=.156*sin(phase*.671)+look
		person[2].rotation.x=-.119+.149*sin(phase*.84)
		var swing=.0
		if i>=3:
			var travel=t*.32+i*2.16
			var offset=sin(travel)*(4.71 if i<5 else 2.31)
			var x=person[6].x+sin(person[5])*offset
			var z=person[6].z-cos(person[5])*offset
			body.position=T.at(x,z)
			body.rotation.y=-person[5]+PI*smoothstep(-.18,.18,-cos(travel))
			swing=.49*sin(offset*4.91)*minf(1.,3.*absf(cos(travel)))
			person[1].position.y=absf(swing)*.051
			person[4][0].rotation.x=swing
			person[4][1].rotation.x=-swing
		for arm in person[3]:
			var side=arm[2]
			var greet=(1.-smoothstep(1.8,4.79,d))*smoothstep(-.03,.65,sin(phase*.71)) if side<0 and i<3 else .0
			arm[0].rotation.x=.32+.21*cos(phase+side) if i<3 else swing*side
			arm[0].rotation.z=side*(.123+greet*1.72)
			arm[1].rotation.x=(1.41+.36*sin(phase*.92+side))*(1.-greet) if i<3 else .39
			arm[1].rotation.z=side*greet*(1.29+.36*sin(phase*6.7))
	for q in deer:
		var body=q[0]
		var d=body.position.distance_to(player)
		body.visible=d<range_deer
		if not body.visible:continue
		var phase=t+q[6]*2.379
		var graze=smoothstep(4.,8.9,d)*smoothstep(-.56,.049,cos(phase*.584))
		q[1].rotation.x=-.109-1.87*graze+.068*cos(phase*1.76)
		q[1].rotation.y=.37*sin(phase*.77)
		q[2].rotation.x=-.121+.47*graze+.086*sin(phase*2.43)
		q[2].rotation.y=.31*sin(phase*1.68)
		q[3].rotation.x=.49*sin(phase*8.)*smoothstep(.31,.7,sin(phase))
		var away=1.-smoothstep(1.8,5.61,d)
		var angle=atan2(s.x-body.position.x,s.z-body.position.z)
		body.rotation.y=lerp_angle(body.rotation.y,angle,minf(1.,s.get("frameSeconds",.016)*3.42*away)) if not s.photo else body.rotation.y
