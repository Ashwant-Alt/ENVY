extends RefCounted

# World coordinates in metres. The shell and the offline mesh builder share
# this surface, including the gentle ramps at both ends of the bridge.
static func river(z: float) -> float:
	return 38.0 + 7.0*sin((z+27.0)*.021) + 3.0*sin(z*.056)

static func road(z: float) -> float:
	var valley = lerpf(sin((z-18.0)*.042)*6.0, -24.1+sin(z*.2)*1.1, smoothstep(23.0,53.0,z))
	return minf(river(z)-13.5, valley + clampf((14.0-z)/75.0,0,1)*22.0)

static func ground(x:float,z:float) -> float:
	var h=.34*sin(.195*x+.032*z)+.43*cos(z*.13)+.19*sin(.16*x+.25*z)
	var rd=absf(x-river(z))
	var rise=8.0*smoothstep(58,106,absf(x+10.0))+6.0*smoothstep(70,118,-z)
	var town=smoothstep(4,15,absf(x-road(z)))
	var ridge=15.5*smoothstep(29,55,z)*(1.0-smoothstep(-23,6,x))
	var hill=4.5*exp(-((x+43.0)*(x+43.0)+(z+15.0)*(z+15.0))/570.0)
	var fold=1.3*sin(z*.087+x*.032)*cos(x*.139-z*.021)*smoothstep(19,48,absf(x))
	var h0=lerpf(-1.4,h*(.4+.6*town)+rise+ridge+hill+fold,smoothstep(8,15,rd))
	var blend=(1.0-smoothstep(14.3,18.5,absf(x-river(-43))))*(1.0-smoothstep(2.75,4.5,absf(z+43.0)))*smoothstep(10.1,13.0,rd)
	var base=lerpf(h0,.702,blend)
	if z> -91 or x<65 or x>82:return base
	var edge=Vector2((x-73.75)/5.45,(z+97.45)/3.83).length()
	return lerpf(lerpf(5.81,7.12,smoothstep(.67,1.04,edge)),base,smoothstep(1.04,1.42,edge))

const DOCKS=[-79.,10.,55.]
static func deck(x:float)->float:
	return .75+2.32*(1.-smoothstep(1.6,12.7,absf(x-river(-43.))))

static func jetty(x:float,z:float)->float:
	var start=river(z)-14.3
	return lerpf(ground(start,z)+.095,.21,clampf((x-start)/6.18,0.,1.))

static func floor_y(x:float,z:float) -> float:
	if absf(z+43.0)<2.54 and absf(x-river(-43))<14.8:
		return deck(x)
	for d in DOCKS:
		var start=river(d)-14.3
		if absf(z-d)<1.32 and x>start-.60 and x<start+6.28:return jetty(x,d)
	return ground(x,z)

static func at(x:float,z:float,dy=0.0) -> Vector3:
	return Vector3(x,ground(x,z)+dy,z)

static func distance_to_line(p:Vector2,a:Vector2,b:Vector2) -> float:
	var ab=b-a
	return (p-a-ab*clampf((p-a).dot(ab)/ab.length_squared(),0,1)).length()

const SIDEROADS=[
	Vector2(-2,20),Vector2(-16,16),Vector2(-32,6),Vector2(-40,-13),
	Vector2(-37,-32),Vector2(-24,-62),Vector2(20,-59)]
const TRAIL=[Vector2(46,-43),Vector2(48,-43),Vector2(48.2,-49),Vector2(50.3,-54),
	Vector2(52.1,-60),Vector2(55.6,-67.8),Vector2(59.3,-72.6),Vector2(63.2,-78.4),Vector2(65.2,-86),Vector2(69,-92)]
static func path(x:float,z:float) -> float:
	var p=Vector2(x,z)
	var d=maxf(absf(x-road(z))-2.05,-z-88.0)
	d=minf(d,maxf(absf(z+43.0)-2.04,absf(x-38.0)-25.0))
	d=minf(d,maxf(absf(x+1.0)-5.5,absf(z-20.0)-4.8))
	d=minf(d,maxf(absf(x-river(z)+14.4)-.89,absf(z+19)-74))
	if x<24 and z<25 and z>-69:
		for i in range(1,SIDEROADS.size()):
			d=minf(d,distance_to_line(p,SIDEROADS[i-1],SIDEROADS[i])-1.18)
	if x>40 and z< -37:
		for i in range(1,TRAIL.size()):
			d=minf(d,distance_to_line(p,TRAIL[i-1],TRAIL[i])-.99)
	return d
