extends Node3D

const GENESIS_NAV := preload("res://genesis-release/navigation.gd")
const RELEASE := preload("res://native/release.gd")
var native_auth: Node
var recovery := preload("res://native/recovery.gd").new()

const SPEED := 3.6
const BOUNDS := 7.0
const SEATED_HEIGHT := 1.03
const THIRD_AVATAR_LAYER := 1 << 18

@onready var camera: Camera3D = $Camera
@onready var hall: Node3D = $HallRoom
@onready var chair: Node3D = $HallRoom/Chair
@onready var footprint: Node3D = $HallRoom/Footprint
@onready var ui: CanvasLayer = $Interface
@onready var avatars: Node3D = $Visitors

const TEST_ROOM = preload("res://c006-a-test-room.tscn")
const GARDEN_ROOM := "res://garden-fixture/garden-room.tscn"
const GENESIS_ROOM := "res://garden/summer_evening_review.tscn"
const GENESIS_PRESENTATION = preload("res://genesis-release/presentation.gd")
var test_room: Node3D
var garden_seated := false
var third_person := false
var third_camera := Camera3D.new()
var local_avatar: Node3D
var focus_blocked := false
var stick_rearm := false
var arrow_rearm := false
var held_discrete: Dictionary = {}
var discrete_rearm: Dictionary = {}
var window_focused := true

const PASSAGE = preload("res://passage.gd")
const FEATURES = preload("res://feature_policy.gd")
const OPTICAL = preload("res://optical.gd")
var passage: Node3D
var phase := ""
var passage_id := ""
var companion_enabled := false
var phone_walk := Vector2.ZERO
var phone_look := Vector2.ZERO
var phone_buttons := 0
var phone_until := 0
var phone_rearm := true
var local_priority_until := 0
var phone_hold := 0
var effect_clock := 0.0
var travel_view := false
var receipt_view := false
var item: Dictionary = {}
var lowered := false
var offer_shown := false
var reduced_motion := false
var equipment_audio := true
const GRAPHICS_PROFILES := ["Automatic", "Phone", "Desktop", "TV / Streaming", "Performance", "Quality"]
const GRAPHICS_SCALES := [0, 50, 65, 75, 85, 100]
const GRAPHICS_FPS := [-1, 30, 60, 120, 0]
var interface_preferences: Dictionary = {}
var display_mode := "Automatic"
var launch_window_mode := Window.MODE_WINDOWED
var graphics_profile := "Automatic"
var graphics_scale_override := 0
var graphics_fps_override := -1
var sound_events = preload("res://sound_events.gd").new()
var tint := .08
var touch_mode := 0
var targeting = preload("res://target_state.gd").new()
var target_projection = preload("res://target_projection.gd").new()
var target_candidates: Dictionary = {}
const ROUTE = preload("res://navigation_route.gd")
var survey_route := PackedVector3Array()
var accent_draft_text := ""
var accent_draft_next := ""
var active_tool := ""
var scan_audio_pending := false
var survey: Dictionary = {}
var synthetic_specimen: Node3D
var target_elapsed := 0.0
var bench_nodes: Array[Node] = []
var mouse_pending := false
var mouse_origin := Vector2.ZERO
var mouse_distance := 0.0
var mouse_target := ""
var touch_targets = preload("res://interaction_targets.gd").new()
var garden_tap_seats: Array = preload("res://interaction-seats.json").data.seats
var local_speed := 0.0
var hold_action := ""
var hold_started := 0
var held_radial := false
var near_stone := false
var hall_seated := false
var remote_passages := {}

func _in_garden() -> bool:
	return room.get("scene") in [GARDEN_ROOM, GENESIS_ROOM]

func _seated() -> bool:
	return garden_seated if _in_garden() else hall_seated if room.has("tableSeats") else occupant == visitor_id and not visitor_id.is_empty()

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
var touch_walk := Vector2.ZERO
var touch_look_dirty := false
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
	launch_window_mode = get_window().mode
	photos.sound_event.connect(func(event: String) -> void: sound_events.publish(event))
	camera.rotation.x = pitch
	camera.fov = 76.0 if ui.compact_mobile else 70.0
	add_child(photos)
	add_child(target_projection)
	third_camera.fov = camera.fov
	camera.cull_mask &= ~THIRD_AVATAR_LAYER
	photos.bind(camera, chair)
	photos.camera_closed.connect(func() -> void: active_tool = "")
	photos.associate_requested.connect(func(id: String) -> void:
		if room.get("scouterFixture", false) and survey.get("scanned", false): _send({"type":"surveyAttach", "captureId":id})
	)
	add_child(third_camera)
	local_avatar = AVATAR.new()
	add_child(local_avatar)
	local_avatar.hide()
	Input.joy_connection_changed.connect(func(_device: int, _connected: bool) -> void:
		_clear_input()
		_clear_targets()
		ui.refresh_prompts()
	)
	ui.view_requested.connect(_toggle_view)
	camera.add_child(view_hands)
	view_hands.hide()
	ui.join_requested.connect(_connect_to_world)
	ui.accent_requested.connect(func(value: String) -> void: _send({"type": "profileAccent", "accent": value}))
	ui.accent_opened.connect(func() -> void:
		_clear_input()
		if placing:
			_toggle_place()
	)
	ui.room_requested.connect(_request_room)
	ui.review_action.connect(_review_action)
	ui.launcher_focused.connect(func(_index: int) -> void:
		_save_interface_settings()
		sound_events.publish("ui.focus_changed")
	)
	ui.review_hold.connect(func(action: String, pressed: bool) -> void:
		_set_input_hint("touch")
		_hold_input(action, pressed)
	)
	ui.place_requested.connect(_toggle_place)
	ui.seat_requested.connect(_toggle_seat)
	ui.chat_requested.connect(func(message: String) -> void: _send({"type": "chat", "text": message}))
	ui.touch_move.connect(func(value: Vector2) -> void:
		touch_walk = value if not _input_blocked() else Vector2.ZERO
		if not touch_walk.is_zero_approx():
			_set_input_hint("touch")
	)
	ui.touch_look.connect(func(delta: Vector2) -> void:
		if not _input_blocked():
			_look(delta)
			_set_input_hint("touch")
			touch_look_dirty = true
	)
	ui.gestures.allowed = func() -> bool:
		return ui.touch_enabled and not _input_blocked() and not visitor_id.is_empty() and room_change_elapsed <= 0 and not placing and not photos.owns_view()
	ui.tab_allowed = func() -> bool:
		return window_focused and phase.is_empty() and room_change_elapsed <= 0 and item.has("itemId") and not item.get("pendingReceipt", false) and not photos.owns_view() and not photos.typing() and not photos.locked_view() and not ui.room_confirm.visible and not get_viewport().gui_get_focus_owner() is LineEdit
	ui.gestures.pick = _pick_target
	ui.touch_target.connect(_act_touch_target)
	ui.touch_interact.connect(func() -> void:
		if not _input_blocked() and not visitor_id.is_empty():
			_interact()
	)
	ui.direction_changed.connect(func(key: String, pressed: bool) -> void:
		if pressed and not _input_blocked():
			_set_input_hint("touch")
			touch_keys[key] = true
		else:
			touch_keys.erase(key)
	)
	footprint.hide()
	_load_interface_settings()
	_apply_display_preferences()
	_apply_graphics_preferences()
	get_viewport().size_changed.connect(_apply_graphics_preferences)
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
					if _is_tv():
						if not profile is Dictionary:
							ui.name_field.text = "Resident"
						ui.call_deferred("_submit_join")
			request.queue_free()
		)
		var origin := str(JavaScriptBridge.eval("window.location.origin + (window.location.pathname.startsWith('/tv/') ? '/tv' : '')"))
		if request.request(origin + "/session", ["X-Commons-Player-Key: " + browser_key] if not browser_key.is_empty() else []) != OK:
			request.queue_free()
	elif not OS.has_feature("editor") or not OS.get_environment("COMMONS_NATIVE_ORIGIN").is_empty():
		native_auth = preload("res://native/auth.gd").new()
		add_child(native_auth)
		ui.enable_proxy_sign_in()
		ui.join_button.text = "Sign in and enter"
		ui.connection_note.text = "Sign in through your system browser. Session stays in memory; sign in again after quitting."
		native_auth.failed.connect(func(message: String) -> void: ui.show_login(message))
		native_auth.signed_in.connect(func() -> void: _connect_to_world(name_to_send, "", outfit_to_send))

func _configure_web_display() -> void:
	var width := int(JavaScriptBridge.eval("window.innerWidth"))
	var height := int(JavaScriptBridge.eval("window.innerHeight"))
	var window := get_window()
	window.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	window.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_IGNORE
	window.content_scale_size = Vector2i(maxi(1, width), maxi(1, height))
	_apply_graphics_preferences()
	camera.fov = 76.0 if ui.compact_mobile else 70.0
	third_camera.fov = camera.fov
	JavaScriptBridge.eval("window.commonsDisplay && window.commonsDisplay.record(%s)" % JSON.stringify({"logical": [width, height], "window": [window.size.x, window.size.y], "scale3d": window.scaling_3d_scale, "fov": camera.fov, "touch": ui.compact_mobile}))

static func _graphics_auto(web: bool, tv: bool, phone: bool, backing_width: int, css_width: int) -> Vector2i:
	if tv: return Vector2i(75, 60)
	if phone: return Vector2i(65, 60)
	if not web: return Vector2i(75, 60)
	return Vector2i(75 if backing_width > maxi(1, css_width) * 1.5 else 100, 60)

func _graphics_defaults() -> Vector2i:
	match graphics_profile:
		"Phone": return Vector2i(65, 60)
		"Desktop": return Vector2i(100, 60)
		"TV / Streaming": return Vector2i(75, 60)
		"Performance": return Vector2i(50, 30)
		"Quality": return Vector2i(100, 60)
	var web := OS.has_feature("web")
	var css_width := int(JavaScriptBridge.eval("window.innerWidth")) if web else get_window().size.x
	return _graphics_auto(web, _is_tv(), ui.compact_mobile, get_window().size.x, css_width)

func _graphics_effective() -> Vector2i:
	var defaults := _graphics_defaults()
	return Vector2i(graphics_scale_override if graphics_scale_override > 0 else defaults.x, graphics_fps_override if graphics_fps_override >= 0 else defaults.y)

func _apply_graphics_preferences() -> void:
	var values := _graphics_effective()
	get_window().scaling_3d_scale = values.x / 100.0
	Engine.max_fps = values.y

func _apply_display_preferences() -> void:
	if OS.has_feature("web"): return
	match display_mode:
		"Windowed": get_window().mode = Window.MODE_WINDOWED
		"Fullscreen": get_window().mode = Window.MODE_FULLSCREEN
		_: get_window().mode = launch_window_mode

func _graphics_menu() -> void:
	var values := _graphics_effective()
	ui.review_panel("graphics", "Graphics", "3D render scale and frame cap. HUD stays at output resolution.")
	ui.review_choice("Profile: " + graphics_profile, "graphicsProfile")
	ui.review_choice("Render scale: %d%%" % values.x + (" (auto)" if graphics_scale_override == 0 else ""), "graphicsScale")
	ui.review_choice("FPS limit: " + ("Unlimited" if values.y == 0 else str(values.y)) + (" (auto)" if graphics_fps_override == -1 else ""), "graphicsFps")
	ui.review_choice("Reset graphics defaults", "graphicsReset")
	ui.review_choice("Back to settings", "options")

