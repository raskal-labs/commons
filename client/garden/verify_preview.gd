extends SceneTree

var failures := 0


func _initialize() -> void:
	call_deferred("_verify_preview")


func _verify_preview() -> void:
	var garden: Node3D = load("res://garden/genesis_garden.tscn").instantiate()
	root.add_child(garden)
	await process_frame

	_check(garden.layout.seats.size() == 4, "all four authored benches load")
	_check(garden.get_node("Stones").find_children("*", "MeshInstance3D", true, false).size() == 124,
		"all 124 authored stones load")
	var batches: Dictionary = garden._read_manifest("instances.json")
	var rendered_batches := garden.find_children("*", "MultiMeshInstance3D", true, false)
	_check(rendered_batches.size() == batches.size(), "all authored instance batches load")
	var rendered_instances := 0
	for node: MultiMeshInstance3D in rendered_batches:
		rendered_instances += node.multimesh.instance_count
	var authored_instances := 0
	for placements: Array in batches.values():
		authored_instances += placements.size()
	_check(rendered_instances == authored_instances and rendered_instances > 0, "instance transforms are populated")
	_check(not garden._can_walk(Vector2.ZERO), "pool centre blocks walking")
	_check(not garden._can_walk(Vector2(0, 19)), "outer upright blocks walking")
	_check(not garden._can_walk(Vector2(90, 0)), "walking respects room bounds")
	_check(garden._can_walk(Vector2(21.5, -4.57)), "east approach is passable")
	var moss_heights: PackedFloat32Array = garden.ground_heights
	_check(moss_heights.size() == 145 * 145 and moss_heights.count(0.0) < moss_heights.size(),
		"moss terrain retains its authored relief")
	garden._show_view("South seat")
	_check(garden.camera.position.is_equal_approx(Vector3(0.18212913, 1.19, 3.47523078)),
		"south seat matches the reference camera")
	garden._start_walking()
	var camera_position: Vector3 = garden.camera.position
	_check(garden._can_walk(Vector2(camera_position.x, camera_position.z)), "leaving a bench finds clear floor")
	if failures == 0:
		print("Genesis Garden preview checks passed (%d instances in %d batches)" %
			[rendered_instances, rendered_batches.size()])
	quit(1 if failures else 0)


func _check(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		push_error(label)
