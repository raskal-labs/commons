extends SceneTree

func _initialize() -> void:
	run.call_deferred()

func run() -> void:
	var world = load("res://hall.tscn").instantiate()
	root.add_child(world)
	world.set_process(false)
	await process_frame
	world.equipment_audio = false
	var mode := OS.get_cmdline_user_args()[0]
	if mode == "write":
		world.graphics_profile = "Phone"
		world.graphics_scale_override = 85
		world.graphics_fps_override = 120
		world.display_mode = "Fullscreen"
		world.reduced_motion = true
		world.ui.touch_arrows = true
		world.ui.touch_dual = true
		world._save_interface_settings()
	elif mode == "read":
		assert(world.graphics_profile == "Phone" and world.graphics_scale_override == 85 and world.graphics_fps_override == 120)
		assert(is_equal_approx(root.scaling_3d_scale,.85) and Engine.max_fps == 120)
		assert(world.display_mode == "Fullscreen" and world.reduced_motion and world.ui.touch_arrows and world.ui.touch_dual)
		world.visitor_id = "synthetic-device-prefs"
		world._review_action("settingsReset")
		assert(world.graphics_profile == "Automatic" and world.display_mode == "Automatic" and not world.reduced_motion and not world.ui.touch_arrows and not world.ui.touch_dual)
	elif mode == "reset-read":
		assert(world.graphics_profile == "Automatic" and world.graphics_scale_override == 0 and world.graphics_fps_override == -1)
		assert(world.display_mode == "Automatic" and not world.reduced_motion and not world.ui.touch_arrows and not world.ui.touch_dual)
	elif mode == "other-device":
		assert(world.graphics_profile == "Automatic" and world.graphics_scale_override == 0 and world.graphics_fps_override == -1)
		assert(not world.ui.touch_arrows and not world.ui.touch_dual)
	else:
		push_error("Unknown test mode")
		quit(1)
		return
	print("Device preferences fresh process: " + mode + " Verified")
	world.queue_free()
	await process_frame
	quit()
