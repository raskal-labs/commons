extends SceneTree

const TestCases := [
	["entrance floor", "resonatorium", 0.0, 6.65, 0.0],
	["approach floor", "resonatorium", 0.0, -2.24, 0.0],
	["front step", "resonatorium", 0.0, -2.49, 0.076],
	["alongside step", "resonatorium", 2.0, -2.49, 0.0],
	["stage platform", "resonatorium", 0.0, -3.08, 0.28],
	["platform side limit", "resonatorium", 4.30, -3.08, 0.0],
	["Skye room floor", "skye", 0.0, 5.3, 0.0],
]

func _initialize() -> void:
	call_deferred("_verify")

func _verify() -> void:
	var preview := (load("res://preview.tscn") as PackedScene).instantiate()
	root.add_child(preview)
	preview.set_process(false)
	var failures := 0
	for test: Array in TestCases:
		preview.open_room(test[1])
		preview.set_pose([test[2], 1.66, test[3], 0.0, 0.0])
		send_forward(true)
		var delta := 0.01
		preview._process(delta)
		send_forward(false)
		var rise: float = (preview.camera.position.y - 1.66) / (delta * 9.0)
		var passed := absf(rise - test[4]) < 0.0001
		failures += int(not passed)
		print("%s %s: sampled rise %.3f m" % ["PASS" if passed else "FAIL", test[0], rise])
	quit(int(failures > 0))

func send_forward(pressed: bool) -> void:
	var event := InputEventKey.new()
	event.keycode = KEY_W
	event.physical_keycode = KEY_W
	event.pressed = pressed
	Input.parse_input_event(event)
	Input.flush_buffered_events()
