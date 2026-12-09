"""Inspect saved editable sources independently: weights, exact arm derivation, real deformation.
blender -b -t 2 --python tools/founder-art/check_source.py
"""
import bpy,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/avatars/founder-candidate-v4'
bpy.ops.wm.open_mainfile(filepath=str(OUT/'source/commons-founders.blend'))
s=bpy.context.scene;report={}
assert not bpy.data.movieclips
assert not [im for im in bpy.data.images if im.source in ('FILE','MOVIE','SEQUENCE')], 'No reference imagery may be embedded in editable source'
def meshes(rig):return [o for o in rig.children_recursive if o.type=='MESH']
def fingerprint(o):
 return (o.data.materials[0].name,tuple(tuple(round(v,6) for v in p.co) for p in o.data.vertices),tuple(tuple((o.vertex_groups[g.group].name,round(g.weight,6)) for g in v.groups) for v in o.data.vertices))
def clear(rig):
 rig.animation_data.action=None
 for track in rig.animation_data.nla_tracks:track.mute=True
 for bone in rig.pose.bones:bone.rotation_euler=(0,0,0);bone.location=(0,0,0)
 s.frame_set(1);bpy.context.view_layer.update()
def eye_centre(rig):
 eye=next(o for o in meshes(rig) if o.name.startswith('Iris_L'))
 evaluated=eye.evaluated_get(bpy.context.evaluated_depsgraph_get());m=evaluated.to_mesh()
 point=evaluated.matrix_world@m.vertices[0].co;evaluated.to_mesh_clear();return list(point)
for id,E in [('flight-pilot',1.51),('bridge-officer',1.71)]:
 rig=bpy.data.objects[id+'_Rig'];fp=bpy.data.objects[id+'_FirstPersonRig'];clear(rig)
 body=meshes(rig);arms=meshes(fp);total=0;influences=0
 for o in body+arms:
  for v in o.data.vertices:
   weights=[g.weight for g in v.groups if o.vertex_groups[g.group].name in rig.data.bones]
   assert abs(sum(weights)-1)<1e-5,(id,o.name,v.index,weights)
   influences=max(influences,len(weights));total+=1
 signatures={fingerprint(o) for o in body};assert all(fingerprint(o) in signatures for o in arms)
 positions=[o.matrix_world@v.co for o in body for v in o.data.vertices]
 godot=[(p.x,p.z,-p.y) for p in positions]
 bounds={'min':[min(p[i] for p in godot) for i in range(3)],'max':[max(p[i] for p in godot) for i in range(3)]}
 standing=eye_centre(rig);assert abs(standing[2]-E)<1e-5
 action=next(t for t in rig.animation_data.nla_tracks if t.name=='sit').strips[0].action
 rig.animation_data.action=action;s.frame_set(24);bpy.context.view_layer.update()
 seated=eye_centre(rig);assert abs((standing[2]-seated[2])-.32*E/1.51)<1e-5
 report[id]={'status':'Verified','sourceVerticesChecked':total,'maxSourceInfluences':influences,'firstPersonMeshCopies':len(arms),'sameSourceArmGeometryMaterialsWeights':True,'restBoundsGodot':bounds,'evaluatedStandingIrisCentreBlender':standing,'evaluatedSeatedIrisCentreBlender':seated,'actualSkinnedEyeDropMetres':standing[2]-seated[2]}
 clear(rig)
(OUT/'source-checks.json').write_text(json.dumps(report,indent=2)+'\n')
print('SOURCE_CHECKS_PASS',json.dumps(report))
