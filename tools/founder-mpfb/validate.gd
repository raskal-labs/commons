extends SceneTree

# Run only against a disposable copy of client; the live runtime is never started.
const PACK_DIGEST := "cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b"
var failures: Array[String] = []
var report := {"renderer": "headless; material/resource inspection, no rendered pixels", "characters": {}, "rooms": {}}

func _initialize() -> void:
	call_deferred("review")

func check(ok: bool, message: String) -> void:
	if not ok:
		failures.append(message)
		printerr(message)

func inspect_character(id: String) -> Node3D:
	var scene := load("res://mpfb/" + id + ".glb") as PackedScene
	check(scene != null, id + " loads")
	if scene == null:
		return null
	var character := scene.instantiate() as Node3D
	root.add_child(character)
	check(character.scale.is_equal_approx(Vector3.ONE), id + " scale 1")
	var triangles := 0
	var textures := {}
	var materials := {}
	var merged := AABB()
	var have_bounds := false
	var bare_head_top := -INF
	var bones := 0
	for skeleton: Skeleton3D in character.find_children("*", "Skeleton3D", true, false):
		bones += skeleton.get_bone_count()
	for mesh: MeshInstance3D in character.find_children("*", "MeshInstance3D", true, false):
		var b := character.global_transform.affine_inverse() * mesh.global_transform * mesh.get_aabb()
		merged = merged.merge(b) if have_bounds else b
		have_bounds = true
		# Native body node keeps stable ID in its name; clothes/hair use ID.suffix.
		if String(mesh.name) == id or String(mesh.name).begins_with(id + "_glb"):
			bare_head_top = maxf(bare_head_top, b.end.y)
		for surface in mesh.mesh.get_surface_count():
			triangles += mesh.mesh.surface_get_array_index_len(surface) / 3
			var material := mesh.get_active_material(surface) as StandardMaterial3D
			check(material != null, id + " uses supported imported PBR materials")
			if material != null:
				materials[material.resource_name] = {"roughness": material.roughness, "transparency": material.transparency}
				if material.albedo_texture != null:
					var texture := material.albedo_texture
					textures[str(texture.get_rid())] = {"width": texture.get_width(), "height": texture.get_height()}
	var target := 1.72 if id == "flight-pilot" else 1.8288
	check(bones >= 50, id + " skeleton has native joints")
	check(textures.size() >= 5, id + " texture imports")
	check(absf(bare_head_top - target) < .00002, id + " crown height in metres")
	report.characters[id] = {"triangles": triangles, "bones": bones, "materials": materials, "unique_albedo_textures": textures.values(), "body_crown_y_m": bare_head_top, "full_bounds_with_hair_m": [str(merged.position), str(merged.end)], "root_scale": str(character.scale)}
	return character

func review() -> void:
	var characters: Array[Node3D] = []
	for id in ["flight-pilot", "bridge-officer"]:
		var character := inspect_character(id)
		if character != null:
			characters.append(character)
	var hall := load("res://hall-room.tscn") as PackedScene
	check(hall != null, "Pinned Hall loads")
	if hall != null:
		var room := hall.instantiate() as Node3D
		root.add_child(room)
		for i in characters.size():
			characters[i].position = Vector3(-.6 + i * 1.2, 0, 2)
		report.rooms.hall = {"status": "Verified", "source": "hall-room.tscn at contract base", "character_positions_m": ["(-0.6, 0, 2)", "(0.6, 0, 2)"], "room_scale": str(room.scale), "visual_and_collision_acceptance": "Unknown"}
		room.queue_free()
	var pack := "res://genesis-release/compatibility.pack"
	check(FileAccess.get_sha256(pack) == PACK_DIGEST, "Garden exact pack digest")
	if FileAccess.get_sha256(pack) == PACK_DIGEST:
		check(ProjectSettings.load_resource_pack(pack, true), "Garden pack mounts")
		var garden_scene := load("res://garden/summer_evening_review.tscn") as PackedScene
		check(garden_scene != null, "Actual Garden scene loads")
		if garden_scene != null:
			var garden := garden_scene.instantiate() as Node3D
			root.add_child(garden)
			garden.set_process(false)
			for layer in garden.find_children("*", "CanvasLayer", true, false):
				layer.hide()
			for i in characters.size():
				characters[i].position = Vector3(-.6 + i * 1.2, 0, 4)
			report.rooms.garden = {"status": "Verified", "pack_sha256": PACK_DIGEST, "character_positions_m": ["(-0.6, 0, 4)", "(0.6, 0, 4)"], "room_scale": str(garden.scale), "visual_and_ground_contact_acceptance": "Unknown"}
			garden.queue_free()
	report["failures"] = failures
	var file := FileAccess.open("res://mpfb/godot-validation.json", FileAccess.WRITE)
	file.store_string(JSON.stringify(report, "  ") + "\n")
	print(JSON.stringify(report))
	for character in characters:
		character.queue_free()
	quit(0 if failures.is_empty() else 1)
