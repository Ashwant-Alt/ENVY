extends RefCounted
const T=preload("res://terrain.gd")
const G=preload("res://geometry.gd")
const OAK=Color("96704c")
const LIGHT=Color("ddbc8a")
const BEAM=Color("63432d")
const WALL=Color("fff6d5")
const ROCK=Color("9fa9a9")
const IRON=Color("302d29")
const TILE=Color("667581")
const GOLD=Color("bd914d")
const GLASS=Color("f8b052")
const UP=Vector3.UP
const RIGHT=Vector3.RIGHT
const FRONT=Vector3.BACK
var mats
var data
var rng=RandomNumberGenerator.new()
var chimneys=[]
var lights=[]
var groves=[]
var pins=[]

func _init(lib,layout):
	mats=lib
	data=layout
	rng.seed=6386

func style(m,name,scale_uv=.5):
	m.use(name,scale_uv)

func light(m,p,scale_l=1.,post=true):
	var c=p
	if post:
		style(m,"masonry")
		m.pole(p,.24,.19,.44,ROCK,7)
		style(m,"wood")
		m.pole(p+UP*.41,.10,.064,2.09*scale_l,OAK)
		style(m,"metal")
		m.pole(p+UP*(1.91*scale_l),.145,.14,.08,IRON)
		c=p+UP*(2.49*scale_l)
	style(m,"metal")
	m.pole(c-UP*.235*scale_l,.217*scale_l,.201*scale_l,.067*scale_l,IRON,6)
	m.pole(c+UP*.18*scale_l,.244*scale_l,.066*scale_l,.157*scale_l,IRON,6)
	m.pole(c+UP*.334*scale_l,.04*scale_l,.023*scale_l,.09*scale_l,GOLD,6)
	for i in range(6):
		var v=Vector3(.166*cos(i*TAU/6),-.176,.166*sin(i*TAU/6))*scale_l
		m.pole(c+v,.016*scale_l,.016*scale_l,.37*scale_l,IRON,4)
	style(m,"lamp")
	m.pole(c-UP*.18*scale_l,.163*scale_l,.158*scale_l,.38*scale_l,GLASS,6)
	lights.append(c)

func window(m,c,u,n,width=.93,height=1.19,trim=true):
	# Recessed glass, timber mullions, sills and paired shutters.
	var ex=u*width*.5
	var ey=UP*height*.5
	style(m,"wood")
	m.quad(c-ex-ey,c+ex-ey,c+ex+ey,c-ex+ey,BEAM,n)
	style(m,"glass")
	c+=n*.026
	m.quad(c-ex*.84-ey*.85,c+ex*.84-ey*.85,c+ex*.84+ey*.85,c-ex*.84+ey*.85,GLASS,n)
	style(m,"wood")
	c+=n*.036
	m.beam(c-ey,c+ey,.044,BEAM)
	m.beam(c-ex,c+ex,.045,BEAM)
	m.beam(c-ex+ey*.40,c+ex+ey*.40,.04,BEAM)
	m.beam(c-ex*1.26-ey,c+ex*1.26-ey,.123,OAK)
	m.beam(c-ex*1.12+ey,c+ex*1.12+ey,.095,BEAM)
	for sign_x in [-1,1]:
		var q=c+ex*sign_x
		m.beam(q-ey,q+ey,.07,BEAM)
		if trim:
			m.quad(q-ey,q+ex*sign_x*.56-ey,q+ex*sign_x*.56+ey,q+ey,Color("7b9384"),n)
			for d in [-.6,.54]:
				m.beam(q+ey*d+n*.029,q+ex*sign_x*.59+ey*d+n*.029,.036,OAK)

func roof(m,c,u,v,w,d,r,color):
	# u spans the gable and v points along the ridge.
	var peak=c+UP*r
	var corners=[]
	for sx in [-1,1]:
		var edge=c+u*sx*w
		style(m,"slate",.44)
		var normal=(UP*w+u*sx*r).normalized()
		m.quad(edge-v*d,edge+v*d,peak+v*d,peak-v*d,color,normal)
		style(m,"wood",.46)
		m.beam(edge-v*d,edge+v*d,.19,BEAM)
		for sgn in [-1,1]:
			var off=v*sgn*(d+.015)
			m.beam(edge+off,peak+off,.167,OAK)
		for i in range(int(d*2/.72)+1):
			var off=v*(i*.72-d)
			m.beam(edge+off-UP*.18,peak+off-UP*.18,.094,OAK)
	style(m,"wood")
	m.beam(peak-v*(d+.18),peak+v*(d+.18),.201,BEAM)

