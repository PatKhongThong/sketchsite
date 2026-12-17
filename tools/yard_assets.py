"""Soft stacked cover, with creases at the tied ends and stitched seams."""
import bpy as b, os, random
from math import pi,sin,cos
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(438)
def material(name,c):
 m=b.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes['Principled BSDF']
 bs.inputs['Base Color'].default_value=(*c,1)
 bs.inputs['Roughness'].default_value=.95
 return m
fabric=[material('sandbag_%s'%i,(.20+i*.035,.168+i*.031,.106+i*.026)) for i in range(3)]
binding=material('binding',(.095,.086,.055))
def sp(v,e):return (-1 if v<0 else 1)*abs(v)**e
def make(x,y,z,layer):
 vs=[];fs=[]
 seed=random.random()*20
 for j in range(27):
  u=j/26
  a=2*u-1
  end=abs(a)**5
  for i in range(24):
   t=2*pi*i/24
   wrinkle=.043*sin(t*7+seed+u*13)*end+.027*cos(t*4+u*19+seed)
   radius=(1-.25*end)*(1+wrinkle)
   height=(1-.68*end)*(1+wrinkle*1.8)
   vx=a*.347+.006*cos(t*4+seed)*end
   vy=.227*radius*sp(cos(t),.61)
   vz=.119*height*sp(sin(t),.54)+.013*sin(a*5+seed)+.012*cos(t*5+seed)*end
   if j in [0,26]:vz*=.34
   vs.append((vx,vy,vz))
   if j:
    l=(j-1)*24;k=(i+1)%24
    fs.append((l+i,l+k,l+24+k,l+24+i))
 fs.extend([tuple(reversed(range(24))),tuple(range(624,648))])
 mesh=b.data.meshes.new('packed');mesh.from_pydata(vs,[],fs);mesh.update()
 for poly in mesh.polygons:poly.use_smooth=True
 obj=b.data.objects.new('Packed canvas',mesh);b.context.collection.objects.link(obj)
 obj.location=(x,y,z);obj.rotation_euler.z=random.uniform(-.115,.115)
 mesh.materials.append(random.choice(fabric))
 for side in [0,12]:
  curve=b.data.curves.new('piping','CURVE');curve.dimensions='3D';curve.bevel_depth=.004;curve.bevel_resolution=0
  line=curve.splines.new('POLY');line.points.add(26)
  for i,p in enumerate(line.points):p.co=(*vs[i*24+side],1)
  seam=b.data.objects.new('welt',curve);b.context.collection.objects.link(seam)
  seam.parent=obj;curve.materials.append(binding)
for row,count in enumerate([4,4,4,3,2]):
 for j in range(count):
  x=(j-(count-1)*.5)*.661+(row%2)*.12
  make(x,.07*sin(x*2)+random.uniform(-.04,.04),.116+row*.20,row)
b.ops.object.select_all(action='SELECT')
b.context.view_layer.objects.active=list(b.context.scene.objects)[0]
b.ops.object.convert(target='MESH')
b.ops.object.join()
b.ops.export_scene.gltf(filepath=os.path.abspath('assets/models/packed_canvas.glb'),export_format='GLB')
