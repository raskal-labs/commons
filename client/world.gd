extends Node3D

const SPEED := 3.6
const BOUNDS := 7.0
const SEATED_HEIGHT := 1.03

@onready var camera: Camera3D = $Camera
@onready var hall: Node3D = $HallRoom
@onready var chair: Node3D = $HallRoom/Chair
@onready var footprint: Node3D = $HallRoom/Footprint
@onready var ui: CanvasLayer = $Interface
@onready var avatars: Node3D = $Visitors

const TEST_ROOM = preload("res://c006-a-test-room.tscn")
var test_room: Node3D
var room: Dictionary = {}
var room_change_elapsed := 0.0
var wait_for_keys_up := false

const AVATAR = preload("res://avatar.gd")
const AVATARS = preload("res://avatar_catalog.gd")
var view_hands := preload("res://first_person_hands.gd").new()
var eye_height := 1.62
var outfit_to_send := {}


var browser_key := ""
var photos := preload("res://capture.gd").new()
var peer := WebSocketPeer.new()
var visitor_id := ""
var chair_revision := 0
var chair_preview: Dictionary = {}
var chair_request_id := ""
var occupant := ""
var visitors: Dictionary = {}
var touch_keys: Dictionary = {}
var name_to_send := ""
var key_to_send := ""
var waiting_for_join := false
var join_sent := false
var joining_elapsed := 0.0
var send_elapsed := 0.0
var yaw := 0.0
var pitch := -0.09
var placing := false
var dragging := false