func house(parent,o,index):
	var m=G.new(mats)
	var x=o[0]
	var z=o[1]
	var h=o[4]*1.19
	var w=o[2]*.5
	var d=o[3]*.5
	var y=T.ground(x,z)-.16
	var p=Vector3(x,y,z)
	var top=p+UP*h
	var r=w*.74
	var wall=[WALL,Color("ecdcbe"),Color("dbddc6")][index%3]
	var tile=[TILE,Color("a0523b"),Color("68706e")][index%3]
	style(m,"masonry",.45)
	m.post(p-UP*.56,Vector3(w*2+.19,1.42,d*2+.2),ROCK)
	style(m,"plaster",.39)
	m.post(p+UP*.84,Vector3(w*2,h-.84,d*2),wall)
	for sign_x in [-1,1]:
		var v=FRONT*sign_x
		var u=RIGHT*sign_x
		var c=p+v*(d+.026)
		var q=top+v*(d+.024)
		style(m,"plaster",.45)
		m.tri(q-u*w,q+u*w,q+UP*r,wall,v)
		style(m,"wood")
		for off in [w,-w,w*.322,-w*.322]:
			m.beam(c+u*off,c+u*off+UP*h,.153,BEAM)
		for off in [.82,3.02,h-.115]:
			m.beam(c-u*w+UP*off,c+u*w+UP*off,.144,OAK)
		for i in [-1,1]:
			m.beam(c+UP*3.1+u*w*i,c+UP*h+u*w*.49*i,.125,BEAM)
			m.beam(q+u*i*w,q+UP*r,.18,BEAM)
			m.beam(q+u*i*w*.52,q+u*i*w*.52+UP*r*.47,.11,BEAM)
		m.beam(q,q+UP*r,.15,BEAM)
		if w>2.6:window(m,q+UP*.67+v*.106,u,v,.66,.69,false)
		var door=c+v*.06+UP*.22
		style(m,"wood",.71)
		m.post(door,Vector3(1.13,2.28,.16),OAK)
		for side in [-1,1]:m.post(door+u*side*.59,Vector3(.142,2.4,.22),BEAM)
		m.box(door+UP*2.37,Vector3(1.54,.154,.26),BEAM)
		style(m,"metal")
		for off in [.34,1.87]:m.box(door+UP*off+v*.105,Vector3(1.08,.061,.035),IRON)
		m.oval(door+UP*1.07+u*.334+v*.14,Vector3.ONE*.059,GOLD,7,4)
		style(m,"masonry",.74)
		m.post(door+v*.25-UP*.22,Vector3(1.47,.29,.89),ROCK)
		for off in [w*.644,-w*.644]:window(m,c+u*off+UP*1.86+v*.05,u,v)
		var end=p+u*(w+.03)
		style(m,"wood")
		for level in [.86,3.02,h-.115]:
			m.beam(end-v*d+UP*level,end+v*d+UP*level,.141,BEAM)
		m.beam(end+UP*.8,end+UP*h,.128,BEAM)
		for off in [d*.51,-d*.51]:
			window(m,end+v*off+UP*1.83+u*.05,v,u,.91,1.19)
			style(m,"wood")
			m.beam(end+v*off*1.9+UP*3.05,end+UP*h,.11,BEAM)
		if sign_x>0 and index%3!=1:
			style(m,"wood")
			var center=c+v*1.16
			for side in [-1,1]:
				m.post(center+u*side*(w-.43),Vector3(.128,3.02,.13),OAK)
				m.beam(center+u*side*(w-.43)+UP*2.37,c+u*side*(w-.43)+UP*3.16,.089,OAK)
			m.beam(center-u*w+UP*2.76,center+u*w+UP*2.76,.16,OAK)
			style(m,"slate",.48)
			m.quad(center-u*w+UP*2.8+v*.3,center+u*w+UP*2.8+v*.3,c+u*w+UP*3.36,c-u*w+UP*3.36,tile,UP)
			light(m,center+UP*2.38+u*.98,.78,false)
	roof(m,top,RIGHT,FRONT,w+.51,d+.59,r+.29,tile)
	var chimney=top+Vector3(w*.49,0,-d*.35)
	style(m,"masonry",.82)
	m.post(chimney,Vector3(.64,r+.84,.74),ROCK)
	m.box(chimney+UP*(r+.77),Vector3(.82,.25,.91),Color("71797d"))
	chimneys.append(chimney+UP*(r+.92))
	m.place(parent,"House"+str(index))

