extends Node
## Runtime entry point, no Commons imports, services, autoloads or durable storage.
const API = preload("api.gd")
const Profile = preload("optical_profile.gd")
const Host = preload("host.gd")
const Geometry = preload("geometry.gd")
const View = preload("optical_view.gd")
const Icon = preload("launcher_icon.gd")
const Preview = preload("preview.gd")
const PROJECTION = preload("shaders/projection.gdshader")
signal lifecycle(state: StringName)
signal intent_sent(intent: API.Request)
signal result_received(intent: API.Request, result: API.Result)
signal focus_changed(blocked: bool)
var host: Host
var config: API.Config
var camera: Camera3D
var layer: CanvasLayer
var view: View
var geometry: Geometry
var rail: VBoxContainer
var panel: PanelContainer
var content: VBoxContainer
var lock_id: StringName
var scanning := false
var scan_progress := 0.0
var first_person := true
var equipped := true
var active := true
var clean_depth := 0
var sequence := 0
var notification_time := 0.0
var _targets: Array[API.Target] = []
var _mask_had_layer := false
var _app: StringName
var _app_index: Dictionary = {}
var controls: HBoxContainer
var _projection: ShaderMaterial

func attach(adapter: Host, view_camera: Camera3D) -> API.Result:
	if host != null: return API.Result.new(false,"ALREADY ATTACHED")
	if adapter == null or not is_instance_valid(view_camera): return API.Result.new(false,"INVALID HOST")
	if not is_inside_tree() or view_camera.get_viewport() != get_viewport():
		return API.Result.new(false,"RUNTIME AND CAMERA REQUIRE THE SAME VIEWPORT")
	var candidate := adapter.configuration()
	if candidate == null or candidate.api_major != 1 or candidate.minimum_minor > 0:
		return API.Result.new(false,"API VERSION UNSUPPORTED")
	if candidate.outline_layer <= 0 or candidate.outline_layer & (candidate.outline_layer-1) != 0 or candidate.outline_layer > 1 << 19:
		return API.Result.new(false,"RESERVE ONE VALID RENDER LAYER")
	var ids: Dictionary = {}
	for app in candidate.apps:
		var id := StringName(app.get("id", ""))
		if id == &"" or ids.has(id): return API.Result.new(false,"APP IDS MUST BE UNIQUE")
		ids[id] = app.duplicate(true)
	host = adapter
	config = candidate
	_app_index = ids
	camera = view_camera
	_mask_had_layer = bool(camera.cull_mask & config.outline_layer)
	camera.cull_mask |= config.outline_layer
	geometry = Geometry.new()
	geometry.config = config
	add_child(geometry)
	geometry.top_level = true
	layer = CanvasLayer.new()
	layer.layer = 30
	add_child(layer)
	view = View.new()
	view.config = config
	view.camera = camera
	layer.add_child(view)
	_projection = ShaderMaterial.new()
	_projection.shader = PROJECTION
	_projection.set_shader_parameter("enabled",config.effects)
	_projection.set_shader_parameter("reduced_motion",config.reduced_motion)
	# Yellow-alpha shader leaves pink/teal glass and neutral backing unchanged.
	view.material = _projection
	rail = VBoxContainer.new()
	rail.material = _projection
	view.add_child(rail)
	panel = PanelContainer.new()
	panel.material = _projection
	panel.visible = false
	var style := StyleBoxFlat.new()
	style.bg_color = Color(.025,.03,.035,.9)
	style.content_margin_left=16
	style.content_margin_right=16
	style.content_margin_top=12
	style.content_margin_bottom=12
	panel.add_theme_stylebox_override("panel",style)
	view.add_child(panel)
	var scroll := ScrollContainer.new()
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	panel.add_child(scroll)
	content = VBoxContainer.new()
	content.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	content.add_theme_font_override("font",view._font())
	scroll.add_child(content)
	host.changed.connect(_host_changed)
	_build_rail(false)
	_build_controls()
	set_process(true)
	set_process_unhandled_input(true)
	lifecycle.emit(&"attached")
	return API.Result.new(true,"ATTACHED")

func detach() -> void:
	if host == null: return
	host.changed.disconnect(_host_changed)
	if is_instance_valid(camera) and not _mask_had_layer: camera.cull_mask &= ~config.outline_layer
	if is_instance_valid(geometry):
		geometry.clear()
		if geometry.get_parent() != null: geometry.get_parent().remove_child(geometry)
		geometry.queue_free()
	if is_instance_valid(layer):
		remove_child(layer)
		layer.queue_free()
	host = null
	camera = null
	config = null
	_targets.clear()
	_app_index.clear()
	lock_id = &""
	_app = &""
	scanning = false
	scan_progress = 0.0
	clean_depth = 0
	sequence = 0
	first_person = true
	equipped = true
	active = true
	notification_time = 0.0
	set_process(false)
	set_process_unhandled_input(false)
	focus_changed.emit(false)
	lifecycle.emit(&"detached")

func _exit_tree() -> void:
	detach()

