extends RefCounted
# Indexed construction primitives for architecture, terrain and articulated figures.
# A builder has one surface per material. Independent posts, trim and roof planes
# are submitted together, while moving parts keep their own pivots.
var packs = {}
var mats:Dictionary
var current
var key:String
var uv_scale=1.0

class Surface:
	var pos=PackedVector3Array()
	var nrm=PackedVector3Array()
	var uv=PackedVector2Array()
	var col=PackedColorArray()
	var tris=PackedInt32Array()

func _init(materials={}):
	mats=materials
	use("plain")

static func library():
	var lib={}
	for t in ["plain","cloth","metal","glass","lamp","aqua","spirit","wood","granite","bark","slate","masonry","plaster","leaf","flower"]:
		var m=StandardMaterial3D.new()
		m.resource_name=t
		m.vertex_color_use_as_albedo=true
		m.vertex_color_is_srgb=true
		m.cull_mode=BaseMaterial3D.CULL_DISABLED
		m.roughness=.88
		if t in ["wood","granite","bark","slate","masonry","plaster"]:
			m.albedo_texture=load("res://textures/"+t+".webp")
			m.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
			m.normal_enabled=true
			m.normal_texture=load("res://textures/"+t+"_n.webp")
			m.normal_scale=.85
			m.roughness=.76
		if t=="granite" or t=="slate":
			m.metallic_specular=.09
			m.roughness=.93
		if t=="metal":
			m.metallic=.48
			m.roughness=.32
		if t=="cloth":
			m.rim_enabled=true
			m.rim=.16
			m.rim_tint=.6
		if t in ["glass","lamp","aqua","spirit"]:
			m.emission_enabled=true
			m.emission=Color("ffad4a") if t in ["glass","lamp"] else Color("54edd1")
			m.emission_energy_multiplier=.57 if t!="lamp" else 1.1
			m.roughness=.25
		lib[t]=m
	return lib

func use(k:String,scale_uv=1.0):
	key=k
	if not packs.has(k):packs[k]=Surface.new()
	current=packs[k]
	uv_scale=scale_uv
	return self

func vertex(p:Vector3,n:Vector3,uv:Vector2,c:Color):
	current.pos.push_back(p)
	current.nrm.push_back(n)
	current.uv.push_back(uv)
	current.col.push_back(c)

func tri(a:Vector3,b:Vector3,c:Vector3,color:Color,n=Vector3.ZERO):
	var i=current.pos.size()
	var normal=(b-a).cross(c-a).normalized()
	if n==Vector3.ZERO:n=normal
	vertex(a,n,Vector2.ZERO,color)
	vertex(b,n,Vector2((b-a).length(),0)*uv_scale,color)
	vertex(c,n,Vector2((b-a).length()*.5,(c-a).length())*uv_scale,color)
	if normal.dot(n)>0:current.tris.append_array([i,i+2,i+1])
	else:current.tris.append_array([i,i+1,i+2])

func quad(a:Vector3,b:Vector3,c:Vector3,d:Vector3,color:Color,n=Vector3.ZERO,uvsize=Vector2.ZERO):
	var i=current.pos.size()
	var normal=(b-a).cross(d-a).normalized()
	if n==Vector3.ZERO:n=normal
	var sz=Vector2((b-a).length(),(d-a).length())*uv_scale if uvsize==Vector2.ZERO else uvsize
	vertex(a,n,Vector2(0,sz.y),color)
	vertex(b,n,sz,color)
	vertex(c,n,Vector2(sz.x,0),color)
	vertex(d,n,Vector2.ZERO,color)
	if normal.dot(n)>0:current.tris.append_array([i,i+2,i+1,i,i+3,i+2])
	else:current.tris.append_array([i,i+1,i+2,i,i+2,i+3])

func box(p:Vector3,size:Vector3,color:Color,rot=Basis.IDENTITY):
	var x=rot.x*size.x*.5
	var y=rot.y*size.y*.5
	var z=rot.z*size.z*.5
	quad(p-x-y+z,p+x-y+z,p+x+y+z,p-x+y+z,color,rot.z)
	quad(p+x-y-z,p-x-y-z,p-x+y-z,p+x+y-z,color,-rot.z)
	quad(p+x-y+z,p+x-y-z,p+x+y-z,p+x+y+z,color,rot.x)
	quad(p-x-y-z,p-x-y+z,p-x+y+z,p-x+y-z,color,-rot.x)
	quad(p-x+y+z,p+x+y+z,p+x+y-z,p-x+y-z,color,rot.y)
	quad(p-x-y-z,p+x-y-z,p+x-y+z,p-x-y+z,color,-rot.y)

func post(base:Vector3,sz:Vector3,color:Color):
	box(base+Vector3.UP*sz.y*.5,sz,color)

func beam(a:Vector3,b:Vector3,r:float,color:Color,depth=0.0):
	var axis=(b-a).normalized()
	if axis.length_squared()<.1:return
	var x=Vector3.FORWARD.cross(axis)
	if x.length_squared()<.02:x=Vector3.RIGHT.cross(axis)
	x=x.normalized()
	box((a+b)*.5,Vector3(r,(b-a).length(),depth if depth>0 else r),color,Basis(x,axis,x.cross(axis)))