func _connect_to_world(display_name: String, room_key: String, outfit: Dictionary) -> void:
	if waiting_for_join or not visitor_id.is_empty():
		return
	name_to_send = display_name
	key_to_send = room_key
	outfit_to_send = outfit
	if native_auth != null and not native_auth.valid():
		ui.set_connecting()
		ui.connection_note.text = "Complete sign-in in your system browser."
		native_auth.begin()
		return
	join_sent = false
	joining_elapsed = 0.0
	peer = WebSocketPeer.new()
	peer.inbound_buffer_size = 262144
	var endpoint := "ws://127.0.0.1:43120/world"
	if OS.has_feature("web"):
		var origin := str(JavaScriptBridge.eval("window.location.origin + (window.location.pathname.startsWith('/tv/') ? '/tv' : '')"))
		endpoint = origin.replace("https://", "wss://").replace("http://", "ws://") + "/world"
	else:
		if native_auth != null:
			endpoint = native_auth.origin.replace("https://", "wss://") + "/world"
			peer.handshake_headers = PackedStringArray(["Authorization: Bearer " + native_auth.session])
		else:
			var configured := OS.get_environment("COMMONS_WS_URL").strip_edges()
			if not configured.is_empty(): endpoint = configured
	if peer.connect_to_url(endpoint, native_auth.tls_options() if native_auth != null else null) != OK:
		key_to_send = ""
		ui.show_login("Cannot open a connection.")
		return
	waiting_for_join = true
	ui.set_connecting()

func _send(data: Dictionary) -> void:
	if not FEATURES.wire_allowed(str(data.get("type", ""))): return
	if room_change_elapsed > 0.0 and data.type != "changeRoom":
		return
	if not room.is_empty() and data.type != "join":
		data.visit = room.visit
	if peer.get_ready_state() == WebSocketPeer.STATE_OPEN:
		peer.send_text(JSON.stringify(data))

func _process(delta: float) -> void:
	_observe_sound()
	if native_auth != null and recovery.step(delta):
		_connect_to_world(name_to_send, "", outfit_to_send)
	if not waiting_for_join and visitor_id.is_empty():
		return
	peer.poll()
	match peer.get_ready_state():
		WebSocketPeer.STATE_OPEN:
			if not join_sent:
				var join := {"type": "join", "name": name_to_send, "token": key_to_send, "playerKey": browser_key}
				join.protocol = RELEASE.PROTOCOL
				join.build = RELEASE.BUILD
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
			if native_auth != null and peer.get_close_code() == 4003: native_auth.invalidate()
			var reconnect := native_auth != null and recovery.disconnected(peer.get_close_code(), native_auth.valid())
			_leave(reason if not reason.is_empty() else "Connection ended. Join again to reconnect.")
			if reconnect: ui.connection_note.text = "Connection lost. Reconnecting (%d/5)…" % recovery.attempts
			elif native_auth != null and recovery.attempts >= 5:
				native_auth.invalidate()
				ui.connection_note.text = "Could not reconnect. Check the network and server, then sign in again."
			return
	if waiting_for_join:
		joining_elapsed += delta
		if joining_elapsed > 12.0:
			_leave("The hall did not respond. Try again.")
		return
	_step_review(delta)
	if room_change_elapsed > 0.0:
		room_change_elapsed += delta
		if room_change_elapsed > 8.0:
			_leave("Travel timed out. Reconnect.")
		return
	_step_player(delta)

func _step_player(delta: float) -> void:
	if phone_until != 0 and Time.get_ticks_msec() >= phone_until:
		_reset_phone()
	var start := camera.position
	_step_targets(delta)
	_move(delta)
	# Horizontal displacement measures realised movement, including bounds and seat blocking.
	local_speed = Vector2(camera.position.x - start.x, camera.position.z - start.z).length() / maxf(delta, .001)
	photos.step(delta)
	var size := get_viewport().get_visible_rect().size
	_update_view(delta)
	if room.get("scene") == GENESIS_ROOM:
		GENESIS_PRESENTATION.reflect(test_room, get_viewport().get_camera_3d(), ui.compact_mobile)
	var heading_camera := get_viewport().get_camera_3d()
	if heading_camera != null:
		ui.update_local_heading(-heading_camera.global_transform.basis.z, lowered and not photos.owns_view() and not photos.busy and phase.is_empty())
	view_hands.step(delta, start.distance_to(camera.position) / maxf(delta, .001), _seated(), size.x / maxf(1, size.y), false)
	for entry in visitors.values():
		var avatar = entry.node
		var before: Vector3 = avatar.position
		avatar.position = avatar.position.lerp(entry.target, minf(1.0, delta * 14.0))
		avatar.rotation.y = lerp_angle(avatar.rotation.y, entry.yaw, minf(1.0, delta * 14.0))
		avatar.pose(entry.seated, before.distance_to(avatar.position) / maxf(delta, .001), delta)

func _leave(reason: String) -> void:
	if not visitor_id.is_empty(): sound_events.publish("session.left")
	_clear_survey()
	_clear_targets()
	if peer.get_ready_state() != WebSocketPeer.STATE_CLOSED:
		peer.close()
	waiting_for_join = false
	visitor_id = ""
	key_to_send = ""
	_reset_passage()
	phase = ""
	item = {}
	OPTICAL.wear(local_avatar, {})
	lowered = false
	offer_shown = false
	ui.optical_tint.color.a = 0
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
	third_person = false
	local_avatar.hide()
	_clear_input()
	photos.leave_world()
	camera.make_current()
	ui.show_login(reason)
	sound_events.reset()

func _request_room() -> void:
	if room.is_empty() or room_change_elapsed > 0.0:
		return
	room_change_elapsed = 0.001
	sound_events.publish("room.change_requested")
	_clear_input()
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
	_reset_passage()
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
		GENESIS_ROOM:
			if test_room != null or next.get("roomId") != "genesis-garden" \
					or next.get("roomRevision") != "server-export-1-compatibility":
				_leave("The Genesis Garden revision is unavailable.")
				return false
			if next.get("navigation", {}).get("revision", "") != GENESIS_NAV.REVISION or next.get("navigation", {}).get("sha256", "") != GENESIS_NAV.digest():
				_leave("The Genesis Garden navigation revision is unavailable.")
				return false
			test_room = GENESIS_PRESENTATION.instantiate()
			if test_room == null:
				_leave("The verified Genesis Garden scene could not load.")
				return false
			remove_child(hall)
			add_child(test_room)
			GENESIS_PRESENTATION.attach(test_room, camera)
		GARDEN_ROOM:
			if test_room != null or next.get("roomId") != "c006-b2b-garden-review-only" \
					or next.get("roomRevision") != "stephen-pr2-fixture-1" or not ResourceLoader.exists(GARDEN_ROOM):
				_leave("The Garden fixture revision is unavailable.")
				return false
			test_room = load(GARDEN_ROOM).instantiate()
			test_room.set_script(load("res://garden-fixture/assembly.gd"))
			remove_child(hall)
			add_child(test_room)
		_:
			_leave("This room scene is unavailable.")
			return false
	_clear_survey()
	_clear_targets()
	touch_targets.faces.clear()
	room = next
	hall_seated = false
	garden_seated = false
	room_change_elapsed = 0.0
	placing = false
	dragging = false
	occupant = ""
	chair_request_id = ""
	_clear_input()
	send_elapsed = 0.0
	footprint.hide()
	for entry in visitors.values():
		avatars.remove_child(entry.node)
		entry.node.queue_free()
	visitors.clear()
	chair_preview = message.get("chairPreview", {})
	if message.chair is Dictionary:
		_apply_chair(message.chair)
	if room.has("tableSeats"):
		chair.position = Vector3(0, 0, 2.27)
	_set_camera(message.self)
	for player in message.players:
		_show_player(player)
	ui.configure_room(room, test_room != null)
	ui.show_world(message.chat)
	if room.has("stone"):
		passage = PASSAGE.new()
		add_child(passage)
		passage.mount(room.stone, float(room.stone.ground))
		if room.stone.get("table", false):
			passage.stone.visible = bool(room.stone.get("revealed", false))
		near_stone = _near_passage()
	_apply_survey(message.get("survey", {}))
	_refresh_ui()
	sound_events.publish("room.entered")
	return true

func _receive(message: Dictionary) -> void:
	match message.get("type"):
		"companionControls":
			_companion_controls(message.get("state"))
		"companionCode":
			if ui.menu_kind == "pairPhone":
				ui.review_panel("pairPhone", "Pair phone", "Open /controller with the same account. This code is single-use and expires in one minute.")
				sound_events.publish("companion.pair_code")
				ui.review_pair_code(str(message.code))
				ui.review_choice("Close", "close", true)
		"welcome":
			recovery.reset()
			companion_enabled = bool(message.get("companion", false))
			visitor_id = message.self.id
			waiting_for_join = false
			if not _apply_room(message):
				return
			sound_events.publish("session.joined")
			ui.setup_accent(message.get("profileAccent") == 1, message.self.get("accent"))
			var model := str(message.self.get("model", "court-visitor"))
			var palette := int(message.self.get("palette", 0))
			ui.outfit_changed = false
			if message.self.has("characterId"):
				ui.remember_character(str(message.self.name), model, palette)
			view_hands.style(model, palette)
			local_avatar.style("", palette, model)
			for part in local_avatar.find_children("*", "VisualInstance3D", true, false):
				part.layers = THIRD_AVATAR_LAYER
			view_hands.show()
			if room.is_empty() or _in_garden() or passage != null:
				photos.enter_world(str(message.get("captureToken", "")), palette, model, _in_garden(), room.get("scouterFixture", false))
			if passage != null:
				lowered = FEATURES.OPTICAL_ENABLED and bool(message.self.get("optical", {}).get("lowered", false))
				if _in_garden():
					_start_arrival()
				_apply_optical(message.get("optical", {}))
			_refresh_ui()
		"roomChanged":
			if room_change_elapsed > 0.0:
				photos.leave_world()
				if _apply_room(message):
					if _in_garden() or passage != null:
						photos.enter_world(str(message.get("captureToken", "")), int(message.self.get("palette", 0)), str(message.self.get("model", "court-visitor")), _in_garden(), room.get("scouterFixture", false))
					if passage != null:
						_start_arrival()
						_apply_optical(message.get("optical", {}))
		"stoneRevealed":
			if passage != null and room.stone.get("table", false):
				passage.reveal(reduced_motion)
				sound_events.publish("passage.revealed")
				near_stone = _near_passage()
				_refresh_review()
		"passageStarted":
			if phase == "request":
				passage_id = message.passage
				phase = "departure"
				sound_events.publish("passage.departure")
				ui.show_room_loading("Preparing passage…")
				effect_clock = 0.0
				travel_view = third_person
				third_person = not reduced_motion or third_person
				_update_view(0)
				passage.start(get_viewport().get_camera_3d(), _active_room_node(), ui.review_veil, local_avatar, true, reduced_motion)
		"passageEffect":
			if passage != null and visitors.has(message.id) and not reduced_motion:
				remote_passages[message.id] = 0.0
		"passageEnded":
			_clear_remote_effect(message.id)
		"surveyState":
			_apply_survey(message.get("state", {}))
		"companionAction":
			_companion_action(message)
		"opticalState":
			_apply_optical(message.state)
		"roomChangeRejected":
			if phase != "":
				_abort_passage()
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
		"poseCorrection":
			if _in_garden():
				_apply_garden_pose(message.self)
			elif passage != null:
				camera.position.x = message.self.x
				camera.position.z = message.self.z
		"player":
			if message.player.id == visitor_id and room.has("tableSeats") and bool(message.player.seated) != hall_seated:
				hall_seated = bool(message.player.seated)
				camera.position = Vector3(message.player.x, SEATED_HEIGHT + (eye_height - 1.62) * .65 if hall_seated else eye_height, message.player.z)
				yaw = float(message.player.yaw)
				pitch = -.18 if hall_seated else -.09
				camera.rotation = Vector3(pitch, yaw, 0)
				near_stone = _near_passage()
				_refresh_ui()
				_refresh_review()
			if message.player.id == visitor_id and _in_garden():
				var player: Dictionary = message.player
				if bool(player.seated) != garden_seated:
					_apply_garden_pose(player)
				elif not garden_seated:
					camera.position.y = eye_height + float(player.groundY)
			if message.player.id != visitor_id:
				_show_player(message.player)
				_refresh_ui()
		"left":
			_clear_remote_effect(message.id)
			if visitors.has(message.id):
				visitors[message.id].node.queue_free()
				visitors.erase(message.id)
				_refresh_ui()
		"chat":
			ui.add_message(message.entry)
			sound_events.publish("comms.received")
		"profileAccentAck":
			ui.accent_result(message)
			_refresh_review()
		"chairAck":
			if chair_request_id.is_empty() or message.get("requestId") != chair_request_id:
				return
			chair_request_id = ""
			match message.get("status"):
				"committed", "replayed":
					if message.get("status") == "committed": sound_events.publish("interaction.chair_saved")
				"occupied":
					ui.show_notice("The chair is occupied.")
				"stale_revision":
					ui.show_notice("The chair changed. Pick a spot again.")
				"no_change":
					ui.show_notice("The chair is already there.")
				_:
					ui.show_notice("Could not save the chair position.")
		"upgradeRequired":
			recovery.reset()
			_leave(str(message.get("reason", "Upgrade Commons, then reconnect.")))
		"notice":
			sound_events.publish("ui.notice")
			if not ui.menu_kind.is_empty():
				ui.review_feedback(str(message.reason))
			else:
				ui.show_notice(message.reason)

