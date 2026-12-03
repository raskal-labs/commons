extends SceneTree

const TOLERANCE := .0002
var failures: Array[String] = []


func _initialize() -> void:
	call_deferred("run")


func run() -> void:
	var scene := load("res://inspection.tscn") as PackedScene
	if scene == null:
		printerr("Inspection scene failed to load")
		quit(1)
		return
	var inspection := scene.instantiate()
	root.add_child(inspection)
	var manifest: Dictionary = inspection.manifest
	check(manifest.roomId == "genesis" and manifest.north == "-Z", "Room coordinates")
	check(manifest.hengeLayout.ringRadius == 19 and manifest.hengeLayout.gates.size() == 3,
		"Current ring and gates")

	var stones: Dictionary = inspect_model(inspection, "stonehenge.glb", 124, 0, 0)
	var plan: Dictionary = {}
	for stone: Dictionary in manifest.hengeLayout.stones:
		plan[stone.id] = stone
	check(stones.size() == 124 and plan.size() == 124, "Unique monument identifiers")
	for id: String in stones:
		var part: MeshInstance3D = stones[id]
		check(plan.has(id), "Missing stone plan entry " + id)
		if plan.has(id):
			var placement: Dictionary = plan[id]
			check(close(part.global_position, Vector3(placement.x, placement.y, placement.z)),
				"Monument plan placement " + id)
	check(not stones.has("80"), "Pool replaces Altar Stone 80")
	check(close(stones["96"].global_position, Vector3(63.899, 0, -51.7097)), "Heel Stone")
	inspect_model(inspection, "moss-ground.glb", 1, 0, 0)
	var moss := inspection.models["moss-ground.glb"].find_child("Moss cushions") as MeshInstance3D
	var grid: Dictionary = moss.get_meta("extras")
	check(grid.step == .5 and grid.extent == 36 and absf(grid.floor + .012) < TOLERANCE,
		"Moss grid metadata")
	var lintel: MeshInstance3D = stones["trilithon-lintel-55"]
	check(close(lintel.global_position, Vector3(-.6960682, 6.5, -13.281773))
		and absf((lintel.global_transform * lintel.mesh.get_aabb()).end.y - 7) < TOLERANCE,
		"Tallest trilithon lintel")

	for tier in 2:
		inspection.install_detail(tier)
		var names: PackedStringArray = inspection.detail_names(tier)
		inspect_model(inspection, names[0], 39, 20, 644)
		inspect_model(inspection, names[1], 6, 6, 18)
		var base: Node3D = inspection.models[names[0]]
		for index in 4:
			var seat: Dictionary = manifest.seats[index]
			var center: Vector3 = inspection.vector(seat.center)
			check(close(inspection.instance_pose(manifest.models[names[0]].meshes[11].instances[index]).origin,
				Vector3(center.x, 0, center.z)), "Bench geometry " + seat.id)
			var left: Vector3 = inspection.vector(seat.places.left)
			var right: Vector3 = inspection.vector(seat.places.right)
			check(close((left + right) / 2, center) and absf(left.distance_to(right) - .68) < TOLERANCE,
				"Paired bench coordinates " + seat.id)
		for index in 9:
			var bay: Dictionary = manifest.hengeLayout.gardenFit.arcades[index]
			check(close(inspection.instance_pose(manifest.models[names[0]].meshes[19].instances[index]).origin,
				Vector3(bay.x, 0, bay.z)), "Arcade placement %s" % index)
		for index in range(7, 11):
			var cutting := base.find_child("SourceMesh%s" % index, true, false) as MeshInstance3D
			check(cutting.get_meta("extras").objectId == "genesis.cutting"
				and close(cutting.global_position, Vector3(0, .326, 0)), "Cutting source ID and offset")
		var spring := base.find_child("SourceMesh15", true, false) as MeshInstance3D
		check(close(spring.global_position, Vector3(0, 0, -2.69)), "Spring placement")

	var water := inspection.get_node("FlatWater") as MeshInstance3D
	check(close(water.global_position, Vector3(0, .181, 0)), "Water at pool datum")
	check(close(water.mesh.get_aabb().size, Vector3(4.51, 0, 4.51)), "Water diameter")
	check(water.mesh.surface_get_array_len(0) == 240, "Water tessellation")
	check(inspection.views.size() == 13, "Source camera and paired seat views")
	for index in inspection.views.size():
		inspection.select_view(index)
		check(inspection.camera.global_position.is_finite(), "Finite camera pose")
	inspection.free()
	for failure in failures:
		printerr(failure)
	if failures.is_empty():
		print("C006-B1 passed: 124 source stones, both base and ivy tiers, moss, water, gates and eight seat places.")
	quit(0 if failures.is_empty() else 1)


