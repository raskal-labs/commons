extends SceneTree

var preview: Node3D
var failures := 0

func _initialize() -> void:
	call_deferred("_verify")

func key(logical: Key, pressed: bool, physical := KEY_NONE, echo := false) -> void:
	var event := InputEventKey.new()
	event.keycode = logical
	event.physical_keycode = physical
	event.pressed = pressed
	event.echo = echo
	Input.parse_input_event(event)
	Input.flush_buffered_events()

func advance() -> void:
	preview._process(0.05)

func check(condition: bool, description: String) -> void:
	if condition:
		print("PASS ", description)
	else:
		failures += 1
		printerr("FAIL ", description)

func _verify() -> void:
	preview = (load("res://preview.tscn") as PackedScene).instantiate()
	root.add_child(preview)
	preview.set_process(false)
	# Input.parse_input_event updates the engine's global key state as well
	# as delivering the input through the scene tree.
	key(KEY_W, true, KEY_W)
	var before: Vector3 = preview.camera.position
	advance()
	check(preview.camera.position.distance_to(before) > 0.05, "physical W walks")
	key(KEY_2, true)
	var spawn: Vector3 = preview.camera.position
	advance()
	check(preview.active_id == "resonatorium" and preview.camera.position == spawn, "room change clears held movement")
	key(KEY_W, true, KEY_W, true)
	advance()
	check(preview.camera.position == spawn, "key repeat cannot restart movement")
	key(KEY_W, false, KEY_W)

	key(KEY_UP, true)
	key(KEY_W, true, KEY_W)
	key(KEY_W, false, KEY_W)
	advance()
	check(preview.camera.position.distance_to(spawn) > 0.05, "releasing W leaves Up in control")
	var entrance_button: Button = preview.viewpoints.get_child(0)
	entrance_button.pressed.emit()
	advance()
	check(preview.camera.position == spawn, "viewpoint clears held movement")
	key(KEY_UP, false)
	key(KEY_2, false)
	key(KEY_UP, true)
	advance()
	check(preview.camera.position.distance_to(spawn) > 0.05, "fresh key works after a viewpoint change")
	var parked: Vector3 = preview.camera.position
	preview.notification(NOTIFICATION_APPLICATION_FOCUS_OUT)
	advance()
	check(preview.camera.position == parked, "focus loss clears walking")
	key(KEY_UP, false)

	var click := InputEventMouseButton.new()
	click.button_index = MOUSE_BUTTON_LEFT
	click.pressed = true
	click.position = Vector2(800, 400)
	root.push_input(click)
	var motion := InputEventMouseMotion.new()
	motion.position = click.position
	motion.relative = Vector2(25, 15)
	var facing: Vector2 = preview.heading
	root.push_input(motion)
	check(preview.heading != facing, "fresh drag steers")
	entrance_button.pressed.emit()
	facing = preview.heading
	root.push_input(motion)
	check(preview.heading == facing, "viewpoint clears active drag")
	root.push_input(click)
	click.pressed = false
	click.position = entrance_button.get_global_rect().get_center()
	root.push_input(click)
	facing = preview.heading
	root.push_input(motion)
	check(preview.heading == facing, "mouse release over interface clears drag")
	quit(0 if failures == 0 else 1)