func _apply_garden_pose(player: Dictionary) -> void:
	var was_seated := garden_seated
	garden_seated = bool(player.seated)
	var height := float(player.get("eyeY", eye_height + float(player.get("groundY", 0))))
	camera.position = Vector3(player.x, height, player.z)
	_refresh_ui()
	if was_seated != garden_seated and passage != null:
		_refresh_review()

func _set_camera(player: Dictionary) -> void:
	eye_height = float(AVATARS.model(str(player.get("model", "court-visitor"))).eyeHeight)
	camera.position = Vector3(player.x, eye_height, player.z)
	if _in_garden():
		_apply_garden_pose(player)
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
	var target := Vector3(player.x, float(player.get("groundY", 0)), player.z)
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
	entry.seat_id = str(player.get("seatId", ""))
	OPTICAL.wear(entry.node, player.get("optical", {}) if FEATURES.OPTICAL_ENABLED else {})

func _refresh_ui() -> void:
	var other_name := ""
	if visitors.has(occupant):
		other_name = visitors[occupant].name
	ui.update_room(visitors.size() + 1, placing, _seated(), not occupant.is_empty() and not room.has("tableSeats"), other_name)
	_refresh_review()

func _toggle_place() -> void:
	if room.has("tableSeats") or test_room != null or room_change_elapsed > 0.0 or visitor_id.is_empty() or not occupant.is_empty() or photos.flying() or photos.locked_view():
		return
	placing = not placing
	sound_events.publish("interaction.place_started" if placing else "interaction.place_cancelled")
	footprint.hide()
	_refresh_ui()

func _toggle_seat() -> void:
	if (test_room != null and not _in_garden()) or room_change_elapsed > 0.0 or visitor_id.is_empty():
		return
	if _seated():
		_send({"type": "stand"})
	else:
		_send({"type": "sit"})

func _floor_point(screen: Vector2) -> Variant:
	var lens := get_viewport().get_camera_3d()
	var origin := lens.project_ray_origin(screen)
	var direction := lens.project_ray_normal(screen)
	var point = Plane(Vector3.UP, 0).intersects_ray(origin, direction)
	if point == null or absf(point.x) > 6.4 or absf(point.z) > 6.4 or Vector2(point.x, point.z).length() < 2.1:
		return null
	return point

func _toggle_view() -> void:
	if _input_blocked() or photos.owns_view() or visitor_id.is_empty() or placing:
		return
	third_person = not third_person
	sound_events.publish("ui.view_changed", {"third_person":third_person})
	_update_view(0.0)

func _update_view(delta: float) -> void:
	var show_third := third_person and not photos.owns_view()
	local_avatar.visible = show_third
	if passage != null:
		ui.optical_tint.color.a = tint if lowered and not show_third and not photos.owns_view() and phase.is_empty() and ui.menu_kind.is_empty() else 0.0
	view_hands.visible = not show_third
	if not show_third:
		if not photos.owns_view() and third_camera.current:
			camera.make_current()
		return
	var ground := 0.0
	if _in_garden() and not _seated():
		ground = camera.position.y - eye_height
	local_avatar.position = Vector3(camera.position.x, ground, camera.position.z)
	local_avatar.rotation.y = yaw
	local_avatar.pose(_seated(), local_speed, delta)
	var target := local_avatar.position + Vector3.UP * 1.15
	var offset := Vector3(0, 1.2, 2.7).rotated(Vector3.UP, yaw)
	third_camera.position = target + offset
	var collision := touch_targets.hit(_active_room_node(), target, offset.normalized(), offset.length())
	if collision.has("point"):
		third_camera.position = target + offset.normalized() * maxf(.15, float(collision.distance) - .18)
	var bound := 4.0 if test_room != null and not _in_garden() else 7.0
	if room.get("roomId", "") == "genesis-garden":
		bound = maxf(absf(float(GENESIS_NAV.DATA.data.minX)), absf(float(GENESIS_NAV.DATA.data.minZ)))
	third_camera.position.x = clampf(third_camera.position.x, -bound, bound)
	third_camera.position.z = clampf(third_camera.position.z, -bound, bound)
	third_camera.look_at(targeting.last_known if not targeting.lock_source.is_empty() and targeting.known else target)
	third_camera.make_current()

func _input_blocked() -> bool:
	return not window_focused or not phase.is_empty() or not ui.menu_kind.is_empty() or ui.accent_is_open() or ui.room_confirm.visible or ui.is_chat_open() \
		or photos.typing() or photos.reviewing() or photos.locked_view() or get_viewport().gui_get_focus_owner() is LineEdit

func _reset_phone() -> void:
	phone_walk = Vector2.ZERO
	phone_look = Vector2.ZERO
	phone_buttons = 0
	phone_until = 0
	phone_rearm = true
	if phone_hold != 0:
		phone_hold = 0
		hold_action = ""
		if ui.menu_kind == "radial":
			ui.close_review_panel()
			_refresh_review()

func _local_priority() -> void:
	local_priority_until = Time.get_ticks_msec() + 250
	_reset_phone()

func _companion_controls(state: Variant) -> void:
	if state == null or not window_focused or room_change_elapsed > 0.0 or not phase.is_empty() \
			or Time.get_ticks_msec() < local_priority_until or photos.typing() or ui.is_chat_open() \
			or get_viewport().gui_get_focus_owner() is LineEdit:
		_reset_phone()
		return
	var axes: Array = state.axes
	var mask := int(state.buttons)
	var walk := Vector2(axes[0], axes[1]).limit_length()
	var look := Vector2(axes[2], axes[3]).limit_length()
	if phone_rearm:
		phone_rearm = mask != 0 or not walk.is_zero_approx() or not look.is_zero_approx() \
			or float(axes[4]) != 0.0 or float(axes[5]) != 0.0
		if phone_rearm:
			return
	var changed := phone_buttons ^ mask
	phone_buttons = mask
	phone_walk = walk
	phone_look = look
	phone_until = Time.get_ticks_msec() + 250
	if changed == 0:
		return
	_set_input_hint("gamepad")
	# The triggers are carried independently and reserved by the optical spec.
	if changed & mask & 2:
		_back()
		return
	if changed & mask & 1:
		if ui.launcher_open:
			ui.review_digital.get_child(ui.launcher_index).pressed.emit()
			return
		var focused := get_viewport().gui_get_focus_owner() as Button
		if ui.menu_kind == "radial" and phone_hold != 0:
			ui.radial_button.grab_focus()
		elif not ui.menu_kind.is_empty() and focused != null and not focused.disabled:
			focused.pressed.emit()
		elif not _input_blocked():
			_interact()
		return
	if changed & mask & 32:
		_toggle_view()
	if passage == null or not phase.is_empty():
		return
	if phone_hold != 0 and (changed & phone_hold) != 0 and (mask & phone_hold) == 0:
		phone_hold = 0
		_hold_input(hold_action, false)
	elif not _input_blocked() and hold_action.is_empty():
		if changed & mask & 4:
			_review_action("inventory")
		elif changed & mask & 24:
			var bumper := 16 if changed & mask & 16 else 8
			_hold_input("lens" if bumper == 16 else "chat", true)
			if not hold_action.is_empty():
				phone_hold = bumper

func _clear_input() -> void:
	hold_action = ""
	discrete_rearm = held_discrete.duplicate()
	_reset_phone()
	touch_keys.clear()
	touch_walk = Vector2.ZERO
	ui.reset_touch()
	touch_look_dirty = false
	dragging = false
	mouse_target = ""
	mouse_pending = false
	wait_for_keys_up = true
	stick_rearm = true

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		window_focused = false
		hold_action = ""
		if is_instance_valid(ui) and ui.menu_kind == "radial":
			ui.close_review_panel()
		_clear_input()
	elif what == NOTIFICATION_APPLICATION_FOCUS_IN:
		window_focused = true

func _set_input_hint(device: String) -> void:
	if ui.input_hint != device:
		ui.input_hint = device
		ui.refresh_prompts()
		_refresh_ui()

func _look(relative: Vector2) -> void:
	if not targeting.lock_source.is_empty():
		return
	if photos.flying():
		photos.turn(relative)
	else:
		yaw = wrapf(yaw - relative.x * .004, -PI, PI)
		pitch = clampf(pitch - relative.y * .004, -1.25, 1.07)
		camera.rotation = Vector3(pitch, yaw, 0)

func _stick(device: int, x: JoyAxis, y: JoyAxis) -> Vector2:
	var value := Vector2(Input.get_joy_axis(device, x), Input.get_joy_axis(device, y))
	var strength := value.length()
	return value.normalized() * clampf((strength - .22) / .78, 0, 1)

