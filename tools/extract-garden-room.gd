extends SceneTree

# Extract from the pinned project after editor import. Outputs are disposable.
func _initialize() -> void:
	call_deferred("_extract")


func _extract() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 1 or not DirAccess.dir_exists_absolute(args[0]):
		push_error("Pass an existing disposable output directory.")
		quit(2)
		return
	var authored: Node3D = load("res://garden/genesis_garden.tscn").instantiate()
	var view: Camera3D = authored.get_node("Camera")
	authored.remove_child(view)
	view.free()
	authored.set_script(null)
	var scene := PackedScene.new()
	var packed := scene.pack(authored)
	authored.free()
	if packed != OK or ResourceSaver.save(scene, args[0].path_join("garden-room.tscn")) != OK:
		quit(1)
		return
	var sampler: Node3D = load("res://garden/genesis_garden.tscn").instantiate()
	root.add_child(sampler)
	var heights := []
	for row in range(-14, 15):
		for col in range(-14, 15):
			heights.append(snappedf(sampler._ground_at(Vector2(col, row) * .5), .00001))
	var grid := FileAccess.open(args[0].path_join("garden-ground.json"), FileAccess.WRITE)
	if grid == null:
		quit(1)
		return
	grid.store_string(JSON.stringify(heights) + "\n")
	quit()
