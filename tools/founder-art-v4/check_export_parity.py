"""Compare saved original source against actual GLB attributes, ignoring seam duplication.
Run with Blender -b -t 2. No exporter implementation imported; no data mutated.
"""
import bpy, json, struct, hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/avatars/founder-candidate-v4'
def glb(path):
 raw=path.read_bytes();size=struct.unpack_from('<I',raw,12)[0]
 return json.loads(raw[20:20+size]),raw[28+size:]
def read(g,b,i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
 n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 f={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']];sz=struct.calcsize(f)*n
 return [struct.unpack_from('<'+f*n,b,v.get('byteOffset',0)+a.get('byteOffset',0)+j*v.get('byteStride',sz)) for j in range(a['count'])]
def r(v):return tuple(round(x,5) for x in v)
def weights(w):return tuple(sorted((n,round(v,4)) for n,v in w if v>.0001))
ZONES={'jacket':(1,0),'uniform':(1,0),'trousers_pilot':(1,0),'trousers_officer':(1,0),'jacket_edge':(0,1),'teal_piping':(0,1),'harness':(0,0),'boot':(0,0),'sole':(0,0),'metal':(1,1)}
bpy.ops.wm.open_mainfile(filepath=str(OUT/'source/commons-founders.blend'))
report={}
for id in ['flight-pilot','bridge-officer']:
 for suffix,rigsuffix in [('', '_Rig'),('-arms','_FirstPersonRig')]:
  path=OUT/'export'/f'{id}{suffix}.glb';g,b=glb(path)
  source={};actual={};source_triangles=0
  for o in bpy.data.objects[id+rigsuffix].children_recursive:
   if o.type!='MESH':continue
   mat=o.data.materials[0];zone=ZONES.get(mat.name);key='uniform_palette' if zone is not None else mat.name
   source_triangles+=sum(len(f.vertices)-2 for f in o.data.polygons)
   colours=o.data.color_attributes.get('Color')
   # All corners of a source vertex have one biological/default colour here.
   colour_by_vertex={l.vertex_index:colours.data[l.index].color for l in o.data.loops} if colours else {}
   for v in o.data.vertices:
    point=o.matrix_world@v.co
    pos=(point.x,point.z,-point.y)
    c=mat.diffuse_color if zone is not None else colour_by_vertex.get(v.index)
    item=(r(pos),weights((o.vertex_groups[w.group].name,w.weight) for w in v.groups),r(c[:3]) if c is not None else None,zone)
    source.setdefault(key,set()).add(item)
  triangles=0
  joint_names=[g['nodes'][i]['name'] for i in g['skins'][0]['joints']]
  for mesh in g['meshes']:
   for p in mesh['primitives']:
    key=g['materials'][p['material']]['name'];a=p['attributes'];pos=read(g,b,a['POSITION']);ws=read(g,b,a['WEIGHTS_0']);js=read(g,b,a['JOINTS_0'])
    cs=read(g,b,a['COLOR_0']) if 'COLOR_0' in a else [None]*len(pos)
    uv=read(g,b,a['TEXCOORD_0']) if key=='uniform_palette' else [None]*len(pos)
    triangles+=len(read(g,b,p['indices']))//3
    for xyz,w,j,c,z in zip(pos,ws,js,cs,uv):
     actual.setdefault(key,set()).add((r(xyz),weights((joint_names[i],value) for i,value in zip(j,w)),r(c[:3]) if c is not None else None,r(z) if z is not None else None))
  assert source.keys()==actual.keys(), (id,suffix,'material groups')
  for key in source:
   assert source[key]==actual[key],(id,suffix,key,len(source[key]-actual[key]),len(actual[key]-source[key]),list(source[key]-actual[key])[:1],list(actual[key]-source[key])[:1])
  assert triangles==source_triangles
  report[path.name]={'status':'Verified','sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'uniquePositionWeightColourZoneTuples':sum(map(len,actual.values())),'sourceAndExportTriangles':triangles,'sourceGeometryWeightsColoursAndPaletteTagsMatch':True}
for kind in ['scouter','visor','generic']:
 path=OUT/'export'/f'{kind}.glb';g,b=glb(path);source={};actual={};st=0;at=0
 root=bpy.data.objects[kind]
 for o in root.children_recursive:
  if o.type!='MESH':continue
  moving=o.parent.name.startswith('lens_pivot');key=(moving,o.data.materials[0].name)
  source.setdefault(key,set()).update(r(o.matrix_local@v.co) for v in o.data.vertices)
  st+=sum(len(f.vertices)-2 for f in o.data.polygons)
 parents={c:i for i,n in enumerate(g['nodes']) for c in n.get('children',[])}
 for i,n in enumerate(g['nodes']):
  if 'mesh' not in n:continue
  moving=g['nodes'][parents[i]].get('name','').startswith('lens_pivot')
  for p in g['meshes'][n['mesh']]['primitives']:
   key=(moving,g['materials'][p['material']]['name'])
   # Compare in Blender coordinates, relative to fixed root or moving pivot.
   actual.setdefault(key,set()).update(r((v[0],-v[2],v[1])) for v in read(g,b,p['attributes']['POSITION']))
   at+=len(read(g,b,p['indices']))//3
 assert source==actual,(kind,'original optical geometry differs')
 assert st==at
 report[path.name]={'status':'Verified','sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'sourceAndExportTriangles':at,'fixedAndMovingGeometryMatch':True,'oneAssetForAllPresentations':True}
(OUT/'export-parity-checks.json').write_text(json.dumps(report,indent=2)+'\n')
print('EXPORT_PARITY_PASS',json.dumps(report))
