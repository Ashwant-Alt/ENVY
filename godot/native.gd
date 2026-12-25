extends RefCounted
# Desktop controls for opening the same world directly in the Godot editor.
const T=preload("res://terrain.gd")
var data
var trees
var drag=false
var spot=0
var s={"time":0.,"x":0.,"y":0.,"z":0.,"cx":0.,"cy":5.,"cz":10.,"yaw":0.,"pitch":0.,
"heading":0.,"quality":"balanced","active":true,"paused":false,"photo":false,"flight":false,
"horse":true,"third":true,"hidePlayer":false,"night":0.,"noon":0.,"dusk":0.,"storm":.1,"wet":.48,
"rain":0.,"gait":0.,"power":0.,"speed":0.,"flash":0.,"shelter":0.,"capture":0.,"zoom":.96,
"boat":false,"paddle":0.,"mooring":0.,"spirit":true,"gx":0.,"gy":0.,"gz":0.,"alt":0.,"unlocked":true,
"chimes":[],"resonance":0.}
var notes: Array = []
var tilt=-.11
var goal_rain=0.
func _init(layout,colliders):
	data=layout
	trees=colliders
	move_to(0)
func move_to(i):
	var q=data.locations[i]
	s.x=q.x
	s.z=q.z
	s.yaw=q.yaw
	s.heading=q.get("heading",q.yaw)
	tilt=q.pitch
	s.horse=q.get("horse",false)
	s.flight=false
	s.boat=false
	s.paddle=.0
	s.alt=0.
	if i==4:s.unlocked=true
func handle(event):
	if event is InputEventMouseButton:
		if event.button_index==MOUSE_BUTTON_LEFT:
			drag=event.pressed
		# Only an explicit right-click releases a lantern in the native preview.
		if event.pressed and event.button_index==MOUSE_BUTTON_RIGHT:
			var view: Vector2 = Engine.get_main_loop().root.get_visible_rect().size
			notes.append([event.position.x/view.x,event.position.y/view.y,false])
	if event is InputEventMouseMotion and drag:
		s.yaw+=event.relative.x*.0042
		tilt=clampf(tilt-event.relative.y*.0038,-.96,.64)
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode>=KEY_1 and event.keycode<=KEY_8:move_to(event.keycode-KEY_1)
		match event.keycode:
			KEY_B:
				if not s.flight and not s.boat:s.horse=not s.horse
			KEY_R:
				if s.unlocked and not s.boat and (not s.flight or clear_at(s.x,s.z)):
					s.flight=not s.flight
					s.horse=false
			KEY_F:toggle_skiff()
			KEY_V:s.third=not s.third
			KEY_T:goal_rain=1.-goal_rain
			KEY_N:s.night=1.-s.night
			KEY_ESCAPE:s.paused=not s.paused
func clear_at(x,z):
	if absf(x)>88 or z>76 or z< -105:return false
	if Vector2((x-73.75)/5.45,(z+97.45)/3.83).length()<1.02:return false
	if absf(x-T.river(z))<11.65 and absf(z+43.)>2.1:
		var on_jetty=false
		for d in T.DOCKS:
			if absf(z-d)<1.05 and x<T.river(d)-8.29 and x>T.river(d)-14.6:on_jetty=true
		if not on_jetty:return false
	for o in data.homes:
		if absf(x-o[0])<o[2]*.5+.41 and absf(z-o[1])<o[3]*.5+.41:return false
	for q in data.caps:
		if Vector2(x-q[0],z-q[1]).length()<q[2]*.55+.23:return false
	for l in data.lanterns:
		if Vector2(x-l[0],z-l[1]).length()<.4:return false
	for tr in trees:
		if absf(x-tr[0])<tr[2]+.22 and absf(z-tr[1])<tr[2]+.22:return false
	return true
