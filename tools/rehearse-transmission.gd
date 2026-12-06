extends SceneTree

const HALL = preload("res://hall.tscn")
var failed := false

func _initialize() -> void:
	call_deferred("_rehearse")

func until(check: Callable, description: String, timeout := 5000) -> bool:
	var limit := Time.get_ticks_msec() + timeout
	while not check.call() and Time.get_ticks_msec() < limit:
		await process_frame
	return require(check.call(), description)

func require(condition: bool, description: String) -> bool:
	if not condition:
		failed = true
		push_error(description)
		quit(1)
	return condition

func join(endpoint: String, character_name: String) -> Node3D:
	var screen := SubViewport.new()
	screen.size = Vector2i(1024, 768)
	screen.own_world_3d = true
	root.add_child(screen)
	var world := HALL.instantiate()
	screen.add_child(world)
	world.name_to_send = character_name
	world.waiting_for_join = true
	require(world.peer.connect_to_url(endpoint) == OK, "Could not connect to loopback relay")
	await until(func() -> bool: return not world.visitor_id.is_empty(), "Missing Hall welcome")
	return world

func tap(world: Node3D, button: int, pressed: bool) -> void:
	var event := InputEventJoypadButton.new()
	event.button_index = button
	event.pressed = pressed
	world._input(event)

