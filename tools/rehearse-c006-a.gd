extends SceneTree

const HALL = preload("res://hall.tscn")
var world: Node3D

func _initialize() -> void:
	call_deferred("_rehearse")

func _require(condition: bool, description: String) -> bool:
	if not condition:
		push_error(description)
		quit(1)
	return condition

func _wait_for(test: Callable) -> bool:
	var deadline := Time.get_ticks_msec() + 5000
	while not test.call() and Time.get_ticks_msec() < deadline:
		await process_frame
	return bool(test.call())

func _rehearse() -> void:
	var args := OS.get_cmdline_user_args()
	if not _require((args.size() == 2 or args.size() == 3) and args[0].begins_with("ws://127.0.0.1:"), "Expected a disposable loopback service and synthetic proxy key"):
		return
	world = HALL.instantiate()
	root.add_child(world)
	var connection: WebSocketPeer = world.peer
	connection.handshake_headers = PackedStringArray(["X-Commons-Proxy-Key: " + args[1], "Remote-User: native-rehearsal"])
	world.name_to_send = "Native rehearsal"
	world.waiting_for_join = true
	if not _require(connection.connect_to_url(args[0]) == OK, "Could not open loopback socket"):
		return
	if not _require(await _wait_for(func() -> bool: return not world.room.is_empty()), "No authoritative Hall welcome"):
		return
	var garden := args.size() == 3 and args[2] == "garden"
	var visitor: String = world.visitor_id
	var hall: Node3D = world.hall
	var camera: Camera3D = world.camera
	var ui: CanvasLayer = world.ui
	if not _require(hall.has_node("Architecture") and hall.has_node("Chair") and hall.is_inside_tree(), "Actual Hall geometry missing"):
		return
	if not _require(ui.room_title.text == "Founding Hall" and ui.room_button.visible, "Hall route selector missing"):
		return
	var hall_visit: String = world.room.visit
	ui.room_button.pressed.emit()
	await process_frame
	ui.room_confirm.get_cancel_button().pressed.emit()
	if not _require(world.room.visit == hall_visit and world.room_change_elapsed == 0.0, "Cancel should keep the Hall visit"):
		return
	if garden:
		ui.room_confirm.hide()
		ui._close_accent()
		root.gui_release_focus()
		world._notification(NOTIFICATION_APPLICATION_FOCUS_IN)
		var view_key := InputEventKey.new()
		view_key.physical_keycode = KEY_V
		view_key.pressed = true
		world._unhandled_input(view_key)
		if not _require(world.third_camera.current and world.local_avatar.visible and not world.view_hands.visible,
				"Keyboard did not enter third person"):
			return
		world.touch_keys["forward"] = true
		world.dragging = true
		world._notification(NOTIFICATION_APPLICATION_FOCUS_OUT)
		world._unhandled_input(view_key)
		if not _require(world.third_camera.current and world.touch_keys.is_empty() and not world.dragging,
				"Focus loss did not clear held input or let the camera remain in place"):
			return
		world._notification(NOTIFICATION_APPLICATION_FOCUS_IN)
		ui.view_button.pressed.emit()
		if not _require(camera.current and world.view_hands.visible, "View button did not restore first person"):
			return
	world.placing = true
	world.dragging = true
	world.touch_keys["forward"] = true
	world.footprint.show()
	ui.room_requested.emit()
	if not _require(await _wait_for(func() -> bool: return world.test_room != null), "No authoritative fixture arrival"):
		return
	if not _require(not hall.is_inside_tree() and world.test_room.has_node("Stones" if garden else "TestSign"), "Scene swap did not detach Hall"):
		return
	if not _require(Vector2(camera.position.x, camera.position.z).is_equal_approx((Vector2(.93, 5.42) if garden else Vector2(0, 2))), "Fixture camera missed its room-local spawn"):
		return
	if not _require(world.touch_keys.is_empty() and not world.placing and not world.dragging and not world.footprint.visible, "Old input or placement survived"):
		return
	if not _require(ui.room_title.text == ("Garden review fixture" if garden else "C006-A Test Room") and not ui.place_button.visible and ui.chat_toggle.visible == garden, "Fixture controls are not gated"):
		return
	if garden:
		if not _require(not world.test_room.has_node("Camera") and world.test_room.has_node("Water"),
				"Standalone controls leaked into the Garden subtree"):
			return
		world._send({"type": "move", "x": .6, "z": 4.8, "yaw": 0})
		world._send({"type": "move", "x": .2, "z": 4.3, "yaw": 0})
		var primary := InputEventJoypadButton.new()
		primary.button_index = JOY_BUTTON_A
		primary.pressed = true
		world._unhandled_input(primary)
		if not _require(await _wait_for(func() -> bool: return world._seated()), "Native Garden sit failed"):
			return
		if not _require(ui.instruction.text.contains("Stand") and ui.instruction.text.contains("South button"),
				"Gamepad fallback failed to follow seat context"):
			return
		ui.sit_button.pressed.emit()
		if not _require(await _wait_for(func() -> bool: return not world._seated()), "Native Garden stand failed"):
			return
	ui.room_requested.emit()
	if not _require(await _wait_for(func() -> bool: return world.test_room == null), "No authoritative Hall return"):
		return
	if not _require(hall.is_inside_tree() and world.peer == connection and world.visitor_id == visitor and world.camera == camera and world.ui == ui, "Hall or persistent session was replaced"):
		return
	if not _require(ui.room_title.text == "Founding Hall" and ui.place_button.visible and ui.chat_toggle.visible, "Hall controls did not return"):
		return
	print("Garden fixture native rehearsal passed." if garden else "C006-A native rehearsal passed: Hall → test room → Hall over one authenticated loopback WebSocket.")
	quit()
