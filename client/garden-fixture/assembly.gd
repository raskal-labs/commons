extends Node3D

# Adapted from Stephen's pinned Genesis Garden preview (e971176).
# Assemble authored lighting and instanced meshes without a preview controller.
func _ready() -> void:
	var stone_plan := _read_manifest("henge-layout.json")
	for lantern: Dictionary in stone_plan.gardenFit.lanterns:
		var light := OmniLight3D.new()
		light.light_color = Color(1.0, 0.7, 0.4)
		light.light_energy = 2.0
		light.omni_range = 4.8
		light.position = Vector3(lantern.x, 0.76, lantern.z)
		add_child(light)
	_restore_instances()


func _read_manifest(file_name: String) -> Dictionary:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://garden/assets/" + file_name))
	return data if data is Dictionary else {}


func _restore_instances() -> void:
	var batches := _read_manifest("instances.json")
	for template: MeshInstance3D in find_children("GardenBatch_*", "MeshInstance3D", true, false):
		var transforms: Array = batches.get(template.name, [])
		if transforms.is_empty():
			push_error("Missing garden batch transforms for " + template.name)
			continue
		var batch := MultiMesh.new()
		batch.transform_format = MultiMesh.TRANSFORM_3D
		batch.mesh = template.mesh
		batch.instance_count = transforms.size()
		for index in transforms.size():
			var m: Array = transforms[index]
			var basis := Basis(Vector3(m[0], m[1], m[2]), Vector3(m[4], m[5], m[6]), Vector3(m[8], m[9], m[10]))
			batch.set_instance_transform(index, Transform3D(basis, Vector3(m[12], m[13], m[14])))
		var foliage := MultiMeshInstance3D.new()
		foliage.multimesh = batch
		foliage.transform = template.transform
		foliage.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		template.add_sibling(foliage)
		template.queue_free()