func _rehearse() -> void:
	var args := OS.get_cmdline_user_args()
	if not require(args.size() == 2, "Expected two local review URLs"):
		return
	var worlds: Array[Node3D] = []
	for i in range(2):
		var url := args[i]
		if not require(url.begins_with("http://127.0.0.1:"), "Review URLs must use loopback"):
			return
		var world := await join(url.replace("http:", "ws:").trim_suffix("/") + "/world", ["James", "Stephen"][i])
		worlds.append(world)
		if failed:
			return
	if not await until(func() -> bool: return worlds[0].visitors.size() == 1, "Clients do not share the Hall"):
		return
	var first := worlds[0]
	first._notification(NOTIFICATION_APPLICATION_FOCUS_IN)
	var neutral := {"axes": [0, 0, 0, 0, 0, 0], "buttons": 0}
	var moving := {"axes": [1, 0, .5, 0, 0, 0], "buttons": 0}
	first._companion_controls(neutral)
	first._companion_controls(moving)
	if not require(first.phone_walk == Vector2.RIGHT and first.phone_look.x == .5,
			"Virtual sticks did not set movement and look"):
		return
	first._local_priority()
	first._companion_controls(moving)
	if not require(first.phone_walk == Vector2.ZERO, "Phone overrode a local controller"):
		return
	first.local_priority_until = 0
	first._companion_controls(moving)
	if not require(first.phone_walk == Vector2.ZERO, "Held virtual stick rearmed without neutral"):
		return
	first._companion_controls(neutral)
	first._companion_controls(moving)
	first.phone_until = Time.get_ticks_msec() - 1
	first._process(0)
	if not require(first.phone_walk == Vector2.ZERO, "Stale virtual input did not time out"):
		return
	for i in range(worlds.size()):
		var world := worlds[i]
		world._notification(NOTIFICATION_APPLICATION_FOCUS_IN)
		world.reduced_motion = i == 1
		world.third_person = true
		world._review_action("passage")
		if not require(world.ui.menu_kind == "passage", "The nearby stone did not open the confirmation"):
			return
		world._review_action("confirmPassage")
		if not await until(func() -> bool: return world.phase == "departure", "Authority never started Safe Passage"):
			return
		if not require(world.ui.menu_kind.is_empty() and not world.ui.hud.visible, "Departure must hide digital UI"):
			return
		if not await until(func() -> bool: return world.phase == "arrival", "Authority never arrived in the Garden"):
			return
		if not require(world._in_garden() and world.ui.menu_kind.is_empty(), "Offer appeared during arrival"):
			return
		if world.room.roomId == "genesis-garden":
			if not require(world.test_room.has_node("SummerEvening") and world.test_room.has_node("Camera")
					and not world.test_room.is_processing() and world.test_room.get("reflection_camera") != null,
					"Canonical Garden presentation or multiplayer camera authority is incomplete"):
				return
		if not await until(func() -> bool: return world.ui.menu_kind == "offer", "Transmission offer never arrived"):
			return
		world._review_action("receive")
		if not await until(func() -> bool: return world.ui.menu_kind == "boot", "Owned equipment never booted"):
			return
		var name: String = ["Scouter", "Visor"][i]
		if not require(world.lowered and world.camera.current and world.item.name == name and
				world.ui.menu_content.get_child(0).text.begins_with("rsk " + name.to_lower() + " os v0.01") and world.ui.menu_content.get_child(3).text.begins_with("raskal labs\nINITIALISING…"),
				"Wrong recipient boot text or optical state"):
			return
		world._review_action("bootDone")
		world._review_action("receiptDone")
		if not await until(func() -> bool: return world.ui.menu_kind.is_empty() and world.third_camera.current,
				"Receipt did not restore the previous camera"):
			return
		if not require(world.lowered and world.ui.hud.visible, "Receipt raised the lens"):
			return
		tap(world, JOY_BUTTON_RIGHT_SHOULDER, true)
		tap(world, JOY_BUTTON_RIGHT_SHOULDER, false)
		if not require(not world.lowered and not world.ui.hud.visible, "RB tap did not raise and clean the display"):
			return
		tap(world, JOY_BUTTON_RIGHT_SHOULDER, true)
		if not await until(func() -> bool: return world.ui.menu_kind == "radial", "RB hold never opened the radial"):
			return
		tap(world, JOY_BUTTON_RIGHT_SHOULDER, false)
		if not require(world.lowered and world.ui.menu_kind.is_empty(), "Neutral RB release did not leave the lens lowered"):
			return
	var chat_world := worlds[0]
	tap(chat_world, JOY_BUTTON_LEFT_SHOULDER, true)
	tap(chat_world, JOY_BUTTON_LEFT_SHOULDER, false)
	if not require(chat_world.ui.is_chat_open() and chat_world._input_blocked(), "LB tap must open native chat and suspend movement"):
		return
	chat_world.ui.chat_field.grab_focus()
	await process_frame
	var key := InputEventKey.new()
	key.physical_keycode = KEY_G
	key.pressed = true
	chat_world._input(key)
	if not require(chat_world.lowered and chat_world.ui.is_chat_open(), "A typing field must retain lens and chat state"):
		return
	chat_world.ui.chat_field.text = "Native review chat"
	chat_world.ui.chat_field.text_submitted.emit("Native review chat")
	if not await until(func() -> bool: return "James: Native review chat" in worlds[1].ui.messages,
			"Native chat did not reach the other Garden resident"):
		return
	tap(chat_world, JOY_BUTTON_LEFT_SHOULDER, true)
	tap(chat_world, JOY_BUTTON_LEFT_SHOULDER, false)
	if not require(not chat_world.ui.is_chat_open(), "Second LB tap must close chat"):
		return
	tap(chat_world, JOY_BUTTON_LEFT_SHOULDER, true)
	if not await until(func() -> bool: return chat_world.ui.menu_kind == "radial", "LB hold never opened communications"):
		return
	if not require(chat_world.ui.radial_action == "chat", "Communications radial must offer chat"):
		return
	chat_world._notification(NOTIFICATION_APPLICATION_FOCUS_OUT)
	tap(chat_world, JOY_BUTTON_LEFT_SHOULDER, false)
	if not require(chat_world.ui.menu_kind.is_empty() and chat_world.hold_action.is_empty() and
			not chat_world.ui.is_chat_open(), "Focus loss must cancel the radial without submitting"):
		return
	if not await until(func() -> bool: return worlds[0].visitors.size() == 1 and worlds[1].visitors.size() == 1,
			"Both residents did not rejoin each other in Garden"):
		return
	var observed: Node3D = worlds[0].visitors.values()[0].node
	if not require(observed.upper.has_node("OpticalEquipment"), "The peer's worn lens is missing"):
		return
	for world in worlds:
		world._leave("Native review completed")
	print("Native two-client review passed: Hall, normal and reduced-motion Garden arrival, both boots, receipts, RB and LB tap/hold, native chat, focus loss and peer equipment.")
	quit()
