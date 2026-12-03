extends Node3D

const EYE_HEIGHT := 1.66
const WALK_SPEED := 2.2
const REFLECTION_EXCLUDED_LAYER := 2
const REFLECTION_MAX_EDGE := 384
const ARRIVAL := Vector3(0.93, 2.16, 5.42)
const VIEWS := {
	"Water’s edge": [ARRIVAL, Vector3(0, 1.22, 0)],
	"East approach": [Vector3(21.5, 1.68, -4.57), Vector3(0, 1.5, 0)],
	"Inside the horseshoe": [Vector3(3.42, 1.66, -5.12), Vector3(-3, 1.6, 2.1)],
	"Flowering stones": [Vector3(6.1, 1.57, 12.65), Vector3(5.5, 0.85, 10.35)],
	"Stone circle": [Vector3(22.9, 16.5, -24.7), Vector3(1, 1.72, -1.4)],
	"West bank": [Vector3(-1.74, 1.23, 1.98), Vector3(-2.64, 0.28, -0.43)],
	"Overlook": [Vector3(4.85, 4.85, 5.2), Vector3(0, 0.35, 0)],
	"Ivy walk": [Vector3(1.30, 1.56, 2.64), Vector3(2.563, 2.42, 4.776)],
	"The cutting": [Vector3(1.02, 1.72, 2.77), Vector3(-0.03, 1.61, 0)],
}
const SEAT_LABELS := {
	"southeast": "South seat", "northeast": "Northeast seat",
	"northwest": "Northwest seat", "southwest": "Southwest seat",
}

@onready var camera: Camera3D = $Camera
var layout: Dictionary
var obstacles: Array[Dictionary] = []
var heel_stone: Vector2
var ground_heights := PackedFloat32Array()
var ground_step: float
var ground_extent: float
var ground_width: int
var walking := false
var mouse_drag := false
var active_touch := -1
var touch_direction := Vector2.ZERO
var reflection: SubViewport
var reflection_camera: Camera3D
var last_reflected_pose := Transform3D()
var last_reflection_size := Vector2i.ZERO


func _ready() -> void:
	layout = _read_manifest("layout.json")
	var stone_plan := _read_manifest("henge-layout.json")
	if layout.is_empty() or stone_plan.is_empty():
		push_error("Genesis Garden manifests are missing or invalid")
		set_process(false)
		return
	for stone: Dictionary in stone_plan.stones:
		if stone.kind == "heel":
			heel_stone = Vector2(stone.x, stone.z)
		if stone.y < 1.8:
			obstacles.append(stone)
	for bay: Dictionary in stone_plan.gardenFit.arcades:
		for side in [-1.0, 1.0]:
			obstacles.append({
				"x": bay.x + side * 1.04 * cos(bay.yaw),
				"z": bay.z - side * 1.04 * sin(bay.yaw),
				"yaw": bay.yaw, "w": 0.44, "d": 0.44,
			})
	for lantern: Dictionary in stone_plan.gardenFit.lanterns:
		var light := OmniLight3D.new()
		light.light_color = Color(1.0, 0.7, 0.4)
		light.light_energy = 2.0
		light.omni_range = 4.8
		light.position = Vector3(lantern.x, 0.76, lantern.z)
		add_child(light)
	_restore_instances()
	_prepare_ground()
	_build_controls()
	_show_view("Water’s edge")
	_prepare_reflection()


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


func _prepare_reflection() -> void:
	# The reflected camera looks up from below the pool. Keep the surface and
	# ground out of that camera so they do not hide the reflected stonework.
	$Water.layers = REFLECTION_EXCLUDED_LAYER
	for mesh: MeshInstance3D in find_children("*", "MeshInstance3D", true, false):
		var mesh_name := String(mesh.name)
		if mesh_name.begins_with("Water_court") or mesh_name.begins_with("Reflecting_pool_coping") \
				or mesh_name.ends_with("Distant_forest_floor") or $Moss.is_ancestor_of(mesh):
			mesh.layers = REFLECTION_EXCLUDED_LAYER

	reflection = SubViewport.new()
	reflection.world_3d = get_world_3d()
	reflection.handle_input_locally = false
	add_child(reflection)
	reflection_camera = Camera3D.new()
	reflection_camera.cull_mask = 1
	reflection_camera.fov = camera.fov
	reflection_camera.near = camera.near
	reflection_camera.far = camera.far
	reflection.add_child(reflection_camera)
	reflection_camera.make_current()
	var material := $Water.get_active_material(0) as ShaderMaterial
	material.set_shader_parameter("pool_reflection", reflection.get_texture())
	_refresh_reflection()