func has_capability(capability: StringName) -> bool:
	return host != null and capability in config.capabilities

func set_presentation(is_first_person: bool, is_equipped := true, is_active := true) -> void:
	first_person = is_first_person
	equipped = is_equipped
	active = is_active
	if not _enabled():
		lock_id = &""
		scanning = false
		close_app()
	_sync_visibility()

func begin_clean_capture() -> void:
	clean_depth += 1
	_sync_visibility()
func end_clean_capture() -> void:
	clean_depth = maxi(0,clean_depth-1)
	_sync_visibility()
func _enabled() -> bool:
	return host != null and first_person and equipped and active
func _sync_visibility() -> void:
	if host == null: return
	layer.visible = _enabled() and clean_depth == 0
	geometry.visible = layer.visible

func _process(delta: float) -> void:
	if host == null: return
	_sync_visibility()
	_layout()
	if not _enabled() or clean_depth > 0: return
	_targets.clear()
	var seen: Dictionary = {}
	for target in host.targets():
		if target == null or target.id == &"" or seen.has(target.id): continue
		seen[target.id] = true
		# Host LOS/eligibility is necessary; addon also checks actual view bounds.
		if not target.eligible or not target.visible or camera.is_position_behind(target.point): continue
		if not camera.get_viewport().get_visible_rect().has_point(camera.unproject_position(target.point)): continue
		_targets.append(target)
	var locked := _target(lock_id)
	if lock_id != &"" and locked == null:
		lock_id = &""
		scanning = false
	if scanning:
		scan_progress = minf(1.0,scan_progress+maxf(0,delta)*.5)
		if scan_progress >= 1.0:
			scanning = false
			_send(&"scan",lock_id,{}) # Completion alone grants nothing.
	geometry.update_targets(_targets,camera,lock_id,scanning,scan_progress)
	view.targets = _targets
	view.locked = lock_id
	view.scanning = scanning
	view.progress = scan_progress
	view.waypoint = host.waypoint() if has_capability(&"navigation") else {}
	notification_time = maxf(0,notification_time-delta)
	if notification_time == 0: view.notification=""
	view.queue_redraw()

func _target(id: StringName) -> API.Target:
	for target in _targets:
		if target.id == id: return target
	return null

func command(action: StringName) -> API.Result:
	if not _enabled() or clean_depth > 0: return API.Result.new(false,"INACTIVE")
	match action:
		&"launcher": _build_rail(rail.get_child_count() == 1)
		&"back":
			close_app()
			scanning=false
			lock_id = &""
			_build_rail(false)
		&"lock":
			if panel.visible or not has_capability(&"targeting"): return API.Result.new()
			if lock_id != &"":
				lock_id = &""
				scanning = false
			else:
				var distance := INF
				for target in _targets:
					var d := camera.unproject_position(target.point).distance_to(view.size*.5)
					if d < distance:
						distance=d
						lock_id=target.id
		&"scan":
			if panel.visible or not has_capability(&"scan") or _target(lock_id) == null: return API.Result.new()
			scanning = not scanning
			scan_progress=0.0
		_: return API.Result.new(false,"UNKNOWN COMMAND")
	return API.Result.new(true,"OK")

func _unhandled_input(event: InputEvent) -> void:
	if host == null or not _enabled(): return
	if event is InputEventKey and event.pressed and not event.echo and config.inputs.has(event.physical_keycode):
		var result := command(config.inputs[event.physical_keycode])
		if result.accepted: get_viewport().set_input_as_handled()

func _send(action: StringName, subject: StringName, payload: Dictionary) -> API.Result:
	if not has_capability(action): return API.Result.new()
	sequence += 1
	var intent := API.Request.new()
	intent.sequence=sequence
	intent.action=action
	intent.subject=subject
	intent.payload=payload.duplicate(true)
	var attached_host := host
	intent_sent.emit(intent)
	if host != attached_host: return API.Result.new(false,"DETACHED BEFORE REQUEST")
	var result := attached_host.request(intent)
	if result == null: result = API.Result.new(false,"HOST RETURNED NO RESULT")
	result_received.emit(intent,result)
	notify(result.message)
	return result

func notify(message: String) -> void:
	if host == null: return
	view.notification=message.to_upper()
	notification_time=4.0

func _host_changed() -> void:
	# Read host values again; do not write authoritative settings or discoveries.
	var updated := host.configuration()
	config.settings=updated.settings.duplicate(true)
	config.reduced_motion=updated.reduced_motion
	config.effects=updated.effects
	_projection.set_shader_parameter("enabled",config.effects)
	_projection.set_shader_parameter("reduced_motion",config.reduced_motion)
	if panel.visible and _app != &"": open_app(_app)