func vault(u):
	var middle=clampf(roundf(u/8.),-1.,1.)
	var f=clampf(absf(u-middle*8.)/3.62,0.,1.)
	return -.93+(3.28 if middle==0. else 1.36)*sqrt(maxf(.0,1.-f*f))

func crossing(parent):
	var m=G.new(mats)
	var center=T.river(-43.)
	var c=Vector3(center,.75,-43)
	style(m,"masonry",.43)
	# The deck and the arch ring share a continuous curve with collision.
	for j in range(100):
		var a=-14.8+.296*j
		var b=a+.296
		var p=Vector3(center+a,T.deck(center+a),-43)
		var q=Vector3(center+b,T.deck(center+b),-43)
		var l=Vector3(center+a,vault(a),-43)
		var r=Vector3(center+b,vault(b),-43)
		var w=FRONT*2.76
		var n=FRONT.cross(q-p).normalized()
		var first=m.current.pos.size()
		m.quad(p-w,q-w,q+w,p+w,ROCK,n)
		m.current.uv[first]=Vector2(a,-2.76)*.43
		m.current.uv[first+1]=Vector2(b,-2.76)*.43
		m.current.uv[first+2]=Vector2(b,2.76)*.43
		m.current.uv[first+3]=Vector2(a,2.76)*.43
		m.quad(l-w,r-w,r+w,l+w,ROCK*.69,-n)
		for side in [-1,1]:
			var v=side*w
			m.quad(l+v,r+v,q+v,p+v,ROCK,FRONT*side)
			m.beam(l+v,r+v,.195,Color("dfd7c8"),.14)
	for dx in [-12.,-4.,4.,12.]:
		m.post(Vector3(center+dx,-2.,-43),Vector3(.91,1.68,5.61),ROCK)
		m.box(Vector3(center+dx,-.35,-43),Vector3(1.22,.21,5.99),ROCK)
	for side in [-1,1]:
		var d=FRONT*side
		for j in range(32):
			var a=center-14.72+j*.92
			var p=Vector3(a,T.deck(a),-43)+d*2.55
			var q=Vector3(a+.92,T.deck(a+.92),-43)+d*2.55
			var tangent=(q-p).normalized()
			var tilt=Basis(FRONT,atan2(tangent.y,tangent.x))
			m.box((p+q)*.5+UP*.322,Vector3(q.distance_to(p)+.033,.77,.41),ROCK,tilt)
			m.box((p+q)*.5+UP*.75,Vector3(q.distance_to(p)-.006,.153,.523),Color("e0d3bd"),tilt)
			if j%4==0:m.post(p-UP*.054,Vector3(.531,1.015,.588),ROCK)
		for dx in [-6.,3.,12.]:
			light(m,Vector3(center+dx,T.deck(center+dx)+1.05,-43+side*2.55),.76,false)
		style(m,"masonry",.43)
	var q=c-RIGHT*11.1+UP*.46
	style(m,"wood")
	for sx in [-1,1]:
		for sz in [-1,1]:
			var p=q+Vector3(sx*3.04,0,sz*2.28)
			m.post(p-UP*.5,Vector3(.21,3.98,.21),BEAM)
			m.beam(p+UP*2.51,p+UP*3.37-RIGHT*sx*.94,.156,OAK)
			m.beam(p+UP*2.42,p+UP*3.35-FRONT*sz*.96,.153,OAK)
		m.beam(q+RIGHT*sx*3.04+Vector3(0,3.37,-2.4),q+RIGHT*sx*3.04+Vector3(0,3.37,2.4),.18,BEAM)
	roof(m,q+UP*3.42,FRONT,RIGHT,2.93,3.57,1.73,TILE)
	for side in [-1,1]:
		for dx in [-3.,3.]:light(m,q+Vector3(dx,2.8,side*2.097),.85,false)
	m.place(parent,"CoveredBridge")

