extends SceneTree
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	for id in ["flight-pilot", "bridge-officer", "flight-pilot-arms", "scouter"]:
		var model: Node3D = load("res://export/%s.glb" % id).instantiate()
		root.add_child(model)
		print("MODEL ", id)
		model.print_tree_pretty()
		for node in model.find_children("*", "AnimationPlayer", true, false):
			print("ANIMATIONS ", node.get_animation_list())
		for node in model.find_children("*", "Skeleton3D", true, false):
			print("HEAD REST ", node.get_bone_global_rest(node.find_bone("head")))
		model.free()
	quit()
