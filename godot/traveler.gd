extends RefCounted
const T=preload("res://terrain.gd")
const G=preload("res://geometry.gd")
const X=Vector3.RIGHT
const Y=Vector3.UP
const Z=Vector3.BACK
const CLOAK=Color("145442")
const TUNIC=Color("24463e")
const TRIM=Color("caa45e")
const HIDE=Color("462f24")
const STRAP=Color("845337")
const LINING=Color("12272c")
const SKIN=Color("b98260")
const HAIR=Color("241915")
var root
var upper
var shoulder
var head
var cloak
var arms=[]
var boots=[]
var legs
var seated
var mats
var buddy
var ears=[]

func _init(lib):
	mats=lib.duplicate()
	mats.mantle=ShaderMaterial.new()
	mats.mantle.shader=preload("res://shaders/mantle.gdshader")
	mats.mantle.set_shader_parameter("fabric",preload("res://textures/plaster_n.webp"))
	mats.spirit=ShaderMaterial.new()
	mats.spirit.shader=preload("res://shaders/companion.gdshader")
func build(parent):
	root=Node3D.new()
	root.name="Traveller"
	parent.add_child(root)
	var m=G.new(mats)
	m.use("cloth")
	m.loft(Vector3.ZERO,[[-.088,.201,.159],[-.023,.185,.141],[.127,.156,.126],
		[.331,.187,.146,0,-.023],[.478,.226,.134,0,-.032],
		[.548,.156,.118,0,-.026],[.561,.094,.081,0,-.031]],TUNIC,20)
	m.loft(Vector3.ZERO,[[.026,.199,.146],[.083,.184,.144]],HIDE,18)
	m.use("metal")
	m.box(Vector3(0,.053,-.154),Vector3(.072,.049,.016),TRIM)
	m.use("cloth")
	m.tube(Vector3(-.146,.472,-.129),Vector3(.15,.117,-.097),.019,.028,STRAP,7)
	m.pole(Vector3(0,.522,-.022),.071,.077,.172,SKIN,12)
	m.oval(Vector3(0,.525,.003),Vector3(.257,.093,.195),CLOAK,20,7)
	m.oval(Vector3(0,.49,.087),Vector3(.228,.113,.147),CLOAK,20,8)
	m.use("metal")
	m.oval(Vector3(.12,.516,-.163),Vector3(.038,.038,.018),TRIM,11,6)
	for i in range(5):
		var p=Vector3(-.122+i*.053,.495-sin(PI*i/4.)*.05,-.172)
		m.oval(p,Vector3(.019,.009,.012),TRIM,7,4)
	upper=m.place(root,"Coat")
	m=G.new(mats)
	m.loft(Vector3.ZERO,[[-.133,.05,.063,0,-.045],[-.106,.086,.096,0,-.025],[-.055,.107,.123],
		[.026,.118,.133],[.084,.114,.12],[.138,.074,.09],[.152,.04,.052]],SKIN,17)
	m.oval(Vector3(0,-.037,-.128),Vector3(.022,.034,.024),SKIN)
	m.tube(Vector3(-.027,-.076,-.125),Vector3(.026,-.076,-.125),.004,.004,Color("6e4235"),6)
	for a in [-1,1]:
		m.oval(Vector3(a*.112,-.019,.012),Vector3(.022,.041,.024),SKIN,8,6)
		m.oval(Vector3(a*.047,.004,-.125),Vector3(.017,.009,.008),Color("253030"),8,6)
		m.tube(Vector3(a*.025,.026,-.135),Vector3(a*.077,.027,-.11),.008,.006,HAIR,7)
	m.oval(Vector3(0,.079,.023),Vector3(.141,.109,.145),HAIR,18,10)
	m.oval(Vector3(0,.018,.079),Vector3(.135,.144,.085),HAIR,18,9)
	for i in range(33):
		var a=i*2.397
		var k=sin(i*11.73)
		var p=Vector3(sin(a)*.118,.055+.046*k-.036*cos(a),cos(a)*.118+.02)
		var basis=Basis(Z,-sin(a)*.38+.11*k)*Basis(X,.54*cos(a))
		m.oval(p,Vector3(.037,.069+.024*cos(a),.045),HAIR*(.78+.23*sin(a*4.3)),8,5,basis)
	head=m.place(upper,"Head",Vector3(0,.73,-.044))
	for side in [-1,1]:
		m=G.new(mats)
		m.use("cloth")
		m.loft(Vector3.ZERO,[[-.307,.061,.068],[-.224,.073,.077],[-.101,.084,.089],[.042,.091,.103],[.076,.044,.076]],TUNIC,12)
		m.use("metal")
		m.oval(Vector3(side*.022,-.006,0),Vector3(.099,.075,.112),Color("896f45"),11,6)
		var arm=m.place(upper,"Sleeve",Vector3(.209*side,.461,-.018))
		m=G.new(mats)
		m.loft(Vector3.ZERO,[[-.262,.037,.047],[-.209,.044,.055],[-.088,.057,.07],[.017,.062,.067]],HIDE,10)
		for h in [-.064,-.198]:m.pole(Y*h,.055,.055,.016,STRAP,10)
		m.use("metal")
		m.pole(-Y*.226,.05,.05,.015,TRIM,10)
		m.use("plain")
		m.oval(-Y*.282,Vector3(.041,.064,.047),HIDE)
		var hand=m.place(arm,"Glove",Vector3.DOWN*.28)
		arms.append([arm,hand,side])
	legs=Node3D.new()
	legs.name="Walking"
	root.add_child(legs)
	seated=Node3D.new()
	seated.name="Mounted"
	root.add_child(seated)
	for side in [-1.,1.]:
		m=G.new(mats)
		m.use("cloth")
		m.loft(Vector3.ZERO,[[-.427,.077,.083],[-.297,.085,.095],[-.144,.098,.113],[.034,.095,.12]],LINING,12)
		var thigh=m.place(legs,"Thigh",X*.105*side)
		m=G.new(mats)
		m.loft(Vector3.ZERO,[[-.381,.059,.073],[-.289,.057,.063,0,.018],[-.126,.081,.092,0,.022],[.02,.075,.077]],HIDE,11)
		m.pole(Y*-.111,.088,.083,.052,STRAP,11)
		m.oval(Vector3(0,-.407,-.037),Vector3(.075,.066,.145),HIDE,12,7)
		m.oval(Vector3(0,-.451,-.047),Vector3(.076,.025,.139),HAIR,10,5)
		var boot=m.place(thigh,"Boot",Y*-.418)
		boots.append([thigh,boot,side])
		m=G.new(mats)
		var hip=X*side*.139
		var knee=Vector3(side*.415,-.293,-.226)
		var ankle=Vector3(side*.446,-.614,-.174)
		m.use("cloth")
		m.tube(hip,knee,.113,.076,LINING,12)
		m.oval(knee,Vector3(.078,.093,.081),LINING)
		m.tube(knee,ankle,.082,.067,HIDE,11)
		m.tube(knee,knee.lerp(ankle,.17),.088,.092,STRAP,11)
		m.oval(ankle-Z*.056,Vector3(.069,.076,.132),HIDE)
		m.place(seated,"RidingBoot")
	build_cloak()
	spirit(parent)

