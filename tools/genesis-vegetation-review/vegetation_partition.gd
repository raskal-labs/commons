extends SceneTree
const P = preload("res://genesis-release/presentation.gd")
const VIEWS := {
 "east": [Vector3(21.5,1.68,-4.57),Vector3(0,1.5,0)],
 "water": [Vector3(.93,2.16,5.42),Vector3(0,1.22,0)],
 "flowers": [Vector3(6.1,1.57,12.65),Vector3(5.5,.85,10.35)]
}
var garden: Node3D
var camera: Camera3D
var originals: Array[MultiMeshInstance3D] = []
var chunks: Array[MultiMeshInstance3D] = []
var output := ""
func _initialize() -> void:
 call_deferred("run")
func pose(eye: Vector3,target: Vector3) -> void:
 camera.position = eye
 camera.look_at(target)
 garden.call("_refresh_reflection")
func clear_chunks() -> void:
 for n in chunks:
  n.free()
 chunks.clear()
 for n in originals:
  n.show()
 originals.clear()
func eligible(n: MultiMeshInstance3D) -> bool:
 var mm := n.multimesh
 if not mm or not mm.mesh or mm.instance_count < 8 or mm.use_colors or mm.use_custom_data or mm.visible_instance_count >= 0 or not n.is_visible_in_tree() or n.material_overlay != null:
  return false
 for i in mm.mesh.get_surface_count():
  var mat := n.material_override if n.material_override else mm.mesh.surface_get_material(i)
  if not mat is BaseMaterial3D:
   return false
  if mat.transparency not in [BaseMaterial3D.TRANSPARENCY_DISABLED,BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR,BaseMaterial3D.TRANSPARENCY_ALPHA_HASH]:
   return false
 return true
func partition(cell: float) -> Dictionary:
 var rows := []
 var total := 0
 var unchanged := 0
 for n in garden.get_node("RingPlanting").find_children("*","MultiMeshInstance3D",true,false):
  if not eligible(n):
   unchanged += 1
   continue
  var mm: MultiMesh = n.multimesh
  var bins := {}
  for i in mm.instance_count:
   var tr := mm.get_instance_transform(i)
   var world: Vector3 = n.global_transform * tr.origin
   var key := Vector2i(floori(world.x/cell),floori(world.z/cell))
   if not bins.has(key):
    bins[key] = []
   bins[key].append(i)
  if bins.size() < 2:
   unchanged += 1
   continue
  var copied := 0
  var original_visible: bool = n.visible
  for key in bins:
   var sub := MultiMesh.new()
   sub.transform_format = MultiMesh.TRANSFORM_3D
   sub.mesh = mm.mesh
   sub.instance_count = bins[key].size()
   for j in bins[key].size():
    var tr := mm.get_instance_transform(bins[key][j])
    sub.set_instance_transform(j,tr)
    assert(sub.get_instance_transform(j).is_equal_approx(tr))
    copied += 1
   var clone := n.duplicate(0) as MultiMeshInstance3D
   clone.multimesh = sub
   n.get_parent().add_child(clone)
   clone.transform = n.transform
   assert(clone.global_transform.is_equal_approx(n.global_transform))
   assert(clone.multimesh.mesh == mm.mesh and clone.layers == n.layers and clone.cast_shadow == n.cast_shadow)
   clone.visible = original_visible
   chunks.append(clone)
  assert(copied == mm.instance_count)
  total += copied
  originals.append(n)
  n.hide()
  rows.append({"node":str(n.name),"placements":copied,"chunks":bins.size()})
 return {"cell_m":cell,"original_batches":originals.size(),"replacement_batches":chunks.size(),"preserved_placements":total,"unsplit_batches":unchanged,"rows":rows}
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
 for cell in [0,12,8,8,12,0]:
  clear_chunks()
  var inventory := {"cell_m":cell}
  if cell > 0:
   inventory = partition(float(cell))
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
 clear_chunks()
 var report := {"adapter":RenderingServer.get_video_adapter_name(),"driver":RenderingServer.get_current_rendering_driver_name(),"resolution":[root.size.x,root.size.y],"pack_sha256":FileAccess.get_sha256(P.PACK),"runs":runs,"scope":"lossless spatial partition of eligible ring planting MultiMeshes only; direct unrestricted reflection refresh; fixed camera path; no scene source mutation"}
 var f := FileAccess.open(output.path_join("comparison.json"),FileAccess.WRITE)
 f.store_string(JSON.stringify(report,"\t"))
 f.close()
 garden.free()
 quit()
