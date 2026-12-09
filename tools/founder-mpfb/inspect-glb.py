"""Inspect actual GLB buffers/accessors; no external dependencies."""
import json,struct,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'.private-mpfb/output'
report={}
for ident in ('flight-pilot','bridge-officer'):
 p=OUT/f'{ident}.glb';data=p.read_bytes()
 magic,version,length=struct.unpack_from('<III',data);assert magic==0x46546c67 and version==2 and length==len(data)
 n,kind=struct.unpack_from('<II',data,12);assert kind==0x4e4f534a
 g=json.loads(data[20:20+n]);counts={};tris=0;verts=0
 for mesh in g['meshes']:
  mt=0;mv=0
  for primitive in mesh['primitives']:
   assert primitive.get('mode',4)==4
   mt+=g['accessors'][primitive['indices']]['count']//3
   mv+=g['accessors'][primitive['attributes']['POSITION']]['count']
  counts[mesh.get('name',str(len(counts)))]=dict(triangles=mt,export_vertices=mv);tris+=mt;verts+=mv
 for image in g.get('images',[]):assert 'bufferView' in image and 'uri' not in image
 assert len(g.get('skins',[]))==1
 roots=[g['nodes'][i] for s in g['scenes'] for i in s.get('nodes',[])]
 for root in roots:assert root.get('scale',[1,1,1])==[1,1,1]
 report[ident]={'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'triangles':tris,'export_vertices':verts,'materials':len(g.get('materials',[])),'textures':len(g.get('textures',[])),'embedded_images':len(g.get('images',[])),'skins':len(g.get('skins',[])),'joints':len(g['skins'][0]['joints']),'meshes':counts,'material_details':g.get('materials',[]),'image_details':g.get('images',[]),'root_nodes':roots}
(OUT/'glb-inspection.json').write_text(json.dumps(report,indent=2)+'\n')
for ident,r in report.items():print(ident,{k:v for k,v in r.items() if k not in ['meshes','material_details','image_details','root_nodes']})