func _unhandled_input(event: InputEvent) -> void:
	if visitor_id.is_empty() or room_change_elapsed > 0.0 or _input_blocked():
		return
	if event is InputEventKey and event.pressed and not event.echo:
		_set_input_hint("keyboard")
		if event.physical_keycode == KEY_E:
			_interact()
			get_viewport().set_input_as_handled()
		elif event.physical_keycode == KEY_V:
			_toggle_view()
			get_viewport().set_input_as_handled()
	elif event is InputEventJoypadButton and event.pressed:
		_set_input_hint("gamepad")
		if event.button_index == JOY_BUTTON_A:
			_interact()
			get_viewport().set_input_as_handled()
		elif event.button_index == JOY_BUTTON_RIGHT_STICK:
			_toggle_view()
			get_viewport().set_input_as_handled()
		elif event.button_index == JOY_BUTTON_B and placing:
			_toggle_place()
	if event.is_action_pressed("ui_cancel") and placing:
		_toggle_place()
		get_viewport().set_input_as_handled()
	elif event is InputEventMouseButton and event.device != InputEvent.DEVICE_ID_EMULATION and event.button_index == MOUSE_BUTTON_LEFT:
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
			if event.pressed:
				mouse_pending = true
				mouse_origin = event.position
				mouse_distance = 0
				mouse_target = _pick_target(event.position)
				dragging = not ui.compact_mobile
			elif mouse_pending:
				mouse_pending = false
				dragging = false
				if mouse_distance < ui.gestures.DRAG_THRESHOLD and mouse_origin.distance_to(event.position) < ui.gestures.DRAG_THRESHOLD:
					var released := _pick_target(event.position)
					if released == mouse_target: _select_target(released)
				mouse_target = ""

	elif event is InputEventMouseMotion and event.device != InputEvent.DEVICE_ID_EMULATION:
		if not Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
			dragging = false
		if placing:
			var point = _floor_point(event.position)
			footprint.visible = point != null
			if point != null:
				footprint.position = point + Vector3(0, 0.025, 0)
		elif dragging:
			mouse_distance = maxf(mouse_distance, mouse_origin.distance_to(event.position))
			if mouse_distance >= ui.gestures.DRAG_THRESHOLD:
				_look(event.relative)

func _move(delta: float) -> void:
	if _input_blocked():
		if not focus_blocked and not (phone_hold != 0 and ui.menu_kind == "radial"):
			_clear_input()
		focus_blocked = true
		return
	focus_blocked = false
	if wait_for_keys_up:
		for key in [KEY_W, KEY_A, KEY_S, KEY_D, KEY_UP, KEY_LEFT, KEY_DOWN, KEY_RIGHT]:
			if Input.is_physical_key_pressed(key):
				return
		wait_for_keys_up = false
	if ui.launcher_open:
		arrow_rearm = true
	elif not (Input.is_physical_key_pressed(KEY_UP) or Input.is_physical_key_pressed(KEY_DOWN) or Input.is_physical_key_pressed(KEY_LEFT) or Input.is_physical_key_pressed(KEY_RIGHT)):
		arrow_rearm = false
	var forward := int(Input.is_physical_key_pressed(KEY_W) or (not ui.launcher_open and not arrow_rearm and Input.is_physical_key_pressed(KEY_UP)) or touch_keys.get("forward", false))
	forward -= int(Input.is_physical_key_pressed(KEY_S) or (not ui.launcher_open and not arrow_rearm and Input.is_physical_key_pressed(KEY_DOWN)) or touch_keys.get("back", false))
	var right := int(Input.is_physical_key_pressed(KEY_D) or (not ui.launcher_open and not arrow_rearm and Input.is_physical_key_pressed(KEY_RIGHT)) or touch_keys.get("right", false))
	right -= int(Input.is_physical_key_pressed(KEY_A) or (not ui.launcher_open and not arrow_rearm and Input.is_physical_key_pressed(KEY_LEFT)) or touch_keys.get("left", false))
	var walk := Vector2(right, -forward).limit_length()
	if not touch_walk.is_zero_approx():
		walk = touch_walk
	if forward or right:
		if touch_keys.is_empty():
			_set_input_hint("keyboard")
	var look := Vector2.ZERO
	var devices := Input.get_connected_joypads()
	if devices.is_empty():
		stick_rearm = false
	else:
		var device: int = ui.GLYPHS.active_device if devices.has(ui.GLYPHS.active_device) else devices[0]
		var analog := _stick(device, JOY_AXIS_LEFT_X, JOY_AXIS_LEFT_Y)
		look = _stick(device, JOY_AXIS_RIGHT_X, JOY_AXIS_RIGHT_Y)
		if stick_rearm:
			stick_rearm = not analog.is_zero_approx() or not look.is_zero_approx()
			look = Vector2.ZERO
		elif not analog.is_zero_approx() or not look.is_zero_approx():
			if walk.is_zero_approx():
				walk = analog
			_set_input_hint("gamepad")
	if forward or right or dragging or not walk.is_zero_approx() or not look.is_zero_approx():
		_local_priority()
	elif not stick_rearm and not wait_for_keys_up:
		walk = phone_walk
		look = phone_look
	if not look.is_zero_approx():
		_look(look * minf(delta, .05) * 480.0)
	if photos.flying():
		photos.fly(Vector2(walk.x, -walk.y), delta)
		return
	if _seated():
		return
	if not targeting.lock_source.is_empty() and targeting.known:
		var offset: Vector3 = targeting.last_known - camera.global_position
		if Vector2(offset.x, offset.z).length_squared() > .001:
			var previous_yaw := yaw
			yaw = atan2(-offset.x, -offset.z)
			if absf(wrapf(yaw - previous_yaw, -PI, PI)) > .001: touch_look_dirty = true
			pitch = clampf(atan2(offset.y, Vector2(offset.x, offset.z).length()), -1.25, 1.07)
			camera.rotation = Vector3(pitch, yaw, 0)
	if not walk.is_zero_approx():
		var direction := Vector3(walk.x, 0, walk.y).rotated(Vector3.UP, yaw)
		var next := camera.position + direction * SPEED * minf(delta, 0.05)
		if room.get("roomId", "") == "genesis-garden":
			var start := Vector2(camera.position.x, camera.position.z)
			var target := Vector2(next.x, next.z)
			if GENESIS_NAV.segment(start, target):
				var floor_y: Variant = GENESIS_NAV.ground(target)
				if floor_y != null:
					next.y = eye_height + float(floor_y)
					camera.position = next
		else:
			var bounds := BOUNDS if test_room == null or _in_garden() else 4.0
			next.x = clampf(next.x, -bounds, bounds)
			next.z = clampf(next.z, -bounds, bounds)
			if _in_garden():
				next.x = clampf(next.x, -6.98, 6.98)
				next.z = clampf(next.z, -6.98, 6.98)
			if (test_room != null or Vector2(next.x, next.z).length() > 1.55) and (targeting.lock_source.is_empty() or _strafe_clear(camera.position, next)):
				camera.position = next
	send_elapsed += delta
	if send_elapsed >= 0.09 and (not walk.is_zero_approx() or not look.is_zero_approx() or dragging or touch_look_dirty):
		send_elapsed = 0.0
		touch_look_dirty = false
		_send({"type": "move", "x": camera.position.x, "z": camera.position.z, "yaw": yaw})

func _active_room_node() -> Node3D:
	return test_room if _in_garden() else hall

func _near_passage() -> bool:
	if passage != null and room.stone.get("table", false):
		return _seated() and passage.stone.visible and not passage.revealing
	return passage != null and not _seated() and not photos.owns_view() and 		Vector2(camera.position.x - passage.position.x, camera.position.z - passage.position.z).length() <= 1.59

func _stone_clicked(screen: Vector2) -> bool:
	if not _near_passage():
		return false
	var view := get_viewport().get_camera_3d()
	var center: Vector3 = passage.position + Vector3.UP * .77
	return not view.is_position_behind(center) and view.unproject_position(center).distance_to(screen) < 31

func _touch_target(screen: Vector2) -> String:
	if _input_blocked() or placing or photos.owns_view():
		return ""
	var view := get_viewport().get_camera_3d()
	var origin := view.project_ray_origin(screen)
	var direction := view.project_ray_normal(screen)
	var scene: Node3D = test_room if is_instance_valid(test_room) else hall
	var hit: Dictionary = touch_targets.hit(scene, origin, direction)
	for actor_root in [avatars, local_avatar]:
		var actor_hit: Dictionary = touch_targets.hit(actor_root, origin, direction, float(hit.distance))
		if actor_hit.has("node"):
			hit = actor_hit
	if is_instance_valid(passage) and _near_passage():
		var stone_hit: Dictionary = touch_targets.hit(passage, origin, direction, float(hit.distance))
		if stone_hit.has("node"):
			return "passage"
	if _seated() or not hit.has("node"):
		return ""
	var target: Node = hit.node
	if not _in_garden():
		var chairs := [chair]
		if room.has("tableSeats"):
			chairs.append_array([hall.get_node("NorthChair"), hall.get_node("WestChair"), hall.get_node("EastChair")])
		for candidate in chairs:
			if (candidate == target or candidate.is_ancestor_of(target)) and Vector2(camera.position.x - candidate.global_position.x, camera.position.z - candidate.global_position.z).length() <= 1.6:
				# Server's existing sit intent chooses nearest free seat. Never target a different one.
				var nearest: Node3D = candidate
				for other in chairs:
					if camera.position.distance_squared_to(other.global_position) < camera.position.distance_squared_to(nearest.global_position):
						nearest = other
				if nearest == candidate and (room.has("tableSeats") or occupant.is_empty()):
					return "seat:" + str(candidate.name)
	else:
		# Bounds identify the authored bench instance only after hitting its actual mesh.
		# Floor/scenery between the legs must never become a Sit target.
		var target_mesh: Mesh = target.mesh if target is MeshInstance3D else target.multimesh.mesh if target is MultiMeshInstance3D else null
		if target_mesh == null or not str(target_mesh.resource_name) in preload("res://interaction-seats.json").data.benchMeshNames:
			return ""
		var nearest_id := ""
		var nearest_distance := 1.25
		var hit_id := ""
		for seat in garden_tap_seats:
			var center: Array = seat.center
			var local_hit: Vector3 = (hit.point - Vector3(center[0], center[1], center[2])).rotated(Vector3.UP, -float(seat.yaw))
			if absf(local_hit.x) <= .86 and absf(local_hit.z) <= .45 and absf(local_hit.y) <= .6:
				hit_id = seat.id
			for place in seat.places.values():
				var distance := Vector2(camera.position.x - float(place[0]), camera.position.z - float(place[2])).length()
				if distance < nearest_distance:
					nearest_distance = distance
					nearest_id = seat.id
		if not hit_id.is_empty() and hit_id == nearest_id:
			return "bench:" + hit_id
	return ""

func _act_touch_target(target: String) -> void:
	if _input_blocked() or visitor_id.is_empty() or room_change_elapsed > 0:
		return
	_select_target(target)

func _act_target(target: String) -> void:
	if target.begins_with("specimen:"):
		_review_action("scan")
	elif target == "passage" and _near_passage():
		_review_action("passage")
	elif target.begins_with("seat:") or target.begins_with("bench:"):
		_toggle_seat()

func _interact() -> void:
	if not targeting.selected.is_empty():
		if not _target_action(targeting.selected).is_empty(): _act_target(targeting.selected)
		return
	if _near_passage() and not placing:
		_review_action("passage")
	else:
		_toggle_seat()

