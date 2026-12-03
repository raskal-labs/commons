extends Node3D

const BASE_MODELS := [preload("res://assets/garden.glb"), preload("res://assets/garden-compact.glb")]
const IVY_MODELS := [
	preload("res://assets/hanging-ivy.glb"), preload("res://assets/hanging-ivy-compact.glb")
]
const STONES := preload("res://assets/stonehenge.glb")
const MOSS := preload("res://assets/moss-ground.glb")
const LIMESTONE := preload("res://assets/limestone.webp")
const MEADOW := preload("res://assets/meadow.webp")

var manifest: Dictionary
var models: Dictionary = {}
var views: Array = []
var detail := 0

@onready var camera: Camera3D = $Camera


func _ready() -> void:
	manifest = JSON.parse_string(FileAccess.get_file_as_string("res://manifest.json"))
	install_model("stonehenge.glb", STONES)
	install_model("moss-ground.glb", MOSS)
	install_water()
	install_detail(0)

	views = [
		["Plan"],
		["Water’s edge", Vector3(.93, 2.16, 5.42), Vector3(0, 1.22, 0)],
		["Stone circle", Vector3(22.9, 16.5, -24.7), Vector3(1, 1.72, -1.4)],
		["East approach", Vector3(21.5, 1.68, -4.57), Vector3(0, 1.5, 0)],
		["Ivy walk", Vector3(1.30, 1.56, 2.64), Vector3(2.563, 2.42, 4.776)],
	]
	for seat: Dictionary in manifest.seats:
		var aim := Vector3(-.30, 2.95, -10) if seat.id == "southeast" else Vector3(0, 1.05, 0)
		for side: String in ["left", "right"]:
			var eye := vector(seat.places[side])
			eye.y = seat.eyeHeight
			views.append(["%s · %s" % [seat.id.capitalize(), side], eye, aim])
	var view_menu: OptionButton = $Interface/Toolbar/View
	for view: Array in views:
		view_menu.add_item(view[0])
	view_menu.item_selected.connect(select_view)
	var detail_menu: OptionButton = $Interface/Toolbar/Detail
	detail_menu.add_item("Full geometry")
	detail_menu.add_item("Compact geometry")
	detail_menu.item_selected.connect(install_detail)
	get_viewport().size_changed.connect(func(): select_view(view_menu.selected))
	select_view(0)


func install_detail(index: int) -> void:
	for name: String in detail_names(detail):
		if models.has(name):
			var previous: Node3D = models[name]
			remove_child(previous)
			previous.queue_free()
			models.erase(name)
	detail = index
	var names := detail_names(index)
	install_model(names[0], BASE_MODELS[index])
	install_model(names[1], IVY_MODELS[index])
	var base: Node3D = models[names[0]]
	for part: GeometryInstance3D in base.find_children("*", "GeometryInstance3D", true, false):
		apply_base_material(part)
	camera.fov = 54.0 if index == 0 else 64.0
	select_view($Interface/Toolbar/View.selected)


func detail_names(index: int) -> PackedStringArray:
	var suffix := "" if index == 0 else "-compact"
	return ["garden%s.glb" % suffix, "hanging-ivy%s.glb" % suffix]


func install_model(key: String, scene: PackedScene) -> void:
	var model: Node3D = scene.instantiate()
	add_child(model)
	models[key] = model
	for entry: Dictionary in manifest.models[key].meshes:
		if entry.has("instances"):
			var part := model.find_child(entry.importName, true, false) as MeshInstance3D
			install_instances(part, entry.instances)


func install_instances(part: MeshInstance3D, placements: Array) -> void:
	var batch := MultiMesh.new()
	batch.transform_format = MultiMesh.TRANSFORM_3D
	batch.mesh = part.mesh
	batch.instance_count = placements.size()
	var bounds: AABB
	for index in placements.size():
		var pose := instance_pose(placements[index])
		batch.set_instance_transform(index, pose)
		var placed_bounds := pose * part.mesh.get_aabb()
		bounds = placed_bounds if index == 0 else bounds.merge(placed_bounds)
	batch.custom_aabb = bounds
	var instance := MultiMeshInstance3D.new()
	instance.multimesh = batch
	instance.transform = part.transform
	var source_name := part.name
	var parent := part.get_parent()
	parent.remove_child(part)
	part.free()
	instance.name = source_name
	parent.add_child(instance)


func apply_base_material(part: GeometryInstance3D) -> void:
	# The pinned base batches contain one primitive. Keep the imported material for other parts.
	var mesh: Mesh
	if part is MultiMeshInstance3D:
		mesh = part.multimesh.mesh
	else:
		mesh = (part as MeshInstance3D).mesh
	var material := mesh.surface_get_material(0) as StandardMaterial3D
	var name := material.resource_name.to_lower()
	if name == "distant forest floor":
		var override := material.duplicate() as StandardMaterial3D
		override.albedo_texture = MEADOW
		override.albedo_color = Color("#cdcfbd")
		override.uv1_scale = Vector3(.072, .072, 1)
		part.material_override = override
	elif "stone" in name or "travertine" in name or "basalt" in name:
		var override := material.duplicate() as StandardMaterial3D
		override.albedo_texture = LIMESTONE
		var color := material.albedo_color
		override.albedo_color = Color(color.r * 1.4, color.g * 1.4, color.b * 1.4, color.a)
		override.uv1_scale = Vector3(.98, .98, 1)
		part.material_override = override


func install_water() -> void:
	var water: Dictionary = manifest.landmarks.pool
	var material := StandardMaterial3D.new()
	material.albedo_color = Color("#5c9994")
	material.metallic = .74
	material.roughness = .14
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	surface.set_material(material)
	for index in int(water.waterSegments):
		var start := TAU * index / float(water.waterSegments)
		var end := TAU * (index + 1) / float(water.waterSegments)
		for point: Vector3 in [
			Vector3.ZERO,
			Vector3(cos(start), 0, sin(start)) * water.waterRadius,
			Vector3(cos(end), 0, sin(end)) * water.waterRadius,
		]:
			surface.set_normal(Vector3.UP)
			surface.add_vertex(point)
	var instance := MeshInstance3D.new()
	instance.name = "FlatWater"
	instance.mesh = surface.commit()
	instance.position = vector(water.center) + Vector3.UP * water.waterY
	add_child(instance)


func select_view(index: int) -> void:
	if index < 0:
		return
	if index == 0:
		var size := get_viewport().get_visible_rect().size
		var height := 4.8 + 22.0 / (tan(deg_to_rad(camera.fov / 2)) * minf(size.aspect(), 1))
		camera.position = Vector3(0, height, .01)
		camera.look_at(Vector3.ZERO)
		return
	camera.position = views[index][1]
	camera.look_at(views[index][2])


static func vector(values: Array) -> Vector3:
	return Vector3(values[0], values[1], values[2])


static func instance_pose(placement: Array) -> Transform3D:
	var q: Array = placement[1]
	var rotation := Basis(Quaternion(q[0], q[1], q[2], q[3]).normalized())
	return Transform3D(rotation.scaled_local(vector(placement[2])), vector(placement[0]))