func fold(u,t):
	return Vector3(u*(.245+.266*t),-t*(1.146-.043*sin(u*PI*1.5)),.062+.09*sin(t*PI)+.404*t*t+.043*sin(u*14.+t*1.17)*(.56+t*.57)-.13*u*u)
func build_cloak():
	var m=G.new(mats)
	for i in range(24):
		var u=-1+i/12.
		var v=u+1./12.
		for j in range(13):
			var t=j/13.
			var end=(j+1)/13.
			m.use("cloth")
			var color=CLOAK*(.91+.126*sin(u*13.6))
			m.quad(fold(u,t),fold(u,end),fold(v,end),fold(v,t),color,Vector3(0,.28,1).normalized())
		m.use("metal")
		for t in [.951,.983]:
			m.tube(fold(u,t)+Z*.005,fold(v,t)+Z*.005,.005,.005,TRIM,4,false)
	for side in [-1,1]:
		m.use("metal")
		for j in range(16):
			var t=j/16.
			m.tube(fold(side*.957,t)+Z*.006,fold(side*.957,t+.0625)+Z*.006,.006,.006,TRIM,4,false)
			if j>8:
				var p=fold(side*.89,t)+Z*.009
				m.tube(p,fold(side*.79,t-.048)+Z*.011,.006,.001,TRIM,5)
	# Raised embroidery reads as fine gold lines on the moving fabric.
	for j in range(7):
		var p=fold(0,.231+j*.022)+Z*.014
		for side in [-1,1]:
			var q=fold(side*(.078+.022*j),.228+j*.019)+Z*.016
			m.tube(p,q,.005,.004,TRIM,5)
			m.tube(q,fold(side*(.12+.021*j),.191+j*.02)+Z*.021,.004,.002,TRIM,4)
	m.tube(fold(0,.167)+Z*.014,fold(0,.423)+Z*.017,.005,.005,TRIM,6)
	cloak=m.place(upper,"Mantle",Vector3(0,.497,.129))
	cloak.material_override=mats.mantle

