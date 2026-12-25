extends RefCounted
const T=preload("res://terrain.gd")
const G=preload("res://geometry.gd")
var noise=FastNoiseLite.new()
var ridges=FastNoiseLite.new()
var mats
var earth_builder
var earth
var cols=0
var rng=RandomNumberGenerator.new()

func _init(materials):
	mats=materials
	rng.seed=7483
	noise.noise_type=FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.seed=73
	noise.frequency=.031
	noise.fractal_octaves=5
	noise.fractal_gain=.57
	ridges.seed=338
	ridges.fractal_type=FastNoiseLite.FRACTAL_RIDGED
	ridges.frequency=.0066
	ridges.fractal_octaves=4
	ridges.fractal_gain=.36

func mountain(x,z):
	var distance_out=maxf(absf(x)-93.,absf(z+13.)-99.)
	var rise=smoothstep(2.,127.,distance_out)
	var river_delta=absf(x-T.river(z))
	var pass_height=smoothstep(12.,56.,river_delta+maxf(0.,distance_out-60.))
	var crags=clampf(ridges.get_noise_2d(x,z)*.5+.5,.02,1.)
	var height=(pow(crags,1.49)*37.+10.+noise.get_noise_2d(x*.23,z*.23)*30.)*rise*pass_height
	height+=maxf(0.,ridges.get_noise_2d(x*2.4,z*2.4))*2.6*smoothstep(14,60,distance_out)
	var second=smoothstep(105.,206.,distance_out)
	height+=second*(clampf(noise.get_noise_2d(x*.44,z*.44)*.45+.52,.1,.97)*88.+6.)
	return T.ground(x,z)+height

func build(parent):
	var m=G.new(mats)
	m.use("terrain")
	# Vary the grid spacing only outside the explorable area.
	var xs:Array=[]
	var zs:Array=[]
	for i in range(-48,49):
		if i==0:continue
		xs.append(signi(i)*(100+abs(i)*5.1))
		zs.append(signi(i)*(104+abs(i)*5.1)-13.)
	for i in range(-99,100):xs.append(float(i))
	for i in range(-103,104):zs.append(float(i-13))
	xs.sort()
	zs.sort()
	var nx=xs.size()
	var nz=zs.size()
	for j in range(nz):
		var z=float(zs[j])
		for i in range(nx):
			var x=float(xs[i])
			var dist=maxf(absf(x)-93.,absf(z+13.)-99.)
			var h=mountain(x,z)
			var coast=1.-smoothstep(10.,14.9,absf(T.river(z)-x))
			var lane=0.0 if dist>0 else 1.-smoothstep(-.8,1.1,T.path(x,z))
			var steep=smoothstep(13.,39.,h)*smoothstep(7.,50.,dist)
			var c=Color(lane,coast,steep)
			m.vertex(Vector3(x,h,z),Vector3.UP,Vector2(x,z)*.1,c)
	for j in range(1,nz-1):
		for i in range(1,nx-1):
			var n=i+j*nx
			var p=m.current.pos
			var normal=(p[n+nx]-p[n-nx]).cross(p[n+1]-p[n-1]).normalized()
			m.current.nrm[n]=normal
			if normal.y<.75:
				var tint=m.current.col[n]
				tint.b=maxf(tint.b,1.-smoothstep(.42,.75,normal.y))
				m.current.col[n]=tint
	cols=nx
	earth_builder=m
	earth=Node3D.new()
	earth.name="Terrain"
	parent.add_child(earth)
	var river=G.new(mats)
	river.use("river")
	for j in range(231):
		var z=j-128.
		for i in range(17):
			var x=T.river(z)+(i-8)*1.84
			river.vertex(Vector3(x,-.48,z),Vector3.UP,Vector2(i/16.,j/8.),Color.WHITE)
			if i<16 and j<230:
				var k=i+j*17
				river.current.tris.append_array([k,k+1,k+17,k+1,k+18,k+17])
	var water=river.place(parent,"River")
	water.layers=2
	water.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var crags=G.new(mats)
	for i in range(295):
		var z=rng.randf_range(-108,79)
		var x=T.river(z)+(1 if i%2==1 else -1)*rng.randf_range(9.4,13.8)
		if absf(z+43.)<4:continue
		rock(crags,T.at(x,z,-.28),Vector3(rng.randf_range(.21,1.1),rng.randf_range(.48,1.28),rng.randf_range(.31,1.02)))
	for j in range(90):
		var z=rng.randf_range(-125,94)
		var x=rng.randf_range(98,125)*(1 if j%2==0 else -1)
		rock(crags,Vector3(x,mountain(x,z)-4,z),Vector3(rng.randf_range(6,15),rng.randf_range(6,14),rng.randf_range(6,16)))
	for j in range(3):
		rock(crags,T.at(-16.3+j*1.4,53+j*1.18,-.6),Vector3(2.5,1.2,1.8))
	for j in range(19):
		var z=-55-j*2.6
		var x=81+sin(j*1.63)*2
		rock(crags,T.at(x,z,-1),Vector3(3,6.+6.*sin(j*.75)*sin(j*.75),3.8))
	crags.place(parent,"Banks")
	falls(parent)

