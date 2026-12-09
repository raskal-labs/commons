"""Repair verified opaque material alpha in an already rendered source; reexport only.
Source alpha is identically 1 for these official assets, so visible render pixels are
unchanged by disconnecting alpha. Keep native eye, teeth, hair and lash alpha.
"""
import bpy,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];P=ROOT/'.private-mpfb';OUT=P/'output'
repo=bpy.context.preferences.extensions.repos.new(name='Commons offline MPFB',module='offline',custom_directory=str(P/'profile/blender/extensions/offline'));repo.use_remote_url=False
bpy.ops.preferences.addon_enable(module='bl_ext.offline.mpfb')
import bl_ext.offline.mpfb as mpfb
mpfb.set_preference('mpfb_user_data',str(P/'profile'))
from bl_ext.offline.mpfb.services.locationservice import LocationService
LocationService.__init__()
from bl_ext.offline.mpfb.services.exportservice import ExportService
bpy.ops.wm.open_mainfile(filepath=str(OUT/'founders-mpfb-candidate-01.blend'))
config=json.loads((Path(__file__).with_name('presets.json')).read_text())
chars=[]
for cfg in config['characters']:
 ident=cfg['id'];body=bpy.data.objects[ident];rig=bpy.data.objects[ident+'-rig'];obs=list(rig.children_recursive)
 for ob in obs:
  if ob.type!='MESH':continue
  if ob==body or cfg['clothing'] in ob.name or 'tongue01' in ob.name:
   for mat in ob.data.materials:
    for node in mat.node_tree.nodes:
     if node.type=='BSDF_PRINCIPLED':
      for link in list(node.inputs['Alpha'].links):mat.node_tree.links.remove(link)
      node.inputs['Alpha'].default_value=1
 chars.append((cfg,body,rig,obs))
for image in bpy.data.images:
 if image.source=='FILE':image.pack()
for filename in ['author.py','presets.json']:
 text=bpy.data.texts.get(filename) or bpy.data.texts.new(filename);text.clear();text.write(Path(__file__).with_name(filename).read_text())
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'founders-mpfb-candidate-01.blend'))
# Share precisely the export path used by author.py, without rerunning authoring or renders.
source=Path(__file__).with_name('author.py').read_text();source=source[source.index('# Export each character independently.'):]
exec(compile(source,str(Path(__file__).with_name('author.py')),'exec'))
