extends Node3D
## Owns only duplicate presentation geometry; never modifies host materials/meshes.
const API = preload("api.gd")
const Profile = preload("optical_profile.gd")
const CONTOUR = preload("shaders/contour.gdshader")
const SWEEP = preload("shaders/sweep.gdshader")
var batches: Dictionary = {}
var config: API.Config

func clear() -> void:
	for child in get_children():
		remove_child(child)
		child.queue_free()
	batches.clear()

func update_targets(targets: Array[API.Target], camera: Camera3D, locked: StringName, scanning: bool, progress: float) -> void:
	var ids: Array[StringName] = []
	for target in targets:
		ids.append(target.id)
		# Rebuild on mesh/part identity changes, including same-count replacement.
		var signature: Array = []
		for part in target.parts:
			if is_instance_valid(part): signature.append([part.get_instance_id(), part.mesh])
		if batches.has(target.id) and batches[target.id].signature != signature:
			_remove(target.id)
		if not batches.has(target.id):
			var group := Node3D.new()
			add_child(group)
			var contour := ShaderMaterial.new()
			contour.shader = CONTOUR
			var sweep := ShaderMaterial.new()
			sweep.shader = SWEEP
			for part in target.parts:
				if not is_instance_valid(part) or part.mesh == null: continue
				for material in [contour, sweep]:
					var copy := MeshInstance3D.new()
					copy.mesh = part.mesh
					copy.layers = config.outline_layer
					copy.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
					copy.material_override = material
					group.add_child(copy)
			batches[target.id] = {"node": group, "contour": contour, "sweep": sweep, "signature": signature}
		var batch: Dictionary = batches[target.id]
		var low := INF
		var high := -INF
		var index := 0
		for part in target.parts:
			if not is_instance_valid(part) or part.mesh == null: continue
			var bounds: AABB = part.global_transform * part.get_aabb()
			low = minf(low, bounds.position.y)
			high = maxf(high, bounds.end.y)
			for offset in range(2):
				var copy: MeshInstance3D = batch.node.get_child(index + offset)
				copy.global_transform = part.global_transform
				copy.visible = offset == 0 or (scanning and locked == target.id)
			index += 2
		batch.node.visible = target.visible and target.eligible
		var pixel := camera.unproject_position(target.point)
		var lens := Profile.uniform_rect(camera.get_viewport().get_visible_rect().size)
		batch.contour.set_shader_parameter("lens_rect",lens)
		batch.sweep.set_shader_parameter("lens_rect",lens)
		batch.contour.set_shader_parameter("screen_center", Vector2(pixel.x, camera.get_viewport().get_visible_rect().size.y - pixel.y))
		batch.contour.set_shader_parameter("width", 0.018 if locked == target.id else 0.008)
		batch.contour.set_shader_parameter("reduced_motion", config.reduced_motion or locked != target.id)
		batch.contour.set_shader_parameter("effects_enabled", config.effects)
		batch.contour.set_shader_parameter("ink", config.theme_ink)
		batch.sweep.set_shader_parameter("progress", progress)
		batch.sweep.set_shader_parameter("low", low)
		batch.sweep.set_shader_parameter("high", high)
		batch.sweep.set_shader_parameter("reduced_motion", config.reduced_motion)
		batch.sweep.set_shader_parameter("ink", config.theme_ink)
	for id in batches.keys():
		if id not in ids: _remove(id)

func _remove(id: StringName) -> void:
	var node: Node3D = batches[id].node
	remove_child(node)
	node.queue_free()
	batches.erase(id)
