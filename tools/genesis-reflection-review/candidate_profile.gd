extends SceneTree
const PRESENTATION = preload("res://genesis-release/presentation.gd")
const START := Vector3(21.5,1.68,-4.57)
const FINISH := Vector3(7.5,1.68,-4.57)
const TARGET := Vector3(0,1.5,0)
var garden: Node3D
var camera: Camera3D
var last_refresh := 0
var calls := 0
var output := ""
func _initialize() -> void:
	call_deferred("run")
func pose(t: float) -> void:
	camera.position = START.lerp(FINISH,t)
	camera.look_at(TARGET)
func refresh() -> void:
	garden.call("_refresh_reflection")
	last_refresh = Time.get_ticks_usec()
	calls += 1
func run() -> void:
	output = OS.get_cmdline_user_args()[0]
	root.size = Vector2i(1280,720)
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	Engine.max_fps = 0
	garden = PRESENTATION.instantiate()
	if garden == null:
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
	PRESENTATION.attach(garden,camera)
	camera.fov = 70
	var results := []
	for interval in [0,100,100,0]:
		PRESENTATION.attach(garden,camera)
		pose(0)
		refresh()
		for i in 30:
			await RenderingServer.frame_post_draw
		calls = 0
		var rows := []
		var prev := Time.get_ticks_usec()
		for i in 120:
			await process_frame
			pose(float(i+1)/120.0)
			if interval == 0:
				refresh()
			else:
				var previous_deadline: int = PRESENTATION.reflection_at
				PRESENTATION.reflect(garden,camera,false)
				if PRESENTATION.reflection_at != previous_deadline:
					calls += 1
			await RenderingServer.frame_post_draw
			var now := Time.get_ticks_usec()
			rows.append({"wall_usec":now-prev,"draws":int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),"primitives":int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))})
			prev = now
		var n := calls
		refresh()
		await RenderingServer.frame_post_draw
		results.append({"interval_ms":interval,"refresh_calls":n,"frames":rows})
	# A deterministic visual stress probe at an identical final camera pose.
	# Capture after one update at a known earlier point, then refresh at the exact same final pose.
	# Offsets are a conservative illustrative lag proxy, NOT screenshots from timed runs.
	var captures := []
	for id in ["mid","near"]:
		var t := 0.55 if id == "mid" else 0.95
		for step in [0,2,4]:
			pose(t-float(step)/120.0)
			refresh()
			for i in 3:
				await RenderingServer.frame_post_draw
			pose(t)
			for i in 2:
				await RenderingServer.frame_post_draw
			var name := "%s-lag-%d.png" % [id,step]
			if root.get_texture().get_image().save_png(output.path_join(name)) != OK:
				quit(3)
				return
			captures.append({"file":name,"lag_path_steps":step,"camera_fraction":t})
	var report := {"engine":Engine.get_version_info().string,"adapter":RenderingServer.get_video_adapter_name(),"driver":RenderingServer.get_current_rendering_driver_name(),"display":DisplayServer.get_name(),"resolution":[root.size.x,root.size.y],"pack_sha256":FileAccess.get_sha256(PRESENTATION.PACK),"runs":results,"captures":captures,"scope":"actual candidate presentation.reflect for 100 ms trials versus unrestricted direct refresh; fixed 120-frame path; lag captures are separate illustrative probes"}
	var f := FileAccess.open(output.path_join("comparison.json"),FileAccess.WRITE)
	f.store_string(JSON.stringify(report,"\t"))
	f.close()
	garden.free()
	quit()