func _refresh_review() -> void:
	if visitor_id.is_empty(): return
	var name := str(item.get("name", "")) if FEATURES.OPTICAL_ENABLED and item.has("itemId") else ""
	var modal: bool = not ui.menu_kind.is_empty()
	var travelling := not phase.is_empty()
	ui.glass_material.set_shader_parameter("reduced_motion", reduced_motion)
	ui.set_review_layer(true, name, lowered, travelling or modal, near_stone, FEATURES.OPTICAL_ENABLED and item.get("offer", false), touch_mode, FEATURES.OPTICAL_ENABLED and photos.capture_allowed, _seated())
	photos.show_camera(photos.capture_allowed and not travelling and not modal and (name.is_empty() or lowered))
	photos.optical_camera(name)
	if not name.is_empty():
		ui.optical_tint.color = OPTICAL.color_for(name)
		ui.optical_tint.color.a = 0
	var appearance := item.duplicate() if not name.is_empty() else {}
	if not appearance.is_empty():
		appearance.lowered = lowered
	OPTICAL.wear(local_avatar, appearance, THIRD_AVATAR_LAYER)

func _reset_passage() -> void:
	remote_passages.clear()
	if is_instance_valid(passage):
		passage.reset()
		remove_child(passage)
		passage.queue_free()
		passage = null

func _abort_passage(completed := false) -> void:
	if not phase.is_empty(): sound_events.publish("passage.complete" if completed else "passage.cancelled")
	if phase in ["departure", "waiting", "arrival"]:
		third_person = travel_view
	if passage != null:
		passage.reset()
	phase = ""
	room_change_elapsed = 0
	ui.finish_room_loading()
	_clear_input()
	_refresh_review()

func _start_arrival() -> void:
	if phase != "waiting":
		travel_view = third_person
	third_person = not reduced_motion or travel_view
	_update_view(0)
	phase = "arrival"
	sound_events.publish("passage.arrival")
	ui.show_room_loading("Arriving…")
	effect_clock = 0
	passage.start(get_viewport().get_camera_3d(), _active_room_node(), ui.review_veil, local_avatar, false, reduced_motion)
	_refresh_review()

func _step_review(delta: float) -> void:
	if passage == null:
		return
	for id in remote_passages.keys():
		remote_passages[id] += delta
		var actor: Node3D = visitors[id].node
		var at: float = remote_passages[id]
		if at >= 1.9:
			_clear_remote_effect(id)
		elif at >= .55 and not actor.has_meta("passage_overlay"):
			var material := ShaderMaterial.new()
			material.shader = PASSAGE.DISSOLVE
			material.set_shader_parameter("hue", passage.hue)
			material.set_shader_parameter("strength", 1.0)
			actor.set_meta("passage_overlay", material)
			for mesh in actor.find_children("*", "MeshInstance3D", true, false):
				mesh.material_overlay = material
		elif actor.has_meta("passage_overlay"):
			actor.get_meta("passage_overlay").set_shader_parameter("dissolve", smoothstep(1.12, 1.75, at))
	if not phase.is_empty():
		effect_clock += delta
		match phase:
			"request":
				if effect_clock > 4.0:
					_send({"type": "cancelTransmission"})
					_abort_passage()
					ui.show_notice("Safe Passage did not respond. Try again.")
			"departure":
				passage.update_effect(delta)
				if effect_clock >= 1.94:
					phase = "waiting"
					ui.show_room_loading("Entering " + str(room.exit.title) + "…")
					room_change_elapsed = .001
					_send({"type": "changeRoom", "roomId": room.exit.roomId,
						"roomRevision": room.exit.roomRevision, "passage": passage_id})
			"arrival":
				passage.update_effect(delta)
				if effect_clock >= 1.05:
					_abort_passage(true)
					if _in_garden():
						_send({"type": "transmissionPresented"})
					_apply_optical(item)
		return
	if _near_passage() != near_stone:
		near_stone = not near_stone
		_refresh_review()

func _clear_remote_effect(id: String) -> void:
	remote_passages.erase(id)
	if not visitors.has(id):
		return
	var actor: Node3D = visitors[id].node
	if actor.has_meta("passage_overlay"):
		var material: Material = actor.get_meta("passage_overlay")
		for mesh in actor.find_children("*", "MeshInstance3D", true, false):
			if mesh.material_overlay == material:
				mesh.material_overlay = null
		actor.remove_meta("passage_overlay")

func _apply_optical(state: Dictionary) -> void:
	if not FEATURES.OPTICAL_ENABLED:
		# Presentation suspension never acknowledges, grants or rewrites equipment.
		item = state.duplicate(true)
		lowered = false
		_refresh_review()
		return
	var was_lowered := lowered
	item = state
	if not item.get("pendingReceipt", false):
		lowered = bool(item.get("lowered", false))
	if item.is_empty():
		targeting.raise_lens()
	elif was_lowered and not lowered:
		targeting.raise_lens()
	_refresh_review()
	if not phase.is_empty():
		return
	if item.get("pendingReceipt", false):
		if ui.menu_kind in ["boot", "receipt"]:
			return
		receipt_view = third_person
		third_person = false
		_set_lens(true)
		_update_view(0)
		sound_events.publish("equipment.boot")
		ui.review_panel("boot", "rsk %s os v0.01" % item.name.to_lower())
		ui.review_brand(OPTICAL.BRAND)
		ui._review_text(OPTICAL.boot(photos.capture_allowed), 15)
		ui.review_choice("Continue", "bootDone", true)
	elif ui.menu_kind == "receipt":
		sound_events.publish("equipment.ready")
		third_person = receipt_view
		ui.close_review_panel()
	elif item.get("offer", false) and not offer_shown:
		_review_action("offer")
	_refresh_review()

func _set_lens(value: bool) -> void:
	if not FEATURES.OPTICAL_ENABLED: return
	if not item.has("itemId"):
		return
	if not value and photos.has_draft():
		photos.protect_draft()
		return
	lowered = value
	if not lowered:
		active_tool = ""
		photos.close_camera()
		targeting.raise_lens()
	ui.set_launcher(false)
	_send({"type": "opticalLens", "lowered": lowered})
	_refresh_review()

