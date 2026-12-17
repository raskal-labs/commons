extends SceneTree
const P = preload("res://genesis-release/presentation.gd")
const START := Vector3(21.5,1.68,-4.57)
const FINISH := Vector3(7.5,1.68,-4.57)
const TARGET := Vector3(0,1.5,0)
var garden: Node3D
var camera: Camera3D
var output := ""
var light_state := {}
var forest_layers := {}
var groups := {}
var mode := ""
func _initialize() -> void:
 call_deferred("run")
func configure(m: String) -> void:
 mode = m
 root.scaling_3d_scale = 0.75 if m=="scale75" else (0.5 if m=="scale50" else 1.0)
 for n in light_state:
  n.visible = light_state[n].visible
  n.shadow_enabled = light_state[n].shadow
  if m=="local-lights-off" and n is OmniLight3D: n.hide()
  if m=="shadows-off": n.shadow_enabled = false
 for n in forest_layers:
  n.layers = forest_layers[n]
  if m=="reflection-forest-off" and (n.layers & 1) != 0:
   n.layers = (n.layers & ~1) | 4
 for key in groups:
  groups[key].visible = (m != "without-"+key)
 P.attach(garden,camera)
func pose(eye: Vector3,target: Vector3) -> void:
 camera.position=eye
 camera.look_at(target)
 garden.call("_refresh_reflection")
func sample() -> Dictionary:
 pose(START,TARGET)
 for i in 30: await RenderingServer.frame_post_draw
 P.reflection_at=0
 var prev := Time.get_ticks_usec()
 var calls := 0
 var rows := []
 for i in 120:
  await process_frame
  camera.position = START.lerp(FINISH,float(i+1)/120.0)
  camera.look_at(TARGET)
  var old: int = P.reflection_at
  P.reflect(garden,camera,false)
  if P.reflection_at != old: calls+=1
  await RenderingServer.frame_post_draw
  var now := Time.get_ticks_usec()
  rows.append({"wall_usec":now-prev,"draws":int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),"primitives":int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))})
  prev=now
 return {"frames":rows,"refresh_calls":calls}
func run() -> void:
 output=OS.get_cmdline_user_args()[0]
 root.size=Vector2i(1280,720)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
 Engine.max_fps=0
 garden=P.instantiate()
 if not garden:
  quit(2)
  return
 root.add_child(garden)
 await process_frame
 await process_frame
 var orig := garden.get_node("Camera") as Camera3D
 camera=Camera3D.new()
 camera.near=orig.near
 camera.far=orig.far
 root.add_child(camera)
 P.attach(garden,camera)
 camera.keep_aspect=Camera3D.KEEP_HEIGHT
 camera.fov=70
 assert(camera.cull_mask & 4 != 0)
 var rc: Camera3D = garden.get("reflection_camera")
 assert(rc.cull_mask==1)
 var lights=[]
 for n in garden.find_children("*","Light3D",true,false):
  light_state[n]={"visible":n.visible,"shadow":n.shadow_enabled}
  lights.append({"type":n.get_class(),"name":str(n.name),"visible":n.visible,"shadow":n.shadow_enabled,"energy":n.light_energy})
 for n in garden.get_node("DeepForest").find_children("*","GeometryInstance3D",true,false):
  forest_layers[n]=n.layers
 for key in ["Court","Stones","DeepForest"]:
  groups[key]=garden.get_node(key)
 var order = ["cadence","reflection-forest-off","local-lights-off","shadows-off","scale75","scale50","without-Court","without-Stones","without-DeepForest"]
 var rev=order.duplicate()
 rev.reverse()
 var captured={}
 var runs=[]
 for m in order+rev:
  configure(m)
  for i in 5: await RenderingServer.frame_post_draw
  if not captured.has(m):
   pose(Vector3(.93,2.16,5.42),Vector3(0,1.22,0))
   for i in 6: await RenderingServer.frame_post_draw
   if root.get_texture().get_image().save_png(output.path_join(m+".png")) != OK:
    quit(3)
    return
   captured[m]=true
  runs.append({"mode":m,"scale":root.scaling_3d_scale,"moving":await sample()})
  print("completed "+m)
 configure("cadence")
 var f=FileAccess.open(output.path_join("comparison.json"),FileAccess.WRITE)
 f.store_string(JSON.stringify({"adapter":RenderingServer.get_video_adapter_name(),"resolution":[root.size.x,root.size.y],"pack_sha256":FileAccess.get_sha256(P.PACK),"lights":lights,"forest_nodes":forest_layers.size(),"runs":runs,"scope":"actual candidate reflection scheduler; isolated whole-scene diagnostics and existing scaling_3d_scale API; fixed output size, fixed 120-frame camera path; no production changes"}))
 f.close()
 garden.free()
 quit()
