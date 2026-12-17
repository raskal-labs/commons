extends SceneTree
const P = preload("res://genesis-release/presentation.gd")
const VIEWS := {
 "east": [Vector3(21.5,1.68,-4.57),Vector3(0,1.5,0)],
 "water": [Vector3(.93,2.16,5.42),Vector3(0,1.22,0)],
 "flowers": [Vector3(6.1,1.57,12.65),Vector3(5.5,.85,10.35)]
}
var garden: Node3D
var camera: Camera3D
var output := ""
var refresh_at := 0
var refresh_calls := 0
var active_mode := "cadence"
func _initialize() -> void:
 call_deferred("run")
func pose(eye: Vector3,target: Vector3) -> void:
 camera.position = eye
 camera.look_at(target)
 garden.call("_refresh_reflection")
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
   if active_mode not in ["cadence","cadence-flat","combo","combo-flat"] or Time.get_ticks_usec() >= refresh_at:
    garden.call("_refresh_reflection")
    refresh_at = Time.get_ticks_usec()+100000
    refresh_calls += 1
  await RenderingServer.frame_post_draw
  var now := Time.get_ticks_usec()
  a.append({"wall_usec":now-prev,"draws":int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),"primitives":int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))})
  prev = now
 return {"frames":a,"refresh_calls":refresh_calls}
func run() -> void:
 var args := OS.get_cmdline_user_args()
 output = args[0]
 var width := int(args[1])
 var height := int(args[2])
 root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
 root.content_scale_size = Vector2i.ZERO
 root.size = Vector2i(width,height)
 DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
 Engine.max_fps = 0
 for i in 15: await RenderingServer.frame_post_draw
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
 camera.keep_aspect = Camera3D.KEEP_HEIGHT
 camera.fov = 70
 var runs := []
 var captures := {}
 for id in VIEWS:
  var view: Array = VIEWS[id]
  pose(view[0],view[1])
  for i in 8: await RenderingServer.frame_post_draw
  var im := root.get_texture().get_image()
  if im.save_png(output.path_join(id+".png")) != OK:
   quit(3)
   return
  var size := root.get_visible_rect().size
  var screen := camera.unproject_position(view[1])/size
  var point := camera.unproject_position(view[1]+Vector3(1,1,0))/size
  captures[id] = {"texture_size":[im.get_width(),im.get_height()],"viewport_size":[size.x,size.y],"fov":camera.fov,"target_projection":[screen.x,screen.y],"offset_projection":[point.x,point.y]}
 for i in 2:
  runs.append(await sample(true))
 var report := {"adapter":RenderingServer.get_video_adapter_name(),"resolution":[root.size.x,root.size.y],"pack_sha256":FileAccess.get_sha256(P.PACK),"captures":captures,"runs":runs,"scope":"independent process at each render resolution, no mid-run resize, fixed projection, 100 ms reflection proxy"}
 var f := FileAccess.open(output.path_join("comparison.json"),FileAccess.WRITE)
 f.store_string(JSON.stringify(report,"\t"))
 f.close()
 garden.free()
 quit()
