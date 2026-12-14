extends SceneTree

func _initialize() -> void:
	for id in ["skye", "resonatorium"]:
		var packed := load("res://rooms/%s.tscn" % id) as PackedScene
		assert(packed != null)
		var room := packed.instantiate()
		assert(room.get_node("Geometry").get_child_count() > 100)
		assert(room.has_node("Viewpoints/Entrance"))
		assert(room.get_node("Lighting").get_child_count() > 3)
		room.free()
	print("Both baked standalone room scenes reopened with geometry, lighting and entrance markers.")
	quit()