func boathouse(parent):
	var m=G.new(mats)
	var p=T.at(18.,-79.)
	style(m,"wood")
	for side in [-1.,1.]:
		var q=p+FRONT*side*2.54
		for dx in [-3.,0.,3.]:
			m.post(q+RIGHT*dx-UP*.38,Vector3(.19,3.7,.19),BEAM)
			m.beam(q+RIGHT*dx+UP*2.45,q+RIGHT*dx+UP*3.16-FRONT*side*.92,.146,OAK)
		m.beam(q-RIGHT*3+UP*.98,q+RIGHT*3+UP*.98,.123,OAK)
		m.beam(q-RIGHT*3+UP*3.21,q+RIGHT*3+UP*3.21,.21,OAK)
	roof(m,p+UP*3.34,RIGHT,FRONT,3.65,3.12,1.61,TILE)
	for z in T.DOCKS:
		var start=T.river(z)-14.3
		style(m,"wood",.86)
		for j in range(24):
			var x=start+j*.27
			var q=Vector3(x,T.jetty(x,z)-.072,z)
			m.box(q,Vector3(.263,.144,2.86),OAK*rng.randf_range(.85,1.32))
			if j%5==0 or j==23:
				for side in [-1.25,1.25]:
					var post=q+FRONT*side
					m.pole(post-UP*2.1,.12,.098,2.65,OAK)
					for h in [.21,.27,.33]:m.pole(post+UP*h,.119,.119,.043,LIGHT,8)
			for side in [-1.14,1.14]:
				m.pole(q+UP*.072+FRONT*side,.014,.014,.006,IRON,5)
		for side in [-1.12,1.12]:m.beam(Vector3(start,T.jetty(start,z)-.136,z+side),Vector3(start+6.21,.074,z+side),.137,BEAM)
		if z!= -79.:light(m,T.at(start-.12,z-1.55),.85)
	light(m,p+Vector3(2.74,2.82,-1.86),.87,false)
	m.place(parent,"Boathouse")

func square(parent):
	var m=G.new(mats)
	for j in range(data.shops.size()):
		var q=data.shops[j]
		var c=T.at(q[0],q[1])
		var col=[Color("8a3730"),Color("2b7067"),Color("917441")][j]
		style(m,"wood")
		for dx in [-1.17,1.17]:
			for dz in [-.64,.64]:m.post(c+Vector3(dx,-.14,dz),Vector3(.093,2.62,.09),OAK)
		m.box(c+UP*.77,Vector3(2.34,.17,1.09),LIGHT)
		m.box(c+UP*.41,Vector3(2.14,.84,.86),OAK)
		style(m,"cloth")
		for k in range(10):
			var x=k*.27-1.35
			var tint=col if k%2==0 else Color("efe2c1")
			var left=c+Vector3(x,2.73,-.86)
			var right=c+Vector3(x,2.39,.97)
			m.quad(right,right+RIGHT*.272,left+RIGHT*.272,left,tint,UP)
			m.quad(right,right+RIGHT*.27,right+RIGHT*.27-UP*.19,right-UP*.19,tint,FRONT)
			m.tri(right-UP*.19,right+RIGHT*.27-UP*.19,right+RIGHT*.135-UP*.258,tint,FRONT)
		for k in range(4):
			var p=c+Vector3((k-1.5)*.532,.88,0.)
			style(m,"wood",.6)
			m.box(p,Vector3(.49,.16,.8),OAK)
			style(m,"plain")
			for f in range(16):
				var h=rng.randf_range(.078,.125)
				var loc=p+Vector3(rng.randf_range(-.205,.205),h,rng.randf_range(-.33,.33))
				m.oval(loc,Vector3.ONE*.083,[Color("bb422a"),Color("dba532"),Color("849638"),Color("a05d48")][(k+j)%4],6,4)
	var p=T.at(-8.6,19.6)
	style(m,"masonry")
	m.pole(p-UP*.1,1.22,1.16,.53,ROCK,18)
	m.pole(p+UP*.39,1.21,1.24,.14,ROCK,18)
	style(m,"plain")
	m.pole(p+UP*.53,1.12,1.12,.017,Color("31746c"),18)
	style(m,"masonry")
	m.loft(p,[[.53,.335,.335],[.7,.24,.24],[1.31,.107,.107],[1.52,.54,.54],[1.62,.58,.58]],ROCK,16)
	for i in range(4):
		var v=Vector3(cos(PI*.5*i),0,sin(PI*.5*i))
		style(m,"plain")
		for j in range(10):
			var t=j*.1
			var q=(j+1)*.1
			m.tube(p+UP*(1.59-1.07*t*t)+v*(.53+t*.32),p+UP*(1.59-1.07*q*q)+v*(.53+q*.32),.016,.014,Color("bad3ca"),4,false)
	m.place(parent,"Market")

