"""Offline MPFB authoring, Blender 4.3.2. Run via run.sh; never touches runtime assets.
Uses pinned MPFB services (GPL-3.0-or-later); generated anatomy/assets are CC0.
Source retains targets/helpers; export copies bake modifiers, retain skinning.
"""
import bpy, json, os, sys, math, hashlib
from pathlib import Path
from mathutils import Vector, Matrix
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
PRIVATE=ROOT/'.private-mpfb'; PROFILE=PRIVATE/'profile'; OUT=PRIVATE/'output'; EVIDENCE=PRIVATE/'evidence'
for p in (OUT,EVIDENCE,PROFILE/'config',PROFILE/'cache',PROFILE/'logs'): p.mkdir(parents=True,exist_ok=True)
CONFIG=json.loads((Path(__file__).with_name('presets.json')).read_text())
assert hashlib.sha256((PRIVATE/'reference/faces.webp').read_bytes()).hexdigest()==CONFIG['reference_crop_sha256']
assert bpy.app.version[:3]==(4,3,2)
repo=bpy.context.preferences.extensions.repos.new(name='Commons offline MPFB',module='offline',custom_directory=str(PROFILE/'blender/extensions/offline'))
repo.use_remote_url=False
bpy.ops.preferences.addon_enable(module='bl_ext.offline.mpfb')
import bl_ext.offline.mpfb as mpfb
mpfb.set_preference('mpfb_user_data',str(PROFILE))
from bl_ext.offline.mpfb.services.locationservice import LocationService
LocationService.__init__()
LocationService.ensure_relevant_directories_exist()
bpy.ops.wm.save_userpref()
from bl_ext.offline.mpfb.services.humanservice import HumanService
from bl_ext.offline.mpfb.services.targetservice import TargetService
from bl_ext.offline.mpfb.services.exportservice import ExportService
from bl_ext.offline.mpfb.entities.objectproperties import GeneralObjectProperties
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
scene.render.engine='CYCLES'; scene.cycles.device='CPU';scene.cycles.samples=64
scene.cycles.use_denoising=False; scene.render.threads_mode='FIXED';scene.render.threads=2
scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.view_settings.exposure=-.25
scene.world.color=(.12,.12,.12)
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.16,.19,.23,1)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.35
used_assets=set((PRIVATE/'upstream/mpfb2/src/mpfb/data/3dobjs').glob('base.*')); measurements={}; chars=[]
used_assets.update((PRIVATE/'upstream/mpfb2/src/mpfb/data/mesh_metadata').glob('*'))

def record_asset(p):
 p=Path(p);used_assets.add(p)
 # Package provenance for all siblings because MHCLO/MHMAT refer to OBJ and textures.
 used_assets.update(q for q in p.parent.iterdir() if q.is_file() and q.suffix!='.thumb')
 return str(p)

def evaluated_points(ob):
 dg=bpy.context.evaluated_depsgraph_get();eo=ob.evaluated_get(dg);me=eo.to_mesh()
 pts=[eo.matrix_world@v.co for v in me.vertices];eo.to_mesh_clear();return pts

def bounds(pts):
 return ([min(p[i] for p in pts) for i in range(3)],[max(p[i] for p in pts) for i in range(3)])

def group_center(ob,name):
 idx=ob.vertex_groups[name].index
 # Evaluate shape keys without topology modifiers; helper joint groups are hidden by mask.
 old=[m.show_viewport for m in ob.modifiers]
 for m in ob.modifiers:m.show_viewport=False
 bpy.context.view_layer.update();pts=evaluated_points(ob)
 ids=[v.index for v in ob.data.vertices if any(g.group==idx and g.weight>0 for g in v.groups)]
 center=sum((pts[i] for i in ids),Vector())/len(ids)
 for m,value in zip(ob.modifiers,old):m.show_viewport=value
 bpy.context.view_layer.update();return center

def principled(ob,roughness=.55):
 for mat in ob.data.materials:
  if mat and mat.use_nodes:
   for n in mat.node_tree.nodes:
    if n.type=='BSDF_PRINCIPLED':
     n.inputs['Roughness'].default_value=roughness
     n.inputs['Metallic'].default_value=0

