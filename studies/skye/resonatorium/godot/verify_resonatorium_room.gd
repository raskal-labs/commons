extends SceneTree

const DefaultRoomPath := "res://rooms/resonatorium_room.tscn"

var failures := 0
var room_scene: PackedScene

func _initialize() -> void:
	call_deferred("_verify")

func _verify() -> void:
	var args := OS.get_cmdline_user_args()
	var scene_path := DefaultRoomPath if args.is_empty() else args[0]
	room_scene = load(scene_path) as PackedScene
	if room_scene == null:
		push_error("Could not load Resonatorium room: " + scene_path)
		quit(1)
		return
	var first := place_room(Vector3(-14.0, 2.0, 9.0), 0.52)
	var second := place_room(Vector3(19.0, -1.0, -12.0), -1.18)
	await physics_frame
	await physics_frame
	verify_room(first)
	verify_room(second)
	var seat_path := NodePath("Seats/SeatR2C3")
	check(first.get_node(seat_path) != second.get_node(seat_path), "instances have independent seat nodes")
	check(first.get_node("Collision").get_rid() != second.get_node("Collision").get_rid(), "instances have independent physics bodies")
	quit(int(failures > 0))

func place_room(position: Vector3, heading: float) -> Node3D:
	var room := room_scene.instantiate() as Node3D
	room.position = position
	room.rotation.y = heading
	root.add_child(room, true)
	return room

func verify_room(room: Node3D) -> void:
	var visual := room.get_node("Visual") as Node3D
	var collision := room.get_node("Collision") as StaticBody3D
	var seats := room.get_node("Seats") as Node3D
	print("Room at ", room.position, " heading ", room.rotation.y)
	check(visual.has_node("Geometry") and visual.has_node("Lighting"), "visual geometry and lighting load")
	check(collision.get_child_count() == 19 and seats.get_child_count() == 12, "collision and anchors load")
	var entrance := visual.get_node("Viewpoints/Entrance") as Marker3D
	check(entrance.global_position.is_equal_approx(room.to_global(Vector3(0, 1.66, 6.65))), "entrance inherits host placement")
	var seat := seats.get_node("SeatR2C3") as Marker3D
	var eye := seat.get_node("Eye") as Marker3D
	check(eye.global_position.is_equal_approx(room.to_global(Vector3(1.85, 1.14, 1.0))), "listening position inherits host placement")
	check(seat.global_basis.z.is_equal_approx(room.global_basis.z), "seat rotates with the host room")
	verify_floor(room, collision, Vector3(0, 0, 6.65))
	verify_floor(room, collision, Vector3(0, 0.076, -2.5))
	verify_floor(room, collision, Vector3(0, 0.28, -3.25))

func verify_floor(room: Node3D, collision: StaticBody3D, local_point: Vector3) -> void:
	var point := room.to_global(local_point)
	var ray := PhysicsRayQueryParameters3D.create(point + Vector3.UP, point - Vector3.UP)
	var hit := root.world_3d.direct_space_state.intersect_ray(ray)
	check(not hit.is_empty() and hit.collider == collision and point.distance_to(hit.position) < 0.001,
		"floor at %.3f m belongs to this room’s physics body" % local_point.y)

func check(passed: bool, message: String) -> void:
	failures += int(not passed)
	print("%s %s" % ["PASS" if passed else "FAIL", message])