func mill(parent):
	var p=T.at(-43,-16)
	var m=G.new(mats)
	style(m,"masonry")
	m.loft(p,[[-1.,2.73,2.73],[.33,2.65,2.65],[1.55,2.25,2.25],[6.45,1.65,1.65],[8.58,1.62,1.62]],Color("eadabc"),18)
	style(m,"wood")
	for y in [1.56,5.86,8.43]:m.pole(p+UP*y,2.49-y*.088,2.44-y*.088,.17,OAK,18)
	m.post(p+FRONT*2.41,Vector3(1.19,2.59,.35),BEAM)
	window(m,p+Vector3(0,4.,2.),RIGHT,FRONT,.94,1.32)
	window(m,p+Vector3(1.96,4.,0),FRONT,RIGHT,.94,1.32)
	style(m,"slate")
	m.loft(p,[[8.59,2.29,2.29],[9.68,1.28,1.28],[10.98,.076,.076]],Color("6b645a"),16)
	style(m,"wood")
	m.pole(p+UP*10.92,.067,.029,1.96,BEAM)
	var pivot=p+Vector3(0,7.82,2.89)
	m.tube(pivot,pivot-FRONT*2.,.21,.34,BEAM)
	m.place(parent,"Windmill")
	m=G.new(mats)
	for j in range(4):
		var dir=Vector3(cos(j*PI/2),sin(j*PI/2),0)
		var u=Vector3(-dir.y,dir.x,0)
		style(m,"wood")
		m.beam(Vector3.ZERO,dir*5.91,.167,OAK)
		m.beam(dir*1.32+u*.39,dir*5.86+u*1.12,.06,OAK)
		for i in range(11):
			m.beam(dir*(1.32+i*.45),dir*(1.32+i*.45)+u*(.39+.073*i),.047,BEAM)
		style(m,"cloth")
		m.quad(dir*1.3,dir*5.81,dir*5.81+u*1.09,dir*1.3+u*.38,Color("ebdbba"),FRONT)
	style(m,"metal")
	m.oval(Vector3.ZERO,Vector3(.37,.37,.32),GOLD,12,7)
	m.place(parent,"MillSails",pivot)

func bluffs(parent):
	var m=G.new(mats)
	var index=0
	for q in data.caps:
		var size=q[2]
		var c=T.at(q[0],q[1])
		var cap=[Color("945868"),Color("67447b"),Color("91536d"),Color("bc6043")][index%4]
		index+=1
		style(m,"plaster")
		m.loft(c,[[-.43,size*.31,size*.3],[.3,size*.35,size*.35],[size*.53,size*.18,size*.17,.17],[size*.81,size*.32,size*.31,.23]],Color("fff6cf"),13)
		var top=c+UP*size*.91
		style(m,"cap")
		m.loft(top,[[-size*.24,size*.38,size*.38],[-size*.155,size*.92,size*.92],[-.04,size,size],[.10*size,.92*size,.92*size],[.31*size,.63*size,.63*size],[.39*size,.31*size,.31*size],[.42*size,.06*size,.06*size]],cap,32)
		for i in range(35):
			var a=TAU*i/35.
			var radial=Vector3(cos(a),0,sin(a))
			style(m,"aqua")
			m.tube(top+radial*size*.28-UP*size*.24,top+radial*size*.939-UP*size*.134,.044,.026,Color("76bba3"),5,false)
			if i%3==0:
				var p=top+radial*size*.79-UP*size*.159
				style(m,"wood")
				m.tube(p,p-UP*.55,.017,.017,BEAM,4)
				light(m,p-UP*.69,.65,false)
			style(m,"plain")
			var k=rng.randf_range(.27,.9)
			var h=sqrt(1.-k*k)*.49-.087
			m.oval(top+radial*k*size+UP*h*size,Vector3(.049,.029,.054)*size,Color("e4b6aa"),7,4)
		style(m,"wood")
		m.pole(c+UP*.42*size,size*.54,size*.55,.092,OAK,20)
		for i in range(14):
			var angle=TAU*i/14.
			var p=c+UP*(.42*size+.09)+Vector3(cos(angle),0,sin(angle))*.51*size
			m.pole(p,.051,.045,.47,OAK,5)
			m.tube(p+UP*.47,c+UP*(.42*size+.56)+Vector3(cos(angle+.449),0,sin(angle+.449))*.51*size,.034,.034,LIGHT,5)
		m.post(c+FRONT*size*.325,Vector3(.79,1.6,.13),BEAM)
		style(m,"aqua")
		m.oval(c+Vector3(0,1.15,size*.332+.061),Vector3(.174,.174,.045),Color("70bfac"))
	var site=T.at(-24,-62)
	style(m,"masonry")
	m.pole(site-UP*.36,2.7,2.58,.46,ROCK,22)
	m.pole(site+UP*.094,2.41,2.45,.045,LIGHT,22)
	for i in range(10):
		var a=i*.38-.12
		var p=site+Vector3(cos(a)*2.45,.04,-sin(a)*2.45)
		style(m,"masonry")
		m.pole(p,.23,.143,.61,ROCK,6)
		style(m,"aqua")
		m.pole(p+UP*.61,.14,.019,.26,Color("65b09e"),6)
	for i in [1,-1]:light(m,site+Vector3(i*2.67,0.,-1.54))
	m.place(parent,"Sporelight")

