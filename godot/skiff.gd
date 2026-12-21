extends RefCounted
const T=preload("res://terrain.gd")
const G=preload("res://geometry.gd")
const Y=Vector3.UP
const Z=Vector3.BACK
const X=Vector3.RIGHT
const OAK=Color("bc9162")
const GOLD=Color("c39957")
const LEATHER=Color("754930")
const TIMBER=Color("96603f")
const PAINT=Color("1e4d44")
var boats=[]
var oars=[]
var seat=Transform3D.IDENTITY
var irons=[]

func edge(f,h,side):
	var tip=absf(f)
	var beam=(.698+.138*h)*(1.-.89*pow(tip,2.31))*(1.+f*.123)
	var y=-.198+h*.715+pow(tip,3.)*(.21-.083*f)
	return Vector3(side*beam,y,f*2.19)

func build(parent,mats):
	var m=G.new(mats)
	for j in range(24):
		var u=j/12.-1.
		var v=(j+1)/12.-1.
		m.use("wood",1.2)
		m.quad(edge(u,.467,-1),edge(u,.467,1),edge(v,.467,1),edge(v,.467,-1),TIMBER,Y)
		for side in [-1.,1.]:
			var direction=X*side
			for k in range(5):
				var a=edge(u,k*.2,side)
				var b=edge(v,k*.2,side)
				var c=edge(v,(k+1)*.2,side)
				var d=edge(u,(k+1)*.2,side)
				m.use("wood",.67)
				m.quad(a,b,c,d,TIMBER*(.89+.078*k),direction)
				m.tube(d,c,.014,.014,LEATHER,5,false)
			var l=edge(u,1.,side)
			var r=edge(v,1.,side)
			m.use("plain")
			m.beam(l-Y*.072,r-Y*.072,.105,PAINT)
			m.use("metal")
			m.tube(l-Y*.139,r-Y*.139,.012,.012,GOLD,6,false)
			m.use("wood")
			m.tube(l,r,.048,.048,OAK,8)
			if j%4==1:
				m.tube(edge(u,.17,side)-direction*.044,l-direction*.067,.046,.042,OAK,7)
	for side in [-1.,1.]:
		m.use("wood")
		for j in [0.,.5]:
			m.quad(edge(side,j,-1),edge(side,j,1),edge(side,j+.5,1),edge(side,j+.5,-1),OAK,Z*side)
		m.tube(edge(side,.11,1),edge(side,1.,1)+Y*.12,.089,.059,OAK,8)
		m.tube(edge(side,.11,-1),edge(side,1.,-1)+Y*.12,.089,.059,OAK,8)
		var v=X*.79*side+Y*.53-Z*.175
		m.use("metal")
		m.pole(v-Y*.09,.037,.028,.181,GOLD,9)
		m.oval(v+Y*.09,Vector3(.05,.063,.074),GOLD,8,6)
	m.use("wood",.86)
	for h in [-1.14,.026,1.1]:
		m.box(Y*.46+Z*h,Vector3(1.609 if h>-.5 and h<.5 else 1.256,.075,.34),OAK)
	m.use("cloth")
	m.oval(Vector3(0,.517,.023),Vector3(.331,.063,.219),PAINT)
	m.use("wood")
	m.box(Vector3(0,.374,1.541),Vector3(.72,.11,.39),TIMBER)
	m.pole(Vector3(.111,.396,1.5),.153,.137,.06,LEATHER,9)
	m.use("lamp")
	m.pole(Vector3(.111,.456,1.5),.092,.089,.211,Color("e59d38"),8)
	m.use("metal")
	m.pole(Vector3(.111,.667,1.5),.152,.04,.093,GOLD,8)
	for i in range(5):
		m.pole(Vector3(.111+.096*sin(i*TAU/5.),.437,1.5+.096*cos(i*TAU/5.)),.013,.012,.248,LEATHER,5)
	var hull=m.mesh()
	m=G.new(mats)
	m.use("wood",.85)
	m.tube(-X*.657,X*1.27,.03,.041,OAK,10)
	m.tube(-X*.672,-X*.461,.043,.043,LEATHER,9)
	m.tube(X*1.078,X*1.61,.039,.106,TIMBER,9)
	m.oval(X*1.564,Vector3(.292,.129,.051),OAK,10,7)
	m.use("metal")
	m.tube(-X*.093,X*.086,.046,.047,GOLD,9)
	var blade=m.mesh()
	for i in T.DOCKS.size():
		var boat=MeshInstance3D.new()
		boat.name="RiverSkiff"+str(i)
		boat.mesh=hull
		parent.add_child(boat)
		boats.append(boat)
		var pair=[]
		for a in [-1.,1.]:
			var oar=MeshInstance3D.new()
			oar.mesh=blade
			oar.position=Vector3(a*.79,.62,-.175)
			boat.add_child(oar)
			pair.append(oar)
		oars.append(pair)

func animate(s,p):
	var t=s.time
	for i in boats.size():
		var boat=boats[i]
		var z=T.DOCKS[i]
		var moving=s.boat and i==int(s.mooring)
		var power=s.power if moving else .0
		var yaw=-s.heading if moving else .051*sin(t*.46+i)
		boat.visible=moving or absf(s.z-z)<108.
		if not boat.visible:continue
		boat.position=p if moving else Vector3(T.river(z)-6.927,-.456+sin(t*1.71+i)*.038,z)
		boat.rotation=Vector3(.019*sin(t*1.17+i)-power*.038*cos(s.paddle),yaw,.038*sin(t*1.606+i))
		var beat=s.paddle
		for j in range(2):
			var oar=oars[i][j]
			var side=-1 if j==0 else 1
			var pull=1.36 if not moving else .19+sin(beat)*.786*power
			var lift=-.139 if not moving else -.334-cos(beat)*.221*power
			oar.basis=Basis(Y,-side*pull)*Basis(Z,side*lift)*Basis(Y,0. if j==1 else PI)
		if moving:seat=boat.transform*Transform3D(Basis.IDENTITY,Vector3(0,.635,.058))