def force_opaque(ob):
 # Verified official candidate skin, tongue and clothing diffuse textures have alpha=1.
 # MPFB GAMEENGINE links alpha even for RGB images; detach it for reliable opaque import.
 for mat in ob.data.materials:
  for node in mat.node_tree.nodes:
   if node.type=='BSDF_PRINCIPLED':
    for link in list(node.inputs['Alpha'].links):mat.node_tree.links.remove(link)
    node.inputs['Alpha'].default_value=1

# Deterministic authored texture derivative: add warm hazel inner ring to BOTH native irises.
def hazel_texture():
 source=PROFILE/'data/eyes/materials/bluegreen_eye.png';record_asset(source)
 im=bpy.data.images.load(str(source),check_existing=False); w,h=im.size
 px=np.array(im.pixels[:],dtype=np.float32).reshape(h,w,4)
 yy,xx=np.mgrid[0:h,0:w]; xx=xx/w;yy=yy/h
 for cx,cy in ((.707,.703),(.293,.297)):
  r=np.sqrt((xx-cx)**2+(yy-cy)**2)
  blend=(np.exp(-((r-.055)/.022)**2)*.72)*(r>.032)*(r<.105)
  lum=px[:,:,:3].mean(axis=2)
  warm=np.stack((lum*1.35,lum*1.02,lum*.48),axis=-1)
  px[:,:,:3]=px[:,:,:3]*(1-blend[:,:,None])+warm*blend[:,:,None]
 im.pixels.foreach_set(px.ravel());im.name='Stephen_both_irises_blue_green_hazel_CC0_derivative'
 im.filepath_raw=str(OUT/'stephen-bluegreen-hazel.png');im.file_format='PNG';im.save();return im

