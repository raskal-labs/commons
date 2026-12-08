extends SceneTree

var checks := 0
var failures := 0
var measurements: Array = []

func check(value: bool, message: String) -> void:
	checks += 1
	if not value:
		failures += 1
		push_error(message)

func settle() -> void:
	for frame in range(5):
		await process_frame

func _initialize() -> void:
	run.call_deferred()

func run() -> void:
	var world = load("res://hall.tscn").instantiate()
	root.add_child(world)
	world.set_process(false)
	await settle()
	var ui = world.ui
	ui.lobby.hide()
	ui.hud.show()
	ui.minimal_world = true
	ui.input_hint = "touch"
	ui.setup_accent(true, "#b14cd1")
	for viewport_size in [Vector2i(393, 852), Vector2i(852, 393), Vector2i(320, 568), Vector2i(852, 300), Vector2i(1152, 720)]:
		root.size = viewport_size
		root.content_scale_size = viewport_size
		ui.compact_mobile = viewport_size.x < 900
		await settle()
		ui.show_room_loading("Entering the synthetic Garden with a long room title…")
		ui.chat_drawer.show()
		await settle()
		check(ui.safe_rect().grow(1).encloses(ui.loading_panel.get_global_rect()), "Travel loading is safe-area bounded")
		check(ui.safe_rect().grow(1).encloses(ui.chat_drawer.get_global_rect()), "Native chat is safe-area bounded")
		ui.finish_room_loading()
		ui.close_chat()
		for equipment in ["", "Scouter", "Visor"]:
			for lowered in [false, true]:
				ui.set_review_layer(true, equipment, lowered, false, true, equipment.is_empty(), 0, false, true)
				check(ui.optical_active == not equipment.is_empty(), "Equipment selects optical theme independently of lens pose")
				check(ui.circle_pad.visible and not ui.arrow_controls.visible, "Circles are default")
				await settle()
				check(ui.safe_rect().grow(1).encloses(ui.circle_pad.get_global_rect()), "Movement pad safe-area bounds")
				check(ui.safe_rect().grow(1).encloses(ui.drag_pad.get_global_rect()), "Look pad safe-area bounds")
				check(ui.safe_rect().grow(1).encloses(ui.touch_actions.get_global_rect()), "Touch action safe-area bounds")
				check(ui.interact_button.size.y >= 44 and ui.menu_button.size.y >= 44 and ui.menu_button.size.x >= 44, "Touch actions retain 44px targets")
				check(not ui.passage_button.clip_text and ui.passage_button.size.x >= ui.passage_button.get_combined_minimum_size().x, "Contextual action labels retain intrinsic width")
				for repeat in range(3):
					for kind in ["menu", "options", "inventory", "passage", "pairPhone", "offer", "boot", "receipt"]:
						ui.review_panel(kind, "Settings" if kind == "options" else kind, "A bounded description that must wrap across small viewports.")
						for index in range(12 if kind == "options" else 3):
							ui.review_choice("A long accessible action label %d" % index, "menu", index == 0)
						await settle()
						var safe: Rect2 = ui.safe_rect()
						var rect: Rect2 = ui.review_menu.get_global_rect()
						check(safe.grow(1).encloses(rect), "Menu contained: %s / %s / %s" % [viewport_size, kind, rect])
						if ui.menu_footer.visible:
							check(rect.grow(1).encloses(ui.menu_footer.get_global_rect()), "Persistent footer contained")
						check(ui.menu_scroll.get_global_rect().end.y <= rect.end.y, "Scroll region contained")
						if repeat == 0:
							measurements.append({"viewport": [viewport_size.x, viewport_size.y], "equipment": equipment, "lowered": lowered, "panel": kind, "rect": [rect.position.x, rect.position.y, rect.size.x, rect.size.y], "footer": ui.menu_footer.visible})
				ui.close_review_panel()
				ui._open_accent()
				await settle()
				check(ui.safe_rect().grow(1).encloses(ui.review_menu.get_global_rect()), "Accent editor contained")
				ui.close_review_panel()
				check(is_instance_valid(ui.accent_editor) and ui.accent_editor.get_parent() == ui.accent_home, "Accent survives navigation")
				ui.touch_arrows = true
				ui._set_touch_visible(true)
				check(not ui.circle_pad.visible and ui.arrow_controls.visible, "Arrows require selection")
				ui.touch_arrows = false
				ui._set_touch_visible(true)
	ui.chat_drawer.show()
	var escape := InputEventKey.new()
	escape.keycode = KEY_ESCAPE
	escape.physical_keycode = KEY_ESCAPE
	escape.pressed = true
	ui._chat_key_input(escape)
	check(not ui.is_chat_open(), "Native chat Escape closes its focus surface")
	ui.chat_drawer.show()
	ui.review_panel("menu", "Menu")
	check(not ui.is_chat_open(), "Nested menu closes the previous chat focus surface")
	ui.close_review_panel()
	# Touch ownership, circular hit bounds, cancellation and two independent fingers.
	ui._layout_review()
	var move = ui.circle_pad
	var look = ui.drag_pad
	var event := InputEventScreenTouch.new()
	event.index = 3
	event.position = move.get_global_rect().get_center() + Vector2(20, 0)
	event.pressed = true
	move._input(event)
	check(move.finger == 3 and move.knob.x > 0, "Movement finger captured with analogue displacement")
	event.index = 4
	event.position = look.get_global_rect().get_center()
	look._input(event)
	check(look.finger == 4 and move.finger == 3, "Separate move/look fingers")
	var drag := InputEventScreenDrag.new()
	drag.index = 4
	drag.position = event.position + Vector2(18, 0)
	look._input(drag)
	check(look.travelled == 18 and look.knob.x > 0, "Look drag gives pressed feedback")
	event.pressed = false
	event.canceled = true
	look._input(event)
	check(look.finger == -1, "Canceled look releases ownership")
	ui.reset_touch()
	check(move.finger == -1 and move.knob == Vector2.ZERO, "Focus/modal clear returns neutral")
	# Real founder scene poses, including smooth walk/idle/seat recovery.
	for model in ["bridge-officer", "flight-pilot"]:
		var avatar = load("res://avatar.gd").new()
		root.add_child(avatar)
		avatar.style("", -1, model)
		for frame in range(20): avatar.pose(false, 3.6, .016)
		check(avatar.walk_weight > .9 and absf(avatar.legs[0].rotation.x) > .01, model + " walks")
		for frame in range(20): avatar.pose(true, 0, .016)
		check(avatar.walk_weight == 0 and avatar.seat_weight == 1 and is_equal_approx(avatar.legs[0].rotation.x, 1.0), model + " seated")
		for frame in range(20): avatar.pose(false, 0, .016)
		check(avatar.walk_weight == 0 and avatar.seat_weight == 0 and is_zero_approx(avatar.legs[0].rotation.x), model + " returns idle")
		avatar.queue_free()
		world.view_hands.style(model, -1)
		for aspect in [.46, 2.17]:
			world.view_hands.step(.016, 0, false, aspect)
			check(world.view_hands.hands.get_node("LeftHand").position.x < 0 and world.view_hands.hands.get_node("RightHand").position.x > 0, model + " hands stay on outer sides")
	# Exercise the actual movement/view/peer interpolation path without a network service.
	ui.close_review_panel()
	ui.close_chat()
	world.third_person = true
	world.window_focused = true
	world.visitor_id = "synthetic-local"
	for model in ["bridge-officer", "flight-pilot"]:
		world.local_avatar.style("", -1, model)
		var remote = load("res://avatar.gd").new()
		root.add_child(remote)
		remote.style("", -1, model)
		world.visitors["synthetic-peer"] = {"node": remote, "target": remote.position, "yaw": 0.0, "seated": false}
		world.touch_walk = Vector2.RIGHT
		for frame in range(25):
			world.visitors["synthetic-peer"].target.x += .04
			world._step_player(.016)
		check(world.local_speed > 0 and world.local_avatar.walk_weight > .9, model + " local walks from displacement")
		check(remote.walk_weight > .5, model + " peer walks from interpolation displacement")
		world.touch_walk = Vector2.ZERO
		for frame in range(80): world._step_player(.016)
		check(world.local_speed == 0 and world.local_avatar.walk_weight == 0, model + " local idle")
		check(remote.walk_weight < .01, model + " peer idle")
		world.occupant = world.visitor_id
		world.visitors["synthetic-peer"].seated = true
		world.touch_walk = Vector2.RIGHT
		for frame in range(25): world._step_player(.016)
		check(world.local_speed == 0 and world.local_avatar.seat_weight == 1, model + " local seated never walks")
		check(remote.seat_weight == 1, model + " peer seated")
		world.occupant = ""
		world.touch_walk = Vector2.ZERO
		world.visitors.clear()
		remote.queue_free()
	# Settings persist through the native user store, without writing a profile or world database.
	world.reduced_motion = true
	world.tint = .16
	ui.touch_arrows = true
	world._save_interface_settings()
	world.reduced_motion = false
	world.tint = 0
	ui.touch_arrows = false
	world._load_interface_settings()
	check(world.reduced_motion and is_equal_approx(world.tint, .16) and ui.touch_arrows, "Preferences survive reload")
	var config := ConfigFile.new()
	config.set_value("interface", "preferences", {"motion": "invalid", "tint": -1, "touch": 99, "arrows": "invalid"})
	config.save("user://interface.cfg")
	world._load_interface_settings()
	check(world.touch_mode == 2 and world.tint == 0, "Malformed preferences are clamped or ignored")
	# Hidden artwork retains input regions; modal locking disables them.
	ui.set_review_layer(true, "Visor", true, false, false, false, 2, false)
	check(ui.circle_pad.visible and ui.circle_pad.modulate.a == 0 and ui.drag_pad.visible, "Hidden controls keep input regions")
	ui.set_review_layer(true, "Visor", true, true, false, false, 2, false)
	check(not ui.circle_pad.visible and not ui.drag_pad.visible, "Modal blocks touch regions")
	var prompts = load("res://input_prompts.gd")
	check(prompts.family_for_name("Nintendo Joy-Con Left") == "generic", "Lone Joy-Con uses fallback")
	check(prompts.family_for_name("Nintendo Joy-Con (L/R)") == "nintendo", "Paired Joy-Con resolves Nintendo positions")
	check(prompts.prompt("interact", "gamepad", "nintendo") == "\ue001", "Nintendo positional south is B")
	check(prompts.prompt("interact", "gamepad", "xbox") == "\ue000", "Xbox positional south is A")
	check(prompts.prompt("interact", "gamepad", "generic") == "South", "Unknown controller has unambiguous fallback")
	check(prompts.prompt("interact", "keyboard") == "E", "Keyboard binding")
	check(prompts.prompt("interact", "mouse") == "Click", "Mouse binding")
	check(prompts.prompt("interact", "touch") == "Tap", "Touch binding")
	check(prompts.SYMBOLS.has_char(0xe001), "Pinned font contains the selected Nintendo glyph")
	# Reach menus through the live action resolver, retaining hinge state across nested navigation.
	ui.touch_arrows = false
	world.passage = Node3D.new()
	world.add_child(world.passage)
	world.passage.position = world.camera.position
	world.room = {"stone": {}, "visit": {}, "exit": {"title": "Synthetic garden"}}
	world.phase = ""
	for equipment in ["", "Scouter", "Visor"]:
		world.item = {} if equipment.is_empty() else {"itemId": "synthetic-item", "name": equipment, "revision": 1}
		for lens_lowered in [false, true]:
			world.lowered = lens_lowered
			for repeat in range(3):
				for action in ["menu", "options", "back", "inventory", "back", "accent", "back", "passage", "cancelPanel"]:
					if equipment.is_empty() and action in ["inventory", "accent"]:
						continue
					world._review_action(action)
					await settle()
					check(world.lowered == lens_lowered, "Navigation preserves physical lens position")
					check(ui.optical_active == not equipment.is_empty(), "Action resolver applies optical theme after receipt")
					if ui.review_menu.visible:
						check(ui.safe_rect().grow(1).encloses(ui.review_menu.get_global_rect()), "Reachable menu resolver stays bounded")
	# A bumper hold lowers immediately and remains one classified action.
	world.item = {"itemId": "synthetic-item", "name": "Visor", "revision": 1}
	ui.close_review_panel()
	world.lowered = false
	world._hold_input("lens", true)
	check(world.lowered and world.hold_action == "lower", "Bumper press lowers immediately")
	world._hold_input("lens", false)
	check(world.lowered and world.hold_action.is_empty(), "Release after lowering does not toggle twice")
	ui.close_review_panel()
	world.equipment_audio = false
	ui.review_panel("boot", "Synthetic optical boot")
	ui.review_choice("Continue", "bootDone", true)
	check(ui.menu_footer.visible and ui.menu_close.has_focus(), "Boot continuation is persistent outside scroll")
	world._cancel_review_menu()
	check(ui.menu_kind == "receipt" and ui.menu_footer.visible, "Boot close preserves existing receipt acknowledgment")
	world._cancel_review_menu()
	check(ui.menu_kind == "receipt", "Receipt waits for authoritative acknowledgment")
	world._apply_optical({"itemId": "synthetic-item", "name": "Visor", "revision": 1, "pendingReceipt": false, "lowered": true})
	check(ui.menu_kind.is_empty(), "Receipt closes after simulated authoritative acknowledgment")
	ui.saved_accent = ""
	ui.review_item = "Scouter"
	check(ui.optical_accent() == Color("#ff78bc"), "Scouter default accent is pink")
	ui.review_item = "Visor"
	check(ui.optical_accent() == Color("#5ce5dd"), "Visor default accent is teal")
	ui.saved_accent = "#b14cd1"
	check(ui.optical_accent() == Color("#b14cd1"), "Saved player accent overrides hardware default")
	for glass in ui.glass_surfaces:
		check(not glass.is_set_as_top_level() and glass.get_parent().get_index() == 0, "Glass draws below controls without affecting container minimum size")
	# Do not keep a synthetic settings selection in the evidence workspace's next run.
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://interface.cfg"))
	var out := FileAccess.open(OS.get_environment("COMMONS_UI_EVIDENCE"), FileAccess.WRITE)
	if out:
		out.store_string(JSON.stringify({"checks": checks, "failures": failures, "measurements": measurements}, "  "))
	print("Embodiment checks: %d, failures: %d" % [checks, failures])
	world.queue_free()
	await process_frame
	quit(1 if failures else 0)