func _build_rail(expanded: bool) -> void:
	for child in rail.get_children():
		rail.remove_child(child)
		child.queue_free()
	var toggle := Icon.new()
	toggle.index=6
	toggle.ink=config.theme_ink
	toggle.tooltip_text="CLOSE LAUNCHER" if expanded else "OPEN LAUNCHER"
	toggle.pressed.connect(func(): _build_rail(not expanded))
	rail.add_child(toggle)
	if expanded:
		for app in _app_index.values():
			var button := Icon.new()
			button.index=app.get("icon",2)
			button.ink=config.theme_ink
			button.tooltip_text=str(app.get("title",app.id)).to_upper()
			button.disabled=not _available(app)
			button.pressed.connect(open_app.bind(StringName(app.id)))
			rail.add_child(button)

func _available(app: Dictionary) -> bool:
	return str(app.get("capability", "")).is_empty() or has_capability(StringName(app.capability))

func open_app(id: StringName) -> API.Result:
	if not _enabled() or clean_depth > 0: return API.Result.new(false,"INACTIVE")
	if not _app_index.has(id): return API.Result.new(false,"UNKNOWN APP")
	var app: Dictionary = _app_index[id]
	if not _available(app): return API.Result.new()
	_clear_content()
	_app=id
	panel.show()
	scanning=false
	focus_changed.emit(true)
	_label(str(app.get("title",id)))
	if app.get("factory",Callable()).is_valid():
		var custom: Control = app.factory.call()
		if custom != null: content.add_child(custom)
	elif app.get("surface",id) == &"settings":
		for setting in config.settings:
			var control := CheckButton.new()
			control.text=str(setting.title).to_upper()
			control.button_pressed=bool(setting.value)
			control.custom_minimum_size.y=48
			control.self_modulate=config.theme_ink
			control.disabled=not has_capability(StringName(setting.get("capability","settings")))
			control.toggled.connect(func(value: bool): _send(&"settings",StringName(setting.id),{"value":value}))
			content.add_child(control)
	else:
		var records := host.records(id)
		if records.is_empty(): _label("NO AUTHORIZED RECORDS")
		for record in records:
			_label(str(record.get("label","")))
			if app.get("surface",id) == &"compendium" and record.get("mesh") is Mesh:
				var preview := Preview.new()
				preview.reduced_motion=config.reduced_motion
				content.add_child(preview)
				preview.show_mesh(record.mesh,config.theme_ink)
		if app.get("surface",id) == &"camera": _button("CAPTURE",func(): _send(&"camera",&"",{}))
		if app.get("surface",id) == &"communications": _label("READ ONLY — HOST AUTHORIZED MESSAGES")
	_button("MENU",func(): show_menu(config.menus))
	_button("CLOSE",close_app)
	_style_content()
	return API.Result.new(true,"OPEN")

func show_menu(entries: Array) -> void:
	_clear_content()
	_app = &""
	panel.show()
	focus_changed.emit(true)
	for entry in entries:
		if entry.has("children"):
			_button(str(entry.title),show_menu.bind(entry.children))
		elif entry.has("app"):
			_button(str(entry.title),func(): open_app(StringName(entry.app)))
	_button("CLOSE",close_app)
	_style_content()

func _label(text: String) -> void:
	var label := Label.new()
	label.text=text.to_upper()
	label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	content.add_child(label)
func _button(text: String, callback: Callable) -> void:
	var button := Button.new()
	button.text=text.to_upper()
	button.custom_minimum_size.y=48
	button.pressed.connect(callback)
	content.add_child(button)
func _style_content() -> void:
	for child in content.get_children():
		if child is Control:
			child.add_theme_color_override("font_color",config.theme_ink)
			child.add_theme_color_override("font_hover_color",config.theme_ink)
			child.add_theme_color_override("font_pressed_color",config.theme_ink)
			child.add_theme_color_override("font_focus_color",config.theme_ink)
			child.add_theme_font_override("font",view._font())
			child.add_theme_font_size_override("font_size",18)
func _clear_content() -> void:
	for child in content.get_children():
		content.remove_child(child)
		child.queue_free()
func close_app() -> void:
	if host == null: return
	panel.hide()
	_clear_content()
	_app = &""
	focus_changed.emit(false)
func _layout() -> void:
	var size := view.size
	_projection.set_shader_parameter("lens_rect",Profile.uniform_rect(size))
	rail.position=Vector2(size.x*.91-48,size.y*.5-rail.size.y*.5)
	panel.position=Vector2(size.x*.14,size.y*.3)
	panel.size=Vector2(size.x*.65,size.y*.38)
	controls.position=Vector2(size.x*.15,size.y*.5 + minf(size.y*.35,size.x*.38)-48)
	controls.visible=not panel.visible

func _build_controls() -> void:
	controls = HBoxContainer.new()
	controls.material = _projection
	view.add_child(controls)
	for action in [&"lock", &"scan"]:
		if not has_capability(&"targeting" if action == &"lock" else action): continue
		var button := Button.new()
		button.text = (str(config.glyphs.get(action,"")) + " " + str(action)).to_upper()
		button.custom_minimum_size=Vector2(64,48)
		button.add_theme_font_override("font",view._font())
		button.add_theme_color_override("font_color",config.theme_ink)
		button.pressed.connect(func(): command(action))
		controls.add_child(button)