func spirit(parent):
	var m=G.new(mats)
	m.use("spirit")
	m.oval(Vector3.ZERO,Vector3(.117,.152,.112),Color("7ce3bc"),13,8)
	m.oval(Vector3(0,.105,-.032),Vector3(.134,.115,.123),Color("a5efd3"),14,9)
	m.tube(Vector3(0,-.063,.038),Vector3(0,-.234,.14),.074,.017,Color("52ae98"),8)
	for side in [-1.,1.]:
		m.use("spirit")
		m.loft(Vector3(side*.08,.179,0),[[.0,.043,.046],[.064,.037,.034,side*.019,.01],[.132,.004,.004,side*.04,.032]],Color("8eebbc"),9)
		m.oval(Vector3(side*.136,.017,.049),Vector3(.068,.026,.043),Color("a6ffdd"),9,5)
		m.use("plain")
		m.oval(Vector3(.047*side,.101,-.151),Vector3(.021,.026,.01),Color("052e2c"),10,6)
		m.oval(Vector3(.045*side,.114,-.16),Vector3.ONE*.006,Color.WHITE,6,4)
	buddy=m.place(parent,"Wisp")

func animate(s,p,horse,dragon,skiffs):
	var fly=s.flight or s.alt>.6
	var riding=s.horse or fly or s.boat
	mats.mantle.set_shader_parameter("clock",s.time)
	mats.mantle.set_shader_parameter("flutter",s.power*.7+s.storm*.34)
	mats.spirit.set_shader_parameter("clock",s.time)
	mats.spirit.set_shader_parameter("night",s.night)
	buddy.visible=s.spirit and not s.get("hideSpirit",false)
	buddy.scale=Vector3.ONE*.77
	buddy.position=Vector3(s.gx,s.gy,s.gz)
	buddy.rotation=Vector3(.025*sin(s.time*1.4),-s.yaw+PI+.32*sin(s.time*.92),.11*sin(s.time*1.5))
	root.visible=not s.hidePlayer
	if not root.visible:return
	var gait=s.gait
	var power=s.power
	if s.boat:
		root.position=skiffs.seat.origin
	elif s.horse:
		root.position=horse.root.transform*(horse.body.transform*Vector3(0,1.68,.056))
	elif fly:
		root.position=dragon.seat.origin
	else:root.position=p+Vector3.UP*(.892+.019*power*(1.-cos(gait*2)))
	root.basis=skiffs.seat.basis if s.boat else dragon.seat.basis if fly else Basis(Y,-s.heading)
	seated.scale=Vector3(.69,1.,1.67) if s.boat else Vector3.ONE
	legs.visible=not riding
	seated.visible=riding
	upper.rotation.x=-.045-(.1*power if riding else .058*power)+.013*cos(gait*2)*power
	upper.rotation.y=.085*sin(gait)*power if not riding else .0
	head.rotation.y=.169*sin(s.time*.91)*(1.-power)
	head.rotation.x=.032*sin(s.time*1.66)+.068*power
	var incline=horse.body.rotation.x if s.horse else .0
	cloak.rotation.x=(-.71+incline*.81 if riding else -.075)-.193*power-.038*sin(s.time*2.87)-upper.rotation.x
	cloak.rotation.y=(.112 if riding else .032)+.066*sin(s.time*1.61)
	cloak.rotation.z=.049*sin(s.time*2.36)+.038*power*sin(gait)
	for pair in arms:
		var side=pair[2]
		pair[0].rotation=Vector3(.66 if riding else .47*side*sin(gait)*power,0,side*.097)
		pair[1].rotation.x=1.31 if riding else .36+.17*cos(gait)*power
	if s.boat:
		upper.rotation.x=-.074+.15*sin(s.paddle)*power
		cloak.rotation.x=-.66
		for pair in arms:
			pair[0].rotation=Vector3(.489-.616*sin(s.paddle)*power,.0,.425*pair[2])
			pair[1].rotation.x=1.67+.129*cos(s.paddle)*power
	if not riding:
		for pair in boots:
			var a=gait+(PI if pair[2]<0 else 0)
			var lift=maxf(0.,cos(a))*power
			pair[0].rotation.x=sin(a)*.47*power+.37*lift
			pair[1].rotation.x=-.79*lift
			pair[0].position.y=lift*.043
