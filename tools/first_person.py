"""Blender model for a curled support glove and an adjustable forearm sleeve."""
import bpy as b, math, os
from mathutils import Vector
from math import sin, cos, pi
b.ops.wm.read_factory_settings(use_empty=True)
def finish(name,color,rough,metal=0):
 m=b.data.materials.new(name);m.use_nodes=True
 node=m.node_tree.nodes['Principled BSDF']
 node.inputs['Base Color'].default_value=(*color,1)
 node.inputs['Roughness'].default_value=rough
 node.inputs['Metallic'].default_value=metal
 return m
web=finish('Ballistic weave',(.072,.085,.078),.77)
leather=finish('Leather',(.031,.036,.034),.58)
pad=finish('Knuckle resin',(.012,.015,.019),.38)
thread=finish('Stitch',(.32,.29,.20),.72)
steel=finish('Buckle',(.155,.169,.16),.29,.7)
def sweep(name,points,radii,mat,normal=(0,0,1),n=20,sub=1,wrinkle=0):
 pts=[Vector(p) for p in points]
 verts=[];faces=[]
 for i,p in enumerate(pts):
  axis=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
  a=axis.cross(Vector(normal)).normalized()
  c=axis.cross(a).normalized()
  rx,rz=radii[i] if type(radii[i])==tuple else (radii[i],radii[i])
  for j in range(n):
   angle=2*pi*j/n
   f=1+wrinkle*(sin(angle*6+i*.8)+.5*cos(angle*9-i*.36))
   verts.append(p+(a*rx*cos(angle)+c*rz*sin(angle))*f)
   if i>0:
    k=(i-1)*n;z=(j+1)%n
    faces.append((k+j,k+z,k+n+z,k+n+j))
 faces+=[tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))]
 mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 obj=b.data.objects.new(name,mesh);b.context.collection.objects.link(obj)
 mesh.materials.append(mat)
 for p in mesh.polygons:p.use_smooth=True
 if sub:
  mod=obj.modifiers.new('Surface','SUBSURF');mod.levels=mod.render_levels=sub
def band(y,r,w,m):
 sweep('band',[(0,y+d,0) for d in [-w,-w*.79,w*.79,w]],[(r*.94,r*.84),(r,r*.9),(r,r*.9),(r*.94,r*.84)],m)
def export(name):
 b.ops.object.select_all(action='SELECT')
 b.context.view_layer.objects.active=list(b.context.scene.objects)[0]
 b.ops.object.convert(target='MESH')
 b.ops.object.join()
 b.context.object.name=name
 b.ops.export_scene.gltf(filepath=os.path.abspath('assets/models/'+name+'.glb'),export_format='GLB')
 b.ops.object.delete()
# Glove extends forward from the cuff. Four bent digits around the fore-end.
sweep('palm',[(0,y,z) for y,z in [(-.043,0),(-.022,0),(.002,0),(.039,.004),(.075,.006),(.099,.006),(.11,.006)]],
 [(.031,.03),(.044,.032),(.041,.029),(.049,.027),(.053,.026),(.048,.023),(.032,.011)],leather,sub=2)
sweep('palm reinforcement',[(0,.006,-.018),(0,.033,-.021),(0,.075,-.018),(0,.099,-.012)],
 [(.02,.005),(.041,.011),(.046,.012),(.028,.004)],web,sub=2)
for i in range(4):
 x=(i-1.5)*.023
 r=[.0107,.012,.0123,.0115][i]
 y=[.124,.136,.143,.138][i]
 pts=[(x*.88,.066,.005),(x,.095,.005),(x,y-.009,.011),(x,y,.028),(x,y-.002,.054),(x,y-.019,.072),(x,y-.035,.077),(x,y-.043,.073)]
 sweep('finger',pts,[r*.82,r*1.17,r*1.09,r,r*.98,r*.89,r*.84,r*.32],leather,normal=(1,0,0),n=14,sub=2)
 sweep('knuckle',[(x,.073,-.014),(x,.091,-.02),(x,.106,-.017),(x,y-.009,-.002)],[.005,.012,.011,.005],pad,normal=(1,0,0),n=12)
 for k in range(3):
  sweep('rib',[(x-.009,y+.006,.026+k*.006),(x,y+.014,.026+k*.006),(x+.009,y+.006,.026+k*.006)],[.001,.002,.001],web,n=8)
sweep('thumb',[(.019,.014,.003),(.04,.036,.009),(.049,.058,.027),(.048,.075,.059),(.037,.084,.076),(.02,.089,.083),(.014,.09,.082)],[.021,.024,.021,.016,.014,.012,.004],leather,normal=(0,1,0),sub=2)
for side in [-1,1]:
 for i in range(11):
  y=.015+i*.005
  sweep('seam',[(side*.029,y,-.028),(side*.029,y+.004,-.028)],[.00068,.00068],thread,n=6,sub=0)
band(-.019,.05,.016,pad);band(-.015,.051,.008,web)
export('support_glove')
# Sleeve extends along local +Z after glTF conversion.
profile=[(0,.041),(.026,.047),(.042,.047),(.056,.059),(.075,.062),(.082,.056),(.091,.065),(.103,.059),(.129,.066),(.156,.065),(.181,.073),(.19,.068),(.21,.077),(.244,.073),(.268,.079),(.276,.072),(.29,.083),(.308,.083),(.333,.075),(.35,.078)]
sweep('field sleeve',[(0,-y,.004*sin(14*y)) for y,r in profile],[(r,r*.92) for y,r in profile],web,n=36,sub=2,wrinkle=.052)
band(-.035,.054,.025,leather)
band(-.053,.058,.006,pad)
band(-.124,.071,.017,pad)
band(-.124,.072,.011,leather)
for y in [-.136,-.112]:band(y,.071,.001,thread)
sweep('clasp',[(0,-.144,.061),(0,-.14,.066),(0,-.108,.066),(0,-.104,.061)],[(.02,.004),(.025,.009),(.025,.009),(.02,.004)],steel)
export('field_sleeve')
