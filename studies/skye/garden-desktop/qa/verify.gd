extends SceneTree

var failures: PackedStringArray = []


func _initialize() -> void:
	call_deferred("_verify")


func _verify() -> void:
	var desktop := (load("res://garden-desktop.tscn") as PackedScene).instantiate()
	root.add_child(desktop)
	var garden: Node3D = desktop.garden
	if garden == null:
		quit(1)
		return
	var profile: Environment = desktop.lighting.environment
	_check(ProjectSettings.get_setting("rendering/renderer/rendering_method") == "forward_plus", "Forward+ project")
	_check(profile.tonemap_mode == Environment.TONE_MAPPER_AGX, "AgX tone mapping")
	_check(profile.sky.sky_material is PanoramaSkyMaterial, "HDR panorama sky")
	_check(profile.sky.sky_material.panorama.get_image().detect_alpha() == Image.ALPHA_NONE, "Panorama imports as an opaque texture")
	_check(profile.sdfgi_enabled and profile.ssao_enabled and profile.ssil_enabled and profile.ssr_enabled, "SDFGI and screen-space passes")
	_check(profile.volumetric_fog_enabled and is_equal_approx(profile.volumetric_fog_density, 0.0065), "Light volumetric fog")
	_check(profile.glow_enabled and profile.adjustment_enabled, "Glow and grade")
	for group in ["Court", "Stones"]:
		for piece: GeometryInstance3D in garden.get_node(group).find_children("*", "GeometryInstance3D", true, false):
			if not piece.name.ends_with("Rill_water"):
				_check(piece.gi_mode == GeometryInstance3D.GI_MODE_STATIC, "Static masonry or terrain: " + str(piece.name))
	var evening := garden.get_node("SummerEvening")
	var koi: Node3D = evening.get_node("Koi1")
	var initial_position := koi.position
	garden._advance_fish(3.0)
	_check(initial_position.distance_to(koi.position) > 0.1, "Koi still swim by elapsed time")
	_check(evening.has_node("Koi2") and evening.has_node("Koi3"), "All three koi loaded")
	_check(garden.has_node("DeepForest") and garden.get_node("DeepForest").get_child_count() == 24, "Deep Forest batches")
	var water := garden.get_node("Water") as MeshInstance3D
	_check(water.material_override.get_shader_parameter("pool_reflection") is ViewportTexture, "Planar pool reflection")
	_check(garden.find_child("GardenViewpoints", true, false).item_count == 16, "Existing viewpoints")
	for decor in ["PaperLanterns", "StringLights", "FairyLights"]:
		_check(evening.has_node(decor), decor)
	for i in range(1, 7):
		var label := "PondLight%d" % i
		_check(evening.has_node(label), label)
	var units := {"MossRock": 0, "Sedge": 0}
	for batch: MultiMeshInstance3D in desktop.forest_floor.get_children():
		var moss_rock := batch.name.begins_with("MossRock")
		units["MossRock" if moss_rock else "Sedge"] += batch.multimesh.instance_count
		if moss_rock:
			var material := batch.multimesh.mesh.surface_get_material(0) as StandardMaterial3D
			_check(material.albedo_texture != null and material.normal_texture != null and material.roughness_texture != null and material.ao_texture != null, "Scan albedo, normal, roughness and AO")
			_check(not material.emission_enabled and material.emission_texture == null, "Scan material does not emit")
	_check(units.MossRock > 20 and units.Sedge > 1000, "Rock and grass instance counts")
	_check(desktop.ambience.stream.loop, "Ambience loops")
	var toggle := desktop.find_children("*", "CheckButton", true, false).back() as CheckButton
	toggle.button_pressed = true
	_check(desktop.ambience.playing, "Sound starts on request")
	await create_timer(0.15).timeout
	toggle.button_pressed = false
	_check(not desktop.ambience.playing, "Sound stops on request")
	await create_timer(0.15).timeout
	desktop.queue_free()
	await process_frame

	print("Instances: %s" % str(units))
	if failures.is_empty():
		print("Verified the desktop scene, environment, PBR scan channels, garden features and audio toggle.")
	else:
		for failure in failures:
			push_error(failure)
	quit(0 if failures.is_empty() else 1)


func _check(result: bool, label: String) -> void:
	if not result:
		failures.append(label)