func _refresh_reflection() -> void:
	if reflection == null:
		return
	var viewport_size := get_viewport().get_visible_rect().size
	var scale_factor := REFLECTION_MAX_EDGE / maxf(viewport_size.x, viewport_size.y)
	var size := Vector2i((viewport_size * scale_factor).round()).max(Vector2i(16, 16))
	var pose := camera.global_transform
	if pose.is_equal_approx(last_reflected_pose) and size == last_reflection_size:
		return
	last_reflected_pose = pose
	last_reflection_size = size
	reflection.size = size
	var basis := pose.basis
	var mirrored_basis := Basis(
		Vector3(-basis.x.x, basis.x.y, -basis.x.z),
		Vector3(basis.y.x, -basis.y.y, basis.y.z),
		Vector3(basis.z.x, -basis.z.y, basis.z.z),
	)
	var origin := pose.origin
	origin.y = 2.0 * $Water.global_position.y - origin.y
	reflection_camera.global_transform = Transform3D(mirrored_basis, origin)
	reflection.render_target_update_mode = SubViewport.UPDATE_ONCE


func _prepare_ground() -> void:
	var meshes := $Moss.find_children("*", "MeshInstance3D", true, false)
	if meshes.is_empty():
		return
	var terrain := meshes[0] as MeshInstance3D
	# Source GLB uses a regular half-metre grid about the pool origin.
	ground_step = 0.5
	ground_extent = 36.0
	ground_width = 1 + roundi(2.0 * ground_extent / ground_step)
	ground_heights.resize(ground_width * ground_width)
	var vertices: PackedVector3Array = terrain.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
	for vertex in vertices:
		var world := terrain.to_global(vertex)
		var col := roundi((world.x + ground_extent) / ground_step)
		var row := roundi((world.z + ground_extent) / ground_step)
		if col >= 0 and row >= 0 and col < ground_width and row < ground_width:
			ground_heights[row * ground_width + col] = maxf(0.0, world.y + 0.012)


func _ground_at(point: Vector2) -> float:
	if ground_heights.is_empty():
		return 0.0
	var grid := (point + Vector2.ONE * ground_extent) / ground_step
	var cell := Vector2i(grid.floor())
	if cell.x < 0 or cell.y < 0 or cell.x >= ground_width - 1 or cell.y >= ground_width - 1:
		return 0.0
	var uv := grid - Vector2(cell)
	var i := cell.y * ground_width + cell.x
	var next_x := ground_heights[i + 1]
	var next_z := ground_heights[i + ground_width]
	if uv.x + uv.y <= 1.0:
		return (1.0 - uv.x - uv.y) * ground_heights[i] + uv.x * next_x + uv.y * next_z
	return (uv.x + uv.y - 1.0) * ground_heights[i + ground_width + 1] + (1.0 - uv.y) * next_x + (1.0 - uv.x) * next_z


func _can_walk(point: Vector2) -> bool:
	var radius := point.length()
	if radius > layout.walkRadius or radius < layout.poolRadius + 0.18:
		return false
	for stone: Dictionary in obstacles:
		var offset := point - Vector2(stone.x, stone.z)
		if absf(offset.x) > 4.0 or absf(offset.y) > 4.0:
			continue
		var local := offset.rotated(stone.yaw)
		if absf(local.x) < stone.w * 0.5 + 0.14 and absf(local.y) < stone.d * 0.5 + 0.14:
			return false
	if absf(point.x) < 0.53 and absf(point.y + 2.69) < 0.55:
		return false
	for seat: Dictionary in layout.seats:
		var offset := point - Vector2(seat.x, seat.z)
		var angle := atan2(seat.x, seat.z)
		var c := cos(angle)
		var s := sin(angle)
		if absf(offset.x * c - offset.y * s) < 0.86 and absf(offset.x * s + offset.y * c) < 0.45:
			return false
	return true


func _process(delta: float) -> void:
	if not get_viewport().gui_get_focus_owner() is OptionButton:
		var horizontal := int(Input.is_physical_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT))
		horizontal -= int(Input.is_physical_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT))
		var vertical := int(Input.is_physical_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN))
		vertical -= int(Input.is_physical_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP))
		var direction := (Vector2(horizontal, vertical) + touch_direction).limit_length()
		if direction != Vector2.ZERO:
			if not walking:
				_start_walking()
			var motion := direction.rotated(-camera.rotation.y) * WALK_SPEED * minf(delta, 0.05)
			var point := Vector2(camera.position.x, camera.position.z)
			if _can_walk(point + Vector2(motion.x, 0)):
				point.x += motion.x
			if _can_walk(point + Vector2(0, motion.y)):
				point.y += motion.y
			camera.position = Vector3(point.x, EYE_HEIGHT + _ground_at(point), point.y)
	_refresh_reflection()


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		if event.pressed and active_touch < 0:
			active_touch = event.index
		elif not event.pressed and event.index == active_touch:
			active_touch = -1
	elif event is InputEventScreenDrag and event.index == active_touch:
		_look_by(event.relative)
	elif event is InputEventMouseButton and event.device != InputEvent.DEVICE_ID_EMULATION:
		if event.button_index == MOUSE_BUTTON_LEFT:
			mouse_drag = event.pressed
	elif event is InputEventMouseMotion and mouse_drag:
		_look_by(event.relative)