func _review_action(action: String) -> void:
	if not FEATURES.action_allowed(action): return
	if action in ["launcher", "toggleMenu"]: action = "menu"
	var was_restricted := _input_blocked()
	if visitor_id.is_empty() or not phase.is_empty():
		return
	if ui.menu_kind == "accentDraft" and action in ["close", "back", "cancelPanel"]:
		_review_action("accentKeep")
		return
	if ui.accent_is_open() and ui.accent_field.text != ui.saved_accent and action not in ["accentKeep", "accentDiscard"]:
		accent_draft_text = ui.accent_field.text
		accent_draft_next = action
		ui.review_panel("accentDraft", "Unsaved accent", "Save in the editor, or explicitly discard changes before leaving.")
		ui.review_choice("Continue editing", "accentKeep", true)
		ui.review_choice("Discard changes", "accentDiscard")
		_clear_input()
		_refresh_review()
		return
	match action:
		"accentKeep":
			ui._open_accent()
			ui.accent_field.text = accent_draft_text
			return
		"accentDiscard":
			ui.accent_field.text = ui.saved_accent
			ui.close_review_panel()
			_review_action(accent_draft_next)
			accent_draft_text = ""
			return
		"innateLock":
			_step_targets(.1)
			if targeting.lock_source.is_empty():
				targeting.acquire_innate(targeting.selected, target_candidates, camera.global_position)
			else:
				targeting.release()
			return
		"targetInteract":
			if not targeting.selected.is_empty() and _target_action(targeting.selected) != "":
				_act_target(targeting.selected)
			return
		"launcher":
			_refresh_review()
			if not lowered or not item.has("itemId") or _input_blocked():
				return
			ui.set_launcher(not ui.launcher_open, ui.input_hint in ["keyboard", "gamepad"])
			return
		"navigation":
			ui.review_panel("navigation", "Navigation", str(survey.get("specimen", {}).get("assignment", "Local heading uses room axes: −Z 000°, +X 090°. Safe Passage remains available nearby. No destination is tracked.")))
			if not survey.is_empty():
				ui.review_choice("Accept / resume calibration", "surveyAccept")
				ui.review_choice("Defer calibration", "surveyDefer")
				if survey.get("accepted", false) and not survey.get("deferred", false):
					ui.review_choice("Track synthetic calibration site", "trackSurvey")
				if not survey_route.is_empty(): ui.review_choice("Stop tracking", "stopTracking")
				ui._review_text("Synthetic rehearsal only. " + ("Complete: own saved photo verified and attached." if survey.get("complete", false) else "Scan recorded; saved photo still required." if survey.get("scanned", false) else "Explicit scan and saved photo required."), 15)
		"scanner":
			if not item.has("itemId") or item.get("pendingReceipt", false):
				ui.review_panel("scanner", "Scanner", "Acknowledged optical equipment is required.")
				_clear_input()
				_refresh_review()
				return
			if photos.has_draft():
				photos.protect_draft()
				return
			ui.set_launcher(false)
			ui.close_review_panel()
			photos.close_camera()
			_set_lens(true)
			active_tool = "scanner"
		"scan":
			if active_tool == "scanner" and _target_action(targeting.selected) == "Scan":
				scan_audio_pending = true
				sound_events.publish("scan.requested")
				_send({"type":"surveyScan"})
			return
		"compendium":
			ui.review_panel("compendium", "Compendium", str(survey.get("specimen", {}).get("provenance", "No authorized specimen record is available.")) if survey.get("scanned", false) else "No identification recorded. Select an eligible specimen and explicitly scan it.")
			if survey.get("scanned", false):
				ui._review_text(str(survey.specimen.name) + " · revision " + str(survey.specimen.revision) + "\nDiscovered: " + str(survey.get("discovered", "")) + ("\nSaved photograph attached." if survey.get("complete", false) else "\nA saved photograph is required for completion."), 15)
		"trackSurvey":
			if room.get("scouterFixture", false) and survey.get("accepted", false) and not survey.get("deferred", false):
				survey_route = ROUTE.route(Vector2(camera.position.x, camera.position.z), Vector2(survey.specimen.position.x, survey.specimen.position.z))
				ui.close_review_panel()
		"stopTracking":
			if not survey_route.is_empty(): sound_events.publish("navigation.cancelled")
			survey_route.clear()
			return
		"surveyAccept", "surveyDefer":
			if room.get("scouterFixture", false): _send({"type":action})
			return
		"closeTool":
			if photos.has_draft():
				photos.protect_draft()
				return
			active_tool = ""
			photos.close_camera()
		"cameraApp":
			if photos.capture_allowed:
				_review_action("photo")
			else:
				ui.review_panel("camera", "Camera", "Camera release pending independent acceptance.")
		"passage":
			if photos.has_draft():
				photos.protect_draft()
				return
			if not _near_passage() or photos.busy:
				return
			ui.review_panel("passage", "Safe Passage", "Travel to %s?" % room.exit.title)
			ui.review_choice("Begin transmission", "confirmPassage", true)
			ui.review_choice("Cancel", "close")
		"confirmPassage":
			if not _near_passage():
				_review_action("close")
				return
			ui.close_review_panel()
			phase = "request"
			ui.show_room_loading("Requesting Safe Passage…")
			effect_clock = 0.0
			_send({"type": "move", "x": camera.position.x, "z": camera.position.z, "yaw": yaw})
			_send({"type": "beginTransmission"})
		"offer":
			if not item.get("offer", false):
				return
			offer_shown = true
			sound_events.publish("equipment.offer")
			var copy := "The Scouter you built with Deb is ready." if item.name == "Scouter" else "James has left you a gift. Your Visor is ready." if item.name == "Visor" else "Your optical equipment is ready."
			ui.review_panel("offer", "Transmission complete", copy)
			ui.review_choice("Receive " + item.name, "receive", true)
			ui.review_choice("Later", "close")
		"receive":
			_send({"type": "receiveOptical"})
		"bootDone":
			sound_events.publish("boot.completed")
			sound_events.publish("equipment.received")
			_send({"type": "ackOpticalOffer", "itemId": item.itemId})
			ui.review_panel("receipt", "Got optical equipment!" if item.name == "Optical equipment" else "Got a %s!" % item.name,
				"Built with Deb for the mission. Steve has questions." if item.name == "Scouter" else "A gift from James. For the mission, apparently." if item.name == "Visor" else "Optical equipment is ready to use.")
			if equipment_audio:
				var cue := AudioStreamPlayer.new()
				cue.stream = OPTICAL.fanfare(item.name)
				add_child(cue)
				cue.finished.connect(cue.queue_free)
				cue.play()
			ui.review_hologram(OPTICAL.lens_mesh(item.name, Color("#ffe275")), not reduced_motion)
			ui.review_choice("Continue", "receiptDone", true)
		"receiptDone":
			_send({"type": "ackOptical", "itemId": item.itemId})
		"toggleMenu":
			_review_action("launcher")
			return
		"lower", "raise":
			if action == "raise" and photos.has_draft():
				photos.protect_draft()
				return
			if not item.has("itemId") or item.get("pendingReceipt", false) or _input_blocked():
				return
			_set_lens(action == "lower")
		"lens":
			if not item.has("itemId") or item.get("pendingReceipt", false) or photos.owns_view() or photos.busy:
				return
			ui.close_review_panel()
			ui.close_chat()
			_set_lens(not lowered)
		"chat":
			ui.set_launcher(false)
			ui.close_review_panel()
			_refresh_review()
			ui.toggle_chat()
			_clear_input()
			return
		"photo":
			if not photos.capture_allowed:
				return
			ui.close_review_panel()
			_set_lens(true)
			_refresh_review()
			active_tool = "camera"
			photos.basic_camera()
			return
		"view":
			ui.close_review_panel()
			_toggle_view()
		"stand":
			if _seated():
				_toggle_seat()
			return
		"menu":
			ui.close_chat()
			ui.review_panel("menu", "Commons")
			ui.review_choice("Chat", "chat")
			ui.review_choice("Settings", "options")
			if companion_enabled:
				ui.review_choice("Pair phone", "pairPhone")
			ui.review_choice("Exit", "exit")
			ui.review_choice("Close", "close", true)
		"accent":
			ui.close_review_panel()
			ui._open_accent()
		"inventory":
			if not item.has("itemId"):
				return
			ui.review_panel("inventory", "%s · Hardware revision %d" % [item.name, item.revision], OPTICAL.description(item.name))
			ui.review_choice("Close", "close", true)
		"graphics", "graphicsProfile", "graphicsScale", "graphicsFps", "graphicsReset":
			if action == "graphicsProfile":
				graphics_profile = GRAPHICS_PROFILES[(GRAPHICS_PROFILES.find(graphics_profile) + 1) % GRAPHICS_PROFILES.size()]
				graphics_scale_override = 0
				graphics_fps_override = -1
			elif action == "graphicsScale":
				graphics_scale_override = GRAPHICS_SCALES[(GRAPHICS_SCALES.find(graphics_scale_override) + 1) % GRAPHICS_SCALES.size()]
			elif action == "graphicsFps":
				graphics_fps_override = GRAPHICS_FPS[(GRAPHICS_FPS.find(graphics_fps_override) + 1) % GRAPHICS_FPS.size()]
			elif action == "graphicsReset":
				graphics_profile = "Automatic"
				graphics_scale_override = 0
				graphics_fps_override = -1
			_apply_graphics_preferences()
			_save_interface_settings()
			_graphics_menu()
		"options", "motion", "tint", "touch", "audio", "touchLayout", "touchLook", "displayMode", "settingsReset":
			if action == "settingsReset":
				reduced_motion = false
				equipment_audio = true
				touch_mode = 0
				ui.reset_touch()
				ui.touch_arrows = false
				ui.touch_dual = false
				graphics_profile = "Automatic"
				graphics_scale_override = 0
				graphics_fps_override = -1
				display_mode = "Automatic"
				_apply_display_preferences()
				_apply_graphics_preferences()
			elif action == "displayMode":
				var modes := ["Automatic", "Windowed", "Fullscreen"]
				display_mode = modes[(modes.find(display_mode) + 1) % modes.size()]
				_apply_display_preferences()
			elif action == "motion":
				reduced_motion = not reduced_motion
			elif action == "audio":
				equipment_audio = not equipment_audio
				sound_events.set_enabled(equipment_audio)
			elif action == "tint":
				tint = 0.0 if tint > .15 else tint + .08
			elif action == "touch":
				touch_mode = (touch_mode + 1) % 3
			elif action == "touchLook":
				ui.reset_touch()
				ui.touch_dual = not ui.touch_dual
			elif action == "touchLayout":
				ui.reset_touch()
				ui.touch_arrows = not ui.touch_arrows
			_save_interface_settings()
			if action != "options": sound_events.publish("ui.setting_changed", {"setting":action})
			if _is_tv() and action in ["motion", "audio"]:
				JavaScriptBridge.eval("window.parent.postMessage({type:'commons-tv-settings',settings:{motion:%s,audio:%s}},window.location.origin)" % [str(reduced_motion), str(equipment_audio)])
			ui.review_panel("options", "Settings")
			ui.review_choice("Graphics", "graphics")
			if not OS.has_feature("web"):
				ui.review_choice("Window: " + display_mode, "displayMode")
			ui.review_choice("View: " + ("Third person" if third_person else "First person"), "view")
			ui.review_choice("Reduced motion: " + ("On" if reduced_motion else "Off"), "motion")
			ui.review_choice("Audio: " + ("On" if equipment_audio else "Off"), "audio")
			if FEATURES.OPTICAL_ENABLED and item.has("itemId"):
				ui.review_choice("Optical tint: " + ("Clear" if tint == 0.0 else "%d%%" % roundi(tint * 100)), "tint")
			ui.review_choice("Movement: " + ("Arrows" if ui.touch_arrows else "Circle"), "touchLayout")
			ui.review_choice("Look: " + ("Right circle" if ui.touch_dual else "World drag"), "touchLook")
			ui.review_choice("Reset device settings", "settingsReset")
			ui.review_choice("Touch controls: " + ["Always", "Always", "Hidden"][touch_mode], "touch")
			if FEATURES.OPTICAL_ENABLED and photos.capture_allowed:
				ui.review_choice("Photo", "photo")
			if companion_enabled:
				ui.review_choice("Pair phone", "pairPhone")
				ui.review_choice("Disconnect phone", "revokePhone")
			if ui.accent_enabled:
				ui.review_choice("Accent", "accent")
			ui.review_choice("Exit", "exit")
			ui.review_choice("Menu", "menu", true)
		"pairPhone":
			_set_lens(true)
			ui.review_panel("pairPhone", "Pair phone")
			_send({"type": "pairCompanion"})
		"revokePhone":
			_send({"type": "revokeCompanion"})
			ui.review_panel("pairPhone", "Phone disconnected")
			ui.review_choice("Close", "close", true)
		"exit":
			if _is_tv():
				JavaScriptBridge.eval("window.parent.postMessage({type:'commons-tv-return'},window.location.origin)")
			recovery.reset()
			if native_auth != null: native_auth.logout()
			_leave("Disconnected.")
			return
		"back":
			_back()
			return
		"cancelPanel":
			_cancel_review_menu()
			return
		"close":
			ui.close_review_panel()
	if was_restricted or _input_blocked():
		_clear_input()
	_refresh_review()

func _hold_input(action: String, pressed: bool) -> void:
	if not FEATURES.action_allowed(action): return
	if action in ["lens", "photo"] and not item.has("itemId"):
		return
	if action == "photo" and not photos.capture_allowed:
		return
	if pressed:
		if not hold_action.is_empty():
			return
		hold_action = action
		hold_started = Time.get_ticks_msec()
		held_radial = false
		if not lowered and action in ["lens", "photo"]:
			_set_lens(true)
			if action == "lens":
				hold_action = "lower"
	elif not hold_action.is_empty():
		var started := hold_action
		hold_action = ""
		if held_radial:
			var selected: bool = is_instance_valid(ui.radial_button) and ui.radial_button.has_focus()
			if is_instance_valid(ui.radial_button) and ui.input_hint == "touch":
				selected = selected or ui.radial_button.get_global_rect().has_point(get_viewport().get_mouse_position())
			var selected_action: String = ui.radial_action
			_review_action(selected_action if selected else "close")
		elif started != "lower":
			_review_action(started)

func _back() -> void:
	if photos.has_draft():
		photos.protect_draft()
	elif ui.is_chat_open():
		ui.close_chat()
		_clear_input()
	elif ui.menu_kind in ["pairPhone", "accent", "graphics"]:
		_review_action("options")
	elif not ui.menu_kind.is_empty():
		_cancel_review_menu()
	elif not active_tool.is_empty():
		_review_action("closeTool")
	elif ui.launcher_open:
		ui.set_launcher(false)
	elif placing:
		_toggle_place()
	else:
		targeting.back()
	_refresh_review()

func _cancel_review_menu() -> void:
	hold_action = ""
	if ui.menu_kind == "receipt":
		_review_action("receiptDone")
	elif ui.menu_kind == "boot":
		_review_action("bootDone")
	else:
		_review_action("close")

