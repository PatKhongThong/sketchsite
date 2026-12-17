"""Articulated guard and first-person gauntlet. Blender Z-up, looking along +Y."""
import bpy as b, os
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
def material(name,rgb,metal=.15,rough=.45,glow=0):
 m=b.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 for k,v in [('Base Color',(*rgb,1)),('Metallic',metal),('Roughness',rough),('Emission Color',(*rgb,1)),('Emission Strength',glow)]:bs.inputs[k].default_value=v
 return m
cloth=material('Ripstop',(.039,.053,.077),0,.86)
plate=material('Basalt',(.098,.137,.167),.58,.32)
rubber=material('Seal',(.011,.016,.024),.05,.68)
edge=material('Titanium',(.26,.32,.36),.72,.28)
visor=material('Infrared',(.95,.018,.033),.35,.22,2.3)
light=material('Sensor',(.017,.92,.74),.2,.3,3)
nodes={}
def joint(key,pos,parent=None):
 obj=b.data.objects.new(key,None);b.context.collection.objects.link(obj)
 if parent:obj.parent=nodes[parent][0];obj.location=Vector(pos)-Vector(nodes[parent][1])
 else:obj.location=pos
 nodes[key]=(obj,pos,[])
def piece(pos,scale,m,bevel=0,rot=0):
 if bevel:
  b.ops.mesh.primitive_cube_add(size=2,location=pos)
 else:b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=pos)
 o=b.context.object;o.scale=scale
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  mod=o.modifiers.new('Radius','BEVEL');mod.width=bevel;mod.segments=3;mod.harden_normals=True
  b.ops.object.modifier_apply(modifier=mod.name)
 else:
  for p in o.data.polygons:p.use_smooth=True
 o.rotation_euler.x=rot;o.data.materials.append(m)
 nodes[bone][2].append(o)
def limb(a,c,r,m):
 a,c=Vector(a),Vector(c)
 piece((a+c)*.5,(r,r*.95,(a-c).length*.61),m)
 b.context.object.rotation_euler=(c-a).to_track_quat('Z','Y').to_euler()
def finish(file):
 for key,(node,pos,parts) in nodes.items():
  if not parts:continue
  b.ops.object.select_all(action='DESELECT')
  for o in parts:o.select_set(True)
  b.context.view_layer.objects.active=parts[0];b.ops.object.join()
  mesh=b.context.object;mesh.name=key+'_skin'
  mesh.parent=node;mesh.location-=Vector(pos)
 b.ops.export_scene.gltf(filepath=os.path.abspath('assets/models/'+file+'.glb'),export_format='GLB',export_animations=False)
joint('hips',(0,0,.925))
bone='hips'
piece((0,0,.912),(.185,.124,.139),cloth)
piece((0,0,.989),(.195,.135,.05),rubber,.037)
piece((0,.137,.99),(.051,.014,.035),edge,.009)
for side,x in [('left',-.107),('right',.107)]:
 bone=side+'_hip';joint(bone,(x,0,.915),'hips')
 limb((x,0,.95),(x,.027,.48),.101,cloth)
 piece((x,.015,.665),(.105,.108,.035),rubber,.03)
 piece((x*1.72,.005,.737),(.041,.084,.089),plate,.025)
 piece((x*1.86,.005,.787),(.033,.087,.024),rubber,.015)
 bone=side+'_knee';joint(bone,(x,.027,.5),side+'_hip')
 limb((x,.025,.53),(x,-.028,.112),.081,cloth)
 piece((x,.078,.50),(.088,.065,.106),plate)
 piece((x,.123,.5),(.065,.023,.069),rubber,.019)
 piece((x,-.006,.31),(.084,.077,.102),plate)
 bone=side+'_ankle';joint(bone,(x,-.024,.111),side+'_knee')
 piece((x,.041,.072),(.088,.16,.063),rubber,.042)
 piece((x,-.016,.134),(.085,.089,.101),rubber)
 piece((x,.042,.023),(.089,.16,.023),plate,.017)
 for j in range(4):piece((x,.062+j*.013,.151-j*.01),(.053,.006,.006),edge,.003)
