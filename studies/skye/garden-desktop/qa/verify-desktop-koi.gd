extends SceneTree

const HZ := 120
const DURATION := 48
# Configured centre speed, vertical movement and the two rotations together
# keep every fish vertex below this conservative speed in world space.
const VERTEX_SPEED_LIMIT_M_S := 4.0

func _initialize() -> void:
	call_deferred("_measure")

func _measure() -> void:
	var desktop := (load("res://garden-desktop.tscn") as PackedScene).instantiate()
	root.add_child(desktop)
	var world: Node3D = desktop.garden
	assert(world != null, "Desktop Garden failed to mount")
	var pond := world.get_node("SummerEvening")
	var fixture_inner_radius := INF
	for i in range(1, 7):
		var light := pond.get_node("PondLight" + str(i)) as MeshInstance3D
		var box := light.global_transform * light.get_aabb()
		var x := maxf(0.0, maxf(box.position.x, -box.end.x))
		var z := maxf(0.0, maxf(box.position.z, -box.end.z))
		fixture_inner_radius = minf(fixture_inner_radius, Vector2(x, z).length())

	var fish: Array[Node3D] = []
	var parts: Array[MeshInstance3D] = []
	var geometry: Array[PackedVector3Array] = []
	for i in range(1, 4):
		var koi := pond.get_node("Koi" + str(i)) as Node3D
		fish.append(koi)
		for part: MeshInstance3D in koi.find_children("*", "MeshInstance3D", true, false):
			var unique := {}
			for vertex in part.mesh.get_faces():
				unique[vertex] = true
			parts.append(part)
			geometry.append(PackedVector3Array(unique.keys()))

	var maximum_radius_squared := 0.0
	var lowest_forward_alignment := 1.0
	for tick in range(DURATION * HZ + 1):
		for i in parts.size():
			var transform := parts[i].global_transform
			for vertex in geometry[i]:
				var p := transform * vertex
				maximum_radius_squared = maxf(maximum_radius_squared, p.x * p.x + p.z * p.z)
		var positions: Array[Vector3] = []
		var headings: Array[Vector3] = []
		for koi in fish:
			positions.append(koi.position)
			headings.append(-koi.basis.x.normalized())
		world._advance_fish(1.0 / HZ)
		for i in fish.size():
			var delta := fish[i].position - positions[i]
			delta.y = 0.0
			lowest_forward_alignment = minf(lowest_forward_alignment, headings[i].dot(delta.normalized()))
	var maximum_radius := sqrt(maximum_radius_squared)
	var sampled_gap := fixture_inner_radius - maximum_radius
	var conservative_gap := sampled_gap - VERTEX_SPEED_LIMIT_M_S / (2.0 * HZ)
	print(JSON.stringify({"vertex_radius_m": maximum_radius, "fixture_bound_inner_radius_m": fixture_inner_radius,
		"sampled_radial_gap_m": sampled_gap, "gap_after_sample_margin_m": conservative_gap,
		"lowest_forward_alignment": lowest_forward_alignment, "geometry_parts": parts.size(), "sample_hz": HZ, "duration_s": DURATION}))
	quit(0 if conservative_gap > 0.0 and lowest_forward_alignment > 0.995 else 1)