hazel=hazel_texture()
for cfg in CONFIG['characters']:
 ident=cfg['id']; print('AUTHOR',ident,flush=True)
 macro=TargetService.get_default_macro_info_dict(); macro.update(cfg['macros'])
 stack=TargetService.calculate_target_stack_from_macro_info_dict(macro)
 assert any('-male-' in name and weight>.1 for name,weight in stack),stack
 assert not any('-child' in name or '-baby' in name for name,weight in stack),stack
 for name,weight in stack:
  p=PRIVATE/'upstream/mpfb2/src/mpfb/data/targets'/f'{name}.target.gz'
  if p.exists():used_assets.add(p)
 # Native neutral ancestry blend is kept; asset filenames are upstream identifiers.
 body=HumanService.create_human(macro_detail_dict=macro);body.name=ident
 for target,weight in cfg['targets'].items():
  p=PRIVATE/'upstream/mpfb2/src/mpfb/data/targets'/f'{target}.target.gz'
  assert p.is_file(),str(p);used_assets.add(p)
  TargetService.load_target(body,str(p),weight=weight)
 for poly in body.data.polygons:poly.use_smooth=True
 sub=body.modifiers.new('Authored surface subdivision','SUBSURF');sub.levels=1;sub.render_levels=2
 bpy.context.view_layer.update()
 # Calibrate bare body before clothing delete masks, with authored subdivision surface.
 sub.levels=2;bpy.context.view_layer.update();lo,hi=bounds(evaluated_points(body));sub.levels=1
 s=cfg['height_m']/(hi[2]-lo[2]); transform=Matrix.Diagonal((s,s,s,1));transform.translation.z=-lo[2]*s
 # Blender mesh.transform transforms all native shape keys when requested.
 body.data.transform(transform,shape_keys=True)
 GeneralObjectProperties.set_value('scale_factor',.1*s,entity_reference=body)
 bpy.context.view_layer.update();sub.levels=2;bpy.context.view_layer.update();blo,bhi=bounds(evaluated_points(body));sub.levels=1
 assert abs((bhi[2]-blo[2])-cfg['height_m'])<.00001,(blo,bhi)
 bare_surface=evaluated_points(body)
 landmarks={k:list(group_center(body,k)) for k in ('joint-l-eye','joint-r-eye','joint-l-shoulder','joint-r-shoulder','joint-pelvis')}
 HumanService.set_character_skin(record_asset(PROFILE/'data/skins'/cfg['skin']),body,skin_type='GAMEENGINE')
 principled(body,.53)
 force_opaque(body)
 for mat in body.data.materials:
  for n in mat.node_tree.nodes:
   if n.type=='BSDF_PRINCIPLED': n.inputs['Subsurface Weight'].default_value=.065
 rig=HumanService.add_builtin_rig(body,'game_engine');rig.name=ident+'-rig'
 used_assets.update((PRIVATE/'upstream/mpfb2/src/mpfb/data/rigs/standard').glob('*game_engine*'))
 objects=[body]
 assets=[('eyes','high-poly','Eyes'),('eyebrows','eyebrow001','Eyebrows'),('eyelashes','eyelashes01','Eyelashes'),('teeth','teeth_base','Teeth'),('tongue','tongue01','Tongue'),('hair',cfg['hair'],'Hair'),('clothes',cfg['clothing'],'Clothes')]
 for folder,name,kind in assets:
  p=PROFILE/'data'/folder/name/(name+'.mhclo');record_asset(p)
  alt=None
  if kind=='Eyes':
   eye_name='blue' if ident=='flight-pilot' else 'bluegreen'
   record_asset(PROFILE/'data/eyes/materials'/f'{eye_name}.mhmat')
   alt={'2c12f43b-1303-432c-b7ce-d78346baf2e6':f'materials/{eye_name}.mhmat'}
  ob=HumanService.add_mhclo_asset(str(p),body,asset_type=kind,subdiv_levels=1,material_type='GAMEENGINE',alternative_materials=alt)
  objects.append(ob)
  for poly in ob.data.polygons:poly.use_smooth=True
  for m in ob.modifiers:
   if m.type=='SUBSURF':m.levels=m.render_levels=1
  principled(ob,.48 if kind=='Hair' else .58)
  if kind=='Eyes':
   principled(ob,.16)
   if ident=='bridge-officer':
    for mat in ob.data.materials:
     for n in mat.node_tree.nodes:
      if n.type=='TEX_IMAGE' and n.image:n.image=hazel
  if kind=='Hair':
   # Authored warm dark/brown variants preserve native alpha and strand texture detail.
   for mat in ob.data.materials:
    for n in mat.node_tree.nodes:
     if n.type=='TEX_IMAGE' and n.name=='DiffuseTexture' and n.image:
      image=n.image.copy();w,h=image.size
      pixels=np.array(image.pixels[:],dtype=np.float32).reshape(h,w,4)
      pixels[:,:,:3]*=np.array(cfg['hair_tint_srgb'])
      image.pixels.foreach_set(pixels.ravel());image.filepath_raw=str(OUT/f'{ident}-hair-brown.png');image.file_format='PNG';image.save();n.image=image
     if n.type=='BSDF_PRINCIPLED':
      n.inputs['Roughness'].default_value=.75;n.inputs['Specular IOR Level'].default_value=.15
  if kind in ('Hair','Eyebrows','Eyelashes'):
   # Keep native curved alpha cards and textures. No replacement cap or geometry.
   for mat in ob.data.materials:
    mat.use_backface_culling=False
  if kind in ('Clothes','Tongue'):force_opaque(ob)
  if kind=='Clothes':ob['placeholder_clothing']=True
 rig['stable_id']=ident;rig['asset_revision']=CONFIG['revision'];rig['authoring_source']='MPFB 2.0.18 HM08 native topology and targets'
 HumanService.serialize_to_json_file(body,str(OUT/f'{ident}.mpfb.json'),save_clothes=True)
 native=json.loads((OUT/f'{ident}.mpfb.json').read_text())
 native['commons_authoring']={'stable_id':ident,'revision':CONFIG['revision'],'target_height_m':cfg['height_m'],'baked_uniform_scale':s,'baked_z_translation_m':transform.translation.z,'material_derivatives_in_author_py':True,'reproduce_with':'tools/founder-mpfb/run.sh'}
 (OUT/f'{ident}.mpfb.json').write_text(json.dumps(native,indent=2)+'\n')
 # Standing rest-pose landmarks; pelvis-to-eye offset for provisional upright seat calibration.
 eyes=[landmarks['joint-l-eye'],landmarks['joint-r-eye']];eye_z=sum(p[2] for p in eyes)/2
 shoulder=(Vector(landmarks['joint-l-shoulder'])-Vector(landmarks['joint-r-shoulder'])).length
 shoulder_z=(landmarks['joint-l-shoulder'][2]+landmarks['joint-r-shoulder'][2])/2
 shoulder_slice=[p for p in bare_surface if abs(p.z-shoulder_z)<.01]
 shoulder_surface=max(p.x for p in shoulder_slice)-min(p.x for p in shoulder_slice)
 measurements[ident]={'target_height_m':cfg['height_m'],'bare_anatomical_bounds_m':[blo,bhi],'measured_height_m':bhi[2]-blo[2], 'eye_centres_m':eyes,'standing_eye_height_m':eye_z,'shoulder_joint_span_m':shoulder,'shoulder_surface_breadth_at_joint_z_plus_minus_1cm_m':shoulder_surface,'pelvis_centre_m':landmarks['joint-pelvis'],'upright_eye_above_pelvis_m':eye_z-landmarks['joint-pelvis'][2],'provisional_seated_eye_at_pelvis_0_48_m':.48+eye_z-landmarks['joint-pelvis'][2], 'seated_status':'Proposed: pelvis anchor estimate; seated deformation/contact not verified', 'source_uniform_scale_baked':s,'object_scale':list(rig.scale),'unresolved':cfg['unresolved']}
 chars.append((cfg,body,rig,objects))
 # Full source retains helpers and non-destructive target controls.
 print('AUTHORED',ident,json.dumps(measurements[ident]),flush=True)

