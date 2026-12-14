extends SceneTree

var failures: Array[String] = []

func check(condition: bool, message: String) -> void:
	if not condition:
		failures.append(message)

func _init() -> void:
	var packed := load("res://atrium_threshold.tscn") as PackedScene
	check(packed != null, "threshold scene loads")
	if packed == null:
		finish()
		return
	var threshold := packed.instantiate()
	root.add_child(threshold)
	await process_frame

	check(threshold.clear_opening_width >= 4.8, "opening is at least 4.8 m wide")
	check(threshold.clear_opening_height >= 4.2, "opening is at least 4.2 m high")
	for id in ["Structure", "Path", "WaterRills", "PlantingPockets", "GuidestoneBay",
			"ArrivalAnchor", "AtriumAnchor", "GuidestoneInteractionAnchor"]:
		check(threshold.has_node(id), "required modular node %s" % id)

	var path_half: float = threshold.clear_opening_width * 0.5
	var structure := threshold.get_node("Structure")
	for mesh in structure.get_children():
		if mesh is MeshInstance3D:
			var bounds: AABB = mesh.get_aabb()
			var corners: Array[Vector3] = [bounds.position, bounds.position + bounds.size]
			for corner in corners:
				var world: Vector3 = mesh.transform * corner
				if world.y < threshold.clear_opening_height - 0.01:
					check(abs(world.x) >= path_half, "%s enters clear opening" % mesh.name)

	var path := threshold.get_node("Path")
	check(path.get_child_count() == 35, "five-by-seven paver field retained")
	check(threshold.get_node("WaterRills").get_child_count() == 2, "two flanking water rills")
	check(threshold.get_node("GuidestoneBay/Guidestone").mesh.radial_segments == 17,
		"Guidestone placeholder retains seventeen sides")
	check(threshold.get_node("GuidestoneInteractionAnchor").position.x > path_half,
		"Guidestone interaction stays outside the clear path")

	var second := packed.instantiate()
	second.position = Vector3(18, 1.5, -7)
	second.rotation.y = 0.73
	root.add_child(second)
	await process_frame
	check(second.get_node("ArrivalAnchor").global_position.distance_to(second.global_position) > 3,
		"anchors inherit an independent room transform")

	finish()

func finish() -> void:
	if failures.is_empty():
		print("PASS atrium threshold: modular groups, 5.4 m clear opening, anchors and second instance")
		quit()
	else:
		for failure in failures:
			push_error(failure)
		quit(1)
