extends SceneTree
const P = preload("res://genesis-release/presentation.gd")
func _initialize() -> void:
 call_deferred("run")
func run() -> void:
 var g := P.instantiate()
 if not g:
  quit(2)
  return
 root.add_child(g)
 await process_frame
 await process_frame
 var info := []
 for n in g.get_node("RingPlanting").find_children("*","GeometryInstance3D",true,false):
  var mesh: Mesh
  if n is MultiMeshInstance3D:
   mesh = n.multimesh.mesh
  elif n is MeshInstance3D:
   mesh = n.mesh
  if not mesh:
   continue
  var lods := []
  for i in mesh.get_surface_count():
   var rows := {}
   if mesh.has_method("surface_get_lods"):
    var lod_data: Dictionary = mesh.call("surface_get_lods",i)
    for k in lod_data:
     rows[str(k)] = lod_data[k].size()
   lods.append(rows)
  info.append({"node":str(n.name),"class":n.get_class(),"mesh_class":mesh.get_class(),"lod_api":mesh.has_method("surface_get_lods"),"lods":lods,"lod_bias":n.lod_bias})
 print(JSON.stringify(info))
 g.free()
 quit()