func inspect_model(inspection: Node3D, key: String, count: int, batches: int, instances: int) -> Dictionary:
	var model: Node3D = inspection.models[key]
	var parts := model.find_children("*", "GeometryInstance3D", true, false)
	var ids := {}
	var actual_instances := 0
	var actual_batches := 0
	check(parts.size() == count, key + " mesh count")
	for entry: Dictionary in inspection.manifest.models[key].meshes:
		var part := model.find_child(entry.importName, true, false) as GeometryInstance3D
		check(part != null, key + " missing node " + str(entry.importName))
		if part == null:
			continue
		var label := key + " " + str(entry.sourceName)
		var mesh: Mesh
		if part is MultiMeshInstance3D:
			var batch: MultiMesh = part.multimesh
			actual_batches += 1
			actual_instances += batch.instance_count
			mesh = batch.mesh
			check(batch.instance_count == entry.instances.size(), label + " instance count")
			var bounds: AABB
			for index in mini(batch.instance_count, entry.instances.size()):
				var authored: Array = entry.instances[index]
				var q: Array = authored[1]
				var rotation := Quaternion(q[0], q[1], q[2], q[3]).normalized()
				var scale: Array = authored[2]
				var expected := Transform3D(rotation * Vector3.RIGHT * scale[0],
					rotation * Vector3.UP * scale[1], rotation * Vector3.BACK * scale[2],
					inspection.vector(authored[0]))
				var submitted: Transform3D = inspection.instance_pose(authored)
				check(same_transform(submitted, expected), label + " submitted transform %s" % index)
				# The headless dummy renderer does not retain instance data for readback.
				if DisplayServer.get_name() != "headless":
					check(same_transform(batch.get_instance_transform(index), expected),
						label + " rendered transform %s" % index)
				var placed := expected * mesh.get_aabb()
				bounds = placed if index == 0 else bounds.merge(placed)
			check(close(batch.custom_aabb.position, bounds.position)
				and close(batch.custom_aabb.end, bounds.end), label + " batch bounds")
		else:
			mesh = (part as MeshInstance3D).mesh
			check(not entry.has("instances"), label + " MultiMesh missing")
		var local := mesh.get_aabb()
		check(close(local.position, inspection.vector(entry.bounds.min))
			and close(local.end, inspection.vector(entry.bounds.max)), label + " authored mesh bounds")
		var matrix: Array = entry.transform.get("matrix", [])
		var expected := Transform3D.IDENTITY
		if not matrix.is_empty():
			expected = Transform3D(Vector3(matrix[0], matrix[1], matrix[2]),
				Vector3(matrix[4], matrix[5], matrix[6]), Vector3(matrix[8], matrix[9], matrix[10]),
				Vector3(matrix[12], matrix[13], matrix[14]))
		check(same_transform(part.global_transform, expected), label + " authored node transform")
		if entry.extras.has("stoneId"):
			var id: String = part.get_meta("extras").stoneId
			check(id == entry.extras.stoneId and not ids.has(id), label + " preserved stone ID")
			ids[id] = part
	check(actual_batches == batches and actual_instances == instances, key + " batch totals")
	return ids


func close(a: Vector3, b: Vector3) -> bool:
	return a.distance_to(b) < TOLERANCE


func same_transform(a: Transform3D, b: Transform3D) -> bool:
	return close(a.origin, b.origin) and close(a.basis.x, b.basis.x) \
		and close(a.basis.y, b.basis.y) and close(a.basis.z, b.basis.z)


func check(condition: bool, label: String) -> void:
	if not condition:
		failures.append(label)
