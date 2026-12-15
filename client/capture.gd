extends Node

signal associate_requested(capture_id: String)
signal camera_closed
signal sound_event(event: String)

var bridge: JavaScriptObject
var callback: JavaScriptObject
var player_camera: Camera3D
var chair: Node3D
var finder: Camera3D
const AVATAR = preload("res://avatar.gd")
const AVATARS = preload("res://avatar_catalog.gd")
var local_avatar
var mode := "player"
var tripod: Variant
var tripod_preview := false
var busy := false
var visit_token := ""
var fixture_visit := false
const CAMERA_RELEASED := false # No gameplay camera item has been released yet.
var capture_allowed := false
var capture_visible := false

func has_draft() -> bool:
	return bridge != null and bool(bridge.hasDraft())

func reviewing() -> bool:
	return bridge != null and bool(bridge.reviewing())

func survey_state(state: Dictionary) -> void:
	if bridge != null: bridge.survey(JSON.stringify(state))

func close_camera() -> void:
	if bridge != null: bridge.closeBasic()

func protect_draft() -> void:
	if bridge != null: bridge.protectDraft()

func show_camera(visible: bool) -> void:
	visible = visible and capture_allowed
	if bridge == null or visible == capture_visible:
		return
	capture_visible = visible
	if not visible:
		_set_mode("player")
	bridge.show(visible, visit_token, fixture_visit)

func optical_camera(name: String) -> void:
	if bridge != null:
		bridge.optical(name)

func basic_camera() -> void:
	if bridge != null and capture_visible:
		_set_mode("player")
		bridge.modeChanged("player", "")
		bridge.openBasic()

func bind(camera: Camera3D, mount: Node3D) -> void:
	if not OS.has_feature("web"):
		return
	bridge = JavaScriptBridge.get_interface("commonsCapture")
	if bridge == null:
		return
	player_camera = camera
	chair = mount
	finder = Camera3D.new()
	finder.fov = player_camera.fov
	finder.cull_mask = player_camera.cull_mask & ~AVATARS.VIEW_LAYER
	player_camera.get_parent().add_child(finder)
	local_avatar = AVATAR.new()
	player_camera.get_parent().add_child(local_avatar)
	local_avatar.hide()
	callback = JavaScriptBridge.create_callback(_command)
	bridge.bind(callback)

func enter_world(token: String, palette: int, model: String, fixture := false, synthetic_camera := false) -> void:
	if bridge != null:
		local_avatar.style("", palette, model)
		visit_token = token
		fixture_visit = fixture
		capture_allowed = preload("res://feature_policy.gd").OPTICAL_ENABLED and (CAMERA_RELEASED or (fixture and synthetic_camera))
		show_camera(true)

func leave_world() -> void:
	if bridge != null:
		bridge.endVisit()
		_set_mode("player")
		tripod = null
		show_camera(false)
		capture_allowed = false
		visit_token = ""

func typing() -> bool:
	return bridge != null and bool(bridge.typing())

func locked_view() -> bool:
	return tripod_preview

func owns_view() -> bool:
	return tripod_preview or mode == "debug" or mode == "selfie"

func flying() -> bool:
	return mode == "debug"

func step(delta: float) -> void:
	if is_instance_valid(local_avatar) and local_avatar.visible:
		local_avatar.global_position = Vector3(player_camera.position.x, 0, player_camera.position.z)
		local_avatar.rotation.y = player_camera.rotation.y
		local_avatar.pose(player_camera.position.y < 1.3, 0.0, delta)
	if tripod_preview:
		finder.global_transform = _tripod_transform()
	if mode == "selfie":
		var actor := Vector3(player_camera.position.x, 0.0, player_camera.position.z)
		var heading := Vector3(0, 0, -1).rotated(Vector3.UP, player_camera.rotation.y)
		finder.global_position = actor + heading * 2.6 + Vector3(0, 1.66, 0)
		finder.look_at(actor + Vector3(0, .95, 0))

func fly(input: Vector2, delta: float) -> void:
	if input.length_squared() == 0:
		return
	finder.position += Vector3(input.x, 0, -input.y).normalized().rotated(Vector3.UP, finder.rotation.y) * minf(delta, .05) * 3.6
	finder.position.x = clampf(finder.position.x, -7.35, 7.35)
	finder.position.z = clampf(finder.position.z, -7.35, 7.35)

func turn(relative: Vector2) -> void:
	finder.rotation.y = wrapf(finder.rotation.y - relative.x * 0.004, -PI, PI)
	finder.rotation.x = clampf(finder.rotation.x - relative.y * 0.004, -1.45, 1.45)

func _tripod_transform() -> Transform3D:
	var transform: Transform3D = tripod.transform
	if tripod.chair:
		transform.origin += chair.global_position
	return transform

