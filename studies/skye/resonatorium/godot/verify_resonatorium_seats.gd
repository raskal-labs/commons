extends SceneTree

const RoomScene := preload("res://rooms/resonatorium.tscn")
const SeatScene := preload("res://rooms/resonatorium_seats.tscn")

func _initialize() -> void:
	call_deferred("_verify")

func _verify() -> void:
	var room := RoomScene.instantiate() as Node3D
	room.position = Vector3(12.0, 2.1, -8.4)
	room.rotation.y = 0.71
	var seats := SeatScene.instantiate() as Node3D
	room.add_child(seats)
	root.add_child(room)
	var geometry := room.get_node("Geometry")
	var cushions := geometry.get_children().filter(func(node: MeshInstance3D) -> bool:
		return node.mesh is BoxMesh and node.mesh.size.is_equal_approx(Vector3(0.83, 0.19, 0.75))
	)
	cushions.sort_custom(func(a: MeshInstance3D, b: MeshInstance3D) -> bool:
		return a.position.z < b.position.z if a.position.z != b.position.z else a.position.x < b.position.x
	)
	if seats.get_child_count() != 12 or cushions.size() != 12:
		printerr("Expected 12 seat anchors and 12 visual cushions.")
		quit(1)
		return
	var failures := 0
	for index in cushions.size():
		@warning_ignore("integer_division")
		var id := "SeatR%dC%d" % [index / 4 + 1, index % 4 + 1]
		var cushion: MeshInstance3D = cushions[index]
		var seat := seats.get_node_or_null(id) as Marker3D
		var eye := seat.get_node_or_null("Eye") as Marker3D if seat else null
		var expected_contact := cushion.to_global(Vector3.UP * cushion.mesh.size.y * 0.5)
		var expected_eye := cushion.to_global(Vector3.UP * (1.14 - cushion.position.y))
		var passed := seat != null and eye != null and (
			seat.global_position.is_equal_approx(expected_contact)
			and eye.global_position.is_equal_approx(expected_eye)
			and seat.global_basis.z.is_equal_approx(cushion.global_basis.z)
		)
		failures += int(not passed)
		print("%s %s: contact, eye point and facing match the transformed room" % ["PASS" if passed else "FAIL", id])
	quit(int(failures > 0))