bone='spine';joint(bone,(0,0,1),'hips')
piece((0,0,1.247),(.232,.151,.312),cloth)
piece((0,.042,1.295),(.211,.134,.20),plate,.076)
piece((0,-.122,1.272),(.172,.071,.198),plate,.052)
piece((0,-.176,1.298),(.132,.037,.141),rubber,.031)
for i in range(6):piece((0,-.215,1.24+i*.021),(.089,.006,.005),edge,.004)
piece((0,-.219,1.374),(.055,.009,.008),visor,.005)
for i in range(4):
 x=-.135+i*.09
 piece((x,.159,1.157),(.042,.044,.079),cloth,.017)
 piece((x,.195,1.19),(.04,.013,.03),rubber,.009)
 piece((x,.21,1.171),(.011,.004,.016),edge,.003)
for x in [-.124,.124]:
 piece((x,.146,1.374),(.037,.025,.109),rubber,.018)
 piece((x,.175,1.379),(.032,.008,.024),edge,.005)
piece((0,0,1.51),(.087,.088,.113),rubber)
bone='head';joint('head',(0,0,1.51),'spine')
piece((0,.01,1.632),(.116,.119,.143),rubber)
piece((0,-.008,1.691),(.148,.163,.122),plate)
piece((0,.104,1.65),(.125,.052,.057),rubber)
piece((0,.131,1.655),(.112,.031,.027),visor)
piece((0,.116,1.592),(.073,.047,.057),plate,.026)
for j in range(4):piece((0,.163,1.571+j*.012),(.047,.004,.003),rubber,.002)
for x in [-.13,.13]:
 piece((x,-.012,1.625),(.037,.066,.078),rubber)
 piece((x*1.15,-.012,1.625),(.022,.049,.061),edge)
 piece((x*.75,.096,1.711),(.021,.053,.021),plate,.009)
for side,k in [('left',-1),('right',1)]:
 bone=side+'_shoulder';joint(bone,(k*.228,0,1.408),'spine')
 elbow=(k*.248,.07,1.14)
 limb((k*.228,0,1.43),elbow,.079,cloth)
 piece((k*.252,.001,1.382),(.095,.116,.107),plate)
 piece((k*.327,0,1.392),(.018,.064,.034),rubber,.012)
 piece((k*.345,0,1.392),(.004,.044,.009),visor,.003)
 bone=side+'_elbow';joint(bone,elbow,side+'_shoulder')
 hand=(.014,.444,1.28) if k<0 else (.064,.266,1.247)
 limb(elbow,hand,.069,cloth)
 piece(elbow,(.084,.088,.084),plate)
 piece(hand,(.061,.067,.072),rubber)
 for j in range(4):piece((hand[0]-.034,hand[1]-.036+j*.022,hand[2]),(.025,.014,.042),rubber)
bone='carbine';joint(bone,(.064,.266,1.247),'right_elbow')
piece((.058,.32,1.317),(.035,.237,.046),plate,.013)
piece((.058,.59,1.333),(.019,.118,.019),rubber,.012)
piece((.058,.321,1.227),(.023,.042,.069),rubber,.009)
piece((.058,.255,1.385),(.027,.048,.025),rubber,.009)
for j in range(8):piece((.058,.36+j*.023,1.326),(.037,.005,.036),rubber,.004)
finish('sentinel')
b.ops.wm.read_factory_settings(use_empty=True)
nodes.clear()
rubber=material('Glove',(.012,.021,.035),.1,.6)
plate=material('Ceramic',(.085,.132,.163),.58,.31)
light=material('Pulse',(.02,1,.71),.3,.23,3)
bone='gauntlet';joint(bone,(0,0,0))
piece((0,-.19,0),(.076,.21,.069),rubber)
piece((0,-.145,.032),(.075,.135,.052),plate)
piece((0,-.04,0),(.075,.041,.068),rubber,.029)
piece((0,-.046,.062),(.047,.022,.009),light,.006)
piece((0,.04,.006),(.068,.088,.042),rubber)
for i in range(4):
 x=-.046+i*.03
 piece((x,.124,.009),(.016,.058-i*.003,.02),rubber)
 piece((x,.097,.029),(.013,.028,.009),plate)
 piece((x,.163-i*.003,-.011),(.015,.028,.016),rubber,0,-.72)
piece((.055,.071,-.024),(.024,.056,.023),rubber)
finish('gauntlet')
