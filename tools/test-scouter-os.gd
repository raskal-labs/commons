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
	event.keycode = code
	event.physical_keycode = code
	event.pressed = pressed
	Input.parse_input_event(event)
	await process_frame

func pad(code: JoyButton, pressed: bool) -> void:
	var event := InputEventJoypadButton.new()
	event.button_index = code
	event.pressed = pressed
	Input.parse_input_event(event)
	await process_frame

func _initialize() -> void:
	run.call_deferred()

func run() -> void:
	root.size = Vector2i(393, 852)
	root.content_scale_size = root.size
	world = load("res://hall.tscn").instantiate()
	world.third_camera.free()
	world.view_hands.free()
	world.photos.free()
	world.target_projection.free()
	world.set_script(load(OS.get_environment("COMMONS_SCOUTER_WORLD_FIXTURE") if not OS.get_environment("COMMONS_SCOUTER_WORLD_FIXTURE").is_empty() else ProjectSettings.globalize_path("res://") + "../tools/fixtures/scouter-world.gd"))
	root.add_child(world)
	world.set_process(false)
	await settle()
	ui = world.ui
	if not world.FEATURES.OPTICAL_ENABLED:
		world.visitor_id = "synthetic-suspended-shell"
		ui.show_world([])
		world._apply_optical({"itemId":"preserved", "name":"Scouter", "pendingReceipt":true, "lowered":true})
		check(not ui.optical_tab.visible and not ui.optical_active and not world.lowered, "Optical-only shell is suspended")
		world._review_action("menu")
		check(ui.menu_kind == "menu", "Ordinary menu replaces shell")
		world._review_action("close")
		world._review_action("scanner")
		check(ui.menu_kind.is_empty(), "Scanner remains unreachable")
		print("Suspended Scouter shell: %d checks, %d failures; historical optical assertions deferred" % [checks,failures])
		world.queue_free()
		await process_frame
		quit(1 if failures else 0)
		return
	check(ui.lobby.visible and not ui.launcher_scroll.visible and not ui.review_digital.visible, "First-open character selection has no optical launcher")
	var lobby_children: int = ui.overlay.get_child_count()
	ui.set_launcher(true)
	check(not ui.launcher_open and not ui.launcher_scroll.visible, "Character selection rejects launcher activation")
	ui.show_login("Reconnect")
	check(ui.overlay.get_child_count() == lobby_children, "Repeated login does not duplicate optical controls")
	ui.lobby.hide()
	world.visitor_id = "synthetic-scouter"
	world.room = {"stone": {}, "visit": {}, "exit": {"title": "Fixture"}}
	world.passage = world.PASSAGE.new()
	world.add_child(world.passage)
	world.passage.mount({"x": 4, "z": 4, "color": "#47dbaf"}, 0)
	world.item = {"itemId": "synthetic-optical", "name": "Scouter", "revision": 1}
	world._set_lens(true)
	world.camera.position = Vector3(0, 1.62, 4)
	world.wait_for_keys_up = false
	world.stick_rearm = false
	world._refresh_review()
	await settle()
	check(ui.input_owner() == "world" and not ui.launcher_open, "Lowering starts collapsed")
	await key(KEY_W, true)
	world._move(.05)
	var before: Vector3 = world.camera.position
	await key(KEY_TAB, true)
	await key(KEY_TAB, false)
	world._move(.05)
	check(ui.launcher_open and world.camera.position.z < before.z and not world.wait_for_keys_up, "Tab launcher preserves held WASD")
	await key(KEY_W, false)
	ui.compact_mobile = true
	world.touch_walk = Vector2.RIGHT
	world._review_action("launcher")
	world._review_action("launcher")
	check(world.touch_walk == Vector2.RIGHT, "Launcher toggles preserve analogue touch movement")
	world.touch_walk = Vector2.ZERO
	var selected: int = ui.launcher_index
	before = world.camera.position
	await key(KEY_DOWN, true)
	world._move(.05)
	check(ui.launcher_index == posmod(selected + 1, 6) and world.camera.position == before, "Arrow navigation never also walks")
	await key(KEY_ESCAPE, true)
	await key(KEY_ESCAPE, false)
	world._move(.05)
	check(not ui.launcher_open and world.camera.position == before and world.lowered, "Back collapses without raising or leaking held arrow")
	await key(KEY_DOWN, false)
	world._move(.05)
	await key(KEY_DOWN, true)
	world._move(.05)
	check(world.camera.position.z > before.z, "Fresh arrow resumes movement after neutral")
	await key(KEY_DOWN, false)
	world._review_action("launcher")
	ui.launcher_index = 1
	ui.review_digital.get_child(1).grab_focus()
	world.sent.clear()
	await pad(JOY_BUTTON_A, true)
	check(ui.menu_kind == "inventory" and not ui.launcher_open and world.sent.is_empty(), "Focused A opens Inventory once and never world Sit")
	await pad(JOY_BUTTON_A, false)
	await pad(JOY_BUTTON_B, true)
	await pad(JOY_BUTTON_B, false)
	check(ui.menu_kind.is_empty() and world.lowered, "B closes application without changing lens")
	world._review_action("options")
	world._review_action("pairPhone")
	await key(KEY_ESCAPE, true)
	await key(KEY_ESCAPE, false)
	check(ui.menu_kind == "options", "Back from pairing returns to Settings")
	world._review_action("close")
	check(ui.menu_kind.is_empty(), "Close exits nested application to AR")
	world.wait_for_keys_up = false
	await key(KEY_W, true)
	world._move(.05)
	world._review_action("inventory")
	world._review_action("close")
	before = world.camera.position
	world._move(.05)
	check(world.camera.position == before and world.wait_for_keys_up, "Panel exit requires held keyboard neutral")
	await key(KEY_W, false)
	world._move(.05)
	await key(KEY_W, true)
	world._move(.05)
	check(world.camera.position.z < before.z, "Fresh keyboard works after panel neutral")
	await key(KEY_W, false)
	world._move(.05)
	world._companion_controls({"axes": [0,0,0,0,0,0], "buttons": 0})
	world.local_priority_until = 0
	world._companion_controls({"axes": [0,0,0,0,0,0], "buttons": 0})
	world._companion_controls({"axes": [.7,0,0,0,0,0], "buttons": 0})
	world._review_action("launcher")
	check(world.phone_walk.x > .6, "Launcher preserves paired phone continuous input")
	world._review_action("inventory")
	check(world.phone_walk == Vector2.ZERO and world.phone_rearm, "Panel entry clears paired phone and requires neutral")
	world._review_action("close")
	world._companion_controls({"axes": [.7,0,0,0,0,0], "buttons": 0})
	check(world.phone_walk == Vector2.ZERO, "Held phone cannot resume across panel")
	world._companion_controls({"axes": [0,0,0,0,0,0], "buttons": 0})
	world._companion_controls({"axes": [.7,0,0,0,0,0], "buttons": 0})
	check(world.phone_walk.x > .6, "Phone resumes after neutral")
	world._notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
	check(world.phone_walk == Vector2.ZERO and not world.window_focused, "Focus loss clears paired input")
	world._notification(Node.NOTIFICATION_APPLICATION_FOCUS_IN)
	for model in ["bridge-officer", "flight-pilot"]:
		world.view_hands.style(model, -1)
		world._review_action("inventory")
		for frame in range(20): world._step_player(.016)
		check(world.view_hands.raised == 0.0, model + " panels do not raise both arms into view")
		world._review_action("close")
	world._review_action("scanner")
	check(world.active_tool == "scanner" and not world._input_blocked() and world.photos.capture_allowed == false, "Scanner is a nonmodal tool; gameplay capture release remains gated")
	world._review_action("close")
	world._review_action("closeTool")
	world.local_priority_until = 0
	world.lowered = true
	world._refresh_review()
	world._companion_action({"action":"launcher","sequence":1})
	check(ui.launcher_open and world.sent.back().status == "applied", "Phone semantic launcher uses shared runtime and application acknowledgement")
	ui.launcher_index = 1
	world._companion_action({"action":"confirm","sequence":2})
	check(ui.menu_kind == "inventory" and world.sent.back().status == "applied", "Phone semantic confirm opens only focused application")
	world._companion_action({"action":"back","sequence":3})
	check(ui.menu_kind.is_empty(), "Phone semantic Back shares hierarchy")
	world._local_priority()
	world._companion_action({"action":"inventory","sequence":4})
	check(ui.menu_kind.is_empty() and world.sent.back().status == "local-priority", "Concurrent local input explicitly refuses phone app takeover")
	world.local_priority_until = 0
	world._companion_controls({"axes":[0,0,0,0,0,0],"buttons":0})
	world._companion_controls({"axes":[.7,0,0,0,0,0],"buttons":0})
	world.phone_until = Time.get_ticks_msec() - 1
	before = world.camera.position
	world._step_player(.05)
	check(world.phone_walk == Vector2.ZERO and world.camera.position == before and world.phone_rearm, "Expired phone input clears before player step and needs neutral")
	# An origin-owned mouse drag continues across actual launcher controls and cannot click them on release.
	ui.compact_mobile = false
	world._review_action("launcher")
	await settle()
	var press := InputEventMouseButton.new()
	press.button_index = MOUSE_BUTTON_LEFT
	press.pressed = true
	press.position = Vector2(130, 350)
	Input.parse_input_event(press)
	await process_frame
	var mouse := InputEventMouseMotion.new()
	mouse.position = ui.review_digital.get_child(1).get_global_rect().get_center()
	mouse.relative = Vector2(40,0)
	var look_before: float = world.yaw
	Input.parse_input_event(mouse)
	await process_frame
	press = press.duplicate()
	press.pressed = false
	press.position = mouse.position
	Input.parse_input_event(press)
	await settle()
	check(world.yaw != look_before and ui.launcher_open and ui.menu_kind.is_empty(), "World mouse drag across launcher keeps look ownership without release-through activation")
	world._review_action("launcher")
	ui.setup_accent(true, "#b14cd1")
	world._review_action("accent")
	ui.accent_field.text = "#aabbcc"
	world._back()
	check(ui.menu_kind == "accentDraft" and world._input_blocked(), "Back from changed editor protects unsaved draft")
	world._back()
	check(ui.menu_kind == "accent" and ui.accent_field.text == "#aabbcc", "Cancel confirmation restores exact draft")
	world._review_action("close")
	world._review_action("accentDiscard")
	check(ui.menu_kind.is_empty() and ui.saved_accent == "#b14cd1", "Explicit discard exits without mutating saved preference")
	ui.launcher_index = 4
	world._save_interface_settings()
	ui.launcher_index = 0
	world._load_interface_settings()
	check(ui.launcher_index == 4, "Last launcher entry persists with existing device preferences")
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://interface.cfg"))
	world._review_action("options")
	var focused_before := root.gui_get_focus_owner()
	await key(KEY_TAB, true)
	await key(KEY_TAB, false)
	check(ui.menu_kind == "options" and world.hold_action.is_empty() and root.gui_get_focus_owner() != focused_before, "Tab remains accessible focus navigation inside an application")
	world._review_action("close")
	ui.set_launcher(true)
	ui.show_login("")
	check(not ui.launcher_open and not ui.launcher_scroll.visible and not ui.camera_shortcut.visible and not ui.target_controls.visible and not ui.scanner_bar.visible, "Return to lobby clears all optical controls")
	print("Scouter OS shell checks: %d, failures: %d" % [checks, failures])
	world.queue_free()
	await process_frame
	quit(1 if failures else 0)
