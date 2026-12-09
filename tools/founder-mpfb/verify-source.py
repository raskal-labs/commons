"""Read-only verification of saved native source; no rendering."""
import bpy,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'.private-mpfb/output'
bpy.ops.wm.open_mainfile(filepath=str(OUT/'founders-mpfb-candidate-01.blend'))
report={'characters':{},'packed_file_images':[],'source_text_matches':{}}
for ident in ['flight-pilot','bridge-officer']:
 body=bpy.data.objects[ident];rig=bpy.data.objects[ident+'-rig']
 assert len(body.data.vertices)==19158
 assert body.data.shape_keys and len(body.data.shape_keys.key_blocks)>20
 assert rig['stable_id']==ident and list(rig.scale)==[1,1,1]
 report['characters'][ident]={'native_vertices_including_helpers':len(body.data.vertices),'shape_keys':len(body.data.shape_keys.key_blocks),'rig_bones':len(rig.data.bones),'stable_id':rig['stable_id'],'root_scale':list(rig.scale),'native_shape_key_names':list(body.data.shape_keys.key_blocks.keys())}
for image in bpy.data.images:
 if image.source=='FILE':
  assert image.packed_file is not None,image.name
  report['packed_file_images'].append({'name':image.name,'size':list(image.size)})
assert len(report['packed_file_images'])>=9,'Expected packed image assets, including lazy-loaded images'
for name in ['author.py','presets.json']:
 value=bpy.data.texts[name].as_string();expected=Path(__file__).with_name(name).read_text()
 assert value==expected,name
 report['source_text_matches'][name]=hashlib.sha256(value.encode()).hexdigest()
(OUT/'source-verification.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='characters'}));print('SOURCE_VERIFIED')
