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
var material_originals := {}
var variants := {}
var active_mode := "reference"
var refresh_at := 0
var refresh_calls := 0
var shade_inventory := []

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
func prepare_materials() -> void:
 for node in garden.find_children("*","GeometryInstance3D",true,false):
  if not node is MeshInstance3D and not node is MultiMeshInstance3D: continue
  var mesh: Mesh = node.multimesh.mesh if node is MultiMeshInstance3D and node.multimesh else (node.mesh if node is MeshInstance3D else null)
  if not mesh: continue
  for i in mesh.get_surface_count():
   var mat := mesh.surface_get_material(i) as BaseMaterial3D
   if not mat or not mat.resource_name.begins_with("Ivy leaf") or mat.transparency != BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR: continue
   if not material_originals.has(mesh): material_originals[mesh] = {}
   material_originals[mesh][i] = mat
   if variants.has(mat): continue
   var normal := mat.duplicate() as BaseMaterial3D
   normal.normal_enabled = false
   var simple := normal.duplicate() as BaseMaterial3D
   simple.roughness_texture = null
   simple.metallic_texture = null
   var unlit := mat.duplicate() as BaseMaterial3D
   unlit.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
   var tex := mat.duplicate() as BaseMaterial3D
   var img := mat.albedo_texture.get_image()
   if img.is_compressed(): assert(img.decompress() == OK)
   img.resize(512,512,Image.INTERPOLATE_LANCZOS)
   img.generate_mipmaps()
   tex.albedo_texture = ImageTexture.create_from_image(img)
   variants[mat] = {"normal-off":normal,"simple":simple,"unlit":unlit,"atlas512":tex}
   shade_inventory.append({"name":mat.resource_name,"normal_enabled":mat.normal_enabled,"roughness_texture":mat.roughness_texture != null,"metallic_texture":mat.metallic_texture != null,"atlas":[mat.albedo_texture.get_width(),mat.albedo_texture.get_height()],"alpha":mat.alpha_scissor_threshold})
func set_mode(mode: String) -> void:
 reset_meshes()
 for mesh in material_originals:
  for i in material_originals[mesh]:
   var mat = material_originals[mesh][i]
   mesh.surface_set_material(i,variants[mat].get(mode,mat))
 for mesh in replacements:
  if replacements[mesh]:
   replacements[mesh].surface_set_material(0,material_originals[mesh][0])
 if mode in ["cadence-flat","combo-flat"]: apply_reduced()
 if mode in ["combo","combo-flat"]:
  for mesh in material_originals:
   for i in material_originals[mesh]:
    var mat = material_originals[mesh][i]
    mesh.surface_set_material(i,variants[mat]["simple"])
  if mode == "combo-flat":
   for mesh in replacements:
    if replacements[mesh]:
     var mat = material_originals[mesh][0]
     replacements[mesh].surface_set_material(0,variants[mat]["simple"])
 active_mode = mode
func sample(moving: bool) -> Dictionary:
 var eye: Vector3 = VIEWS.east[0]
 var target: Vector3 = VIEWS.east[1]
 pose(eye,target)
 for i in 30:
  await RenderingServer.frame_post_draw
 var a := []
 var prev := Time.get_ticks_usec()
 refresh_at = 0
 refresh_calls = 0
 for i in 120:
  await process_frame
  if moving:
   camera.position = eye.lerp(Vector3(7.5,1.68,-4.57),float(i+1)/120.0)
   camera.look_at(target)
   if active_mode not in ["cadence","cadence-flat","combo","combo-flat","cadence-90","cadence-75"] or Time.get_ticks_usec() >= refresh_at:
    garden.call("_refresh_reflection")
    refresh_at = Time.get_ticks_usec()+100000
    refresh_calls += 1
  await RenderingServer.frame_post_draw
  var now := Time.get_ticks_usec()
  a.append({"wall_usec":now-prev,"draws":int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),"primitives":int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))})
  prev = now
 return {"frames":a,"refresh_calls":refresh_calls}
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
 prepare_materials()
 if variants.is_empty():
  quit(5)
  return
 if details.eligible_nodes == 0:
  quit(4)
  return
 for mode in ["reference","cadence","cadence-flat","combo-flat","cadence-90","cadence-75","cadence-75","cadence-90","combo-flat","cadence-flat","cadence","reference"]:
  set_mode(mode)
  root.size = Vector2i(1152,648) if mode == "cadence-90" else (Vector2i(960,540) if mode == "cadence-75" else Vector2i(1280,720))
  for i in 10:
   await RenderingServer.frame_post_draw
  await process_frame
  if not captured.has(mode):
   for id in ["east","flowers"]:
    var view: Array = VIEWS[id]
    pose(view[0],view[1])
    for i in 5:
     await RenderingServer.frame_post_draw
    var name := "%s-%s.png" % [id,mode]
    if root.get_texture().get_image().save_png(output.path_join(name)) != OK:
     quit(3)
     return
   captured[mode] = true
  runs.append({"mode":mode,"resolution":[root.size.x,root.size.y],"moving":await sample(true)})
  print("completed "+mode)
 set_mode("reference")
 var report := {"adapter":RenderingServer.get_video_adapter_name(),"driver":RenderingServer.get_current_rendering_driver_name(),"resolution":[root.size.x,root.size.y],"pack_sha256":FileAccess.get_sha256(P.PACK),"runs":runs,"materials":shade_inventory,"leaf_inventory":details,"scope":"corrected material reset for combination tests; resolution scaling at 90% and 75% dimensions with reflection cadence proxy; actual window render resolution; fixed 120-frame path"}
 var f := FileAccess.open(output.path_join("comparison.json"),FileAccess.WRITE)
 f.store_string(JSON.stringify(report,"\t"))
 f.close()
 garden.free()
 quit()