func _set_mode(value: String) -> void:
	tripod_preview = false
	if value == "debug":
		finder.global_transform = player_camera.global_transform
	if value == "tripod" and tripod == null:
		tripod = {"transform": finder.global_transform if mode == "debug" else player_camera.global_transform, "chair": false}
	mode = value
	if mode == "debug" or mode == "selfie":
		local_avatar.show()
		if mode == "selfie":
			step(0.0)
		finder.make_current()
		finder.reset_physics_interpolation()
	else:
		local_avatar.hide()
		player_camera.make_current()

func _command(args: Array) -> void:
	if not preload("res://feature_policy.gd").OPTICAL_ENABLED: return
	if args.is_empty():
		return
	var action: String = str(args[0])
	if action == "sound":
		if args.size() == 2 and str(args[1]) in ["camera.opened", "camera.closed", "camera.save_started", "camera.saved", "camera.save_failed", "camera.retake", "camera.discard", "camera.gallery_opened", "camera.gallery_closed", "camera.gallery_failed", "camera.photo_opened"]:
			sound_event.emit(str(args[1]))
		return
	if busy:
		return
	match action:
		"closed":
			camera_closed.emit()
		"associate":
			associate_requested.emit(str(args[1]))
		"mode":
			_set_mode(str(args[1]))
		"tripod":
			tripod = {"transform": finder.global_transform if mode == "debug" else player_camera.global_transform, "chair": false}
			_set_mode("tripod")
			bridge.modeChanged("tripod", "Camera fixed here. Walk into the frame, then save.")
		"mount":
			var transform := finder.global_transform if mode == "debug" else player_camera.global_transform
			transform.origin = Vector3(0, 1.48, 0)
			tripod = {"transform": transform, "chair": true}
			_set_mode("tripod")
			bridge.modeChanged("tripod", "Camera mounted on the movable chair. It follows the chair.")
		"preview":
			if mode == "tripod" and tripod != null:
				tripod_preview = not tripod_preview
				local_avatar.visible = tripod_preview
				if tripod_preview:
					step(0.0)
					finder.make_current()
				else:
					player_camera.make_current()
				bridge.finderChanged(tripod_preview)
		"height":
			if flying():
				finder.position.y = clampf(finder.position.y + float(args[1]), 0.2, 4.8)
		"capture":
			_capture(bool(args[1]))

func _capture(high: bool) -> void:
	busy = true
	sound_event.emit("camera.shutter")
	var capture_mode := mode
	var active_view := get_viewport().get_camera_3d()
	var transform := active_view.global_transform if capture_mode == "player" and active_view != null else player_camera.global_transform
	var anchor := ""
	if capture_mode == "debug" or capture_mode == "selfie":
		transform = finder.global_transform
	elif capture_mode == "tripod" and tripod != null:
		transform = _tripod_transform()
		if tripod.chair:
			anchor = "founding-hall.chair"
	var source_size := get_viewport().get_visible_rect().size
	var scale := (1920.0 if high else 1280.0) / maxf(source_size.x, source_size.y)
	var capture_view := SubViewport.new()
	capture_view.size = Vector2i(source_size * scale).max(Vector2i(2, 2))
	capture_view.world_3d = player_camera.get_world_3d()
	capture_view.render_target_update_mode = SubViewport.UPDATE_DISABLED
	add_child(capture_view)
	var lens := Camera3D.new()
	lens.fov = player_camera.fov
	lens.cull_mask = finder.cull_mask
	if capture_mode == "player":
		lens.cull_mask = active_view.cull_mask if active_view != null else player_camera.cull_mask
	lens.cull_mask &= ~AVATARS.VIEW_LAYER
	lens.cull_mask &= ~preload("res://target_projection.gd").LAYER
	lens.near = player_camera.near
	lens.far = player_camera.far
	capture_view.add_child(lens)
	lens.global_transform = transform
	lens.make_current()
	capture_view.render_target_update_mode = SubViewport.UPDATE_ONCE
	var restore_avatar: bool = local_avatar.visible
	local_avatar.visible = capture_mode != "player"
	if local_avatar.visible:
		step(0.0)
	await RenderingServer.frame_post_draw
	var image := capture_view.get_texture().get_image()
	local_avatar.visible = restore_avatar
	capture_view.queue_free()
	busy = false
	if image == null or image.is_empty():
		sound_event.emit("camera.capture_failed")
		bridge.failed("The camera did not return an image. Try again.")
		return
	var bytes := image.save_png_to_buffer() if high else image.save_jpg_to_buffer(0.84)
	if bytes.is_empty():
		sound_event.emit("camera.capture_failed")
		bridge.failed("The image could not be encoded.")
		return
	sound_event.emit("camera.preview_ready")
	var euler := transform.basis.get_euler()
	bridge.upload(Marshalls.raw_to_base64(bytes), "image/png" if high else "image/jpeg",
		JSON.stringify({"position": [transform.origin.x, transform.origin.y, transform.origin.z],
			"rotationRadians": [euler.x, euler.y, euler.z], "mount": anchor}))