func _input(event: InputEvent) -> void:
	# Release a gesture even if it ends over a menu.
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and not event.pressed:
		mouse_drag = false
	elif event is InputEventScreenTouch and not event.pressed and event.index == active_touch:
		active_touch = -1


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		mouse_drag = false
		active_touch = -1
		touch_direction = Vector2.ZERO


func _look_by(relative: Vector2) -> void:
	camera.rotation.y -= relative.x * 0.004
	camera.rotation.x = clampf(camera.rotation.x - relative.y * 0.004, -1.56, 1.56)


func _place_camera(position: Vector3, target: Vector3) -> void:
	camera.position = position
	camera.look_at(target)


func _show_view(view: String) -> void:
	walking = false
	if view == "Plan view":
		var aspect := get_viewport().get_visible_rect().size.aspect()
		var height := 4.8 + 22.0 / (tan(deg_to_rad(camera.fov * 0.5)) * minf(aspect, 1.0))
		_place_camera(Vector3(0, height, 0.01), Vector3.ZERO)
	elif view == "Moss banks":
		_place_camera(Vector3(22.6, EYE_HEIGHT + _ground_at(Vector2(22.6, 5.5)), 5.5), Vector3(16, 0.65, 2.6))
	elif view == "Heel Stone":
		_place_camera(Vector3(heel_stone.x + 2.7, 1.7, heel_stone.y - 3.0), Vector3(1, 0.8, -1))
	elif VIEWS.has(view):
		_place_camera(VIEWS[view][0], VIEWS[view][1])
	else:
		var seat_id: String = SEAT_LABELS.find_key(view)
		for seat: Dictionary in layout.seats:
			if seat.id == seat_id:
				var target := Vector3(-0.3, 2.95, -10.0) if seat_id == "southeast" else Vector3(0, 1.05, 0)
				_place_camera(Vector3(seat.x, 1.19, seat.z), target)
				return


func _start_walking() -> void:
	var start := Vector2(camera.position.x, camera.position.z)
	var point := start
	if not _can_walk(start):
		point = Vector2(16.35, -14.45)
		for step in range(1, 16):
			var found := false
			for sample in range(20):
				var candidate := start + Vector2.from_angle(TAU * sample / 20.0) * step * 0.24
				if _can_walk(candidate):
					point = candidate
					found = true
					break
			if found:
				break
	camera.position = Vector3(point.x, EYE_HEIGHT + _ground_at(point), point.y)
	walking = true


func _build_controls() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	var bar := HBoxContainer.new()
	bar.position = Vector2(12, 12)
	layer.add_child(bar)
	var views := OptionButton.new()
	views.accessibility_name = "Garden viewpoints"
	bar.add_child(views)
	for view in VIEWS.keys() + ["Moss banks", "Heel Stone", "Plan view"] + SEAT_LABELS.values():
		views.add_item(view)
	views.item_selected.connect(func(index: int) -> void:
		_show_view(views.get_item_text(index))
		views.release_focus()
	)
	var tip := Label.new()
	tip.text = "Drag to look · WASD or arrows to walk"
	bar.add_child(tip)
	if DisplayServer.is_touchscreen_available():
		tip.hide()
		var pad := HBoxContainer.new()
		layer.add_child(pad)
		pad.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
		pad.offset_left = 12.0
		pad.offset_top = -64.0
		for item: Array in [["↑", Vector2.UP], ["←", Vector2.LEFT], ["↓", Vector2.DOWN], ["→", Vector2.RIGHT]]:
			var button := Button.new()
			button.text = item[0]
			button.custom_minimum_size = Vector2(48, 48)
			button.focus_mode = Control.FOCUS_NONE
			var direction: Vector2 = item[1]
			button.button_down.connect(func() -> void: touch_direction += direction)
			button.button_up.connect(func() -> void: touch_direction = Vector2.ZERO)
			pad.add_child(button)
