"""Headless CPU review of original .blend, no reference imagery composited.
Args after --: quick | all. Renders private/ignored only. Two CPU threads, one frame at a time.
"""
import bpy, math, sys, os, json, hashlib
from mathutils import Vector
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];out=Path(os.environ.get('COMMONS_RENDER_OUTPUT',str(ROOT/'.private-founder-v4/renders')));out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.environ.get('COMMONS_RENDER_SOURCE',str(ROOT/'assets/avatars/founder-candidate-v4/source/commons-founders.blend')))
source_path=Path(os.environ.get('COMMONS_RENDER_SOURCE',str(ROOT/'assets/avatars/founder-candidate-v4/source/commons-founders.blend')))
(out.parent/'render-source.json').write_text(json.dumps({'source':str(source_path.relative_to(ROOT)),'sha256':hashlib.sha256(source_path.read_bytes()).hexdigest(),'toolSha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest()},indent=2)+'\n')
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=2;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG'
s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.28,.29,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.32
studio=[]
def light(name,p,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler();studio.append(o)
light('Warm_Hall_key',(3,4,5),420,2.8,(1,.84,.62));light('Garden_fill',(-3,2,3),140,3,(.66,.83,.89));light('Rim',(0,-3,4),350,3,(.76,.86,.80))
bpy.ops.object.camera_add();cam=bpy.context.object;cam.name='ReviewCamera';studio.append(cam);s.camera=cam
cam.data.type='ORTHO';cam.data.lens=55
SELECT=set(filter(None,os.environ.get('COMMONS_RENDER_SELECT','').split(',')))
original=[o for o in bpy.data.objects if o not in studio]
rigs={id:bpy.data.objects[id+'_Rig'] for id in ['flight-pilot','bridge-officer']}
fp={id:bpy.data.objects[id+'_FirstPersonRig'] for id in rigs}
optics={k:bpy.data.objects[k] for k in ['scouter','visor','generic']}
def tree(o):return [o]+list(o.children_recursive)
def show(roots):
 for o in original:o.hide_render=True
 for r in roots:
  for o in tree(r):o.hide_render=False
 for r in rigs.values():
  r.animation_data.action=None
  for tr in r.animation_data.nla_tracks:tr.mute=True
  for p in r.pose.bones:p.rotation_euler=(0,0,0);p.location=(0,0,0)
 for r in optics.values():
  r.location=(0,0,0)
  for o in r.children:
   if o.name.startswith('lens_pivot'):o.rotation_euler=(0,0,0)
 s.frame_set(1)
def pose(rig,name,frame):
 tr=next(tr for tr in rig.animation_data.nla_tracks if tr.name==name);rig.animation_data.action=tr.strips[0].action
 s.frame_set(frame)
def render(name,p,target,scale,res=(480,640)):
 if SELECT and name not in SELECT:return
 cam.location=p;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=scale
 s.render.resolution_x,s.render.resolution_y=res;s.render.filepath=str(out/(name+'.png'))
 bpy.context.view_layer.update();bpy.ops.render.render(write_still=True)
def fit(k,E,state):
 r=optics[k];r.location.z=E
 pivot=next(o for o in r.children if o.name.startswith('lens_pivot'))
 pivot.rotation_euler.x=0 if state=='down' else math.radians(88)
def supplementary():
 for id,r in rigs.items():
  E=1.51 if id=='flight-pilot' else 1.71;k='scouter' if id=='flight-pilot' else 'visor'
  for state in ['down','up']:
   show([r,optics[k]]);fit(k,E,state);render(id+'-optical-side-'+state,(1.4,.03,E+.02),(0,.015,E),.42,(640,640))
   show([r,optics[k]]);pose(r,'sit',24);fit(k,E-.32*(E/1.51),state);render(id+'-optical-seated-'+state,(2.5,4,.95),(0,.07,.70),1.8)
mode=sys.argv[-1] if '--' in sys.argv else 'quick'
if mode=='extra':
 supplementary();print('REVIEW_RENDER_COMPLETE extra');sys.exit(0)
for id,r in rigs.items():
 E=1.51 if id=='flight-pilot' else 1.71;k='scouter' if id=='flight-pilot' else 'visor'
 show([r]);render(id+'-front',(0,4,.88),(0,0,.88),1.99)
 show([r]);render(id+'-face',(.35,1.4,E+.025),(0,0,E-.025),.39,(640,640))
 if mode=='quick':continue
 for view,p in [('side',(4,0,.90)),('back',(0,-4,.90)),('three-quarter',(2.8,4,.95))]:
  show([r]);render(id+'-'+view,p,(0,0,.90),2.0)
 show([r]);render(id+'-eyes',(0,2,E+.01),(0,.1,E+.006),.17,(640,320))
 show([r]);pose(r,'sit',24);render(id+'-seated',(2.5,4,.95),(0,.07,.70),1.8)
 show([r]);pose(r,'walk',9);render(id+'-walk',(2.5,4,.95),(0,0,.90),2)
 show([r]);pose(r,'interact',16);render(id+'-interact',(2.5,4,.95),(0,.05,1.0),1.9)
 for state in ['down','up']:
  show([r,optics[k]]);fit(k,E,state);render(id+'-optical-'+state,(.38,1.4,E+.03),(0,0,E),.42,(640,640))
 # Same meshes pose rendered eye-relative from the camera for first-person examination.
 show([fp[id]]);render(id+'-first-person-overview',(0,1.8,-.3),(0,.25,-.3),.95,(640,480))
 show([fp[id]])
 cam.data.type='PERSP';cam.data.sensor_fit='VERTICAL';cam.data.angle=math.radians(70);cam.location=(0,0,0);cam.rotation_euler=(Vector((0,1,0))-cam.location).to_track_quat('-Z','Y').to_euler()
 s.render.resolution_x=640;s.render.resolution_y=480;s.render.filepath=str(out/(id+'-first-person.png'));bpy.context.view_layer.update()
 if not SELECT or id+'-first-person' in SELECT:bpy.ops.render.render(write_still=True)
 # Top/oblique hands evidence, including individual digits and glove openings.
 show([r]);render(id+'-hands',(.9,1.4,E-.78),(.29*(E/1.51),.015,E-.88*(E/1.51)),.33,(640,640))
if mode!='quick':
 for id,r in rigs.items():
  E=1.51 if id=='flight-pilot' else 1.71
  for state in ['down','up']:
   show([r,optics['generic']]);fit('generic',E,state);render(id+'-generic-optical-'+state,(.38,1.4,E+.03),(0,0,E),.42,(640,640))
 for k in optics:
  show([optics[k]]);render(k+'-presentation',(.4,.65,.28),(0,.03,.01),.39,(640,480))
if mode=='all':supplementary()
if mode=='all':
 # Preview the identical linear colour-ratio operation used by uniform.gdshader.
 # These are Blender material previews, not Godot graphical acceptance evidence.
 palette_text=(ROOT/'assets/avatars/founder-candidate-v4/fixture/palette.gd').read_text()
 schemes=json.loads(palette_text.split('const SCHEMES = ',1)[1].split('static func',1)[0].strip())
 roles={'jacket':0,'uniform':0,'trousers_pilot':0,'trousers_officer':0,'jacket_edge':1,'teal_piping':1,'harness':2,'boot':2,'sole':2,'metal':3}
 defaults={name:tuple(bpy.data.materials[name].diffuse_color) for name in roles}
 def linear(h):
  values=[int(h[i:i+2],16)/255 for i in (0,2,4)]
  return [v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in values]
 for id,r in rigs.items():
  for scheme in range(3):
   for name,role in roles.items():
    base=linear(schemes[id][0][role]);tint=linear(schemes[id][scheme][role])
    colour=tuple(max(0,min(1,defaults[name][i]*tint[i]/max(base[i],.001))) for i in range(3))+(1,)
    mat=bpy.data.materials[name];mat.diffuse_color=colour;mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=colour
   show([r]);render(id+'-palette-'+str(scheme)+'-front',(0,4,.88),(0,0,.88),1.99)
   show([fp[id]])
   cam.data.type='PERSP';cam.data.sensor_fit='VERTICAL';cam.data.angle=math.radians(70);cam.location=(0,0,0);cam.rotation_euler=(Vector((0,1,0))-cam.location).to_track_quat('-Z','Y').to_euler()
   s.render.resolution_x=480;s.render.resolution_y=360;s.render.filepath=str(out/(id+'-palette-'+str(scheme)+'-first-person.png'))
   bpy.context.view_layer.update();bpy.ops.render.render(write_still=True)
 for name,colour in defaults.items():
  mat=bpy.data.materials[name];mat.diffuse_color=colour;mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=colour
print('REVIEW_RENDER_COMPLETE',mode)
