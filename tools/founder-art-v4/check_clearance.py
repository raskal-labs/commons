"""Rest-head lens surface intersection samples, independent of rendered approval.
Uses original source geometry; bounded angles, both intended heads plus fallback.
Does not prove solid-volume or exhaustive animated collision clearance.
"""
import bpy,json,math
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/avatars/founder-candidate-v4'
bpy.ops.wm.open_mainfile(filepath=str(OUT/'source/commons-founders.blend'))
def tree(vertices,faces):return BVHTree.FromPolygons(vertices,faces,all_triangles=False,epsilon=0)
report={}
for id,E,kinds in [('flight-pilot',1.51,['scouter','generic']),('bridge-officer',1.71,['visor','generic'])]:
 rig=bpy.data.objects[id+'_Rig'];surfaces=[]
 for o in rig.children_recursive:
  if o.type=='MESH' and o.name.startswith(('Head_','Hair_','Ear_','Eyelid_','Brow_')):
   surfaces.append((o.name,tree([o.matrix_world@v.co for v in o.data.vertices],[list(f.vertices) for f in o.data.polygons])))
 for kind in kinds:
  item=bpy.data.objects[kind];lens=next(o for o in item.children_recursive if o.name.startswith(('SingleEyeLens','ContinuousLens')))
  pivot=lens.parent;hits=[];samples=[]
  for degrees in [0,13,26,39,52,65,78,91,104]:
   pivot.rotation_euler.x=math.radians(degrees);bpy.context.view_layer.update()
   matrix=Matrix.Translation((0,0,E))@lens.matrix_world
   vertices=[matrix@v.co for v in lens.data.vertices]
   lens_tree=tree(vertices,[list(f.vertices) for f in lens.data.polygons])
   intersections={name:len(lens_tree.overlap(bvh)) for name,bvh in surfaces if lens_tree.overlap(bvh)}
   # Nearest geometric separation, unsigned; do not call it clearance if intersecting.
   distance=min(bvh.find_nearest(v)[3] for _,bvh in surfaces for v in vertices)
   samples.append({'hingeDegrees':degrees,'minimumSampledSurfaceDistanceMetres':distance,'intersections':intersections})
   if intersections:hits.append(degrees)
  report[id+'/'+kind]={'status':'Verified' if not hits else 'Blocked','sampledLensSurfaceIntersectionsAtDegrees':hits,'samples':samples}
  pivot.rotation_euler.x=0
(OUT/'clearance-checks.json').write_text(json.dumps({'scope':'Rest head + hair/ears/lids/brows vs actual lens triangles, 9 hinge samples; not housing contact, continuous sweep, animated/body/seat or solid-volume proof','cases':report},indent=2)+'\n')
print(json.dumps(report,indent=2))
