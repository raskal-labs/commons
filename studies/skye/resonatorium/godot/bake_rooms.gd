extends SceneTree

const Builder = preload("res://room_builder.gd")
const SceneFolder = "res://rooms"

func _initialize() -> void:
	var rooms: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://rooms.json"))
	var result := DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(SceneFolder))
	if result != OK:
		push_error("Could not create the room scene folder.")
		quit(1)
		return
	for id: String in rooms:
		var room: Dictionary = rooms[id]
		var scene_root := Builder.build(id, room)
		var viewpoints := Node3D.new()
		viewpoints.name = "Viewpoints"
		scene_root.add_child(viewpoints)
		var poses: Dictionary = room.spots.duplicate()
		poses["Entrance"] = room.spawn
		for label: String in poses:
			var marker := Marker3D.new()
			var pose: Array = poses[label]
			marker.name = label.replace(" ", "")
			marker.position = Builder.vector(pose)
			marker.rotation = Vector3(pose[4], -pose[3], 0)
			viewpoints.add_child(marker)
		set_owners(scene_root, scene_root)
		var scene := PackedScene.new()
		result = scene.pack(scene_root)
		if result == OK:
			result = ResourceSaver.save(scene, "%s/%s.tscn" % [SceneFolder, id])
		scene_root.free()
		if result != OK:
			push_error("Could not bake room: " + id)
			quit(1)
			return
		print("Baked ", id)
	quit()

func set_owners(node: Node, scene_root: Node) -> void:
	for child in node.get_children():
		child.owner = scene_root
		set_owners(child, scene_root)