# Package all image bytes into editable source. GLB exporter embeds the same images.
for im in bpy.data.images:
 if im.source=='FILE':
  source=Path(bpy.path.abspath(im.filepath))
  if source.exists() and 'profile/data' in str(source):used_assets.add(source)
  im.pack()
# Neutral studio floor and shared lights.
def aim(ob,target): ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,energy,size):
 data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size
 ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.location=loc;aim(ob,(0,0,1.5));return ob
area('Key_softbox',(-2,-3.5,4),360,3)
area('Fill_softbox',(3,-2,2.5),110,3)
area('Rim_softbox',(0,2,3.3),130,2)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.003));floor=bpy.context.object;floor.name='Studio floor'
mat=bpy.data.materials.new('Neutral studio slate');mat.diffuse_color=(.095,.115,.14,1);floor.data.materials.append(mat)
camdata=bpy.data.cameras.new('Review camera');cam=bpy.data.objects.new('Review camera',camdata);scene.collection.objects.link(cam);scene.camera=cam;camdata.type='ORTHO'
# Side-by-side true scale source, root scales remain 1.
for i,(cfg,body,rig,objects) in enumerate(chars):rig.location.x=(-.52 if i==0 else .52)
cam.location=(0,-4,1.01);aim(cam,(0,0,1.01));camdata.ortho_scale=2.14
for filename in ('author.py','presets.json'):
 text=bpy.data.texts.new(filename);text.write(Path(__file__).with_name(filename).read_text())
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'founders-mpfb-candidate-01.blend'))
(OUT/'measurements.json').write_text(json.dumps(measurements,indent=2)+'\n')
provenance=[]
for p in sorted(used_assets):
 entry={'path':str(p.relative_to(ROOT)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'license':'CC0-1.0','origin':'Official MakeHuman system pack' if 'profile/data' in str(p) else 'Pinned MPFB bundled assets'}
 if p.suffix=='.mhclo':
  entry['uuid']=next((line.split(maxsplit=1)[1] for line in p.read_text().splitlines() if line.startswith('uuid ')),None)
 entry['upstream_attribution']='Data Collection AB; Joel Palmius; Jonas Hauquier (system asset headers)' if 'profile/data' in str(p) else 'MakeHuman Team (pinned MPFB LICENSE.md)'
 provenance.append(entry)
for filename in ('stephen-bluegreen-hazel.png','flight-pilot-hair-brown.png','bridge-officer-hair-brown.png'):
 p=OUT/filename
 provenance.append({'path':str(p.relative_to(ROOT)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'license':'CC0-1.0 derivative','origin':'Authored deterministic recolour of official CC0 system texture; algorithm in author.py'})
(OUT/'asset-provenance.json').write_text(json.dumps({'source_code_license':'GPL-3.0-or-later','assets_license':'CC0-1.0','upstream_commit':CONFIG['upstream_commit'],'system_zip_sha256':'b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107','assets':provenance},indent=2)+'\n')
# Render source first, before temporary export geometry is staged.
def render(name,loc,target,scale):
 cam.location=loc;aim(cam,target);camdata.ortho_scale=scale;scene.render.filepath=str(EVIDENCE/f'{name}.png');bpy.ops.render.render(write_still=True)
if '--no-render' not in sys.argv:
 for cfg,body,rig,objects in chars:
  ident=cfg['id'];x=rig.location.x;z=measurements[ident]['standing_eye_height_m']
  # Hide the other character; light configuration and exposure stay identical.
  for other,_,_,obs in chars:
   for ob in obs:ob.hide_render=other['id']!=ident
  render(ident+'-front',(x,-3,z-.02),(x,0,z-.02),.48)
  render(ident+'-three-quarter',(x+1.6,-3,z+.04),(x,0,z-.03),.49)
  render(ident+'-profile',(x+3,0,z),(x,0,z-.02),.48)
  render(ident+'-eyes',(x+.16,-3,z+.015),(x,-.02,z),.19)
  render(ident+'-skin-lips',(x+.20,-3,z-.08),(x,-.02,z-.095),.19)
 for _,_,_,obs in chars:
  for ob in obs:ob.hide_render=False
 render('founders-true-scale-front',(0,-4,1.01),(0,0,1.01),2.14)
# Measured upright seated rig fixture. Pelvis datum is explicit, not a seat-contact claim.
for cfg,body,rig,objects in chars:
 ident=cfg['id'];m=measurements[ident]
 rig.location.z=.48-m['pelvis_centre_m'][2]
 for side in ('l','r'):
  for bone_name,direction in ((f'thigh_{side}',Vector((0,-1,0))),(f'calf_{side}',Vector((0,0,-1))),(f'foot_{side}',Vector((0,-1,0)))):
   pb=rig.pose.bones[bone_name]
   current=(pb.tail-pb.head).normalized()
   rotation=current.rotation_difference(direction)
   pb.matrix=Matrix.LocRotScale(pb.head.copy(),rotation @ pb.matrix.to_quaternion(),Vector((1,1,1)))
   bpy.context.view_layer.update()
 head=rig.pose.bones['head'];rest=rig.data.bones['head']
 eye_pose=rig.matrix_world @ head.matrix @ rest.matrix_local.inverted()
 eye_points=[eye_pose @ Vector(p) for p in m['eye_centres_m']]
 m['seated_fixture_eye_centres_m']=[list(p) for p in eye_points]
 m['seated_fixture_eye_height_m']=sum(p.z for p in eye_points)/2
 m['seated_fixture_pelvis_datum_m']=.48
 m['seated_status']='Verified eye transform in upright seated rig pose at pelvis datum 0.48 m; actual seat contact and animation not verified'
if '--no-render' not in sys.argv:
 render('founders-seated-calibration',(2,-4,1.0),(0,-.15,.8),1.9)
for cfg,body,rig,objects in chars:
 rig.location.z=0
 for pb in rig.pose.bones:pb.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
(OUT/'measurements.json').write_text(json.dumps(measurements,indent=2)+'\n')

# Export each character independently. Preserve source, bake only disposable copies.
for cfg,body,rig,objects in chars:
 export_root=ExportService.create_character_copy(body,name_suffix='_glb')
 children=list(export_root.children_recursive)
 export_root.location.x=0
 for ob in children:
  if ob.type=='MESH':
   bpy.context.view_layer.objects.active=ob
   # Freeze shape key mix in copy, then apply only non-armature modifiers.
   if ob.data.shape_keys:bpy.ops.object.shape_key_remove(all=True,apply_mix=True)
   for mod in list(ob.modifiers):
    if mod.type!='ARMATURE':
     if mod.type=='SUBSURF':mod.levels=mod.render_levels
     bpy.ops.object.modifier_apply(modifier=mod.name)
 bpy.ops.object.select_all(action='DESELECT');export_root.select_set(True)
 for ob in children:ob.select_set(True)
 bpy.context.view_layer.objects.active=export_root
 path=OUT/f"{cfg['id']}.glb"
 bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_apply=False,export_animations=False,export_morph=False,export_yup=True,export_extras=True)
 for ob in children+[export_root]:bpy.data.objects.remove(ob,do_unlink=True)
 print('EXPORTED',path,flush=True)
print('DONE',flush=True)
