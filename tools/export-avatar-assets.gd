extends SceneTree

func _initialize() -> void:
	call_deferred("_export")

func _export() -> void:
	var catalog: JSON = load("res://assets/avatars/catalog.json")
	var repository := ProjectSettings.globalize_path("res://").path_join("..").simplify_path()
	for entry in catalog.data.models.values():
		if not entry.has("portableBody"):
			continue
		for kind in ["body", "hands"]:
			var source: PackedScene = load("res://assets/avatars/" + str(entry[kind]))
			var model := source.instantiate() as Node3D
			if kind == "body":
				model.scale *= float(entry.scale)
			root.add_child(model)
			var path := repository.path_join(entry.portableBody if kind == "body" else entry.portableHands)
			var document := GLTFDocument.new()
			var state := GLTFState.new()
			var result := document.append_from_scene(model, state)
			if result == OK:
				result = document.write_to_filesystem(state, path)
			model.free()
			if result != OK:
				push_error("Could not export " + path)
				quit(1)
				return
	quit()
