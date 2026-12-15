extends SceneTree

const OutputScene := "res://rooms/resonatorium_seats.tscn"

func _initialize() -> void:
	var rooms: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://rooms.json"))
	var room: Dictionary = rooms.resonatorium
	var cushions: Array = room.objects.filter(is_seat_cushion)
	cushions.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return a.at[2] < b.at[2] if a.at[2] != b.at[2] else a.at[0] < b.at[0]
	)
	if cushions.size() != 12:
		push_error("Expected twelve Resonatorium seat cushions. Review the seat IDs after a layout change.")
		quit(1)
		return
	var seats := Node3D.new()
	seats.name = "ResonatoriumSeats"
	var eye_level := float(room.spots["Listening seats"][1])
	for index in cushions.size():
		var cushion: Dictionary = cushions[index]
		var surface := float(cushion.at[1]) + float(cushion.size[1]) * 0.5
		var seat := Marker3D.new()
		@warning_ignore("integer_division")
		seat.name = "SeatR%dC%d" % [index / 4 + 1, index % 4 + 1]
		seat.position = Vector3(cushion.at[0], surface, cushion.at[2])
		seat.rotation.y = cushion.yaw
		seats.add_child(seat)
		seat.owner = seats
		var eye := Marker3D.new()
		eye.name = "Eye"
		eye.position.y = eye_level - surface
		seat.add_child(eye)
		eye.owner = seats
	var scene := PackedScene.new()
	var result := scene.pack(seats)
	seats.free()
	if result == OK:
		result = ResourceSaver.save(scene, OutputScene)
	if result != OK:
		push_error("Could not save Resonatorium seat anchors: %s" % error_string(result))
		quit(1)
		return
	print("Baked 12 seat anchors into ", OutputScene)
	quit()

func is_seat_cushion(object: Dictionary) -> bool:
	return object.type == "box" and object.at[1] == 0.48 and object.size == [0.83, 0.19, 0.75]
