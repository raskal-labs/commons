extends Node3D

const Builder = preload("res://room_builder.gd")

var rooms: Dictionary
var active_id: String
var room_node: Node3D
var camera := Camera3D.new()
var heading := Vector2.ZERO
var drag := false
var walk_keys: Dictionary = {}
var room_name := Label.new()
var viewpoints := HBoxContainer.new()

func _ready() -> void:
	rooms = JSON.parse_string(FileAccess.get_file_as_string("res://rooms.json"))
	var backdrop := WorldEnvironment.new()
	backdrop.environment = Environment.new()
	backdrop.environment.background_mode = Environment.BG_COLOR
	backdrop.environment.background_color = Color.html("#132033")
	backdrop.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	backdrop.environment.ambient_light_color = Color.html("#dce4f5")
	backdrop.environment.ambient_light_energy = 0.58
	add_child(backdrop)
	add_child(camera)
	camera.current = true
	camera.fov = 63.0
	var overlay := CanvasLayer.new()
	add_child(overlay)
	var panel := VBoxContainer.new()
	panel.position = Vector2(20, 16)
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(panel)
	room_name.add_theme_font_size_override("font_size", 26)
	panel.add_child(room_name)
	var help := Label.new()
	help.text = "1 / 2 rooms · WASD or arrows to walk · Left-drag to look"
	panel.add_child(help)
	panel.add_child(viewpoints)
	open_room("skye")
	if "--verify-rooms" in OS.get_cmdline_user_args():
		assert(room_node.get_node("Geometry").get_child_count() == rooms.skye.objects.size())
		open_room("resonatorium")
		assert(room_node.get_node("Geometry").get_child_count() == rooms.resonatorium.objects.size())
		assert(camera.position.z > 6)
		print("Both native rooms loaded and constructed from the shared geometry data.")
		get_tree().quit()

func open_room(id: String) -> void:
	if active_id == id:
		return
	if is_instance_valid(room_node):
		remove_child(room_node)
		room_node.queue_free()
	active_id = id
	var data: Dictionary = rooms[id]
	room_node = Builder.build(id, data)
	add_child(room_node)
	room_name.text = data.name
	set_pose(data.spawn)
	for child in viewpoints.get_children():
		viewpoints.remove_child(child)
		child.queue_free()
	add_viewpoint("Entrance", data.spawn)
	for label: String in data.spots:
		add_viewpoint(label, data.spots[label])

func add_viewpoint(label: String, pose: Array) -> void:
	var button := Button.new()
	button.text = label
	button.focus_mode = Control.FOCUS_NONE
	button.pressed.connect(set_pose.bind(pose))
	viewpoints.add_child(button)

func set_pose(pose: Array) -> void:
	clear_navigation()
	camera.position = Builder.vector(pose)
	heading = Vector2(pose[3], pose[4])
	aim()

func aim() -> void:
	camera.rotation = Vector3(heading.y, -heading.x, 0.0)

func clear_navigation() -> void:
	walk_keys.clear()
	drag = false

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		clear_navigation()

func walk_direction(event: InputEventKey) -> Vector2:
	match event.keycode:
		KEY_UP: return Vector2.UP
		KEY_DOWN: return Vector2.DOWN
		KEY_LEFT: return Vector2.LEFT
		KEY_RIGHT: return Vector2.RIGHT
	match event.physical_keycode:
		KEY_W: return Vector2.UP
		KEY_S: return Vector2.DOWN
		KEY_A: return Vector2.LEFT
		KEY_D: return Vector2.RIGHT
	return Vector2.ZERO

func _input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and not event.pressed:
		drag = false
	if event is InputEventKey:
		var key: Key = event.physical_keycode if event.physical_keycode != KEY_NONE else event.keycode
		if not event.pressed:
			walk_keys.erase(key)
		elif not event.echo:
			var direction := walk_direction(event)
			if direction != Vector2.ZERO:
				walk_keys[key] = direction

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_1:
			open_room("skye")
		elif event.keycode == KEY_2:
			open_room("resonatorium")
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		drag = true
	if event is InputEventMouseMotion and drag:
		heading.x -= event.relative.x * 0.005
		heading.y = clampf(heading.y + event.relative.y * 0.004, -1.08, 1.08)
		aim()

func _process(delta: float) -> void:
	var directions := walk_keys.values()
	var forward := float(directions.has(Vector2.UP)) - float(directions.has(Vector2.DOWN))
	var side := float(directions.has(Vector2.RIGHT)) - float(directions.has(Vector2.LEFT))
	if forward == 0.0 and side == 0.0:
		return
	var step := Vector2(
		forward * sin(heading.x) + side * cos(heading.x),
		-forward * cos(heading.x) + side * sin(heading.x)
	).normalized() * minf(delta, 0.06) * 2.75
	var bounds: Array = rooms[active_id].bounds
	var position_now := camera.position
	var x := clampf(position_now.x + step.x, bounds[0], bounds[1])
	var z := clampf(position_now.z + step.y, bounds[2], bounds[3])
	if clear_point(x, position_now.z):
		position_now.x = x
	if clear_point(position_now.x, z):
		position_now.z = z
	var floor_height := 0.0
	for surface: Dictionary in rooms[active_id].walkSurfaces:
		var limits: Array = surface.bounds
		if position_now.x >= limits[0] and position_now.x <= limits[1] and position_now.z >= limits[2] and position_now.z <= limits[3]:
			floor_height = maxf(floor_height, surface.top)
	position_now.y = lerpf(position_now.y, 1.66 + floor_height, minf(1.0, delta * 9.0))
	camera.position = position_now

func clear_point(x: float, z: float) -> bool:
	for bounds: Array in rooms[active_id].walls:
		if x > bounds[0] - 0.14 and x < bounds[1] + 0.14 and z > bounds[2] - 0.14 and z < bounds[3] + 0.14:
			return false
	return true