func trails(parent):
	var m=G.new(mats)
	for q in data.lanterns:
		light(m,T.at(q[0],q[1]),.77 if q[0]>42 else 1.)
	for off in [[-4.,15.],[7.,-18.],[16.,-28.],[47.,-36.],[12.,-71.]]:
		var q=T.at(off[0],off[1])
		style(m,"wood")
		m.box(q+UP*.55,Vector3(1.91,.117,.53),OAK)
		m.box(q+UP*.81-FRONT*.22,Vector3(1.91,.42,.132),OAK)
		for side in [-.77,.77]:m.post(q+RIGHT*side-UP*.22,Vector3(.12,.79,.47),BEAM)
	for k in [0,1,2,3]:
		var previous
		for i in range(11):
			var z=27+i*1.92 if k<2 else -34.-2.3*i
			var x=T.road(z)+(3.4 if k%2==0 else -3.58)
			if k==0 and z<30 or k==1 and z>37 or k==2 and absf(z+43)<4:
				previous=null
				continue
			var v=T.at(x,z,-.13)
			style(m,"wood")
			m.pole(v,.099,.074,1.37,OAK,6)
			if previous!=null:
				for off in [.64,1.18]:m.tube(previous+UP*off,v+UP*off,.058,.049,LIGHT,5)
			previous=v
	m.place(parent,"Rails")
	world_details(parent)

func falls_lanterns(parent: Node3D) -> void:
	var m=G.new(mats)
	var a=T.at(65.77,-95.35,-.46)
	var b=T.at(79.77,-95.88,-.46)
	var left=a+UP*6.62
	var right=b+UP*6.16
	for end in [[a,left],[b,right]]:
		var p=end[0]
		var q=end[1]
		style(m,"masonry")
		m.pole(p,.47,.39,1.24,ROCK,8)
		style(m,"wood")
		m.tube(p+UP,q+UP*.25,.211,.135,BEAM,9)
		m.box(q,Vector3(.66,.14,.62),OAK)
		for j in range(4):
			m.pole(q-UP*(.35+j*.055),.16,.16,.038,LIGHT,9)
		style(m,"metal")
		m.pole(q+UP*.26,.286,.045,.344,IRON,7)
	var prior=left
	for i in range(1,37):
		var f=i/36.
		var pos=left.lerp(right,f)-UP*(7.67*f*(1.-f))
		style(m,"wood")
		m.tube(prior,pos,.031,.031,BEAM,6,false)
		if i%4==2:
			var drop=.61+.17*sin(i*1.08)
			m.tube(pos,pos-UP*drop,.018,.018,OAK,5,false)
			light(m,pos-UP*drop,.94,false)
		prior=pos
	m.place(parent,"FallsLanterns")

func world_details(parent):
	parent.set_meta("chimneys",chimneys)
	parent.set_meta("lamps",lights)

func build(parent):
	for i in range(data.homes.size()):house(parent,data.homes[i],i)
	crossing(parent)
	boathouse(parent)
	square(parent)
	mill(parent)
	bluffs(parent)
	falls_lanterns(parent)
	trails(parent)