func _input(event: InputEvent) -> void:
	# Buttons held across restricted surfaces must release before acting again.
	var identity := ""
	if event is InputEventKey:
		identity = "key:%d" % event.physical_keycode
	elif event is InputEventJoypadButton:
		identity = "pad:%d:%d" % [event.device, event.button_index]
	if not identity.is_empty():
		if not event.is_pressed():
			held_discrete.erase(identity)
			discrete_rearm.erase(identity)
		elif discrete_rearm.has(identity):
			get_viewport().set_input_as_handled()
			return
		else:
			held_discrete[identity] = true
	if (event is InputEventKey and event.pressed and not event.echo) \
			or (event is InputEventJoypadButton and event.pressed) \
			or (event is InputEventJoypadMotion and event.axis <= JOY_AXIS_RIGHT_Y and absf(event.axis_value) > .3) \
			or (event is InputEventMouseButton and event.pressed) \
			or (event is InputEventScreenTouch and event.pressed):
		_local_priority()
	if event is InputEventScreenTouch and event.pressed:
		_set_input_hint("touch")
	elif event is InputEventKey and event.pressed and not event.echo:
		_set_input_hint("keyboard")
	elif event is InputEventJoypadButton and event.pressed or event is InputEventJoypadMotion and event.axis <= JOY_AXIS_RIGHT_Y and absf(event.axis_value) > .3:
		var changed_device: bool = ui.GLYPHS.active_device != event.device
		ui.GLYPHS.active_device = event.device
		_set_input_hint("gamepad")
		if changed_device:
			ui.refresh_prompts()
	elif event is InputEventMouseButton and event.pressed and event.device != InputEvent.DEVICE_ID_EMULATION:
		_set_input_hint("mouse")
	if dragging and event.device != InputEvent.DEVICE_ID_EMULATION:
		if event is InputEventMouseMotion and not _input_blocked():
			mouse_distance = maxf(mouse_distance, mouse_origin.distance_to(event.position))
			if mouse_distance >= ui.gestures.DRAG_THRESHOLD: _look(event.relative)
			get_viewport().set_input_as_handled()
			return
		if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and not event.pressed:
			dragging = false
			mouse_pending = false
			if not _input_blocked() and mouse_distance < ui.gestures.DRAG_THRESHOLD and mouse_origin.distance_to(event.position) < ui.gestures.DRAG_THRESHOLD:
				var released := _pick_target(event.position)
				if released == mouse_target: _select_target(released)
			mouse_target = ""
			get_viewport().set_input_as_handled()
			return
	if visitor_id.is_empty() or not window_focused:
		return
	var button := ""
	var pressed := event.is_pressed()
	var cancel := event.is_action_pressed("ui_cancel")
	var select_up := event.is_action_pressed("ui_up")
	if event is InputEventKey and not event.echo:
		match event.physical_keycode:
			KEY_P: button = "photo"
			KEY_T: button = "chat"
			KEY_G: button = "toggle"
			KEY_Q: button = "target"
			KEY_I: button = "inventory"
			KEY_TAB: button = "menu"
	elif event is InputEventJoypadButton:
		match event.button_index:
			JOY_BUTTON_RIGHT_SHOULDER: button = "lens"
			JOY_BUTTON_LEFT_SHOULDER: button = "chat"
			JOY_BUTTON_X: button = "inventory"
			JOY_BUTTON_B: cancel = pressed
			JOY_BUTTON_START: button = "menu"
	if get_viewport().gui_get_focus_owner() is LineEdit and not cancel:
		return
	if event is InputEventKey and event.physical_keycode == KEY_TAB and ui.input_owner() == "panel":
		return # Preserve native accessible focus traversal inside applications/editors.
	if ui.launcher_open and pressed:
		var up: bool = event.is_action_pressed("ui_up") or (event is InputEventJoypadButton and event.button_index == JOY_BUTTON_DPAD_UP)
		var down: bool = event.is_action_pressed("ui_down") or (event is InputEventJoypadButton and event.button_index == JOY_BUTTON_DPAD_DOWN)
		if up or down:
			ui.launcher_step(-1 if up else 1)
			get_viewport().set_input_as_handled()
			return
		if event.is_action_pressed("ui_accept") or (event is InputEventJoypadButton and event.button_index == JOY_BUTTON_A):
			var focused := get_viewport().gui_get_focus_owner() as Button
			if focused == null or not ui.review_digital.is_ancestor_of(focused):
				focused = ui.review_digital.get_child(ui.launcher_index)
			focused.pressed.emit()
			get_viewport().set_input_as_handled()
			return
	if not ui.menu_kind.is_empty() and event is InputEventJoypadButton and pressed:
		if event.button_index == JOY_BUTTON_A:
			var focused := get_viewport().gui_get_focus_owner() as Button
			if focused != null and ui.review_menu.is_ancestor_of(focused) and not focused.disabled:
				focused.pressed.emit()
			get_viewport().set_input_as_handled()
			return
		if event.button_index in [JOY_BUTTON_DPAD_UP, JOY_BUTTON_DPAD_DOWN]:
			ui.panel_step(-1 if event.button_index == JOY_BUTTON_DPAD_UP else 1)
			get_viewport().set_input_as_handled()
			return
	if event is InputEventJoypadButton and pressed and event.button_index == JOY_BUTTON_A:
		var focused := get_viewport().gui_get_focus_owner() as Button
		if focused != null and focused.is_visible_in_tree() and not focused.disabled and ui.overlay.is_ancestor_of(focused):
			focused.pressed.emit()
			get_viewport().set_input_as_handled()
			return
	if cancel and phase in ["request", "departure"]:
		_send({"type": "cancelTransmission"})
		_abort_passage()
	elif cancel:
		_back()
	elif button == "menu" and pressed and phase.is_empty() and ui.menu_kind.is_empty() and not ui.is_chat_open():
		_review_action("menu")
	elif select_up and ui.menu_kind == "radial":
		ui.radial_button.grab_focus()
	elif not button.is_empty() and not pressed and not hold_action.is_empty():
		if hold_action == button or hold_action == "lower" and button == "lens":
			_hold_input(button, false)
		else:
			return
	elif not button.is_empty() and pressed and phase.is_empty() and not photos.typing() and not ui.accent_is_open() 			and not get_viewport().gui_get_focus_owner() is LineEdit and (not ui.is_chat_open() or button in ["chat", "lens", "toggle"]):
		if not ui.menu_kind.is_empty() and ui.menu_kind not in ["inventory", "options"]:
			return
		if button == "target":
			if _input_blocked(): return
			if not targeting.lock_source.is_empty():
				targeting.release()
			else:
				var view := get_viewport().get_camera_3d()
				var target := _pick_target(get_viewport().get_visible_rect().size * .5)
				targeting.step(0, target_candidates, camera.global_position, view, _target_clear_ray)
				targeting.acquire_innate(target, target_candidates, camera.global_position)
		elif button in ["inventory", "toggle"]:
			_review_action("lens" if button == "toggle" else button)
		else:
			_hold_input(button, true)
	else:
		return
	get_viewport().set_input_as_handled()

func _is_tv() -> bool:
	return OS.has_feature("web") and bool(JavaScriptBridge.eval("window.location.pathname.startsWith('/tv/') && window.parent !== window"))

func _save_interface_settings() -> void:
	var prefs := interface_preferences.duplicate(true)
	prefs.merge({"motion": reduced_motion, "audio": equipment_audio, "tint": tint, "touch": touch_mode, "arrows": ui.touch_arrows, "dual": ui.touch_dual, "launcher": ui.launcher_index, "graphics_profile": graphics_profile, "graphics_scale": graphics_scale_override, "graphics_fps": graphics_fps_override, "display_mode": display_mode}, true)
	interface_preferences = prefs
	if OS.has_feature("web"):
		JavaScriptBridge.eval("try { localStorage.setItem('commons.interface.v1', %s); } catch (_) {}" % JSON.stringify(JSON.stringify(prefs)))
	else:
		var config := ConfigFile.new()
		config.set_value("interface", "preferences", prefs)
		config.save("user://interface.cfg")

func _load_interface_settings() -> void:
	var prefs: Variant = null
	if OS.has_feature("web"):
		prefs = JSON.parse_string(str(JavaScriptBridge.eval("(() => { try { return localStorage.getItem('commons.interface.v1') || 'null'; } catch (_) { return 'null'; } })()")))
	else:
		var config := ConfigFile.new()
		if config.load("user://interface.cfg") == OK:
			prefs = config.get_value("interface", "preferences", {})
	if not prefs is Dictionary:
		return
	interface_preferences = prefs.duplicate(true)
	if prefs.get("display_mode") in ["Automatic", "Windowed", "Fullscreen"]:
		display_mode = prefs.display_mode
	if prefs.get("graphics_profile") in GRAPHICS_PROFILES:
		graphics_profile = prefs.graphics_profile
	if (prefs.get("graphics_scale") is float or prefs.get("graphics_scale") is int) and prefs.graphics_scale in GRAPHICS_SCALES:
		graphics_scale_override = int(prefs.graphics_scale)
	if (prefs.get("graphics_fps") is float or prefs.get("graphics_fps") is int) and prefs.graphics_fps in GRAPHICS_FPS:
		graphics_fps_override = int(prefs.graphics_fps)
	if (prefs.get("launcher") is float or prefs.get("launcher") is int) and is_finite(float(prefs.launcher)):
		ui.launcher_index = clampi(int(prefs.launcher), 0, 5)
	if prefs.get("motion") is bool:
		reduced_motion = prefs.motion
	if prefs.get("audio") is bool:
		equipment_audio = prefs.audio
	if (prefs.get("tint") is float or prefs.get("tint") is int) and is_finite(float(prefs.tint)):
		tint = clampf(float(prefs.tint), 0.0, .24)
	if (prefs.get("touch") is float or prefs.get("touch") is int) and is_finite(float(prefs.touch)):
		touch_mode = clampi(int(prefs.touch), 0, 2)
	if prefs.get("dual") is bool:
		ui.touch_dual = prefs.dual
	if prefs.get("arrows") is bool:
		ui.touch_arrows = prefs.arrows

func _clear_targets() -> void:
	targeting.clear()
	target_candidates.clear()
	bench_nodes.clear()
	if is_instance_valid(target_projection): target_projection.clear()
	if is_instance_valid(ui) and is_instance_valid(ui.target_controls):
		ui.show_target("", "", false, false, {}, false)

func _mesh_parts(root: Node3D) -> Array:
	var parts: Array = []
	for node in root.find_children("*", "MeshInstance3D", true, false):
		if node.is_visible_in_tree() and node.mesh != null and not node.get_meta("scouter_outline", false):
			parts.append({"mesh": node.mesh, "transform": node.global_transform, "node": node})
	return parts

func _collect_targets() -> Dictionary:
	var result: Dictionary = {}
	if not _in_garden():
		var chairs := [chair]
		if room.has("tableSeats"):
			for name in ["NorthChair", "WestChair", "EastChair"]:
				var other := hall.get_node_or_null(name)
				if other != null: chairs.append(other)
		for candidate in chairs:
			if not candidate.is_visible_in_tree(): continue
			result["seat:" + str(candidate.name)] = {"point": candidate.global_position + Vector3.UP * .6,
				"root": candidate, "parts": _mesh_parts(candidate), "label": "Seat"}
	elif is_instance_valid(test_room):
		if bench_nodes.is_empty():
			for node in test_room.find_children("*", "GeometryInstance3D", true, false):
				var mesh: Mesh = node.mesh if node is MeshInstance3D else node.multimesh.mesh if node is MultiMeshInstance3D and node.multimesh != null else null
				if mesh != null and str(mesh.resource_name) in preload("res://interaction-seats.json").data.benchMeshNames:
					bench_nodes.append(node)
		for seat in garden_tap_seats:
			var point := Vector3(seat.center[0], seat.center[1], seat.center[2])
			var parts: Array = []
			for node in bench_nodes:
				if not is_instance_valid(node) or not node.is_visible_in_tree(): continue
				var transforms: Array[Transform3D] = []
				var mesh: Mesh
				if node is MeshInstance3D:
					mesh = node.mesh
					transforms.append(node.global_transform)
				else:
					mesh = node.multimesh.mesh
					var placements: Array = node.get_meta("placements", [])
					var count: int = node.multimesh.instance_count if node.multimesh.visible_instance_count < 0 else node.multimesh.visible_instance_count
					for index in range(count):
						transforms.append(node.global_transform * (placements[index] if index < placements.size() else node.multimesh.get_instance_transform(index)))
				for transform in transforms:
					var center: Vector3 = transform * mesh.get_aabb().get_center()
					if Vector2(center.x - point.x, center.z - point.z).length() < 1.0:
						parts.append({"mesh": mesh, "transform": transform, "node": node})
			if not parts.is_empty():
				result["bench:" + str(seat.id)] = {"point": point, "parts": parts, "label": "Bench", "seat": seat}
	if is_instance_valid(passage) and is_instance_valid(passage.stone) and passage.stone.is_visible_in_tree() and not passage.revealing:
		result["passage"] = {"point": passage.stone.to_global(Vector3(0, .6, 0)), "root": passage.stone,
			"parts": _mesh_parts(passage.stone), "label": "Safe Passage"}
	if is_instance_valid(synthetic_specimen) and room.get("scouterFixture", false):
		result["specimen:" + str(survey.specimen.id)] = {"point":synthetic_specimen.global_position + Vector3.UP * .3,
			"root":synthetic_specimen, "parts":_mesh_parts(synthetic_specimen), "label":"Synthetic block"}
	return result

