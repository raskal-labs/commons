extends SceneTree

var world: Node3D
var ui: CanvasLayer
var checks := 0
var failures := 0
var taps: Array[String] = []
var tab_actions: Array[String] = []

func check(value: bool, message: String) -> void:
	checks += 1
	if not value:
		failures += 1
		push_error(message)

func settle() -> void:
	for frame in range(3): await process_frame

func touch(index: int, at: Vector2, pressed: bool, canceled := false) -> void:
	var event := InputEventScreenTouch.new()
	event.index = index
	event.position = at
	event.pressed = pressed
	event.canceled = canceled
	Input.parse_input_event(event)
	await process_frame

func drag(index: int, at: Vector2) -> void:
	var event := InputEventScreenDrag.new()
	event.index = index
	event.position = at
	Input.parse_input_event(event)
	await process_frame

func _initialize() -> void:
	run.call_deferred()

func run() -> void:
	root.size = Vector2i(1152, 720)
	root.content_scale_size = root.size
	world = load("res://hall.tscn").instantiate()
	root.add_child(world)
	world.set_process(false)
	await settle()
	ui = world.ui
	world.visitor_id = "synthetic-touch-v2"
	world.window_focused = true
	ui.lobby.hide()
	ui.input_hint = "touch"
	ui.compact_mobile = true
	ui.minimal_world = true
	ui.gestures.tapped.connect(func(target: String) -> void:
		if not target.is_empty(): taps.append(target)
	)
	ui.gestures.tab_action.connect(func(action: String) -> void: tab_actions.append(action))
	world.passage = world.PASSAGE.new()
	world.add_child(world.passage)
	world.passage.mount({"x": 3.0, "z": 3.0, "color": "#47dbaf"}, 0)
	world.room = {"stone": {}, "visit": {}, "exit": {"title": "Synthetic Garden"}}
	ui.configure_room(world.room, false)
	ui.show_world([])
	world.item = {"itemId": "synthetic-optical", "name": "Scouter", "revision": 1}
	world._refresh_review()
	await settle()
	check(ui.circle_pad.visible and not ui.drag_pad.visible and not ui.touch_actions.visible, "Default has left circle, no right pad or Act strip")
	# GUI dispatch, movement origin ownership, two fingers and thresholded world drag.
	var move: Vector2 = ui.circle_pad.get_global_rect().get_center() + Vector2(20, 0)
	var empty := Vector2(550, 240)
	await touch(1, move, true)
	check(ui.circle_pad.finger == 1 and world.touch_walk.x > 0, "Native dispatch captures analogue movement")
	var yaw: float = world.yaw
	await touch(2, empty, true)
	await drag(2, empty + Vector2(5, 0))
	check(world.yaw == yaw, "Subthreshold jitter never looks")
	await drag(2, empty + Vector2(28, 0))
	check(world.yaw != yaw and ui.circle_pad.finger == 1 and world.touch_walk.x > 0, "Two fingers move and look independently")
	await touch(2, empty + Vector2(28, 0), false)
	var stopped_yaw: float = world.yaw
	await settle()
	check(world.yaw == stopped_yaw, "World look stops on lift")
	await drag(1, empty)
	check(ui.circle_pad.finger == 1 and world.yaw == stopped_yaw, "Movement origin never transfers to world look")
	await touch(1, empty, false)
	check(world.touch_walk == Vector2.ZERO and ui.gestures.owners.is_empty(), "Release returns movement neutral")
	await touch(3, empty, true)
	await touch(3, empty, false)
	check(taps.is_empty(), "Empty tap cannot invoke generic interact")
	await touch(3, Vector2.ONE, true)
	check(ui.gestures.owners.is_empty(), "System-safe margin cannot start a world gesture")
	await touch(3, Vector2.ONE, false)
	# Target actual chair triangles, reach, release identity and hold suppression.
	world.camera.position = Vector3(0, 1.62, 3.7)
	world.camera.look_at(world.chair.global_position + Vector3.UP * .6)
	var target: Vector2 = world.camera.unproject_position(world.chair.global_position + Vector3.UP * .6)
	check(world._touch_target(target) == "seat:Chair", "Actual visible chair surface is a reachable target")
	await touch(4, target, true)
	await touch(4, target, false)
	check(taps == ["seat:Chair"], "Target tap dispatches one semantic action")
	await touch(4, target, true)
	ui.gestures.owners[4].time -= 500
	await touch(4, target, false)
	check(taps.size() == 1, "Long hold never accidentally acts; no unearned radial")
	await touch(4, target, true)
	await drag(4, target + Vector2(30, 0))
	await touch(4, target + Vector2(30, 0), false)
	check(taps.size() == 1, "Target drag never acts")
	world.camera.look_at(world.chair.global_position + Vector3.UP * .6)
	await touch(4, target, true)
	await touch(4, target, false, true)
	check(taps.size() == 1 and ui.gestures.owners.is_empty(), "Canceled touch never acts")
	await touch(4, target, true)
	world.chair.position.x += 1
	await touch(4, target, false)
	check(taps.size() == 1, "Disappearing or moved target cannot act on release")
	world.chair.position.x -= 1
	var blocker := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(.8, .8, .1)
	blocker.mesh = box
	world.hall.add_child(blocker)
	blocker.position = Vector3(0, 1.1, 3.0)
	check(world._touch_target(target).is_empty(), "Visible occluder prevents acting through geometry")
	world.hall.remove_child(blocker)
	blocker.queue_free()
	world.camera.position.z = 6
	check(world._touch_target(world.camera.unproject_position(world.chair.global_position + Vector3.UP * .6)).is_empty(), "Unreachable chair cannot be tapped")
	world.camera.position = Vector3(3, 1.62, 4.2)
	world.camera.look_at(world.passage.position + Vector3.UP * .6)
	var stone: Vector2 = world.camera.unproject_position(world.passage.position + Vector3.UP * .6)
	check(world._touch_target(stone) == "passage", "Exact visible stone geometry is reachable")
	await touch(4, stone, true)
	await touch(4, stone, false)
	check(ui.menu_kind.is_empty() and world.targeting.selected == "passage", "Stone tap selects without automatically interacting")
	world._step_targets(.1)
	world._review_action("targetInteract")
	check(ui.menu_kind == "passage", "Explicit context action opens existing Safe Passage confirmation")
	world._review_action("close")
	world.room.tableSeats = []
	world.room.stone.table = true
	world.hall_seated = true
	check(world._touch_target(stone) == "passage", "Seated table visitor can target the revealed Safe Passage stone")
	world.hall_seated = false
	world.room.erase("tableSeats")
	world.room.stone.erase("table")
	# Optical tab origins are consumed before world input, and work in both directions.
	for size in [Vector2i(393, 852), Vector2i(852, 393), Vector2i(320, 568), Vector2i(852, 300)]:
		root.size = size
		root.content_scale_size = size
		await settle()
		world.lowered = false
		world._refresh_review()
		await settle()
		check(ui.safe_rect().encloses(ui.optical_tab.get_global_rect()) and ui.optical_tab.size.x >= 44 and ui.optical_tab.size.y >= 44, "Tab generous safe-area bounds " + str(size))
		for repeat in range(3):
			var tab: Vector2 = ui.optical_tab.get_global_rect().get_center()
			var before: float = world.yaw
			await touch(5, tab, true)
			await drag(5, tab + Vector2(0, 36))
			await touch(5, tab + Vector2(0, 36), false)
			check(world.lowered and world.yaw == before, "Tab down lowers only lens")
			await touch(5, tab, true)
			await drag(5, tab - Vector2(0, 36))
			await touch(5, tab - Vector2(0, 36), false)
			check(not world.lowered and world.yaw == before, "Tab up raises only lens")
			await touch(5, tab, true)
			await touch(5, tab, false)
			check(ui.menu_kind.is_empty() and not world.lowered, "Raised tab tap has no effect")
			await touch(5, tab, true)
			await drag(5, tab + Vector2(0, 36))
			await touch(5, tab + Vector2(0, 36), false)
			check(ui.menu_kind.is_empty() and world.lowered, "Swipe down lowers without opening a modal")
			await settle()
			check(not ui.launcher_open and not world._input_blocked(), "Lowering defaults collapsed and preserves movement")
			await touch(5, tab, true)
			await touch(5, tab, false)
			await settle()
			check(ui.launcher_open and not world._input_blocked(), "Lowered tab tap opens nonmodal launcher")
			check(ui.safe_rect().grow(1).encloses(ui.launcher_scroll.get_global_rect()), "Scrollable vertical launcher fits safe area")
			check(ui.review_digital.columns == 1 and ui.review_digital.get_child_count() == 6, "Six vertical applications")
			ui.update_local_heading(Vector3.FORWARD, true)
			check(ui.local_heading.visible and ui.local_heading.text == "LOCAL N 000°", "Local heading tracks actual forward axis")
			ui.update_local_heading(Vector3.RIGHT, true)
			check(ui.local_heading.text == "LOCAL E 090°", "Local heading updates on rotation")
			world._review_action("inventory")
			check(world.lowered and ui.menu_kind == "inventory", "Inventory opens without changing lens")
			world._review_action("close")
			check(world.lowered and ui.menu_kind.is_empty() and not ui.launcher_open, "Close returns to active AR")
			await touch(5, tab, true)
			await touch(5, tab, false)
			check(ui.menu_kind.is_empty() and world.lowered and ui.launcher_open, "Lowered tab tap opens launcher without changing lens")
			await touch(5, tab, true)
			await drag(5, tab - Vector2(0, 36))
			await touch(5, tab - Vector2(0, 36), false)
			check(ui.menu_kind.is_empty() and not world.lowered and not ui.review_digital.visible, "Swipe up raises and clears root")
			world._review_action("options")
			check(not ui.optical_tab.visible and not ui.touch_enabled, "Nested modal takes precedence over tab and world")
			await touch(6, Vector2(size) * .5, true)
			await drag(6, Vector2(size) * .5 + Vector2(25, 25))
			await touch(6, Vector2(size) * .5 + Vector2(25, 25), false)
			check(world.yaw == before and not world.lowered, "Modal cannot leak movement or lens change")
			world._review_action("close")
	# Crossing onto a tab retains the original world owner, never becomes a lens swipe.
	var tab: Vector2 = ui.optical_tab.get_global_rect().get_center()
	await touch(7, tab + Vector2(-100, 60), true)
	await drag(7, tab)
	await touch(7, tab - Vector2(0, 36), false)
	check(not world.lowered and ui.menu_kind.is_empty(), "World origin crossing tab cannot change lens or open menu")
	await touch(7, tab, true)
	await drag(7, tab + Vector2(-45, 30))
	await touch(7, tab + Vector2(-45, 30), false)
	check(not world.lowered and ui.menu_kind.is_empty(), "Horizontal/diagonal tab drag is canceled")
	await touch(7, tab, true)
	await touch(7, tab, false, true)
	check(ui.menu_kind.is_empty(), "Canceled tab cannot open menu")
	# Modal/focus/rotation clears all ongoing owners; release cannot reacquire.
	move = ui.circle_pad.get_global_rect().get_center()
	await touch(1, move, true)
	await touch(2, Vector2(320, 130), true)
	world._review_action("options")
	check(ui.gestures.owners.is_empty() and world.touch_walk == Vector2.ZERO, "Opening modal cancels both fingers immediately")
	world._review_action("close")
	await touch(1, move, false)
	check(ui.gestures.owners.is_empty(), "Late release after modal remains canceled")
	await touch(1, move, true)
	world._notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
	check(ui.gestures.owners.is_empty() and world.touch_walk == Vector2.ZERO, "Focus loss cancels gesture ownership")
	world._notification(Node.NOTIFICATION_APPLICATION_FOCUS_IN)
	await touch(1, move, true)
	root.size = Vector2i(393, 852)
	root.content_scale_size = root.size
	await settle()
	check(ui.gestures.owners.is_empty(), "Rotation cancels active touches")
	# Optional right circle supplies rate look, default restored/persisted with settings.
	world._review_action("touchLook")
	world._review_action("close")
	await settle()
	check(ui.touch_dual and ui.drag_pad.visible, "Optional dual-circle preset available")
	var right: Vector2 = ui.drag_pad.get_global_rect().get_center() + Vector2(25, 0)
	var before: float = world.yaw
	await touch(9, right, true)
	await settle()
	check(world.yaw != before and ui.drag_pad.finger == 9, "Alternate right circle gives rate look")
	await touch(9, right, false)
	check(ui.drag_pad.knob == Vector2.ZERO, "Alternate right circle returns neutral")
	world._review_action("touchLayout")
	world._review_action("close")
	await settle()
	check(ui.arrow_controls.visible and not ui.circle_pad.visible, "Optional arrow preset available")
	var arrow: Vector2 = ui.arrow_controls.get_child(1).get_global_rect().get_center()
	await touch(10, arrow, true)
	check(world.touch_keys.get("forward", false), "Arrow preset receives native touch press")
	await touch(10, arrow, false)
	check(not world.touch_keys.get("forward", false), "Arrow preset releases native touch")
	world._save_interface_settings()
	ui.touch_dual = false
	ui.touch_arrows = false
	world._load_interface_settings()
	check(ui.touch_dual and ui.touch_arrows, "Alternate layout choices persist")
	world._review_action("options")
	world._review_action("view")
	check(world.third_person and ui.menu_kind.is_empty(), "Touch Settings preserves access to existing view toggle")
	world._review_action("options")
	world._review_action("view")
	check(not world.third_person, "Touch Settings returns to first person")
	# Actual keyboard/gamepad event parity, without claiming a physical controller.
	world.lowered = false
	var chat_key := InputEventKey.new()
	chat_key.physical_keycode = KEY_T
	chat_key.pressed = true
	Input.parse_input_event(chat_key)
	chat_key = chat_key.duplicate()
	chat_key.pressed = false
	Input.parse_input_event(chat_key)
	await settle()
	check(ui.is_chat_open() and not world.lowered, "Keyboard chat preserves raised lens")
	ui.close_chat()
	var shoulder := InputEventJoypadButton.new()
	shoulder.button_index = JOY_BUTTON_LEFT_SHOULDER
	shoulder.pressed = true
	Input.parse_input_event(shoulder)
	shoulder = shoulder.duplicate()
	shoulder.pressed = false
	Input.parse_input_event(shoulder)
	await settle()
	check(ui.is_chat_open() and not world.lowered, "Gamepad chat preserves raised lens")
	ui.close_chat()
	var view_key := InputEventKey.new()
	view_key.physical_keycode = KEY_V
	view_key.pressed = true
	Input.parse_input_event(view_key)
	await settle()
	check(world.third_person, "Keyboard view toggle remains usable")
	var stick := InputEventJoypadButton.new()
	stick.button_index = JOY_BUTTON_RIGHT_STICK
	stick.pressed = true
	Input.parse_input_event(stick)
	await settle()
	check(not world.third_person, "Gamepad view toggle remains usable")
	ui.optical_tab.grab_focus()
	var confirm := InputEventJoypadButton.new()
	confirm.button_index = JOY_BUTTON_A
	confirm.pressed = true
	Input.parse_input_event(confirm)
	await settle()
	check(ui.menu_kind.is_empty() and not world.lowered, "Focused raised optical tab is inert via gamepad confirmation")
	world._review_action("close")
	# Independently authored wearable uses only a socket and state callback.
	var optical = world.OPTICAL
	var independent := Node3D.new()
	var fixture := OS.get_environment("COMMONS_TOUCH_VISUAL_FIXTURE")
	if fixture.is_empty(): fixture = ProjectSettings.globalize_path("res://") + "../tools/fixtures/optical-runtime-visual.gd"
	independent.set_script(load(fixture))
	var packed := PackedScene.new()
	check(packed.pack(independent) == OK, "Synthetic independent wearable packs")
	independent.free()
	optical.runtime_visuals["Scouter"] = packed
	optical.runtime_visuals["Visor"] = packed
	for model in ["bridge-officer", "flight-pilot"]:
		var avatar = world.AVATAR.new()
		world.add_child(avatar)
		avatar.style("", -1, model)
		var socket := Node3D.new()
		socket.name = "OpticalSocket"
		socket.transform = Transform3D(Basis.from_euler(Vector3(.1, .2, .3)), Vector3(.2, .3, .4))
		avatar.upper.add_child(socket)
		for name in ["Scouter", "Visor"]:
			for lowered in [false, true]:
				optical.wear(avatar, {"itemId": "synthetic", "name": name, "revision": 7, "lowered": lowered})
				var worn: Node3D = socket.get_node("OpticalEquipment")
				check(worn.get("state") == ("lowered" if lowered else "raised") and worn.transform == Transform3D.IDENTITY, "Wearable owns geometry and hinge independently of socket transform")
				optical.wear(avatar, {})
				check(not worn.visible and worn.get("state") == "off", "Explicit off reaches independent visual")
		avatar.queue_free()
	optical.runtime_visuals.clear()
	# Shared raised-lens chat/menu access and acquisition gate.
	for lowered in [false, true]:
		world.lowered = lowered
		world._review_action("chat")
		check(ui.is_chat_open() and world.lowered == lowered, "Chat is usable without changing lens state")
		ui.close_chat()
		for action in ["menu", "inventory", "options", "close"]:
			world._review_action(action)
			check(world.lowered == lowered, "Ordinary menus preserve explicit lens state")
	world.item = {}
	world._refresh_review()
	check(not ui.optical_tab.visible and ui.menu_button.visible and not ui.optical_active, "Pre-receipt world stays minimal")
	world._review_action("lower")
	check(not world.item.has("itemId"), "Gesture cannot acquire equipment")
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://interface.cfg"))
	print("Touch v2 checks: %d, failures: %d; semantic taps: %d; tab actions: %d" % [checks, failures, taps.size(), tab_actions.size()])
	world.queue_free()
	await process_frame
	quit(1 if failures else 0)
