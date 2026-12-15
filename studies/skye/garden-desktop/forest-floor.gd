extends Node3D

const ROCK_SET := preload("res://assets/mossy-rocks.glb")
const SECTORS := 8
const FOREST_FLOOR_HEIGHT := -0.015
const ENTRY_BEARINGS := [0.1047197551, 1.780235837, -2.199114858]


func plant() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 173081
	var rock_samples := _rock_samples()
	var grass: ArrayMesh = _grass_mesh(rng)
	for sector in SECTORS:
		var grass_placements: Array[Transform3D] = []
		var rock_placements: Array[Array] = []
		for sample in rock_samples:
			rock_placements.append([])
		for patch in 16:
			var angle := TAU * (sector + (patch + 0.5) / 16.0) / SECTORS
			if _on_approach(angle):
				continue
			var radius := rng.randf_range(20.7, 33.8)
			var center := Vector3(cos(angle) * radius, FOREST_FLOOR_HEIGHT, sin(angle) * radius)
			if patch % 3 == 0:
				var variant := rng.randi_range(0, rock_samples.size() - 1)
				var sample: Dictionary = rock_samples[variant]
				var span: float = rng.randf_range(0.28, 0.90)
				var scale_factor := span / float(sample.width)
				var basis := Basis(Vector3.UP, rng.randf() * TAU).scaled_local(Vector3.ONE * scale_factor)
				rock_placements[variant].append(Transform3D(basis, center - basis * Vector3(sample.anchor)))
			for blade_group in rng.randi_range(9, 17):
				var rad := sqrt(rng.randf()) * 1.25
				var azimuth := rng.randf() * TAU
				var offset := Vector3(cos(azimuth) * rad, 0, sin(azimuth) * rad)
				var size := rng.randf_range(0.55, 1.55)
				var basis := Basis(Vector3.UP, rng.randf() * TAU).scaled_local(Vector3(size, size, size))
				grass_placements.append(Transform3D(basis, center + offset))
		_batch("Sedge_%02d" % sector, grass, grass_placements, false)
		for variant in rock_samples.size():
			_batch("MossRock_%02d_%02d" % [sector, variant], rock_samples[variant].mesh, rock_placements[variant], true)


func _on_approach(angle: float) -> bool:
	# The layout measures bearings from +Z. The planting angle starts at +X.
	var bearing := PI * 0.5 - angle
	for entrance: float in ENTRY_BEARINGS:
		if absf(angle_difference(entrance, bearing)) < 0.19:
			return true
	return false


func _rock_samples() -> Array[Dictionary]:
	var source := ROCK_SET.instantiate()
	var variants: Array[Dictionary] = []
	for part: MeshInstance3D in source.find_children("*", "MeshInstance3D", true, false):
		var mesh := part.mesh
		var bounds := mesh.get_aabb()
		var width := maxf(bounds.size.x, bounds.size.z)
		var anchor := bounds.get_center()
		anchor.y = bounds.position.y + bounds.size.y * 0.12
		variants.append({"mesh": mesh, "width": width, "anchor": anchor})
	source.free()
	return variants


func _grass_mesh(rng: RandomNumberGenerator) -> ArrayMesh:
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	for blade in 15:
		var angle := rng.randf() * TAU
		var lean := Vector3(cos(angle), 0, sin(angle))
		var side := Vector3(-lean.z, 0, lean.x) * rng.randf_range(0.012, 0.027)
		var base := lean * rng.randf_range(0.015, 0.19)
		var middle := base + Vector3.UP * rng.randf_range(0.08, 0.20) + lean * 0.060
		var tip := middle + Vector3.UP * rng.randf_range(0.06, 0.16) + lean * 0.095
		var dark := Color("#263623").lerp(Color("#38442a"), rng.randf())
		var bright := Color("#51603a").lerp(Color("#798051"), rng.randf())
		_vertex(surface, base - side, dark)
		_vertex(surface, base + side, dark)
		_vertex(surface, middle + side * 0.58, dark.lerp(bright, 0.6))
		_vertex(surface, base - side, dark)
		_vertex(surface, middle + side * 0.58, dark.lerp(bright, 0.6))
		_vertex(surface, middle - side * 0.58, dark.lerp(bright, 0.6))
		_vertex(surface, middle - side * 0.58, dark.lerp(bright, 0.6))
		_vertex(surface, middle + side * 0.58, dark.lerp(bright, 0.6))
		_vertex(surface, tip, bright)
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.vertex_color_is_srgb = true
	material.roughness = 0.89
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	material.backlight_enabled = true
	material.backlight = Color(0.11, 0.14, 0.05)
	surface.set_material(material)
	return surface.commit()


func _vertex(surface: SurfaceTool, position: Vector3, color: Color) -> void:
	surface.set_normal(Vector3.UP)
	surface.set_color(color)
	surface.add_vertex(position)


func _batch(label: String, mesh: Mesh, placements: Array, solid: bool) -> void:
	if placements.is_empty():
		return
	var batch := MultiMesh.new()
	batch.transform_format = MultiMesh.TRANSFORM_3D
	batch.mesh = mesh
	batch.instance_count = placements.size()
	for index in placements.size():
		batch.set_instance_transform(index, placements[index])
	var node := MultiMeshInstance3D.new()
	node.name = label
	node.multimesh = batch
	node.gi_mode = GeometryInstance3D.GI_MODE_STATIC if solid else GeometryInstance3D.GI_MODE_DYNAMIC
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if solid else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	node.visibility_range_end = 56.0 if solid else 43.0
	add_child(node)