func rock(m,p,size):
	var rings=[]
	var a=rng.randf_range(0,PI)
	var count=8
	var tone=Color("8b989e")*rng.randf_range(.61,1.05)
	for j in range(4):
		var row=[]
		for i in range(count):
			var r=[.78,1.,.83,.56][j]*rng.randf_range(.83,1.14)
			var angle=a+TAU*i/count+j*.1
			var y=[0,.33,.72,.92][j]+rng.randf_range(-.105,.105)
			row.append(p+Vector3(r*cos(angle)+j*.043,y,r*sin(angle))*size)
		rings.append(row)
	m.use("cliff",.29 if size.y>3. else .57)
	for j in range(1,4):
		for i in range(count):
			var a0=rings[j-1][i-1]
			var b=rings[j-1][i]
			var c=rings[j][i]
			var d=rings[j][i-1]
			var n=(d-a0).cross(b-a0).normalized()
			m.quad(a0,b,c,d,tone,n)
	for i in range(1,count-1):
		m.tri(rings[3][0],rings[3][i+1],rings[3][i],tone*Color("c9dbab"),Vector3.UP)

func falls(parent):
	var m=G.new(mats)
	var r=G.new(mats)
	var p=T.at(74,-103)
	for i in range(-6,7):
		for j in range(2):
			var base=p+Vector3(i*2.15,rng.randf_range(-3,-.82)+j*8,-1-2.3*j)
			var gap=abs(i)<2
			rock(r,base,Vector3(3.2,8+rng.randf_range(1.,4.)-(4 if gap and j==1 else 0),2.9 if gap else 5.3))
	m.use("falls")
	for i in range(44):
		for j in range(15):
			var t=j/15.
			var q=(j+1)/15.
			m.quad(water_point(i,q),water_point(i+1,q),water_point(i+1,t),water_point(i,t),Color.WHITE,Vector3.BACK)
	var pool=G.new(mats)
	pool.use("river")
	for i in range(24):
		for j in range(18):
			var a=Vector3(67.75+i*.5,6.82,-101.95+j*.5)
			var x=Vector3.RIGHT*.5
			var z=Vector3.BACK*.5
			pool.quad(a,a+x,a+x+z,a+z,Color.WHITE,Vector3.UP,Vector2.ONE)
	var basin=pool.place(parent,"Pool")
	basin.layers=2
	basin.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for i in range(53):
		var a=TAU*i/53.
		if a>1.28 and a<2.58 and i%3>0:continue
		var dist=rng.randf_range(.84,1.11)
		var x=73.75+cos(a)*5.45*dist
		var z=-97.45+sin(a)*3.83*dist
		var scale_r=rng.randf_range(.41,1.17)
		rock(r,Vector3(x,6.52,z),Vector3(.74,rng.randf_range(.56,1.29),.89)*scale_r)
	for i in range(16):
		var x=rng.randf_range(71.,76.)
		rock(r,Vector3(x,6.13,-98.7+rng.randf_range(-.58,.35)),Vector3(.66,rng.randf_range(.65,1.13),.73))
	# Build irregular shelves and smaller fans of falling water below the lip.
	for side in [-1.,1.]:
		for k in range(26):
			var size=rng.randf_range(.47,2.26)
			var x=74.+side*rng.randf_range(3.46,10.68)
			var z=-100.23-rng.randf_range(.15,2.89)+.19*absf(x-74.)
			var y=rng.randf_range(6.21,17.01)
			rock(r,Vector3(x,y,z),Vector3(size*1.13,size*rng.randf_range(.57,1.48),size))
		for j in range(4):
			var lip=Vector3(74.+side*(2.55+.55*j),18.55-1.39*j,-101.61+j*.48)
			var radius=rng.randf_range(.21,.52)
			for n in range(16):
				var t=n/16.
				var end=(n+1)/16.
				var a=runoff(lip,t,j,side)
				var b=runoff(lip,end,j,side)
				var width=Vector3.RIGHT*radius*(.87+.27*sin(j+.56*n))
				m.quad(b-width,b+width,a+width,a-width,Color.WHITE,Vector3.BACK)
	for n in range(43):
		var side=-1. if n%2 else 1.
		var x=74.+side*rng.randf_range(4.35,11.69)
		var z=rng.randf_range(-100.,-94.)
		var sz=rng.randf_range(.28,1.3)
		if x>67 and z> -96:continue
		rock(r,T.at(x,z,-.39),Vector3(sz*1.25,sz*1.76,sz))
	r.place(parent,"LanternCliffs")
	var fall=m.place(parent,"Cascade")
	fall.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