func step(dt):
	if s.paused:return s
	s.chimes=notes
	s.resonance=clampf(s.resonance-dt*.079+notes.size()*.28,0.,1.)
	notes=[]
	s.time+=dt
	var f=Input.get_axis("ui_down","ui_up")+float(Input.is_key_pressed(KEY_W))-float(Input.is_key_pressed(KEY_S))
	var r=Input.get_axis("ui_left","ui_right")+float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A))
	var move=Vector2(r,-f).limit_length(1.).rotated(s.yaw)
	s.yaw+=(float(Input.is_key_pressed(KEY_E))-float(Input.is_key_pressed(KEY_Q)))*dt*1.6
	s.speed=(11. if s.flight else 6.35 if s.horse else 2.95)*move.length()*(1.8 if Input.is_key_pressed(KEY_SHIFT) else 1.)
	if Input.is_key_pressed(KEY_SPACE):s.speed=0.
	if s.speed>.1:s.heading=lerp_angle(s.heading,atan2(move.x,-move.y),minf(1.,dt*8.))
	var x=clampf(s.x+move.x*dt*s.speed,-88.,88.)
	var z=clampf(s.z+move.y*dt*s.speed,-105.,76.)
	if s.boat:
		s.speed=move.length()*(8.4 if Input.is_key_pressed(KEY_SHIFT) else 5.37)
		if Input.is_key_pressed(KEY_SPACE):s.speed=0.
		row(move,dt)
		return s
	if s.flight or clear_at(x,s.z):s.x=x
	if s.flight or clear_at(s.x,z):s.z=z
	if Vector2(s.x+24.,s.z+62.).length()<8.5:s.unlocked=true
	s.alt=lerpf(s.alt,11.7 if s.flight else 0.,dt*1.8)
	s.y=T.floor_y(s.x,s.z)+s.alt
	s.gait+=minf(14.,s.speed*(1.68 if s.horse else 3.55))*dt
	s.power=lerpf(s.power,minf(1.,s.speed/2.8),dt*6.)
	var reach=(9.15 if s.flight else 6.13 if s.horse else 4.72) if s.third else 0.
	var ang=(.336 if s.flight else .19 if s.horse else .23)-tilt*.74
	s.cx=s.x-sin(s.yaw)*reach*cos(ang)
	s.cz=s.z+cos(s.yaw)*reach*cos(ang)
	s.cy=maxf(s.y+(1.87 if s.flight else 2.23 if s.horse else 1.46)+sin(ang)*reach,T.floor_y(s.cx,s.cz)+.91)
	s.pitch=tilt-((.297 if s.flight else .165) if s.third else 0.)
	s.hidePlayer=not s.third
	s.gx=s.x+cos(s.yaw)*1.65+sin(s.yaw)*1.2
	s.gz=s.z+sin(s.yaw)*1.65-cos(s.yaw)*1.2
	s.gy=s.y+1.6+.18*sin(s.time*2.)
	s.rain=lerpf(s.rain,goal_rain,dt)
	s.storm=.1+.9*s.rain
	s.wet=.5+s.rain*.5
	return s

func toggle_skiff():
	if s.flight or s.alt>.2:return
	var dock=0
	for i in T.DOCKS.size():
		if absf(T.DOCKS[i]-s.z)<absf(T.DOCKS[dock]-s.z):dock=i
	var z=T.DOCKS[dock]
	var x=T.river(z)
	if not s.boat and (absf(z-s.z)>3.3 or s.x<x-18.4 or s.x>x-7.8):return
	s.boat=not s.boat
	s.mooring=dock
	s.horse=false
	s.third=true
	s.speed=0.
	s.power=.0
	s.z=z
	s.x=x-(4.52 if s.boat else 13.32)
	s.yaw=(PI-.14 if z<20. else -.1) if s.boat else -PI*.5
	s.heading=s.yaw
	tilt=-.052 if s.boat else .0
func row(move,dt):
	s.z=clampf(s.z+move.y*dt*s.speed,-102.,71.)
	var space=smoothstep(4.2,14.2,absf(s.z+43.))
	var center=lerpf(T.river(-43.),T.river(s.z),space)
	var radius=lerpf(1.14,7.44,space)
	var edge=center-radius
	for z in T.DOCKS:
		edge=maxf(edge,lerpf(T.river(z)-5.91,edge,smoothstep(2.8,6.,absf(z-s.z))))
	s.x=clampf(s.x+move.x*dt*s.speed,edge,center+radius)
	s.power=lerpf(s.power,minf(1.,s.speed/4.21),1.-exp(-dt*4.81))
	s.paddle+=dt*(3.14+.367*s.speed)*s.power
	s.y=-.455+.036*sin(s.time*1.66)+.019*sin(s.paddle*2.)*s.power
	var reach=7.16*smoothstep(4.91,12.,absf(s.z+43.)) if s.third else .0
	var a=.329-tilt*.74
	s.cx=s.x-sin(s.yaw)*reach*cos(a)
	s.cz=s.z+cos(s.yaw)*reach*cos(a)
	s.cy=maxf(.18,s.y+1.34+sin(a)*reach)
	if absf(s.cz+43)<4.:s.cy=minf(s.cy,1.26)
	s.pitch=tilt-.282*smoothstep(0.,6.,reach)
	s.hidePlayer=reach<1.08
	s.gx=s.x+cos(s.yaw)*1.65+sin(s.yaw)*1.2
	s.gz=s.z+sin(s.yaw)*1.65-cos(s.yaw)*1.2
	s.gy=s.y+1.6+.18*sin(s.time*2.)
	s.rain=lerpf(s.rain,goal_rain,dt)
	s.storm=.1+.9*s.rain
	s.wet=.5+s.rain*.5
