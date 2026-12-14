extends RefCounted

static func vector(values: Array) -> Vector3:
	return Vector3(values[0], values[1], values[2])

static func build(id: String, data: Dictionary) -> Node3D:
	var root := Node3D.new()
	root.name = "SkyeRoom" if id == "skye" else "Resonatorium"
	var geometry := Node3D.new()
	geometry.name = "Geometry"
	root.add_child(geometry)
	var lighting := Node3D.new()
	lighting.name = "Lighting"
	root.add_child(lighting)
	var materials := {}
	for spec: Dictionary in data.objects:
		var node := MeshInstance3D.new()
		var size := vector(spec.size)
		match spec.type:
			"box":
				var primitive := BoxMesh.new()
				primitive.size = size
				node.mesh = primitive
			"stone":
				node.mesh = faceted_stone()
				node.scale = size
			_:
				var primitive := CylinderMesh.new()
				primitive.bottom_radius = 0.5
				primitive.top_radius = 0.012 if spec.type == "ridge" else 0.5
				primitive.radial_segments = 5 if spec.type == "ridge" else 20
				primitive.height = 1.0
				node.mesh = primitive
				node.scale = size
		var key := "%s/%s" % [spec.color, spec.glow]
		if not materials.has(key):
			var material := StandardMaterial3D.new()
			material.albedo_color = Color.html(spec.color)
			material.roughness = 0.85
			if spec.glow > 0:
				material.emission_enabled = true
				material.emission = material.albedo_color
				material.emission_energy_multiplier = spec.glow
			materials[key] = material
		node.material_override = materials[key]
		node.position = vector(spec.at)
		node.rotation = Vector3(spec.pitch, spec.yaw, 0)
		geometry.add_child(node)
	for spec: Dictionary in data.lights:
		var lamp := OmniLight3D.new()
		lamp.position = vector(spec.at)
		lamp.light_color = Color.html(spec.color)
		lamp.light_energy = spec.power * 1.25
		lamp.omni_range = 8.0
		lighting.add_child(lamp)
	return root

static func faceted_stone() -> ArrayMesh:
	var mesh := SurfaceTool.new()
	mesh.begin(Mesh.PRIMITIVE_TRIANGLES)
	mesh.set_smooth_group(-1)
	var profile := [Vector2(-0.50, 0.16), Vector2(-0.26, 0.42), Vector2(0.10, 0.50), Vector2(0.34, 0.37), Vector2(0.50, 0.14)]
	for side in range(17):
		var a := Vector2.from_angle(TAU * side / 17.0)
		var b := Vector2.from_angle(TAU * (side + 1) / 17.0)
		for index in range(1, profile.size()):
			var low: Vector2 = profile[index - 1]
			var high: Vector2 = profile[index]
			var corners := [
				Vector3(a.x * low.y, low.x, a.y * low.y),
				Vector3(a.x * high.y, high.x, a.y * high.y),
				Vector3(b.x * high.y, high.x, b.y * high.y),
				Vector3(b.x * low.y, low.x, b.y * low.y),
			]
			for corner in [0, 2, 1, 0, 3, 2]:
				mesh.add_vertex(corners[corner])
		for cap: Vector2 in [profile.front(), profile.back()]:
			var centre := Vector3(0, cap.x, 0)
			var first := Vector3(a.x * cap.y, cap.x, a.y * cap.y)
			var second := Vector3(b.x * cap.y, cap.x, b.y * cap.y)
			mesh.add_vertex(centre)
			mesh.add_vertex(first if cap.x > 0 else second)
			mesh.add_vertex(second if cap.x > 0 else first)
	mesh.generate_normals()
	return mesh.commit()