# A baked contact term where trunks, walls and outcrops meet the grass.
# Updating nearby grid vertices keeps the effect independent of texture size.
func shade_ground(x,z,w,d,radius,amount):
	var part=earth_builder.current
	for j in range(maxi(-116,floori(z-radius-d)),mini(90,ceili(z+d+radius))+1):
		for i in range(maxi(-99,floori(x-radius-w)),mini(99,ceili(x+w+radius))+1):
			var vertex=(j+116+48)*cols+(i+99+48)
			var dist=Vector2(maxf(0,absf(i-x)-w),maxf(0,absf(j-z)-d)).length()
			var c=part.col[vertex]
			c.a=minf(c.a,1.-amount*(1.-smoothstep(0,radius,dist)))
			part.col[vertex]=c

func ambient(data,trunks):
	for h in data.homes:
		shade_ground(h[0],h[1],h[2]*.5,h[3]*.5,2.36,.64)
	for q in data.shops:shade_ground(q[0],q[1],1.21,.57,1.3,.59)
	for q in data.caps:shade_ground(q[0],q[1],q[2]*.18,q[2]*.18,q[2]*.66,.66)
	for q in trunks:
		shade_ground(q[0],q[1],0,0,1.3+q[2]*6.7,.61)
	for q in data.lanterns:shade_ground(q[0],q[1],.13,.13,.98,.43)
	shade_ground(-43,-16,1.83,1.83,3.16,.6)
	shade_ground(18,-79,2.9,2.9,1.23,.56)
	shade_ground(-8.6,19.6,.82,.82,1.52,.6)
	shade_ground(-24,-62,1.63,1.63,2.2,.64)
	# Split after computing the original shared normals and contact shade.
	# An entire mountain behind the camera now costs no vertex processing.
	var source=earth_builder.current
	var rows=int(source.pos.size()/cols)
	for z0 in range(0,rows-1,51):
		for x0 in range(0,cols-1,49):
			var x1=mini(x0+49,cols-1)
			var z1=mini(z0+51,rows-1)
			var stride=x1-x0+1
			var chunk=G.new(mats)
			chunk.use("terrain")
			for z in range(z0,z1+1):
				for x in range(x0,x1+1):
					var i=x+z*cols
					chunk.vertex(source.pos[i],source.nrm[i],source.uv[i],source.col[i])
					if x<x1 and z<z1:
						var a=x-x0+(z-z0)*stride
						chunk.current.tris.append_array([a,a+1,a+stride,a+1,a+stride+1,a+stride])
			var tile=chunk.place(earth,"Tile_%d_%d"%[x0,z0])
			tile.layers=8
			tile.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	earth_builder=null

func runoff(lip: Vector3,t: float,index: int,side: float) -> Vector3:
	var s=t*t
	var x=side*(.34*sin(2.7*t+index)-.45*s)
	return lip+Vector3(x,-(lip.y-6.53)*s,2.94*t+sin(13.*t+index)*.061)

func water_point(i,t):
	var u=i/44.-.5
	var x=74.+u*(4.96+1.28*t*t)+.068*sin(13.*t+i*.48)+.068*sin(i*1.55)*t
	var height=19.83+.125*sin(i*.32)-13.64*t*t
	var z=-101.96+.32*sin(i*.74)+.075*sin(i*2.4)+3.34*t+.19*t*t
	return Vector3(x,height,z)
