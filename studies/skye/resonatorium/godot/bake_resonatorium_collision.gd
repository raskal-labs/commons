extends SceneTree

const RoomBuilder = preload("res://room_builder.gd")
const OutputScene := "res://rooms/resonatorium_collision.tscn"
const ObstacleHeight := 1.35

func _initialize() -> void:
	var rooms: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://rooms.json"))
	var room: Dictionary = rooms.resonatorium
	var body := StaticBody3D.new()
	body.name = "ResonatoriumCollision"
	var floors: Array = room.objects.filter(func(object: Dictionary) -> bool:
		return is_room_floor(object, room.bounds)
	)
	if floors.size() != 1:
		push_error("Expected one floor slab covering the Resonatorium walk bounds.")
		body.free()
		quit(1)
		return
	var floor: Dictionary = floors[0]
	add_box(body, "Floor", RoomBuilder.vector(floor.at), RoomBuilder.vector(floor.size))

	for index in room.walkSurfaces.size():
		var surface: Dictionary = room.walkSurfaces[index]
		add_footprint(body, "RaisedFloor%d" % (index + 1), surface.bounds, 0.0, surface.top)

	for index in room.walls.size():
		var footprint: Array = room.walls[index]
		# Put stage props on their platform and aisle props on the main floor.
		var center := Vector2((footprint[0] + footprint[1]) * 0.5, (footprint[2] + footprint[3]) * 0.5)
		var bottom := 0.0
		for surface: Dictionary in room.walkSurfaces:
			var bounds: Array = surface.bounds
			if center.x >= bounds[0] and center.x <= bounds[1] and center.y >= bounds[2] and center.y <= bounds[3]:
				bottom = maxf(bottom, surface.top)
		add_footprint(body, "Obstacle%d" % (index + 1), footprint, bottom, ObstacleHeight)

	var packed := PackedScene.new()
	var error := packed.pack(body)
	body.free()
	if error == OK:
		error = ResourceSaver.save(packed, OutputScene)
	if error != OK:
		push_error("Resonatorium collision bake failed with error %d." % error)
		quit(1)
		return
	print("Baked ", OutputScene)
	quit()

func is_room_floor(object: Dictionary, bounds: Array) -> bool:
	if object.type != "box" or object.yaw != 0 or object.pitch != 0:
		return false
	var center := RoomBuilder.vector(object.at)
	var half_size := RoomBuilder.vector(object.size) * 0.5
	return is_zero_approx(center.y + half_size.y) and (
		center.x - half_size.x <= bounds[0] and center.x + half_size.x >= bounds[1]
		and center.z - half_size.z <= bounds[2] and center.z + half_size.z >= bounds[3]
	)

func add_footprint(body: StaticBody3D, label: String, bounds: Array, bottom: float, height: float) -> void:
	var center := Vector3((bounds[0] + bounds[1]) * 0.5, bottom + height * 0.5, (bounds[2] + bounds[3]) * 0.5)
	var size := Vector3(bounds[1] - bounds[0], height, bounds[3] - bounds[2])
	add_box(body, label, center, size)

func add_box(body: StaticBody3D, label: String, center: Vector3, size: Vector3) -> void:
	var box := BoxShape3D.new()
	box.size = size
	var shape := CollisionShape3D.new()
	shape.name = label
	shape.shape = box
	shape.position = center
	body.add_child(shape)
	shape.owner = body
