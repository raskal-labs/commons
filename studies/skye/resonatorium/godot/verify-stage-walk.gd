extends SceneTree

func _initialize() -> void:
	call_deferred("_verify")

func _verify() -> void:
	var preview := (load("res://preview.tscn") as PackedScene).instantiate()
	root.add_child(preview)
	preview.open_room("resonatorium")
	for x in [-3.45, 3.45]:
		assert(preview.clear_point(x, -5.54))
		assert(not preview.clear_point(x, -5.58))
		assert(not preview.clear_point(x, -5.97))
	assert(preview.clear_point(0.0, -4.40))
	assert(not preview.clear_point(0.0, -4.45))
	assert(not preview.clear_point(0.0, -4.78))
	for step in 101:
		assert(preview.clear_point(0.0, lerpf(6.65, -4.38, step / 100.0)))
		assert(preview.clear_point(-1.0, lerpf(-3.85, -5.5, step / 100.0)))
	print("PASS Godot blocks both speakers and the microphone stand; the entrance-to-stage aisle and bypass stay clear.")
	quit()
