extends SceneTree
const P = preload("res://genesis-release/presentation.gd")
const VIEWS := {
 "east": [Vector3(21.5,1.68,-4.57),Vector3(0,1.5,0)],
 "water": [Vector3(.93,2.16,5.42),Vector3(0,1.22,0)],
 "flowers": [Vector3(6.1,1.57,12.65),Vector3(5.5,.85,10.35)]
}
var garden: Node3D
var camera: Camera3D
var originals := {}
var replacements := {}
var output := ""
func _initialize() -> void:
 call_deferred("run")
func pose(eye: Vector3,target: Vector3) -> void:
 camera.position = eye
 camera.look_at(target)
 garden.call("_refresh_reflection")
func assign_mesh(node: GeometryInstance3D, mesh: Mesh) -> void:
 if node is MultiMeshInstance3D:
  node.multimesh.mesh = mesh
 else:
  node.mesh = mesh
func reset_meshes() -> void:
 for node in originals:
  assign_mesh(node,originals[node])
func simplify(mesh: ArrayMesh) -> ArrayMesh:
 if mesh.get_surface_count() != 1: return null
 var mat := mesh.surface_get_material(0) as BaseMaterial3D
 if not mat or mat.transparency != BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR or not mat.resource_name.begins_with("Ivy leaf"): return null
 var a := mesh.surface_get_arrays(0)
 var idx: PackedInt32Array = a[Mesh.ARRAY_INDEX]
 var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
 var count: int = a[Mesh.ARRAY_VERTEX].size()
 if count == 0 or count % 6 != 0 or idx.size() != count * 2: return null
 var seen := {}
 var reduced := PackedInt32Array()
 for i in range(0,idx.size(),12):
  var b := idx[i]
  if b % 6 != 0 or b < 0 or b+5 >= count or seen.has(b): return null
  var expected := [b,b+1,b+2,b+2,b+1,b+3,b+2,b+3,b+4,b+4,b+3,b+5]
  for j in 12:
   if idx[i+j] != expected[j]: return null
  if not (is_equal_approx(uv[b].x,uv[b+2].x) and is_equal_approx(uv[b].x,uv[b+4].x) and is_equal_approx(uv[b+1].x,uv[b+3].x) and is_equal_approx(uv[b+1].x,uv[b+5].x) and is_equal_approx(uv[b].y,uv[b+1].y) and is_equal_approx(uv[b+4].y,uv[b+5].y)): return null
  seen[b] = true
  reduced.append_array(PackedInt32Array([b,b+1,b+4,b+4,b+1,b+5]))
 if seen.size()*6 != count: return null
 a[Mesh.ARRAY_INDEX] = reduced
 var out := ArrayMesh.new()
 out.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
 out.surface_set_material(0,mat)
 return out
func prepare() -> Dictionary:
 var tris := 0
 var placements := 0
 var placed_tris := 0
 for node in garden.get_node("RingPlanting").find_children("*","GeometryInstance3D",true,false):
  var mesh: Mesh = node.multimesh.mesh if node is MultiMeshInstance3D else node.mesh
  if not mesh is ArrayMesh: continue
  if not replacements.has(mesh):
   replacements[mesh] = simplify(mesh)
   if replacements[mesh]: tris += mesh.surface_get_arrays(0)[Mesh.ARRAY_INDEX].size()/3
  if replacements[mesh]:
   originals[node] = mesh
   var n: int = node.multimesh.instance_count if node is MultiMeshInstance3D else 1
   placements += n
   placed_tris += n * mesh.surface_get_arrays(0)[Mesh.ARRAY_INDEX].size()/3
 return {"eligible_nodes":originals.size(),"unique_triangles_before":tris,"unique_triangles_after":tris/2,"placed_triangles_before":placed_tris,"placed_triangles_after":placed_tris/2,"placements":placements}
func apply_reduced() -> void:
 for node in originals:
  assign_mesh(node,replacements[originals[node]])
func sample(moving: bool) -> Dictionary:
 var eye: Vector3 = VIEWS.east[0]
 var target: Vector3 = VIEWS.east[1]
 pose(eye,target)
 for i in 30:
  await RenderingServer.frame_post_draw
 var a := []
 var prev := Time.get_ticks_usec()
 for i in 120:
  await process_frame
  if moving:
   pose(eye.lerp(Vector3(7.5,1.68,-4.57),float(i+1)/120.0),target)
  await RenderingServer.frame_post_draw
  var now := Time.get_ticks_usec()
  a.append({"wall_usec":now-prev,"draws":int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),"primitives":int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))})
  prev = now
 return {"frames":a}
func run() -> void:
 output = OS.get_cmdline_user_args()[0]
 root.size = Vector2i(1280,720)
 DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
 Engine.max_fps = 0
 garden = P.instantiate()
 if not garden:
  quit(2)
  return
 root.add_child(garden)
 await process_frame
 await process_frame
 var original := garden.get_node("Camera") as Camera3D
 camera = Camera3D.new()
 camera.near = original.near
 camera.far = original.far
 root.add_child(camera)
 P.attach(garden,camera)
 camera.fov = 70
 var runs := []
 var captured := {}
 var details := prepare()
 if details.eligible_nodes == 0:
  quit(4)
  return
 for cell in [0,1,1,0]:
  reset_meshes()
  var inventory := details
  if cell > 0:
   apply_reduced()
  await process_frame
  if not captured.has(cell):
   for id in VIEWS:
    var view: Array = VIEWS[id]
    pose(view[0],view[1])
    for i in 5:
     await RenderingServer.frame_post_draw
    var name := "%s-%d.png" % [id,cell]
    if root.get_texture().get_image().save_png(output.path_join(name)) != OK:
     quit(3)
     return
   captured[cell] = true
  runs.append({"cell_m":cell,"inventory":inventory,"static":await sample(false),"moving":await sample(true)})
 reset_meshes()
 var report := {"adapter":RenderingServer.get_video_adapter_name(),"driver":RenderingServer.get_current_rendering_driver_name(),"resolution":[root.size.x,root.size.y],"pack_sha256":FileAccess.get_sha256(P.PACK),"runs":runs,"scope":"two-triangle leaf cards, original material and vertex arrays, index-only simplification of eligible ring planting; unrestricted reflection; all-distance stress test, not accepted LOD"}
 var f := FileAccess.open(output.path_join("comparison.json"),FileAccess.WRITE)
 f.store_string(JSON.stringify(report,"\t"))
 f.close()
 garden.free()
 quit()
