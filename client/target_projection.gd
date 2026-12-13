extends Node3D

# Reuses source meshes/transforms; no bounds-shaped substitutes, materials or asset edits.
const LAYER := 1 << 17
const OUTLINE = preload("res://target_outline.gdshader")
var copies: Dictionary = {}
var material := ShaderMaterial.new()

func _init() -> void:
	material.shader = OUTLINE

func clear() -> void:
	for batch in copies.values():
		for copy in batch: copy.queue_free()
	copies.clear()

func show_targets(candidates: Dictionary, visible: Dictionary, enabled: bool) -> void:
	for id in copies.keys():
		if not candidates.has(id):
			for copy in copies[id]: copy.queue_free()
			copies.erase(id)
	for id in candidates:
		var entry: Dictionary = candidates[id]
		if copies.has(id) and copies[id].size() != entry.parts.size():
			for copy in copies[id]: copy.queue_free()
			copies.erase(id)
		if not copies.has(id):
			var batch: Array[MeshInstance3D] = []
			for part in entry.parts:
				var copy := MeshInstance3D.new()
				copy.mesh = part.mesh
				copy.layers = LAYER
				copy.material_override = material
				copy.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				copy.set_meta("scouter_outline", true)
				add_child(copy)
				batch.append(copy)
			copies[id] = batch
		var batch: Array = copies[id]
		for index in range(batch.size()):
			batch[index].mesh = entry.parts[index].mesh
			batch[index].global_transform = entry.parts[index].transform
			batch[index].visible = enabled and visible.get(id, false)