func tube(a:Vector3,b:Vector3,r:float,rt:float,color:Color,count=8,cap=true):
	var delta=b-a
	var axis=delta.normalized()
	if delta.length()<.0001:return
	var ux=axis.cross(Vector3.UP)
	if ux.length_squared()<.01:ux=Vector3.RIGHT
	ux=ux.normalized()
	var vz=axis.cross(ux).normalized()
	var start=current.pos.size()
	var side=TAU*(r+rt)*.5*uv_scale
	for i in range(count+1):
		var ang=i*TAU/count
		var radial=ux*cos(ang)+vz*sin(ang)
		var normal=(radial+axis*(r-rt)/delta.length()).normalized()
		var f=i*side/count
		vertex(a+radial*r,normal,Vector2(f,delta.length()*uv_scale),color)
		vertex(b+radial*rt,normal,Vector2(f,0),color)
		if i<count:
			var k=start+i*2
			current.tris.append_array([k,k+1,k+2,k+2,k+1,k+3])
	if cap:
		for i in range(1,count-1):
			var j=start+i*2
			current.tris.append_array([start,j,j+2,start+1,j+3,j+1])

func pole(p:Vector3,r:float,rt:float,h:float,color:Color,count=8):
	tube(p,p+Vector3.UP*h,r,rt,color,count)

# All sections are [height, width radius, depth radius, optional lateral
# offset, optional fore/aft offset]. Sloping rings have smooth shared normals.
func loft(p:Vector3,rows:Array,color:Color,count=12,rot=Basis.IDENTITY):
	var first=current.pos.size()
	var tiling=1.
	var height_uv=1.
	if key in ["wood","masonry","slate","plaster","granite","bark"]:
		var radius=0.
		for q in rows:radius+=maxf(q[1],q[2])
		tiling=maxf(1.,roundf(TAU*radius*uv_scale/rows.size()))
		height_uv=maxf(1.,(rows[-1][0]-rows[0][0])*uv_scale)
	for j in range(rows.size()):
		var q=rows[j]
		var low=rows[maxi(0,j-1)]
		var high=rows[mini(rows.size()-1,j+1)]
		var len_y=high[0]-low[0]
		var off=Vector3(q[3] if q.size()>3 else 0.,q[0],q[4] if q.size()>4 else 0.)
		var xoff=(high[3] if high.size()>3 else 0.)-(low[3] if low.size()>3 else 0.)
		var zoff=(high[4] if high.size()>4 else 0.)-(low[4] if low.size()>4 else 0.)
		for i in range(count+1):
			var angle=TAU*i/count
			var x=cos(angle)
			var z=-sin(angle)
			var local=Vector3(x*q[1],0,z*q[2])+off
			var tangent=Vector3(z*q[1],0,-x*q[2])
			var vertical=Vector3((high[1]-low[1])*x+xoff,len_y,(high[2]-low[2])*z+zoff)
			var n=tangent.cross(vertical).normalized()
			vertex(p+rot*local,rot*n,Vector2(float(i)*tiling/count,(1.-(q[0]-rows[0][0])/maxf(.00001,rows[-1][0]-rows[0][0]))*height_uv),color)
			if i<count and j<rows.size()-1:
				var k=first+j*(count+1)+i
				var m=k+count+1
				current.tris.append_array([k,m,k+1,k+1,m,m+1])
	for i in range(1,count-1):
		var k=first+(rows.size()-1)*(count+1)
		current.tris.append_array([first,first+i,first+i+1,k,k+i+1,k+i])

func oval(p:Vector3,size:Vector3,color:Color,count=10,steps=7,rot=Basis.IDENTITY):
	var rows=[]
	for j in range(steps+1):
		var a=PI*(j/float(steps)-.5)
		rows.push_back([size.y*sin(a),size.x*maxf(.006,cos(a)),size.z*maxf(.006,cos(a))])
	loft(p,rows,color,count,rot)

func mesh():
	var out=ArrayMesh.new()
	for k in packs:
		var part=packs[k]
		if part.pos.is_empty():continue
		var arr=[]
		arr.resize(Mesh.ARRAY_MAX)
		arr[Mesh.ARRAY_VERTEX]=part.pos
		arr[Mesh.ARRAY_NORMAL]=part.nrm
		arr[Mesh.ARRAY_TEX_UV]=part.uv
		arr[Mesh.ARRAY_COLOR]=part.col
		arr[Mesh.ARRAY_INDEX]=part.tris
		var m=mats.get(k)
		if m is StandardMaterial3D and m.normal_enabled:
			var st=SurfaceTool.new()
			st.create_from_arrays(arr,Mesh.PRIMITIVE_TRIANGLES)
			st.generate_tangents()
			arr=st.commit_to_arrays()
		out.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr)
		out.surface_set_material(out.get_surface_count()-1,m)
	return out

func place(parent:Node3D,label:String,p=Vector3.ZERO):
	var instance=MeshInstance3D.new()
	instance.mesh=mesh()
	instance.name=label
	parent.add_child(instance)
	instance.position=p
	return instance
