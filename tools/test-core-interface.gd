extends SceneTree

var world
var ui
var checks := 0
var failures := 0

func check(value: bool, message: String) -> void:
	checks += 1
	if not value:
		failures += 1
		push_error(message)

func settle() -> void:
	for frame in range(3): await process_frame

func key(code: Key, pressed: bool) -> void:
	var event := InputEventKey.new()
	event.physical_keycode = code
	event.keycode = code
	event.pressed = pressed
	Input.parse_input_event(event)
	await process_frame

func pad(code: JoyButton, pressed: bool) -> void:
	var event := InputEventJoypadButton.new()
	event.button_index = code
	event.pressed = pressed
	Input.parse_input_event(event)
	await process_frame

func run() -> void:
	world = load("res://hall.tscn").instantiate()
	root.add_child(world)
	world.set_process(false)
	await settle()
	ui = world.ui
	world.equipment_audio = false
	world._refresh_ui()
	check(ui.lobby.visible and not ui.hud.visible and not ui.review_bar.visible, "Input hints cannot expose world UI before joining")
	world.visitor_id = "synthetic-core"
	world.companion_enabled = true
	ui.show_world([])
	world.room = {"visit":"synthetic-visit"}
	world._refresh_review()
	for optical in [{}, {"itemId":"kept-scouter", "name":"Scouter", "pendingReceipt":true, "lowered":true}, {"itemId":"kept-visor", "name":"Visor", "lowered":true}]:
		world._apply_optical(optical)
		check(world.item == optical and not world.lowered, "Equipment bytes retained without activation")
		check(not ui.optical_tab.visible and not ui.optical_active and not ui.local_heading.visible, "No optical HUD on rejoin")
		world._review_action("menu")
		check(ui.menu_kind == "menu" and ui.menu_button.visible, "Standalone menu independent of passage and equipment")
		world._review_action("options")
		check(ui.menu_kind == "options", "Settings independent of optical gear")
		world._review_action("graphics")
		check(ui.menu_kind == "graphics", "Graphics in ordinary settings")
		world._review_action("close")
		world._review_action("chat")
		check(ui.is_chat_open(), "Ordinary chat without equipment")
		world._back()
		for action in world.FEATURES.OPTICAL_ACTIONS:
			world._review_action(action)
			world._hold_input(action, true)
			world._hold_input(action, false)
			check(ui.menu_kind.is_empty() and not world.lowered and world.active_tool.is_empty(), "Blocked optical action " + action)
		check(not ui.camera_shortcut.visible and not ui.scanner_bar.visible and not ui.launcher_open and not world.photos.capture_allowed, "No camera/scanner/launcher entry")
	# Real keyboard and controller events; release before next discrete action.
	await key(KEY_TAB, true)
	await key(KEY_TAB, false)
	check(ui.menu_kind == "menu", "Keyboard menu")
	world._review_action("close")
	await pad(JOY_BUTTON_START, true)
	await pad(JOY_BUTTON_START, false)
	check(ui.menu_kind == "menu", "Gamepad menu")
	world._review_action("close")
	ui.menu_button.pressed.emit()
	check(ui.menu_kind == "menu", "Touch menu button")
	world._review_action("close")
	world.local_priority_until = 0
	world._companion_action({"action":"launcher", "sequence":1})
	check(ui.menu_kind == "menu", "Paired semantic menu")
	world._review_action("close")
	for code in [KEY_I, KEY_P, KEY_G]:
		await key(code, true)
		await key(code, false)
		check(ui.menu_kind.is_empty() and not world.lowered, "Disabled keyboard entry")
	for code in [JOY_BUTTON_X, JOY_BUTTON_RIGHT_SHOULDER]:
		await pad(code, true)
		await pad(code, false)
		check(ui.menu_kind.is_empty() and not world.lowered, "Disabled gamepad entry")
	world.touch_walk = Vector2.ONE
	world.phone_walk = Vector2.ONE
	world._notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
	check(world.touch_walk == Vector2.ZERO and world.phone_walk == Vector2.ZERO and world.hold_action.is_empty(), "Focus loss neutralizes all movement and held actions")
	world._notification(Node.NOTIFICATION_APPLICATION_FOCUS_IN)
	check(world.stick_rearm and world.wait_for_keys_up, "Focus regain requires neutral input")
	var profiles := {"Phone":Vector2i(65,60), "Desktop":Vector2i(100,60), "TV / Streaming":Vector2i(75,60), "Performance":Vector2i(50,30), "Quality":Vector2i(100,60)}
	for profile in profiles:
		world.graphics_profile = profile
		world.graphics_scale_override = 0
		world.graphics_fps_override = -1
		world._apply_graphics_preferences()
		check(world._graphics_effective() == profiles[profile], "Profile " + profile)
		check(is_equal_approx(root.scaling_3d_scale, profiles[profile].x / 100.0) and Engine.max_fps == profiles[profile].y, "Actual engine settings " + profile)
	world.graphics_profile = "Automatic"
	world.graphics_scale_override = 85
	world.graphics_fps_override = 120
	for profile in ["Phone", "Desktop", "TV / Streaming", "Performance", "Quality", "Automatic"]:
		world._review_action("graphicsProfile")
		check(world.graphics_profile == profile and world.graphics_scale_override == 0 and world.graphics_fps_override == -1 and Engine.max_fps == world._graphics_effective().y, "UI profile cycle applies engine settings and clears overrides")
	world.graphics_profile = "Quality"
	for scale in world.GRAPHICS_SCALES:
		for fps in world.GRAPHICS_FPS:
			world.graphics_scale_override = scale
			world.graphics_fps_override = fps
			world._apply_graphics_preferences()
			check(is_equal_approx(root.scaling_3d_scale, (100 if scale == 0 else scale) / 100.0) and Engine.max_fps == (60 if fps == -1 else fps), "Scale/cap override combination")
	check(world._graphics_auto(true,false,false,1920,1920) == Vector2i(100,60), "Ordinary desktop Web auto")
	check(world._graphics_auto(true,false,false,3840,1920) == Vector2i(75,60), "High DPR Web auto")
	check(world._graphics_auto(true,false,true,1179,393) == Vector2i(65,60), "Phone auto")
	check(world._graphics_auto(true,true,false,1920,1920) == Vector2i(75,60), "TV auto")
	check(world._graphics_auto(false,false,false,1920,1920) == Vector2i(75,60), "Native auto")
	world.graphics_scale_override = 85
	world.graphics_fps_override = 120
	world.ui.touch_arrows = true
	world.ui.touch_dual = true
	world.interface_preferences["future-setting"] = "preserve"
	world._save_interface_settings()
	world.graphics_scale_override = 0
	world.graphics_fps_override = -1
	world.ui.touch_arrows = false
	world._load_interface_settings()
	check(world.graphics_scale_override == 85 and world.graphics_fps_override == 120 and ui.touch_arrows and ui.touch_dual, "Graphics and controls persist in existing device record")
	check(world.interface_preferences.get("future-setting") == "preserve", "Upgrade preserves unrelated preference keys")
	root.size = Vector2i(800,600)
	await settle()
	check(is_equal_approx(root.scaling_3d_scale,.85) and Engine.max_fps == 120 and ui.overlay is Control, "Resize preserves engine override; HUD remains a CanvasLayer")
	world._review_action("graphicsReset")
	check(world.graphics_profile == "Automatic" and world.graphics_scale_override == 0 and world.graphics_fps_override == -1 and Engine.max_fps == 60, "Graphics reset applied and saved")
	# Malformed upgrade values cannot reach engine settings; legacy valid accessibility survives.
	var config := ConfigFile.new()
	config.set_value("interface", "preferences", {"graphics_profile":"bogus", "graphics_scale":65.5, "graphics_fps":999, "touch":99, "motion":true, "audio":false, "arrows":true, "dual":false})
	config.save("user://interface.cfg")
	world._load_interface_settings()
	world._apply_graphics_preferences()
	check(world.graphics_profile == "Automatic" and world.graphics_scale_override == 0 and world.graphics_fps_override == -1 and world.touch_mode == 2, "Malformed values rejected/clamped")
	check(world.reduced_motion and not world.equipment_audio and ui.touch_arrows and not ui.touch_dual, "Valid legacy accessibility/control values retained")
	world._leave("Synthetic network loss; join again.")
	check(world.visitor_id.is_empty() and ui.lobby.visible and ui.menu_kind.is_empty() and world.room.is_empty(), "Network loss clears panels, room and action context")
	check(not ui.optical_tab.visible and not ui.target_controls.visible and not ui.scanner_bar.visible, "Disconnect leaves no optical affordances")
	print("CORE INTERFACE: %d checks, %d failures" % [checks, failures])
	world.queue_free()
	await process_frame
	quit(1 if failures else 0)

func _initialize() -> void:
	run.call_deferred()
