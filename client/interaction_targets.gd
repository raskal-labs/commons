extends RefCounted

# Tap-time geometry query; no colliders, gameplay authority or authored scenes are changed.
# Broad-phase local AABBs precede cached triangle tests. Only visible room meshes participate.
var faces: Dictionary = {}

func hit(root: Node3D, origin: Vector3, direction: Vector3, maximum := 3.0) -> Dictionary:
	var nearest := {"distance": maximum}
	for node in root.find_children("*", "GeometryInstance3D", true, false):
		if not node.is_visible_in_tree() or node.get_meta("scouter_outline", false):
			continue
		if node is MeshInstance3D and node.mesh != null:
			_test(node.mesh, node.global_transform, node, origin, direction, nearest)
		elif node is MultiMeshInstance3D and node.multimesh != null and node.multimesh.mesh != null:
			var count: int = node.multimesh.instance_count if node.multimesh.visible_instance_count < 0 else node.multimesh.visible_instance_count
			# Some pinned Garden batches retain CPU placements. Otherwise query engine data;
			# dummy RenderingServer readback cannot verify uploaded instance transforms.
			var placements: Array = node.get_meta("placements", [])
			for index in range(count):
				var placement: Transform3D = placements[index] if index < placements.size() and placements[index] is Transform3D else node.multimesh.get_instance_transform(index)
				_test(node.multimesh.mesh, node.global_transform * placement, node, origin, direction, nearest)
	return nearest

func _test(mesh: Mesh, transform: Transform3D, node: Node3D, origin: Vector3, direction: Vector3, nearest: Dictionary) -> void:
	var inverse := transform.affine_inverse()
	var start := inverse * origin
	var end := inverse * (origin + direction * float(nearest.distance))
	if not mesh.get_aabb().intersects_segment(start, end):
		return
	if not faces.has(mesh):
		faces[mesh] = mesh.get_faces()
	var triangles: PackedVector3Array = faces[mesh]
	for index in range(0, triangles.size(), 3):
		var point: Variant = Geometry3D.ray_intersects_triangle(start, end - start, triangles[index], triangles[index + 1], triangles[index + 2])
		if point != null:
			var world_point: Vector3 = transform * point
			var distance := origin.distance_to(world_point)
			if distance < float(nearest.distance):
				nearest.merge({"distance": distance, "node": node, "point": world_point}, true)