func _id_for_hit(hit: Dictionary) -> String:
	if not hit.has("node"): return ""
	for id in target_candidates:
		var entry: Dictionary = target_candidates[id]
		if entry.has("root"):
			if entry.root == hit.node or entry.root.is_ancestor_of(hit.node): return id
		elif entry.has("seat"):
			var belongs := false
			for part in entry.parts:
				if part.node == hit.node: belongs = true
			var local: Vector3 = (hit.point - entry.point).rotated(Vector3.UP, -float(entry.seat.yaw))
			if belongs and absf(local.x) <= .86 and absf(local.z) <= .45 and absf(local.y) <= .6: return id
	return ""

func _target_ray(origin: Vector3, direction: Vector3, maximum: float) -> Dictionary:
	var hit: Dictionary = touch_targets.hit(_active_room_node(), origin, direction, maximum)
	for source in [avatars, passage, synthetic_specimen]:
		if not is_instance_valid(source): continue
		var other: Dictionary = touch_targets.hit(source, origin, direction, float(hit.distance))
		if other.has("node"): hit = other
	return hit

func _target_clear_ray(id: String, origin: Vector3, point: Vector3) -> bool:
	var offset := point - origin
	if offset.length_squared() < .0001: return false
	return _id_for_hit(_target_ray(origin, offset.normalized(), offset.length() + .08)) == id

func _pick_target(screen: Vector2) -> String:
	if _input_blocked() or placing or photos.owns_view(): return ""
	target_candidates = _collect_targets()
	var view := get_viewport().get_camera_3d()
	var hit := _target_ray(view.project_ray_origin(screen), view.project_ray_normal(screen), targeting.DISCOVERY_RANGE)
	return _id_for_hit(hit)

func _select_target(id: String) -> void:
	if id.is_empty():
		if targeting.lock_source.is_empty(): targeting.clear()
		return
	var view := get_viewport().get_camera_3d()
	targeting.step(0, target_candidates, camera.global_position, view, _target_clear_ray)
	targeting.select(id, target_candidates, camera.global_position, "optical" if FEATURES.OPTICAL_ENABLED and lowered else "innate")

func _target_action(id: String) -> String:
	if not target_candidates.has(id) or not targeting.visible.get(id, false): return ""
	# Reuse the existing reach / nearest-seat / occupancy contract, never label a farther seat Sit.
	var point: Vector3 = target_candidates[id].point
	var view := get_viewport().get_camera_3d()
	if id.begins_with("specimen:"):
		return "Scan" if active_tool == "scanner" and survey.get("accepted", false) and not survey.get("deferred", false) and camera.global_position.distance_to(point) <= 2.0 and _target_clear_ray(id, view.global_position, point) else ""
	if _touch_target(view.unproject_position(point)) != id: return ""
	if room.has("tableSeats"):
		var seats := {"seat:Chair": "hall/south", "seat:NorthChair": "hall/north", "seat:WestChair": "hall/west", "seat:EastChair": "hall/east"}
		for entry in visitors.values():
			if entry.get("seated", false) and entry.get("seat_id", "") == seats.get(id, "invalid"):
				return ""
	elif id.begins_with("bench:"):
		var free := false
		for side in ["left", "right"]:
			var occupied := false
			for entry in visitors.values():
				if entry.get("seated", false) and entry.get("seat_id", "") == id.trim_prefix("bench:") + "/" + side: occupied = true
			if not occupied: free = true
		if not free: return ""
	return "Travel" if id == "passage" else "Sit"

func _step_targets(delta: float) -> void:
	if visitor_id.is_empty() or room_change_elapsed > 0 or not phase.is_empty():
		_clear_targets()
		return
	target_elapsed += delta
	# Discovery has a bounded refresh cadence; deliberate pick/action always rechecks immediately.
	if target_elapsed < .1: return
	var elapsed := target_elapsed
	target_elapsed = 0
	target_candidates = _collect_targets()
	var view := get_viewport().get_camera_3d()
	targeting.step(elapsed, target_candidates, camera.global_position, view, _target_clear_ray)
	var active := FEATURES.OPTICAL_ENABLED and lowered and item.has("itemId") and not _input_blocked() and not photos.owns_view() and not photos.busy
	if FEATURES.OPTICAL_ENABLED:
		target_projection.show_targets(target_candidates, targeting.visible, active)
	elif not target_projection.copies.is_empty():
		target_projection.clear()
	var id: String = targeting.selected
	var caption := ""
	var action := ""
	var can_lock := false
	if target_candidates.has(id):
		caption = ("Locked · " if not targeting.lock_source.is_empty() else "") + str(target_candidates[id].label)
		action = _target_action(id)
		can_lock = targeting.visible.get(id, false) and camera.global_position.distance_to(target_candidates[id].point) <= targeting.LOCK_RANGE
	ui.scanner_bar.visible = active_tool == "scanner" and not _input_blocked()
	ui.scan_button.disabled = action != "Scan"
	var had_route := not survey_route.is_empty()
	while not survey_route.is_empty() and Vector2(camera.position.x - survey_route[0].x, camera.position.z - survey_route[0].z).length() < .45:
		survey_route.remove_at(0)
	if had_route and survey_route.is_empty(): sound_events.publish("navigation.arrived")
	var indicator: Dictionary = targeting.indicator(view) if FEATURES.OPTICAL_ENABLED else {}
	if targeting.selected.is_empty() and not survey_route.is_empty() and active:
		indicator = ROUTE.bearing(view, survey_route[0] + Vector3.UP * .3)
	ui.show_target(caption, action, not targeting.lock_source.is_empty(), can_lock, indicator, not _input_blocked() and not photos.owns_view() and not photos.busy)

func _strafe_clear(start: Vector3, end: Vector3) -> bool:
	var offset := end - start
	if offset.length_squared() < .000001: return true
	var direction := offset.normalized()
	var side := Vector3(-direction.z, 0, direction.x) * .18
	for margin in [Vector3.ZERO, side, -side]:
		var origin: Vector3 = start + margin - Vector3.UP * (eye_height - .55)
		if touch_targets.hit(_active_room_node(), origin, direction, offset.length() + .18).has("node"):
			return false
	return true

func _companion_action(message: Dictionary) -> void:
	var status := "unavailable"
	var action := str(message.get("action", ""))
	if Time.get_ticks_msec() < local_priority_until:
		status = "local-priority"
	elif window_focused and room_change_elapsed <= 0 and phase.is_empty() and not photos.typing() and not get_viewport().gui_get_focus_owner() is LineEdit:
		if action == "back":
			_back()
			status = "applied"
		elif action in ["up", "down"]:
			if ui.launcher_open:
				ui.launcher_step(-1 if action == "up" else 1)
				status = "applied"
			elif not ui.menu_kind.is_empty():
				ui.panel_step(-1 if action == "up" else 1)
				status = "applied"
		elif action == "confirm":
			if ui.launcher_open:
				ui.review_digital.get_child(ui.launcher_index).pressed.emit()
				status = "applied"
			elif not ui.menu_kind.is_empty():
				var focused := get_viewport().gui_get_focus_owner() as Button
				if focused != null and ui.review_menu.is_ancestor_of(focused) and not focused.disabled:
					focused.pressed.emit()
					status = "applied"
		elif not _input_blocked():
			var actions := {"launcher":"menu", "settings":"options", "lock":"innateLock", "chat":"chat", "view":"view"}
			if action == "interact":
				_interact()
				status = "applied"
			elif actions.has(action):
				if action == "lock" and targeting.selected.is_empty():
					_send({"type":"companionActionAck", "sequence":int(message.get("sequence", 0)), "status":"unavailable"})
					return
				_review_action(actions[action])
				status = "applied"
	_send({"type":"companionActionAck", "sequence":int(message.get("sequence", 0)), "status":status})

func _clear_survey() -> void:
	scan_audio_pending = false
	survey_route.clear()
	if is_instance_valid(synthetic_specimen):
		synthetic_specimen.queue_free()
	synthetic_specimen = null
	survey = {}
	photos.survey_state({})
	active_tool = ""
	if is_instance_valid(ui) and is_instance_valid(ui.scanner_bar): ui.scanner_bar.hide()

func _apply_survey(value: Variant) -> void:
	if not FEATURES.OPTICAL_ENABLED: return
	if not room.get("scouterFixture", false) or not value is Dictionary or value.is_empty(): return
	var specimen: Dictionary = value.get("specimen", {})
	if specimen.get("id", "") != "synthetic-calibration-block-v1": return
	var discovered: bool = not survey.get("scanned", false) and bool(value.get("scanned", false))
	survey = value
	if discovered and scan_audio_pending:
		sound_events.publish("scan.identified")
		sound_events.publish("compendium.discovered")
	scan_audio_pending = false
	if survey.get("deferred", false) or survey.get("complete", false): survey_route.clear()
	if not is_instance_valid(synthetic_specimen):
		var point := Vector2(float(specimen.position.x), float(specimen.position.z))
		var ground: Variant = GENESIS_NAV.ground(point)
		if ground == null: return
		synthetic_specimen = preload("res://synthetic_specimen.gd").new()
		add_child(synthetic_specimen)
		synthetic_specimen.position = Vector3(point.x, float(ground), point.y)
	photos.survey_state(survey)
	ui.show_notice("Synthetic calibration complete." if survey.get("complete", false) else "Synthetic specimen identified. Save and attach a photo in Camera." if survey.get("scanned", false) else "Synthetic calibration available in Navigation.")

# Samples real presentation state, never raw input events. No frame-rate-dependent cues.
func _observe_sound() -> void:
	sound_events.set_enabled(equipment_audio)
	if visitor_id.is_empty(): return
	var action := ""
	if is_instance_valid(ui.target_interact) and ui.target_interact.is_visible_in_tree():
		action = str(ui.target_interact.get_meta("caption", ""))
	sound_events.observe({"lens":lowered, "launcher":ui.launcher_open, "chat":ui.is_chat_open(),
		"seated":_seated(), "moving":local_speed > (.08 if sound_events.previous.get("moving", false) else .2),
		"phone":phone_until != 0, "panel":ui.menu_kind, "target":targeting.selected,
		"lock":targeting.lock_source, "action":action, "tool":active_tool,
		"route":not survey_route.is_empty(), "occluded":targeting.occluded})