func _ready() -> void:
	camera.rotation.x = pitch
	add_child(photos)
	photos.bind(camera, chair)
	camera.add_child(view_hands)
	view_hands.hide()
	ui.join_requested.connect(_connect_to_world)
	ui.accent_requested.connect(func(value: String) -> void: _send({"type": "profileAccent", "accent": value}))
	ui.accent_opened.connect(func() -> void:
		touch_keys.clear()
		dragging = false
		if placing:
			_toggle_place()
	)
	ui.room_requested.connect(_request_room)
	ui.place_requested.connect(_toggle_place)
	ui.seat_requested.connect(_toggle_seat)
	ui.chat_requested.connect(func(message: String) -> void: _send({"type": "chat", "text": message}))
	ui.direction_changed.connect(func(key: String, pressed: bool) -> void: touch_keys[key] = pressed)
	footprint.hide()
	if OS.has_feature("web"):
		_configure_web_display()
		get_viewport().size_changed.connect(_configure_web_display)
		browser_key = str(JavaScriptBridge.eval("""(() => {
			try {
				const storage = window.localStorage;
				let key = storage.getItem('commons.character-key.v1');
				if (!key) {
					key = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
					storage.setItem('commons.character-key.v1', key);
				}
				return key;
			} catch { return ''; }
		})()"""))
		var request := HTTPRequest.new()
		add_child(request)
		request.timeout = 6.0
		request.request_completed.connect(func(_result: int, code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
			if code == 200:
				var session = JSON.parse_string(body.get_string_from_utf8())
				if session is Dictionary:
					if session.get("proxySignIn") == true:
						ui.enable_proxy_sign_in()
					var profile = session.get("profile")
					if profile is Dictionary:
						ui.remember_character(str(profile.name), str(profile.model), int(profile.palette))
			request.queue_free()
		)
		var origin := str(JavaScriptBridge.eval("window.location.origin"))
		if request.request(origin + "/session", ["X-Commons-Player-Key: " + browser_key] if not browser_key.is_empty() else []) != OK:
			request.queue_free()

func _configure_web_display() -> void:
	var width := int(JavaScriptBridge.eval("window.innerWidth"))
	var height := int(JavaScriptBridge.eval("window.innerHeight"))
	var window := get_window()
	window.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	window.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_IGNORE
	window.content_scale_size = Vector2i(maxi(1, width), maxi(1, height))
	window.scaling_3d_scale = 0.75 if window.size.x > width * 1.5 else 1.0

func _connect_to_world(display_name: String, room_key: String, outfit: Dictionary) -> void:
	if waiting_for_join or not visitor_id.is_empty():
		return
	name_to_send = display_name
	key_to_send = room_key
	outfit_to_send = outfit
	join_sent = false
	joining_elapsed = 0.0
	peer = WebSocketPeer.new()
	peer.inbound_buffer_size = 262144
	var endpoint := "ws://127.0.0.1:43120/world"
	if OS.has_feature("web"):
		var origin := str(JavaScriptBridge.eval("window.location.origin"))
		endpoint = origin.replace("https://", "wss://").replace("http://", "ws://") + "/world"
	else:
		var configured := OS.get_environment("COMMONS_WS_URL").strip_edges()
		if not configured.is_empty():
			endpoint = configured
	if peer.connect_to_url(endpoint) != OK:
		key_to_send = ""
		ui.show_login("Cannot open a connection.")
		return
	waiting_for_join = true
	ui.set_connecting()

func _send(data: Dictionary) -> void:
	if room_change_elapsed > 0.0 and data.type != "changeRoom":
		return
	if not room.is_empty() and data.type != "join":
		data.visit = room.visit
	if peer.get_ready_state() == WebSocketPeer.STATE_OPEN:
		peer.send_text(JSON.stringify(data))

func _process(delta: float) -> void:
	if not waiting_for_join and visitor_id.is_empty():
		return
	peer.poll()
	match peer.get_ready_state():
		WebSocketPeer.STATE_OPEN:
			if not join_sent:
				var join := {"type": "join", "name": name_to_send, "token": key_to_send, "playerKey": browser_key}
				join.merge(outfit_to_send)
				_send(join)
				key_to_send = ""
				join_sent = true
			while peer.get_available_packet_count() > 0:
				var message = JSON.parse_string(peer.get_packet().get_string_from_utf8())
				if message is Dictionary:
					_receive(message)
		WebSocketPeer.STATE_CLOSED:
			var reason := peer.get_close_reason()
			_leave(reason if not reason.is_empty() else "Connection ended. Join again to reconnect.")
			return
	if waiting_for_join:
		joining_elapsed += delta
		if joining_elapsed > 12.0:
			_leave("The hall did not respond. Try again.")
		return
	if room_change_elapsed > 0.0:
		room_change_elapsed += delta
		if room_change_elapsed > 8.0:
			_leave("Room change timed out. Join again to return to the Hall.")
		return
	var start := camera.position
	_move(delta)
	photos.step(delta)
	var size := get_viewport().get_visible_rect().size
	view_hands.step(delta, start.distance_to(camera.position) / maxf(delta, .001), occupant == visitor_id, size.x / maxf(1, size.y))
	for entry in visitors.values():
		var avatar = entry.node
		var distance: float = avatar.position.distance_to(entry.target)
		avatar.position = avatar.position.lerp(entry.target, minf(1.0, delta * 14.0))
		avatar.rotation.y = lerp_angle(avatar.rotation.y, entry.yaw, minf(1.0, delta * 14.0))
		avatar.pose(entry.seated, distance * 14.0, delta)

func _leave(reason: String) -> void:
	if peer.get_ready_state() != WebSocketPeer.STATE_CLOSED:
		peer.close()
	waiting_for_join = false
	visitor_id = ""
	key_to_send = ""
	room = {}
	room_change_elapsed = 0.0
	_restore_hall()
	occupant = ""
	placing = false
	dragging = false
	touch_keys.clear()
	footprint.hide()
	for entry in visitors.values():
		entry.node.queue_free()
	visitors.clear()
	view_hands.hide()
	photos.leave_world()
	ui.show_login(reason)

func _request_room() -> void:
	if room.is_empty() or room_change_elapsed > 0.0:
		return
	room_change_elapsed = 0.001
	ui.show_room_loading()
	_send({"type": "changeRoom", "roomId": room.exit.roomId, "roomRevision": room.exit.roomRevision})

func _restore_hall() -> void:
	if test_room != null:
		remove_child(test_room)
		test_room.queue_free()
		test_room = null
		add_child(hall)

func _exit_tree() -> void:
	if is_instance_valid(hall) and hall.get_parent() == null:
		hall.free()

func _apply_room(message: Dictionary) -> bool:
	var next: Dictionary = message.get("room", {})
	match next.get("scene", "res://hall-room.tscn"):
		"res://hall-room.tscn":
			_restore_hall()
		"res://c006-a-test-room.tscn":
			if test_room != null or next.get("roomId") != "c006-a-test-only" or next.get("roomRevision") != "layout-1":
				_leave("The test room revision is unavailable.")
				return false
			test_room = TEST_ROOM.instantiate()
			remove_child(hall)
			add_child(test_room)
		_:
			_leave("This room scene is unavailable.")
			return false
	room = next
	room_change_elapsed = 0.0
	placing = false
	dragging = false
	occupant = ""
	chair_request_id = ""
	touch_keys.clear()
	wait_for_keys_up = true
	send_elapsed = 0.0
	footprint.hide()
	for entry in visitors.values():
		avatars.remove_child(entry.node)
		entry.node.queue_free()
	visitors.clear()
	chair_preview = message.get("chairPreview", {})
	if message.chair is Dictionary:
		_apply_chair(message.chair)
	_set_camera(message.self)
	for player in message.players:
		_show_player(player)
	ui.configure_room(room, test_room != null)
	ui.show_world(message.chat)
	_refresh_ui()
	return true

func _receive(message: Dictionary) -> void:
	match message.get("type"):
		"welcome":
			visitor_id = message.self.id
			waiting_for_join = false
			if not _apply_room(message):
				return
			ui.setup_accent(message.get("profileAccent") == 1, message.self.get("accent"))
			var model := str(message.self.get("model", "court-visitor"))
			var palette := int(message.self.get("palette", 0))
			ui.outfit_changed = false
			if message.self.has("characterId"):
				ui.remember_character(str(message.self.name), model, palette)
			view_hands.style(model, palette)
			view_hands.show()
			if room.is_empty():
				photos.enter_world(str(message.get("captureToken", "")), palette, model)
			_refresh_ui()
		"roomChanged":
			if room_change_elapsed > 0.0:
				photos.leave_world()
				_apply_room(message)
		"roomChangeRejected":
			if room_change_elapsed > 0.0:
				room_change_elapsed = 0.0
				ui.finish_room_loading()
			ui.show_notice(message.reason)
		"chair":
			var was_seated := occupant == visitor_id
			_apply_chair(message.chair)
			if occupant == visitor_id:
				camera.position = Vector3(chair.position.x, SEATED_HEIGHT + (eye_height - 1.62) * .65, chair.position.z)
			elif was_seated:
				camera.position = Vector3(chair.position.x, eye_height, minf(BOUNDS, chair.position.z + 0.8))
			_refresh_ui()
		"player":
			if message.player.id != visitor_id:
				_show_player(message.player)
				_refresh_ui()
		"left":
			if visitors.has(message.id):
				visitors[message.id].node.queue_free()
				visitors.erase(message.id)
				_refresh_ui()
		"chat":
			ui.add_message(message.entry)
		"profileAccentAck":
			ui.accent_result(message)
		"chairAck":
			if chair_request_id.is_empty() or message.get("requestId") != chair_request_id:
				return
			chair_request_id = ""
			match message.get("status"):
				"committed", "replayed":
					pass
				"occupied":
					ui.show_notice("The chair is occupied.")
				"stale_revision":
					ui.show_notice("The chair changed. Pick a spot again.")
				"no_change":
					ui.show_notice("The chair is already there.")
				_:
					ui.show_notice("Could not save the chair position.")
		"notice":
			ui.show_notice(message.reason)

func _set_camera(player: Dictionary) -> void:
	eye_height = float(AVATARS.model(str(player.get("model", "court-visitor"))).eyeHeight)
	camera.position = Vector3(player.x, eye_height, player.z)
	yaw = player.yaw
	pitch = -0.09
	camera.rotation = Vector3(pitch, yaw, 0)

func _apply_chair(state: Dictionary) -> void:
	chair.position = Vector3(state.x, 0, state.z)
	chair_revision = int(state.revision)
	occupant = "" if state.occupant == null else str(state.occupant)
	if not occupant.is_empty():
		placing = false
		footprint.hide()

func _show_player(player: Dictionary) -> void:
	var target := Vector3(player.x, 0, player.z)
	if not visitors.has(player.id):
		var avatar := AVATAR.new()
		avatars.add_child(avatar)
		avatar.position = target
		avatar.rotation.y = float(player.yaw)
		avatar.style(str(player.name), int(player.get("palette", absi(str(player.id).hash()) % 6)), str(player.get("model", "court-visitor")))
		visitors[player.id] = {"node": avatar, "name": str(player.name)}
	var entry: Dictionary = visitors[player.id]
	entry.target = target
	entry.yaw = float(player.yaw)
	entry.seated = bool(player.get("seated", false))

func _refresh_ui() -> void:
	var other_name := ""
	if visitors.has(occupant):
		other_name = visitors[occupant].name
	ui.update_room(visitors.size() + 1, placing, occupant == visitor_id, not occupant.is_empty(), other_name)

func _toggle_place() -> void:
	if test_room != null or room_change_elapsed > 0.0 or visitor_id.is_empty() or not occupant.is_empty() or photos.flying() or photos.locked_view():
		return
	placing = not placing
	footprint.hide()
	_refresh_ui()

func _toggle_seat() -> void:
	if test_room != null or room_change_elapsed > 0.0 or visitor_id.is_empty():
		return
	if occupant == visitor_id:
		_send({"type": "stand"})
	else:
		_send({"type": "sit"})

func _floor_point(screen: Vector2) -> Variant:
	var origin := camera.project_ray_origin(screen)
	var direction := camera.project_ray_normal(screen)
	var point = Plane(Vector3.UP, 0).intersects_ray(origin, direction)
	if point == null or absf(point.x) > 6.4 or absf(point.z) > 6.4 or Vector2(point.x, point.z).length() < 2.1:
		return null
	return point

func _unhandled_input(event: InputEvent) -> void:
	if visitor_id.is_empty() or room_change_elapsed > 0.0 or ui.accent_is_open():
		return
	if event.is_action_pressed("ui_cancel") and placing:
		_toggle_place()
		get_viewport().set_input_as_handled()
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if placing and event.pressed:
			var point = _floor_point(event.position)
			if point != null:
				var action := {"type": "place", "x": point.x, "z": point.z, "revision": chair_revision}
				if not chair_preview.is_empty():
					chair_request_id = Crypto.new().generate_random_bytes(16).hex_encode()
					action["requestId"] = chair_request_id
					action.merge(chair_preview)
				_send(action)
				_toggle_place()
			else:
				ui.show_notice("Choose open floor inside the hall.")
		elif not placing:
			dragging = event.pressed
	elif event is InputEventMouseMotion:
		if not Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
			dragging = false
		if placing:
			var point = _floor_point(event.position)
			footprint.visible = point != null
			if point != null:
				footprint.position = point + Vector3(0, 0.025, 0)
		elif dragging and photos.flying():
			photos.turn(event.relative)
		elif dragging and not photos.locked_view():
			yaw = wrapf(yaw - event.relative.x * 0.004, -PI, PI)
			pitch = clampf(pitch - event.relative.y * 0.004, -1.25, 1.07)
			camera.rotation = Vector3(pitch, yaw, 0)

func _move(delta: float) -> void:
	if wait_for_keys_up:
		for key in [KEY_W, KEY_A, KEY_S, KEY_D, KEY_UP, KEY_LEFT, KEY_DOWN, KEY_RIGHT]:
			if Input.is_physical_key_pressed(key):
				return
		wait_for_keys_up = false
	if ui.accent_is_open() or photos.typing() or photos.locked_view() or ui.is_chat_open() or get_viewport().gui_get_focus_owner() is LineEdit:
		return
	var forward := int(Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP) or touch_keys.get("forward", false))
	forward -= int(Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN) or touch_keys.get("back", false))
	var right := int(Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT) or touch_keys.get("right", false))
	right -= int(Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT) or touch_keys.get("left", false))
	if photos.flying():
		photos.fly(Vector2(right, forward), delta)
		return
	if occupant == visitor_id:
		return
	if forward or right:
		var direction := Vector3(right, 0, -forward).normalized().rotated(Vector3.UP, yaw)
		var next := camera.position + direction * SPEED * minf(delta, 0.05)
		var bounds := BOUNDS if test_room == null else 4.0
		next.x = clampf(next.x, -bounds, bounds)
		next.z = clampf(next.z, -bounds, bounds)
		if test_room != null or Vector2(next.x, next.z).length() > 1.55:
			camera.position = next
	send_elapsed += delta
	if send_elapsed >= 0.09 and (forward or right or dragging):
		send_elapsed = 0.0
		_send({"type": "move", "x": camera.position.x, "z": camera.position.z, "yaw": yaw})
