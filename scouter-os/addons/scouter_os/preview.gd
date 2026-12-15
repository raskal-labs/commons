extends SubViewportContainer
## Compendium-only reconstruction. Input mesh is borrowed, host resources untouched.
const RECONSTRUCT = preload("shaders/reconstruct.gdshader")
var reconstruction: ShaderMaterial
var viewport: SubViewport
var model: Node3D
var phase := 0.0
var reduced_motion := false
func _init() -> void:
	custom_minimum_size = Vector2(160, 150)
	stretch = true
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	viewport = SubViewport.new()
	viewport.size = Vector2i(320, 240)
	viewport.transparent_bg = true
	viewport.own_world_3d = true
	viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(viewport)
	model = Node3D.new()
	viewport.add_child(model)
	var camera := Camera3D.new()
	camera.position = Vector3(0, 0, 4)
	viewport.add_child(camera)
	camera.current = true

func show_mesh(mesh: Mesh, ink: Color) -> void:
	for child in model.get_children(): child.queue_free()
	phase = 0.0
	if mesh == null: return
	var bounds := mesh.get_aabb()
	var scale_factor := 1.7 / maxf(bounds.size.length(), 0.01)
	var solid := MeshInstance3D.new()
	solid.mesh = mesh
	solid.position = -bounds.get_center() * scale_factor
	solid.scale = Vector3.ONE * scale_factor
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.albedo_color = ink
	reconstruction = ShaderMaterial.new()
	reconstruction.shader = RECONSTRUCT
	reconstruction.set_shader_parameter("ink", ink)
	reconstruction.set_shader_parameter("low", bounds.position.y)
	reconstruction.set_shader_parameter("high", bounds.end.y)
	solid.material_override = reconstruction
	model.add_child(solid)
	# Triangle edges are generated only for this inspection viewport.
	var lines := ImmediateMesh.new()
	lines.surface_begin(Mesh.PRIMITIVE_LINES)
	for surface in range(mesh.get_surface_count()):
		var arrays := mesh.surface_get_arrays(surface)
		if arrays.is_empty(): continue
		var vertices: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
		var indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
		if indices.is_empty():
			for v in range(vertices.size()): indices.append(v)
		for tri in range(0, indices.size() - 2, 3):
			for edge in range(3):
				lines.surface_add_vertex(vertices[indices[tri + edge]])
				lines.surface_add_vertex(vertices[indices[tri + (edge + 1) % 3]])
	lines.surface_end()
	var wire := MeshInstance3D.new()
	wire.mesh = lines
	wire.scale = solid.scale * 1.002
	wire.position = solid.position
	wire.material_override = material
	wire.name = "Wire"
	solid.name = "Solid"
	model.add_child(wire)

func _process(delta: float) -> void:
	phase += delta
	if not reduced_motion: model.rotation.y += delta * 0.4
	var solid := model.get_node_or_null("Solid")
	var wire := model.get_node_or_null("Wire")
	if solid != null:
		solid.visible = true
		reconstruction.set_shader_parameter("progress", 1.0 if reduced_motion else minf(fmod(phase, 5.0)/1.5,1.0))
	if wire != null: wire.visible = not reduced_motion and fmod(phase, 5.0) <= 1.5
