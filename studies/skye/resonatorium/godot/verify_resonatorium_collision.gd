extends SceneTree

const BaseScene := preload("res://rooms/resonatorium.tscn")
const CollisionScene := preload("res://rooms/resonatorium_collision.tscn")
const RoomOffset := Vector3(21.0, 4.0, -17.0)

var failures := 0

func _initialize() -> void:
	call_deferred("_verify")

func _verify() -> void:
	var room := BaseScene.instantiate() as Node3D
	var collision := CollisionScene.instantiate() as StaticBody3D
	room.position = RoomOffset
	room.add_child(collision)
	root.add_child(room)
	await physics_frame
	await physics_frame

	var space := root.world_3d.direct_space_state
	check(collision.get_child_count() == 19, "19 editable collision shapes load")
	check_floor(space, Vector2(0, 6.65), 0.0, "entrance floor")
	check_floor(space, Vector2(0, -2.5), 0.076, "step")
	check_floor(space, Vector2(0, -3.25), 0.28, "platform")
	check_floor(space, Vector2(2, -2.5), 0.0, "beside step")
	check_floor(space, Vector2(4.3, -3.25), 0.0, "beside platform")
	check(cast(space, Vector2(0, 6.65), Vector2(0, -4.35)) > 0.99, "center aisle reaches the stage")
	check(cast(space, Vector2(-1, -3.85), Vector2(-1, -5.5)) > 0.99, "side bypass remains open")

	var centers: Array[Vector2] = []
	for z: float in [-1.1, 1.0, 3.1]:
		for x: float in [-3.05, -1.85, 1.85, 3.05]:
			centers.append(Vector2(x, z))
	centers.append_array([Vector2(5.52, 4.60), Vector2(-3.45, -5.97), Vector2(3.45, -5.97), Vector2(0, -4.78)])
	for index in centers.size():
		var point := centers[index]
		var fraction := cast(space, point + Vector2(0, 0.8), point)
		check(fraction > 0.05 and fraction < 0.99, "obstacle %d stops a moving probe (%.3f)" % [index + 1, fraction])
	quit(int(failures > 0))

func check_floor(space: PhysicsDirectSpaceState3D, point: Vector2, expected: float, label: String) -> void:
	var base := RoomOffset + Vector3(point.x, 0, point.y)
	var hit := space.intersect_ray(PhysicsRayQueryParameters3D.create(base + Vector3.UP * 2.0, base - Vector3.UP))
	check(not hit.is_empty() and absf(hit.position.y - RoomOffset.y - expected) < 0.001, "%s at %.3f m" % [label, expected])

func cast(space: PhysicsDirectSpaceState3D, start: Vector2, end: Vector2) -> float:
	var shape := SphereShape3D.new()
	shape.radius = 0.14
	var probe := PhysicsShapeQueryParameters3D.new()
	probe.shape = shape
	probe.transform.origin = RoomOffset + Vector3(start.x, 0.8, start.y)
	probe.motion = Vector3(end.x - start.x, 0, end.y - start.y)
	return space.cast_motion(probe)[0]

func check(passed: bool, label: String) -> void:
	failures += int(not passed)
	print("%s %s" % ["PASS" if passed else "FAIL", label])
