extends SceneTree

func _initialize() -> void:
	run.call_deferred()

func run() -> void:
	root.size = Vector2i(393, 852)
	root.content_scale_size = root.size
	var world = load("res://hall.tscn").instantiate()
	root.add_child(world)
	world.set_process(false)
	for frame in range(3): await process_frame
	world.visitor_id = "synthetic-garden-touch"
	world.test_room = world.GENESIS_PRESENTATION.instantiate()
	if world.test_room == null:
		push_error("Exact Garden could not instantiate")
		quit(1)
		return
	world.add_child(world.test_room)
	world.hall.hide()
	for frame in range(3): await process_frame
	world.GENESIS_PRESENTATION.attach(world.test_room, world.camera)
	# Dummy RenderingServer returns identity for uploaded MultiMesh transforms. Supply the
	# exact existing PR2 bench matrices to the query's CPU metadata seam for this fixture.
	# This does not validate GPU readback or rendering and does not change instance data.
	var batches: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://garden/assets/instances.json"))
	for node in world.test_room.find_children("*", "MultiMeshInstance3D", true, false):
		if node.multimesh.mesh.resource_name in ["court_mesh20", "court_mesh21", "court_mesh22", "court_mesh23"]:
			var placements: Array[Transform3D] = []
			var batch_index := int(node.multimesh.mesh.resource_name.trim_prefix("court_mesh")) - 20
			for m in batches["GardenBatch_court_" + str(batch_index)]:
				placements.append(Transform3D(Basis(Vector3(m[0], m[1], m[2]), Vector3(m[4], m[5], m[6]), Vector3(m[8], m[9], m[10])), Vector3(m[12], m[13], m[14])))
			node.set_meta("placements", placements)
	world.room = {"scene": world.GENESIS_ROOM}
	world.ui.lobby.hide()
	world.ui.close_review_panel()
	world.ui.close_chat()
	var failures := 0
	var measurements: Array = []
	for seat in world.garden_tap_seats:
		var center := Vector3(float(seat.center[0]), float(seat.center[1]), float(seat.center[2]))
		var outward := Vector3(center.x, 0, center.z).normalized()
		world.camera.position = center + outward * 1.1 + Vector3.UP * 1.1
		world.camera.look_at(center)
		var screen: Vector2 = world.camera.unproject_position(center)
		var started := Time.get_ticks_usec()
		var target: String = world._touch_target(screen)
		var elapsed := (Time.get_ticks_usec() - started) / 1000.0
		var floor_point := center + Vector3(.8, -center.y + .01, .4).rotated(Vector3.UP, float(seat.yaw))
		var floor_target: String = world._touch_target(world.camera.unproject_position(floor_point))
		if not floor_target.is_empty():
			failures += 1
			push_error("Floor beside a bench must remain inert: " + str(seat.id))
		measurements.append({"bench": seat.id, "target": target, "query_msec": elapsed, "floor_target": floor_target})
		if target != "bench:" + str(seat.id):
			failures += 1
			push_error("Exact Garden bench target failed: %s / %s" % [seat.id, target])
	print("CPU-authored Garden touch queries: ", JSON.stringify(measurements), "; failures: ", failures)
	var out := FileAccess.open(OS.get_environment("COMMONS_TOUCH_GARDEN_EVIDENCE"), FileAccess.WRITE)
	if out: out.store_string(JSON.stringify(measurements, "  "))
	world.queue_free()
	await process_frame
	quit(1 if failures else 0)
