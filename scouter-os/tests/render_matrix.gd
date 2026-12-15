extends SceneTree
## Run only with an actual renderer. Artifacts are synthetic demo renders, not devices.
const Demo = preload("res://demo/main.gd")
var output := ""
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	output=OS.get_environment("SCOUTER_RENDER_OUTPUT")
	if DisplayServer.get_name()=="headless":
		printerr("BLOCKED: dummy/headless display cannot establish rendered visual evidence")
		quit(2)
		return
	if output.is_empty() or not output.is_absolute_path():
		printerr("Set SCOUTER_RENDER_OUTPUT to an approved writable absolute capture directory")
		quit(2)
		return
	DirAccess.make_dir_recursive_absolute(output)
	for host_index in range(2):
		var demo := Demo.new()
		root.add_child(demo)
		# Use a fresh host's different geometry/configuration via the same script.
		if demo.host.variant != host_index:
			demo.runtime.detach()
			demo.host.variant=host_index
			demo.runtime.attach(demo.host,demo.camera)
		for dimensions in [Vector2i(540,960),Vector2i(1152,720)]:
			root.size=dimensions
			for state in ["passive","locked","scan","discovered","compendium","notification","waypoint","third-person","clean"]:
				demo.runtime.command(&"back")
				demo.runtime.set_presentation(true)
				await process_frame
				demo.runtime._process(.01)
				match state:
					"locked": demo.runtime.command(&"lock")
					"scan":
						demo.runtime.command(&"lock")
						demo.runtime.command(&"scan")
						demo.runtime.scan_progress=.5
					"discovered", "compendium":
						for target in demo.host.objects: demo.host.discovered[target.id]=true
						demo.host.changed.emit()
						if state=="compendium": demo.runtime.open_app(&"compendium" if host_index==0 else &"archive")
					"notification": demo.runtime.notify("SYNTHETIC NOTIFICATION")
					"waypoint": demo.host.destination_visible=false
					"third-person": demo.runtime.set_presentation(false)
					"clean": demo.runtime.begin_clean_capture()
				demo.helper.hide()
				await process_frame
				await RenderingServer.frame_post_draw
				var image := root.get_texture().get_image()
				if image==null or image.is_empty():
					printerr("No rendered image; stopping")
					quit(1)
					return
				var error := image.save_png(output.path_join("host-%s-%sx%s-%s.png" % [host_index,dimensions.x,dimensions.y,state]))
				if error != OK:
					quit(1)
					return
				if state=="clean": demo.runtime.end_clean_capture()
		demo.free()
		await process_frame
	print("Synthetic render matrix saved; inspect pixels independently before acceptance")
	quit(0)
