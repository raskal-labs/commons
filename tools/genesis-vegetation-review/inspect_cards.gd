extends SceneTree
const P = preload("res://genesis-release/presentation.gd")
func _initialize(): call_deferred("run")
func run():
 var g = P.instantiate()
 root.add_child(g)
 await process_frame
 await process_frame
 var seen = {}
 for node in g.get_node("RingPlanting").find_children("*","GeometryInstance3D",true,false):
  var mesh: Mesh = node.multimesh.mesh if node is MultiMeshInstance3D else node.mesh
  if mesh == null or seen.has(mesh.get_instance_id()): continue
  seen[mesh.get_instance_id()] = true
  for i in mesh.get_surface_count():
   var m = mesh.surface_get_material(i)
   if not m is BaseMaterial3D or m.transparency != BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR: continue
   var a = mesh.surface_get_arrays(i)
   var idx = a[Mesh.ARRAY_INDEX]
   print(JSON.stringify({"node":str(node.name),"class":node.get_class(),"material":m.resource_name,"vertices":a[Mesh.ARRAY_VERTEX].size(),"indices":idx.size(),"sample_idx":Array(idx.slice(0,24)),"uvs":Array(a[Mesh.ARRAY_TEX_UV].slice(0,12)).map(func(x):return [x.x,x.y]),"format":mesh.surface_get_format(i),"custom_aabb":str(mesh.custom_aabb)}))
 g.free()
 quit()
