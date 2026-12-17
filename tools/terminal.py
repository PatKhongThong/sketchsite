"""Run with Blender in background mode from the project root."""
import bpy as b, math, random, os
from mathutils import Vector
random.seed(46)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
def mat(name,color,light=0):
 m=b.data.materials.new(name); m.use_nodes=True
 n=m.node_tree.nodes; links=m.node_tree.links
 p=n.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1)
 p.inputs['Metallic'].default_value=.52
 if light:
  p.inputs['Emission Color'].default_value=(*color,1)
  p.inputs['Emission Strength'].default_value=light
 else:
  noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=32
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.07
  links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs[0],p.inputs['Normal'])
  links.new(noise.outputs['Fac'],p.inputs['Roughness'])
 return m
steel=mat('Marine steel',(.14,.23,.33)); dark=mat('Graphite',(.037,.063,.11))
red=mat('Obstruction',(1,.032,.012),9);ice=mat('Arc',(.26,.81,1),5);gold=mat('Service',(1,.4,.11),4)
def part(pos,size,m,cyl=False):
 if cyl:b.ops.mesh.primitive_cylinder_add(vertices=36,radius=.5,depth=1,location=pos)
 else:b.ops.mesh.primitive_cube_add(size=1,location=pos)
 o=b.context.object;o.scale=size;o.data.materials.append(m)
 return o
for i in range(14):
 x=(i-6.5)*6;y=random.uniform(2,14);h=random.uniform(6,19)
 part((x,y,h/2),(6,7,h),dark)
 for k in range(3):
  part((x,y-3.6,h-1.3-k*1.8),(5.9,.25,.18),steel)
  for j in range(6):
   if random.random()<.48:part((x+j*.85-2.2,y-3.56,h-1-k*1.8),(.63,.13,.34),random.choice([gold,ice]))
 if i%3:
  r=random.uniform(1,1.8);high=random.uniform(5,12)
  part((x,y,h+high/2),(r,r,high),steel,True)
  for j in range(6):part((x,y,h+high*j/5),(r+.22,r+.22,.14),dark,True)
  part((x,y,h+high+.2),(.24,.24,.3),red,True)
for x in [-21,-8,10,22]:
 part((x,-4,6),(6,6,12),steel,True)
 for z in [1,4,8,11.8,12.3]:part((x,-4,z),(6.24,6.24,.14),dark,True)
 for j in range(3):part((x-1+j,-7,6),(.24,.24,12),dark,True)
 part((x,-6.9,10.3),(2,.24,.14),ice)
for z in [3,3.7,4.4]:
 o=part((0,-8,z),(.61,.61,80),steel,True);o.rotation_euler.y=math.pi/2
for x in range(-30,31,6):
 part((x,-8,3),(.34,1.5,6),dark)
 part((x,-8.8,5),(.24,.2,.76),gold)
def aim(o,pt):o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
for x in [-24,-12,0,12,24]:
 b.ops.object.light_add(type='AREA',location=(x,-14,16));o=b.context.object;o.data.energy=2400;o.data.size=7;o.data.color=(.28,.62,1) if x!=12 else (1,.26,.09);aim(o,(x,0,8))
s.world=b.data.worlds.new('Twilight');s.world.color=(.11,.17,.3)
b.ops.object.camera_add(location=(0,-50,12));s.camera=b.context.object;s.camera.data.lens=26;aim(s.camera,(0,0,12))
s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.use_denoising=True
s.render.film_transparent=True;s.render.resolution_x=1536;s.render.resolution_y=768;s.render.resolution_percentage=100
s.render.filepath=os.path.abspath('assets/terminal/refinery.png')
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('assets/terminal/refinery.blend'))
b.ops.render.render(write_still=True)
