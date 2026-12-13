extends CanvasLayer

signal join_requested(display_name: String, room_key: String, outfit: Dictionary)
signal accent_requested(accent: String)
signal accent_opened
signal place_requested
signal view_requested
signal seat_requested
signal room_requested
signal chat_requested(message: String)
signal direction_changed(key: String, pressed: bool)
signal touch_move(value: Vector2)
signal touch_look(delta: Vector2)
signal touch_interact
signal touch_target(target: String)
signal launcher_focused(index: int)
const TOUCH_PAD = preload("res://touch_pad.gd")
var circle_pad: Control
var drag_pad: Control
var touch_actions: HBoxContainer
var interact_button: Button

const AVATARS = preload("res://avatar_catalog.gd")

const INK := Color("#f1e6cf")
const BRASS := Color("#dbb985")
const MUTED := Color("#b3c4ba")

const GLYPHS = preload("res://input_prompts.gd")
const GLASS = preload("res://optical_glass.gdshader")
var glass_material := ShaderMaterial.new()
var optical_active := false
var glass_surfaces: Array[ColorRect] = []
var arrow_controls: Control
var touch_arrows := false
var touch_dual := false
var gestures = preload("res://touch_gestures.gd").new()
var optical_tab: Control
var tab_glyph: Label
var touch_enabled := false
var tab_allowed: Callable
var tab_mouse_down := false
var scanner_bar: HBoxContainer
var scan_button: Button
var target_controls: VBoxContainer
var target_caption: Label
var target_back: Button
var target_lock: Button
var target_interact: Button
var target_arrow: Control
var launcher_scroll: ScrollContainer
var launcher_open := false
var launcher_index := 0
var panel_has_choice := false
var menu_scroll: ScrollContainer
var menu_footer: HBoxContainer
var menu_back: Button
var menu_close: Button
var compact_mobile := false
var loading_panel: PanelContainer
var loading_label: Label
var overlay: Control
var lobby: PanelContainer
var hud: Control
var top_panel: PanelContainer
var action_panel: HBoxContainer
var menu_button: Button
var stand_button: Button
var minimal_world := false
var accent_enabled := false
var status: Label
var join_button: Button
var name_field: LineEdit
var key_field: LineEdit
var model_select: OptionButton
var palette_select: OptionButton
var outfit_changed := false
var connection_note: Label
var room_status: Label
var accent_button: Button
var accent_home: Control
var accent_editor: VBoxContainer
var accent_field: LineEdit
var accent_preview: ColorRect
var accent_status: Label
var accent_save: Button
var saved_accent := ""
var place_button: Button
var sit_button: Button
var instruction: Label
var log: RichTextLabel
var room_title: Label
var room_button: Button
var room_confirm: ConfirmationDialog
var chat_toggle: Button
var view_button: Button
var input_hint := "keyboard"
var garden_fixture := false
var test_room := false
var chat_field: LineEdit
var chat_drawer: PanelContainer
var native_chat_title: Label
var messages: Array[String] = []
var notice_timer: Timer
var proxy_sign_in := false
var web_chat: JavaScriptObject
var web_chat_send: JavaScriptObject

func _ready() -> void:
	compact_mobile = DisplayServer.is_touchscreen_available() or (OS.has_feature("web") and bool(JavaScriptBridge.eval("matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 0")))
	if compact_mobile:
		input_hint = "touch"
	glass_material.shader = GLASS
	overlay = Control.new()
	add_child(overlay)
	overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.theme = _theme()
	if OS.has_feature("web"):
		web_chat = JavaScriptBridge.get_interface("commonsChat")
		if web_chat != null:
			web_chat_send = JavaScriptBridge.create_callback(_submit_web_chat)
			web_chat.bind(web_chat_send)
	_build_lobby()
	_build_hud()
	build_review()
	_build_loading()
	gestures.ui = self
	add_child(gestures)
	gestures.tapped.connect(func(target: String) -> void: touch_target.emit(target))
	gestures.tab_action.connect(func(action: String) -> void: review_action.emit(action))
	get_viewport().size_changed.connect(reset_touch)
	notice_timer = Timer.new()
	notice_timer.one_shot = true
	notice_timer.timeout.connect(func() -> void: status.text = "")
	add_child(notice_timer)
	get_viewport().size_changed.connect(_queue_layout)
	overlay.move_child(optical_tab, overlay.get_child_count() - 1)
	_queue_layout()
	show_login("")

func _style(background: Color, border: Color, radius: int, padding: int) -> StyleBoxFlat:
	var box := StyleBoxFlat.new()
	box.bg_color = background
	box.border_color = border
	box.set_border_width_all(1)
	box.set_corner_radius_all(radius)
	for side in [SIDE_LEFT, SIDE_RIGHT, SIDE_TOP, SIDE_BOTTOM]:
		box.set_content_margin(side, maxi(4, roundi(padding * .55)) if compact_mobile else padding)
	return box

func _theme() -> Theme:
	var theme := Theme.new()
	theme.default_font = preload("res://assets/pocket/v1.7/PocketTextReview-Regular.ttf")
	theme.default_font.fallbacks = [ThemeDB.fallback_font]
	theme.default_font_size = 16 if compact_mobile else 17
	theme.set_color("font_color", "Label", INK)
	theme.set_color("default_color", "RichTextLabel", INK)
	theme.set_stylebox("panel", "PanelContainer", _style(Color("#132624ef"), Color("#9c7d4d"), 14, 17))
	theme.set_stylebox("normal", "LineEdit", _style(Color("#0b1718"), Color("#647c6d"), 7, 10))
	theme.set_stylebox("focus", "LineEdit", _style(Color("#0b1718"), BRASS, 7, 10))
	theme.set_color("font_color", "LineEdit", INK)
	theme.set_color("font_placeholder_color", "LineEdit", MUTED)
	theme.set_stylebox("normal", "Button", _style(Color("#263e38"), Color("#9c7d4d"), 7, 9))
	theme.set_stylebox("hover", "Button", _style(Color("#34554a"), BRASS, 7, 9))
	theme.set_stylebox("pressed", "Button", _style(Color("#705834"), BRASS, 7, 9))
	theme.set_stylebox("disabled", "Button", _style(Color("#27302b"), Color("#50584c"), 7, 9))
	theme.set_color("font_color", "Button", INK)
	return theme

func _label(value: String, size: int, color: Color = INK) -> Label:
	var label := Label.new()
	label.text = value
	label.add_theme_font_size_override("font_size", maxi(14, roundi(size * .85)) if compact_mobile else size)
	label.set_meta("base_ink", color)
	label.add_theme_color_override("font_color", Color("#ffe275") if optical_active else color)
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return label

func _button(value: String) -> Button:
	var button := Button.new()
	button.text = value
	button.custom_minimum_size = Vector2(44, 44)
	return button

func _column(parent: Control, spacing: int) -> VBoxContainer:
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", maxi(3, roundi(spacing * .6)) if compact_mobile else spacing)
	parent.add_child(column)
	return column

func _build_lobby() -> void:
	var center := CenterContainer.new()
	overlay.add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	lobby = PanelContainer.new()
	lobby.custom_minimum_size.x = 245 if compact_mobile else 324
	center.add_child(lobby)
	var column := _column(lobby, 10)
	column.add_child(_label("COMMONS", 15, BRASS))
	name_field = LineEdit.new()
	name_field.custom_minimum_size.y = 44
	name_field.placeholder_text = "Display name"
	name_field.max_length = 32
	column.add_child(name_field)
	model_select = OptionButton.new()
	model_select.tooltip_text = "Avatar"
	model_select.custom_minimum_size.y = 44
	column.add_child(model_select)
	for id in AVATARS.CATALOG.data.models:
		model_select.add_item(str(AVATARS.model(id).label))
		model_select.set_item_metadata(model_select.item_count - 1, id)
	model_select.item_selected.connect(func(_index: int) -> void:
		palette_select.select(0)
		outfit_changed = true
	)
	palette_select = OptionButton.new()
	palette_select.tooltip_text = "Coat and skin palette"
	palette_select.custom_minimum_size.y = 44
	column.add_child(palette_select)
	for description in AVATARS.CATALOG.data.palettes:
		palette_select.add_item(str(description))
	palette_select.item_selected.connect(func(_index: int) -> void: outfit_changed = true)
	key_field = LineEdit.new()
	key_field.custom_minimum_size.y = 44
	key_field.placeholder_text = "Room key"
	key_field.secret = true
	key_field.max_length = 256
	column.add_child(key_field)
	join_button = _button("Enter")
	column.add_child(join_button)
	connection_note = _label("", 14, MUTED)
	connection_note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	column.add_child(connection_note)
	join_button.pressed.connect(_submit_join)
	key_field.text_submitted.connect(func(_value: String) -> void: _submit_join())
	name_field.text_submitted.connect(_submit_name)

func remember_character(display_name: String, model: String, palette: int) -> void:
	if name_field.text.is_empty():
		name_field.text = display_name
	if not outfit_changed:
		for index in model_select.item_count:
			if model_select.get_item_metadata(index) == model:
				model_select.select(index)
				break
		palette_select.select(clampi(palette + 1, 0, palette_select.item_count - 1))
	join_button.text = "Enter"

func enable_proxy_sign_in() -> void:
	proxy_sign_in = true
	key_field.hide()

func _submit_name(_value: String) -> void:
	if proxy_sign_in:
		_submit_join()
	else:
		key_field.grab_focus()

func _submit_join() -> void:
	if join_button.disabled:
		return
	if name_field.text.strip_edges().is_empty() or (not proxy_sign_in and key_field.text.is_empty()):
		connection_note.text = "Enter a display name and room key."
		return
	key_field.release_focus()
	name_field.release_focus()
	var outfit := {}
	if outfit_changed:
		outfit = {"model": model_select.get_selected_metadata(), "palette": palette_select.selected - 1}
	join_requested.emit(name_field.text.strip_edges(), key_field.text, outfit)

func _build_hud() -> void:
	hud = Control.new()
	overlay.add_child(hud)
	hud.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var top := PanelContainer.new()
	top_panel = top
	hud.add_child(top)
	top.position = Vector2(12, 12)
	var title := _column(top, 0)
	accent_home = title
	room_title = _label("Founding Hall", 23)
	title.add_child(room_title)
	room_button = _button("")
	room_button.hide()
	title.add_child(room_button)
	room_confirm = ConfirmationDialog.new()
	room_confirm.title = "Change room"
	add_child(room_confirm)
	room_button.pressed.connect(func() -> void: room_confirm.popup_centered())
	room_confirm.confirmed.connect(func() -> void: room_requested.emit())
	room_status = _label("", 14, MUTED)
	title.add_child(room_status)
	accent_button = _button("Player accent")
	accent_button.hide()
	title.add_child(accent_button)
	accent_editor = VBoxContainer.new()
	accent_editor.hide()
	title.add_child(accent_editor)
	accent_status = _label("", 14, MUTED)
	accent_editor.add_child(accent_status)
	accent_preview = ColorRect.new()
	accent_preview.custom_minimum_size.y = 10
	accent_preview.mouse_filter = Control.MOUSE_FILTER_IGNORE
	accent_editor.add_child(accent_preview)
	accent_editor.add_child(_label("sRGB hex colour", 14))
	accent_field = LineEdit.new()
	accent_field.custom_minimum_size.y = 44
	accent_field.placeholder_text = "#rrggbb"
	accent_field.max_length = 7
	accent_field.accessibility_name = "Player accent sRGB hex colour"
	accent_editor.add_child(accent_field)
	accent_field.text_changed.connect(func(value: String) -> void:
		if _valid_accent(value.to_lower()):
			accent_preview.color = Color(value)
		else:
			accent_preview.color = Color("#66726f")
	)
	accent_field.text_submitted.connect(func(_value: String) -> void: _submit_accent())
	accent_save = _button("Save accent")
	accent_save.pressed.connect(_submit_accent)
	accent_editor.add_child(accent_save)
	var done := _button("Close")
	done.pressed.connect(func() -> void: review_action.emit("close"))
	accent_editor.add_child(done)
	accent_button.pressed.connect(_open_accent)

	var actions := HBoxContainer.new()
	action_panel = actions
	hud.add_child(actions)
	actions.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	actions.offset_left = -145 if compact_mobile else -264
	actions.offset_right = -12
	actions.offset_top = 15
	actions.add_theme_constant_override("separation", 6)
	place_button = _button("Move chair")
	sit_button = _button("Sit")
	actions.add_child(place_button)
	actions.add_child(sit_button)
	view_button = _button("View")
	view_button.accessibility_name = "Toggle first and third person"
	actions.add_child(view_button)
	view_button.pressed.connect(func() -> void: view_requested.emit())
	place_button.pressed.connect(func() -> void: place_requested.emit())
	sit_button.pressed.connect(func() -> void: seat_requested.emit())

	var footer := VBoxContainer.new()
	hud.add_child(footer)
	footer.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	footer.offset_left = 12
	footer.offset_right = -12
	footer.offset_top = -170
	footer.offset_bottom = -12
	footer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	status = _label("", 17, BRASS)
	status.add_theme_color_override("font_shadow_color", Color.BLACK)
	status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	footer.add_child(status)
	instruction = _label("", 15)
	instruction.add_theme_color_override("font_shadow_color", Color.BLACK)
	instruction.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	instruction.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	footer.add_child(instruction)
	var lower := HBoxContainer.new()
	lower.mouse_filter = Control.MOUSE_FILTER_IGNORE
	footer.add_child(lower)
	var arrows := GridContainer.new()
	arrows.columns = 3
	arrows.mouse_filter = Control.MOUSE_FILTER_IGNORE
	arrow_controls = arrows
	overlay.add_child(arrows)
	arrows.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
	arrows.offset_left = 12
	arrows.offset_top = -100 if compact_mobile else -115
	arrows.hide()
	for key in ["", "forward", "", "left", "back", "right"]:
		if key.is_empty():
			arrows.add_child(Control.new())
		else:
			arrows.add_child(_direction_button(key))
	# Build once for every device; last meaningful input controls visibility.
	arrows.hide()
	circle_pad = TOUCH_PAD.new()
	overlay.add_child(circle_pad)
	circle_pad.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
	circle_pad.offset_left = 12
	circle_pad.offset_right = 112
	circle_pad.offset_top = -160
	circle_pad.offset_bottom = -60
	circle_pad.moved.connect(func(value: Vector2) -> void: touch_move.emit(value))
	drag_pad = TOUCH_PAD.new()
	drag_pad.look_pad = true
	overlay.add_child(drag_pad)
	drag_pad.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	drag_pad.offset_left = -112
	drag_pad.offset_right = -12
	drag_pad.offset_top = -160
	drag_pad.offset_bottom = -60
	touch_actions = HBoxContainer.new()
	overlay.add_child(touch_actions)
	touch_actions.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	touch_actions.offset_left = -120
	touch_actions.offset_top = -54
	touch_actions.offset_right = -12
	touch_actions.offset_bottom = -10
	touch_actions.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	var interact := _button("Act")
	interact_button = interact
	interact.custom_minimum_size.x = 64
	GLYPHS.decorate(interact, "interact", "touch")
	interact.pressed.connect(func() -> void: touch_interact.emit())
	touch_actions.add_child(interact)
	var view := _button("View")
	view.custom_minimum_size.x = 64
	GLYPHS.decorate(view, "view", "touch")
	view.pressed.connect(func() -> void: view_requested.emit())
	touch_actions.add_child(view)
	view_button.hide()
	movement_controls = circle_pad
	var spacer := Control.new()
	spacer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	lower.add_child(spacer)
	if web_chat != null:
		return
	chat_toggle = _button("Chat")
	chat_toggle.size_flags_vertical = Control.SIZE_SHRINK_END
	lower.add_child(chat_toggle)
	chat_toggle.pressed.connect(_toggle_chat)

	chat_drawer = PanelContainer.new()
	hud.add_child(chat_drawer)
	chat_drawer.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	chat_drawer.offset_left = -326
	chat_drawer.offset_right = -12
	chat_drawer.offset_top = -311
	chat_drawer.offset_bottom = -94
	var chat_column := _column(chat_drawer, 6)
	var chat_header := HBoxContainer.new()
	chat_column.add_child(chat_header)
	native_chat_title = _label("Room chat", 16)
	native_chat_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	chat_header.add_child(native_chat_title)
	var close_chat_button := _button("Close")
	chat_header.add_child(close_chat_button)
	close_chat_button.pressed.connect(close_chat)
	log = RichTextLabel.new()
	log.fit_content = false
	log.scroll_following = true
	log.custom_minimum_size.y = 60
	log.size_flags_vertical = Control.SIZE_EXPAND_FILL
	chat_column.add_child(log)
	var chat_row := HBoxContainer.new()
	chat_column.add_child(chat_row)
	chat_field = LineEdit.new()
	chat_field.custom_minimum_size.y = 44
	chat_field.placeholder_text = "Message"
	chat_field.max_length = 1000
	chat_field.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	chat_row.add_child(chat_field)
	var send_button := _button("Send")
	chat_row.add_child(send_button)
	send_button.pressed.connect(_submit_chat)
	chat_field.text_submitted.connect(func(_value: String) -> void: _submit_chat())

func _valid_accent(value: String) -> bool:
	if value.length() != 7 or not value.begins_with("#"):
		return false
	for digit in value.substr(1):
		if not "0123456789abcdef".contains(digit):
			return false
	return true

func setup_accent(enabled: bool, value: Variant) -> void:
	_close_accent()
	accent_enabled = enabled
	accent_button.hide()
	saved_accent = str(value) if value is String else ""
	accent_save.disabled = false


func accent_is_open() -> bool:
	return accent_editor.visible

func _open_accent() -> void:
	if not accent_enabled:
		return
	top_panel.show()
	review_panel("accent", "Accent")
	accent_editor.reparent(menu_content)
	accent_editor.show()
	_queue_layout()
	accent_field.text = saved_accent
	accent_preview.color = Color(saved_accent) if not saved_accent.is_empty() else Color("#66726f")
	accent_status.text = "Choose your accent" if saved_accent.is_empty() else "Saved " + saved_accent
	accent_opened.emit()

func _close_accent() -> void:
	accent_editor.hide()
	if is_instance_valid(menu_content) and accent_editor.get_parent() == menu_content:
		accent_editor.reparent(accent_home)
	if minimal_world:
		top_panel.hide()
	accent_field.release_focus()

func _submit_accent() -> void:
	if accent_save.disabled:
		return
	var value := accent_field.text.strip_edges().to_lower()
	if not _valid_accent(value):
		accent_status.text = "Enter six hex digits after #"
		return
	accent_save.disabled = true
	accent_status.text = "Saving…"
	accent_requested.emit(value)

func accent_result(message: Dictionary) -> void:
	accent_save.disabled = false
	if message.get("status") in ["committed", "unchanged"]:
		saved_accent = str(message.accent)
		accent_status.text = "Saved " + saved_accent
	else:
		accent_status.text = "Could not save accent"

func _direction_button(key: String) -> Button:
	var button := _button("")
	button.custom_minimum_size = Vector2(44, 44) if compact_mobile else Vector2(49, 49)
	button.focus_mode = Control.FOCUS_NONE
	button.tooltip_text = "Walk " + key
	var axis: Vector2 = {
		"forward": Vector2.UP, "left": Vector2.LEFT,
		"back": Vector2.DOWN, "right": Vector2.RIGHT,
	}[key]
	button.draw.connect(func() -> void:
		var center := button.size * 0.5
		var side := axis.orthogonal()
		button.draw_line(center - axis * 8, center + axis * 8, Color("#ffe275") if optical_active else INK, 2.2, true)
		button.draw_polyline(PackedVector2Array([
			center + side * 5, center + axis * 8, center - side * 5,
		]), Color("#ffe275") if optical_active else INK, 2.2, true)
	)
	button.button_down.connect(func() -> void: direction_changed.emit(key, true))
	button.button_up.connect(func() -> void: direction_changed.emit(key, false))
	return button

func _toggle_chat() -> void:
	reset_touch()
	chat_drawer.visible = not chat_drawer.visible
	if not chat_drawer.visible:
		chat_field.release_focus()

func _submit_web_chat(arguments: Array) -> void:
	if not arguments.is_empty():
		chat_requested.emit(str(arguments[0]))

func is_chat_open() -> bool:
	return bool(web_chat.isOpen()) if web_chat != null else is_instance_valid(chat_drawer) and chat_drawer.visible

func _submit_chat() -> void:
	var message := chat_field.text.strip_edges()
	if not message.is_empty():
		chat_requested.emit(message)
		chat_field.clear()
	chat_field.release_focus()

func set_connecting() -> void:
	join_button.disabled = true
	connection_note.text = "Connecting…"

func show_login(reason: String) -> void:
	apply_optical(false)
	room_confirm.hide()
	finish_room_loading()
	_close_accent()
	hud.hide()
	_set_touch_visible(false)
	target_arrow = preload("res://target_indicator.gd").new()
	overlay.add_child(target_arrow)
	target_arrow.size = Vector2(80, 80)
	target_controls = VBoxContainer.new()
	target_controls.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(target_controls)
	target_caption = _label("", 14, Color("#ffe275"))
	target_controls.add_child(target_caption)
	target_caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var target_actions := HBoxContainer.new()
	target_controls.add_child(target_actions)
	target_actions.alignment = BoxContainer.ALIGNMENT_CENTER
	target_lock = _review_button(target_actions, "Lock", "innateLock")
	target_interact = _review_button(target_actions, "Interact", "targetInteract")
	target_back = _review_button(target_actions, "Back", "back")
	target_controls.hide()
	scanner_bar = HBoxContainer.new()
	scanner_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(scanner_bar)
	scanner_bar.add_child(_label("Scanner", 14, Color("#ffe275")))
	scan_button = _review_button(scanner_bar, "Scan", "scan")
	_review_button(scanner_bar, "Records", "compendium")
	_review_button(scanner_bar, "Close", "closeTool")
	scanner_bar.hide()
	review_bar.hide()
	optical_tab.hide()
	local_heading.hide()
	close_review_panel()
	if web_chat != null:
		web_chat.show(false)
	else:
		chat_drawer.hide()
	lobby.show()
	join_button.disabled = false
	connection_note.text = reason

func configure_room(room: Dictionary, in_test_room: bool) -> void:
	test_room = in_test_room
	minimal_world = room.has("stone")
	top_panel.visible = not minimal_world
	action_panel.visible = not minimal_world
	room_title.visible = not minimal_world
	room_status.visible = not minimal_world
	garden_fixture = bool(room.get("gardenFixture", false))
	room_title.text = str(room.get("title", "Founding Hall"))
	room_button.visible = not room.is_empty() and not room.has("stone")
	if room_button.visible:
		var fixture_route: bool = garden_fixture or room.exit.get("roomId") == "c006-b2b-garden-review-only"
		room_button.text = ("Travel stone: " if fixture_route else "Go to ") + str(room.exit.title)
		room_confirm.dialog_text = room_button.text + "?"
	room_button.disabled = false
	place_button.visible = not test_room and not compact_mobile and not room.has("tableSeats")
	sit_button.visible = not test_room or garden_fixture
	if chat_toggle != null:
		chat_toggle.visible = not minimal_world and (not test_room or garden_fixture)

func _build_loading() -> void:
	loading_panel = PanelContainer.new()
	overlay.add_child(loading_panel)
	loading_panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	loading_panel.grow_horizontal = Control.GROW_DIRECTION_BOTH
	loading_panel.grow_vertical = Control.GROW_DIRECTION_BOTH
	var content := _column(loading_panel, 8)
	loading_label = _label("", 18, BRASS)
	loading_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	content.add_child(loading_label)
	var progress := ProgressBar.new()
	progress.custom_minimum_size = Vector2(0, 10)
	progress.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	progress.show_percentage = false
	progress.indeterminate = true
	content.add_child(progress)
	_add_glass(loading_panel)
	loading_panel.hide()

func show_room_loading(message := "Changing rooms…") -> void:
	room_button.disabled = true
	loading_label.text = message
	loading_panel.show()

func finish_room_loading() -> void:
	room_button.disabled = false
	loading_panel.hide()

func show_world(history: Array) -> void:
	_close_accent()
	lobby.hide()
	key_field.clear()
	hud.show()
	_set_touch_visible(true)
	status.text = ""
	if web_chat != null:
		web_chat.show(not minimal_world and (not test_room or garden_fixture))
	else:
		chat_drawer.hide()
		chat_field.clear()
		messages.clear()
		log.clear()
	for entry in history:
		add_message(entry)

func add_message(entry: Dictionary) -> void:
	if web_chat != null:
		web_chat.append(entry.name, entry.text)
		return
	messages.append("%s: %s" % [entry.name, entry.text])
	if messages.size() > 100:
		messages.pop_front()
	log.text = "\n".join(messages)

func update_room(count: int, placing: bool, seated: bool, occupied: bool, other_name: String) -> void:
	room_status.text = "%d present" % count
	if compact_mobile or minimal_world:
		instruction.hide()
	place_button.disabled = occupied
	place_button.text = "Cancel move" if placing else "Move chair"
	sit_button.disabled = occupied and not seated
	sit_button.text = "Stand" if seated else "Sit"
	if placing:
		instruction.text = "Tap a clear spot on the floor."
	elif seated:
		instruction.text = _action_hint("Stand")
	elif not other_name.is_empty():
		instruction.text = "%s is seated" % other_name
	else:
		instruction.text = _action_hint("Sit") if sit_button.visible and not sit_button.disabled else ""

func _action_hint(action: String) -> String:
	match input_hint:
		"gamepad":
			return "%s · South button   |   View · Right stick click" % action
		"touch":
			return "%s · Tap button   |   View · Tap button" % action
		_:
			return "%s · E   |   View · V" % action

func show_notice(message: String) -> void:
	status.text = message
	notice_timer.start(3.5)

signal review_action(action: String)
signal review_hold(action: String, pressed: bool)

var review_bar: VBoxContainer
var lens_button: Button
var passage_button: Button
var offer_button: Button
var review_digital: GridContainer
var camera_shortcut: Button
var review_photo: Button
var local_heading: Label
var review_menu: PanelContainer
var menu_content: VBoxContainer
var menu_kind := ""
var review_veil: ColorRect
var optical_tint: ColorRect
var movement_controls: Control
var review_item := ""
var radial_button: Button
var radial_action := ""
var review_status: Label
var preview_lens: Node3D

func build_review() -> void:
	optical_tint = ColorRect.new()
	review_veil = ColorRect.new()
	for layer in [optical_tint, review_veil]:
		overlay.add_child(layer)
		overlay.move_child(layer, 0 if layer == optical_tint else overlay.get_child_count() - 1)
		layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
		layer.color = Color.TRANSPARENT
	review_veil.color = Color(0, 0, 0, 0)
	review_bar = VBoxContainer.new()
	review_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(review_bar)
	review_bar.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT, Control.PRESET_MODE_KEEP_SIZE)
	review_bar.offset_top = 12
	review_bar.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	review_bar.offset_right = -12
	lens_button = _review_button(review_bar, "", "lens")
	passage_button = _review_button(review_bar, "Safe Passage", "passage")
	offer_button = _review_button(review_bar, "Transmission complete", "offer")
	stand_button = _review_button(review_bar, "Stand", "stand")
	menu_button = _review_button(review_bar, "⋯", "menu")
	menu_button.size_flags_horizontal = Control.SIZE_SHRINK_END
	optical_tab = Control.new()
	overlay.add_child(optical_tab)
	optical_tab.custom_minimum_size = Vector2(56, 48)
	optical_tab.size = Vector2(56, 48)
	optical_tab.mouse_filter = Control.MOUSE_FILTER_STOP
	optical_tab.focus_mode = Control.FOCUS_ALL
	optical_tab.accessibility_name = "Swipe down to lower lens, up to raise lens"
	optical_tab.tooltip_text = "Swipe down to lower lens, up to raise lens"
	tab_glyph = _label("◈", 24, Color("#ffe275"))
	optical_tab.add_child(tab_glyph)
	tab_glyph.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	tab_glyph.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tab_glyph.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	tab_glyph.mouse_filter = Control.MOUSE_FILTER_IGNORE
	optical_tab.draw.connect(func() -> void:
		var shape := _style(Color(optical_accent(), .28), optical_accent(), 14, 0)
		optical_tab.draw_style_box(shape, Rect2(Vector2(5, 8), optical_tab.size - Vector2(10, 16)))
		if optical_tab.has_focus():
			optical_tab.draw_rect(Rect2(Vector2.ONE, optical_tab.size - Vector2.ONE * 2), Color("#ffe275"), false, 2)
	)
	optical_tab.gui_input.connect(_tab_input)
	optical_tab.focus_entered.connect(optical_tab.queue_redraw)
	optical_tab.focus_exited.connect(optical_tab.queue_redraw)
	review_digital = GridContainer.new()
	review_digital.columns = 1
	review_digital.mouse_filter = Control.MOUSE_FILTER_IGNORE
	launcher_scroll = ScrollContainer.new()
	launcher_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	overlay.add_child(launcher_scroll)
	launcher_scroll.add_child(review_digital)
	review_digital.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for entry in [["Comms", "chat"], ["Inventory", "inventory"], ["Navigation", "navigation"], ["Camera", "cameraApp"], ["Scanner", "scanner"], ["Settings", "options"]]:
		var button := _review_button(review_digital, entry[0], entry[1])
		button.custom_minimum_size.y = 44
		button.focus_entered.connect(func() -> void:
			if launcher_index != button.get_index():
				launcher_index = button.get_index()
				launcher_focused.emit(launcher_index)
		)
	review_photo = review_digital.get_child(3)
	camera_shortcut = _review_button(overlay, "Camera", "cameraApp")
	camera_shortcut.hide()
	local_heading = _label("", 16, Color("#ffe275"))
	overlay.add_child(local_heading)
	local_heading.hide()
	review_menu = PanelContainer.new()
	overlay.add_child(review_menu)
	review_menu.set_anchors_and_offsets_preset(Control.PRESET_CENTER, Control.PRESET_MODE_KEEP_SIZE)
	review_menu.grow_horizontal = Control.GROW_DIRECTION_BOTH
	review_menu.grow_vertical = Control.GROW_DIRECTION_BOTH
	_add_glass(review_menu)
	var frame := _column(review_menu, 6)
	menu_scroll = ScrollContainer.new()
	menu_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	menu_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	frame.add_child(menu_scroll)
	menu_content = _column(menu_scroll, 6)
	menu_content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	menu_footer = HBoxContainer.new()
	frame.add_child(menu_footer)
	menu_back = _review_button(menu_footer, "Back", "back")
	menu_back.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	menu_close = _review_button(menu_footer, "Close", "cancelPanel")
	menu_close.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for panel in [top_panel, loading_panel, chat_drawer]:
		if is_instance_valid(panel):
			_add_glass(panel)
	target_arrow = preload("res://target_indicator.gd").new()
	overlay.add_child(target_arrow)
	target_arrow.size = Vector2(80, 80)
	target_controls = VBoxContainer.new()
	target_controls.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(target_controls)
	target_caption = _label("", 14, Color("#ffe275"))
	target_controls.add_child(target_caption)
	target_caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var target_actions := HBoxContainer.new()
	target_controls.add_child(target_actions)
	target_actions.alignment = BoxContainer.ALIGNMENT_CENTER
	target_lock = _review_button(target_actions, "Lock", "innateLock")
	target_interact = _review_button(target_actions, "Interact", "targetInteract")
	target_back = _review_button(target_actions, "Back", "back")
	target_controls.hide()
	scanner_bar = HBoxContainer.new()
	scanner_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(scanner_bar)
	scanner_bar.add_child(_label("Scanner", 14, Color("#ffe275")))
	scan_button = _review_button(scanner_bar, "Scan", "scan")
	_review_button(scanner_bar, "Records", "compendium")
	_review_button(scanner_bar, "Close", "closeTool")
	scanner_bar.hide()
	review_bar.hide()
	optical_tab.hide()
	review_menu.hide()

func _review_button(parent: Control, caption: String, action: String) -> Button:
	var button := _button(caption)
	button.clip_text = parent == menu_content
	parent.add_child(button)
	GLYPHS.decorate(button, action, input_hint)
	button.pressed.connect(func() -> void: review_action.emit(action))
	return button

func _hold_button(parent: Control, caption: String, action: String) -> Button:
	var button := _button(caption)
	parent.add_child(button)
	GLYPHS.decorate(button, action, input_hint)
	button.accessibility_description = "Tap to open; hold for actions"
	button.button_down.connect(func() -> void: review_hold.emit(action, true))
	button.button_up.connect(func() -> void: review_hold.emit(action, false))
	return button

func _review_text(value: String, size: int) -> void:
	var label := _label(value, size, Color("#ffe275"))
	label.custom_minimum_size.x = 0
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	menu_content.add_child(label)

func review_panel(kind: String, title: String, description := "") -> void:
	set_launcher(false)
	reset_touch()
	close_chat()
	close_review_panel()
	menu_kind = kind
	panel_has_choice = false
	menu_close.grab_focus()
	_review_text(title, 21)
	if not description.is_empty():
		_review_text(description, 15)
	menu_back.visible = kind not in ["menu", "boot", "receipt", "offer", "inventory", "options"]
	menu_footer.show()
	menu_close.set_meta("caption", "Continue" if kind in ["boot", "receipt"] else "Close")
	GLYPHS.decorate(menu_close, "cancelPanel", input_hint)
	menu_scroll.scroll_vertical = 0
	review_menu.show()
	_queue_layout()

func review_brand(art: String) -> void:
	var label := _label(art, clampi(int(get_viewport().get_visible_rect().size.x / 20.0), 9, 16), Color("#ffe275"))
	var fixed := SystemFont.new()
	fixed.font_names = PackedStringArray(["monospace"])
	label.clip_text = true
	label.add_theme_font_override("font", fixed)
	label.add_theme_constant_override("line_spacing", -3)
	menu_content.add_child(label)
	var prompt := _label("> _", 26, Color("#ffe275"))
	prompt.add_theme_font_override("font", fixed)
	menu_content.add_child(prompt)

func review_pair_code(code: String) -> void:
	var field := LineEdit.new()
	field.custom_minimum_size.y = 44
	field.text = code
	field.editable = false
	menu_content.add_child(field)

func review_choice(caption: String, action: String, focus := false) -> void:
	if action in ["bootDone", "receiptDone"]:
		if focus:
			menu_close.grab_focus()
		return
	var button := _review_button(menu_content, caption, action)
	GLYPHS.decorate(button, action, input_hint)
	_queue_layout()
	if focus or not panel_has_choice:
		button.grab_focus()
	panel_has_choice = true

func review_radial(kind: String, title: String, action: String) -> void:
	review_panel(kind, title)
	var area := Control.new()
	area.custom_minimum_size.y = 88
	menu_content.add_child(area)
	radial_button = _review_button(area, action, action.to_lower())
	radial_button.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	radial_button.grow_horizontal = Control.GROW_DIRECTION_BOTH
	radial_action = action.to_lower()
	var center := _label("↑", 24)
	area.add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	center.grow_horizontal = Control.GROW_DIRECTION_BOTH

func close_review_panel() -> void:
	_close_accent()
	menu_kind = ""
	review_status = null
	preview_lens = null
	radial_button = null
	radial_action = ""
	for child in menu_content.get_children():
		menu_content.remove_child(child)
		child.queue_free()
	review_menu.hide()
	# Layout is derived from safe bounds after containers settle; never reset anchored offsets.

func set_review_layer(enabled: bool, name: String, lowered: bool, locked: bool,
		near_stone: bool, offer: bool, touch_mode: int, camera_available: bool, seated := false) -> void:
	review_item = name
	apply_optical(not name.is_empty())
	var digital := name.is_empty() or lowered
	review_bar.visible = enabled and (not locked or menu_kind == "radial")
	lens_button.hide()
	menu_button.visible = name.is_empty()
	optical_tab.visible = enabled and not name.is_empty() and (not locked or menu_kind == "menu")
	optical_tab.queue_redraw()
	menu_button.text = "⋯" if name.is_empty() else ("◇" if lowered else "◈")
	menu_button.set_meta("caption", menu_button.text)
	GLYPHS.decorate(menu_button, "menu", input_hint)
	menu_button.tooltip_text = "Menu" if name.is_empty() else name
	stand_button.visible = seated
	interact_button.set_meta("caption", "Stand" if seated else "Travel" if near_stone else "Sit")
	GLYPHS.decorate(interact_button, "interact", "touch")
	passage_button.visible = near_stone
	offer_button.visible = offer
	if not enabled or name.is_empty() or not lowered or locked:
		set_launcher(false)
	launcher_scroll.visible = launcher_open
	review_digital.visible = launcher_open
	local_heading.visible = enabled and not name.is_empty() and lowered and not locked
	optical_tab.accessibility_name = "Applications; swipe up to raise lens" if lowered else "Swipe down to lower lens"
	optical_tab.tooltip_text = "Tap applications · Swipe up to raise · G / RB lens" if lowered else "Swipe down to lower · G / RB / click"
	tab_glyph.text = "↑" if lowered else "↓"
	camera_shortcut.visible = enabled and camera_available and not locked
	review_photo.disabled = false
	review_photo.tooltip_text = "Camera release pending" if not camera_available else "Camera"
	if not enabled:
		return
	hud.visible = not locked
	if minimal_world:
		top_panel.visible = accent_editor.visible
		action_panel.hide()
	# The movement controls can outlive the digital HUD.
	_set_touch_visible(not locked, touch_mode == 2 or touch_mode == 1 and not digital)
	if is_instance_valid(native_chat_title):
		native_chat_title.text = "Room chat" if name.is_empty() else name + " chat"
	if web_chat != null:
		web_chat.optical(name, "#" + optical_accent().to_html(false))
		web_chat.setVisible(not name.is_empty() and not locked)
	elif locked:
		close_chat()

func update_local_heading(forward: Vector3, active: bool) -> void:
	local_heading.visible = active and not review_item.is_empty() and menu_kind.is_empty()
	if not local_heading.visible or Vector2(forward.x, forward.z).length_squared() < .0001:
		return
	# Local axes: -Z is 0°, +X is 90°. Not geographic north.
	var degrees := posmod(roundi(rad_to_deg(atan2(forward.x, -forward.z))), 360)
	var directions := ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
	var caption := "LOCAL %s %03d°" % [directions[posmod(roundi(float(degrees) / 45), 8)], degrees]
	if local_heading.text != caption:
		local_heading.text = caption

func _set_touch_visible(value: bool, hide_art := false) -> void:
	var show_controls := value and (compact_mobile or input_hint == "touch")
	touch_enabled = show_controls
	movement_controls.visible = show_controls and not touch_arrows
	arrow_controls.visible = show_controls and touch_arrows
	drag_pad.visible = show_controls and touch_dual
	circle_pad.modulate.a = 0.0 if hide_art else 1.0
	drag_pad.modulate.a = 0.0 if hide_art else 1.0
	arrow_controls.visible = arrow_controls.visible and not hide_art
	# Hidden preference retains the circular input regions without visible artwork.
	if show_controls and hide_art:
		circle_pad.show()
	touch_actions.hide() # View remains available on keyboard/gamepad; no permanent touch action strip.
	if not show_controls:
		circle_pad.reset()
		drag_pad.reset()

func toggle_chat() -> void:
	if web_chat != null:
		web_chat.toggle()
	else:
		_toggle_chat()

func close_chat() -> void:
	if web_chat != null:
		web_chat.setVisible(false)
	elif chat_drawer.visible:
		_toggle_chat()

func review_feedback(message: String) -> void:
	if not is_instance_valid(review_status):
		review_status = _label("", 14, Color("#ffe275"))
		review_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		menu_content.add_child(review_status)
	review_status.text = message

func review_hologram(lens: MeshInstance3D, rotate: bool) -> void:
	var holder := SubViewportContainer.new()
	holder.custom_minimum_size = Vector2(180, 105)
	holder.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
	menu_content.add_child(holder)
	var preview := SubViewport.new()
	preview.own_world_3d = true
	preview.transparent_bg = true
	preview.size = Vector2i(180, 105)
	holder.add_child(preview)
	var display := Camera3D.new()
	display.position = Vector3(0, .01, .48)
	display.fov = 37
	preview.add_child(display)
	display.make_current()
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-37, -28, 0)
	preview.add_child(light)
	preview.add_child(lens)
	lens.rotation = Vector3(.12, -.42, -.08)
	if rotate:
		preview_lens = lens

func _process(delta: float) -> void:
	_layout_review()
	for glass in glass_surfaces:
		glass.size = glass.get_parent().get_parent().size
	if is_instance_valid(preview_lens):
		preview_lens.rotation.y += delta * .65

func _add_glass(panel: Control) -> void:
	# A Node2D is ignored by Container layout and preserves normal draw order:
	# panel background, glass, then readable controls. No top-level canvas item.
	var surface := Node2D.new()
	panel.add_child(surface)
	panel.move_child(surface, 0)
	var glass := ColorRect.new()
	glass.name = "OpticalGlass"
	glass_surfaces.append(glass)
	glass.material = glass_material
	glass.mouse_filter = Control.MOUSE_FILTER_IGNORE
	surface.add_child(glass)
	glass.visible = optical_active

func optical_accent() -> Color:
	if _valid_accent(saved_accent):
		return Color(saved_accent)
	return Color("#ff78bc") if review_item == "Scouter" else Color("#5ce5dd") if review_item == "Visor" else Color("#c6c1ae")

func apply_optical(enabled: bool) -> void:
	var accent := optical_accent()
	glass_material.set_shader_parameter("accent", accent)
	circle_pad.optical = enabled
	drag_pad.optical = enabled
	if optical_active == enabled:
		return
	optical_active = enabled
	overlay.theme = _optical_theme() if enabled else _theme()
	for label in overlay.find_children("*", "Label", true, false):
		if label.has_meta("base_ink"):
			label.add_theme_color_override("font_color", Color("#ffe275") if enabled else label.get_meta("base_ink"))
	for glass in glass_surfaces:
		glass.visible = enabled
	circle_pad.queue_redraw()
	drag_pad.queue_redraw()

func _optical_theme() -> Theme:
	var theme := _theme()
	var yellow := Color("#ffe275")
	for type in ["Label", "Button", "LineEdit", "OptionButton", "CheckButton"]:
		theme.set_color("font_color", type, yellow)
		theme.set_color("font_hover_color", type, yellow.lightened(.15))
		theme.set_color("font_pressed_color", type, Color("#10151a"))
		theme.set_color("font_disabled_color", type, Color("#928750"))
	theme.set_color("default_color", "RichTextLabel", yellow)
	theme.set_stylebox("panel", "PanelContainer", _style(Color("#050a128a"), Color("#ffe27588"), 5, 10))
	for type in ["Button", "OptionButton", "LineEdit"]:
		theme.set_stylebox("normal", type, _style(Color("#050a1266"), Color("#ffe27588"), 4, 7))
		theme.set_stylebox("hover", type, _style(Color("#ffe27522"), yellow, 4, 7))
		theme.set_stylebox("pressed", type, _style(yellow, yellow, 4, 7))
		theme.set_stylebox("focus", type, _style(Color.TRANSPARENT, yellow, 4, 7))
		theme.set_stylebox("disabled", type, _style(Color("#050a1255"), Color("#92875066"), 4, 7))
	return theme

func safe_rect() -> Rect2:
	var full := get_viewport().get_visible_rect()
	if OS.has_feature("web"):
		var bounds: Variant = JSON.parse_string(str(JavaScriptBridge.eval("JSON.stringify(window.commonsDisplay ? window.commonsDisplay.safeRect() : null)")))
		if bounds is Array and bounds.size() == 4:
			return Rect2(float(bounds[0]), float(bounds[1]), maxf(1, float(bounds[2])), maxf(1, float(bounds[3])))
	return full.grow(-12)

func _queue_layout() -> void:
	_layout_review.call_deferred()

func _layout_review() -> void:
	if not is_instance_valid(review_menu):
		return
	var safe := safe_rect()
	target_arrow.position = get_viewport().get_visible_rect().size * .5 - target_arrow.size * .5
	scanner_bar.size = scanner_bar.get_combined_minimum_size()
	scanner_bar.position = Vector2(safe.position.x + (safe.size.x - scanner_bar.size.x) * .5, safe.position.y + 118)
	target_controls.size = target_controls.get_combined_minimum_size()
	target_controls.position = Vector2(safe.position.x + (safe.size.x - target_controls.size.x) * .5, safe.position.y + 56)
	var menu_safe := safe
	if optical_tab.visible and menu_kind == "menu":
		menu_safe.position.y += 52
		menu_safe.size.y = maxf(44, menu_safe.size.y - 52)
	var width := minf(300 if compact_mobile else 420, menu_safe.size.x)
	# Content is scrollable. Footer remains outside the scroll region.
	var height := minf(menu_content.get_combined_minimum_size().y + (54 if menu_footer.visible else 0) + 24, menu_safe.size.y)
	if review_menu.anchor_left != 0.0:
		review_menu.set_anchors_and_offsets_preset(Control.PRESET_TOP_LEFT)
	var target_size := Vector2(width, height)
	if not review_menu.size.is_equal_approx(target_size):
		review_menu.size = target_size
	var target_position := menu_safe.position + (menu_safe.size - review_menu.size) * .5
	if not review_menu.position.is_equal_approx(target_position):
		review_menu.position = target_position
	review_bar.set_anchors_and_offsets_preset(Control.PRESET_TOP_LEFT)
	review_bar.size = review_bar.get_combined_minimum_size()
	review_bar.position = Vector2(safe.end.x - review_bar.size.x, safe.position.y + (52 if optical_tab.visible else 0))
	launcher_scroll.position = Vector2(safe.end.x - minf(220, safe.size.x), safe.position.y + 52)
	launcher_scroll.size = Vector2(minf(220, safe.size.x), minf(review_digital.get_combined_minimum_size().y, maxf(44, safe.size.y - 52)))
	camera_shortcut.size = camera_shortcut.get_combined_minimum_size()
	camera_shortcut.position = Vector2(safe.end.x - camera_shortcut.size.x, maxf(safe.position.y, safe.end.y - 210))
	optical_tab.position = Vector2(safe.end.x - optical_tab.size.x, safe.position.y)
	local_heading.position = Vector2(safe.position.x + (safe.size.x - local_heading.size.x) * .5, safe.position.y)
	circle_pad.position = Vector2(safe.position.x, safe.end.y - 152)
	drag_pad.position = Vector2(safe.end.x - 100, safe.end.y - 152)
	touch_actions.position = Vector2(safe.end.x - touch_actions.size.x, safe.end.y - 44)
	arrow_controls.position = circle_pad.position
	if is_instance_valid(loading_panel) and loading_panel.visible:
		loading_panel.set_anchors_and_offsets_preset(Control.PRESET_TOP_LEFT)
		loading_panel.size.x = width
		loading_panel.size.y = minf(loading_panel.get_combined_minimum_size().y, safe.size.y)
		loading_panel.position = safe.position + (safe.size - loading_panel.size) * .5
	if is_instance_valid(chat_drawer):
		chat_drawer.set_anchors_and_offsets_preset(Control.PRESET_TOP_LEFT)
		chat_drawer.size = Vector2(minf(300, safe.size.x), minf(217, safe.size.y))
		chat_drawer.position = safe.end - chat_drawer.size

func refresh_prompts() -> void:
	for button in overlay.find_children("*", "Button", true, false):
		if button.has_meta("prompt_action"):
			GLYPHS.decorate(button, str(button.get_meta("prompt_action")), input_hint)

func reset_touch() -> void:
	tab_mouse_down = false
	gestures.reset()

func tab_available() -> bool:
	return tab_allowed.is_valid() and tab_allowed.call() and optical_tab.is_visible_in_tree() and menu_kind in ["", "menu"] and not is_chat_open() and not accent_is_open()

func _tab_input(event: InputEvent) -> void:
	if not tab_available():
		return
	if event is InputEventScreenTouch and event.pressed:
		var screen_event := event.duplicate() as InputEventScreenTouch
		screen_event.position = optical_tab.get_global_transform() * event.position
		gestures.begin(screen_event, "tab")
		optical_tab.accept_event()
	elif event is InputEventMouseButton:
		if event.device != InputEvent.DEVICE_ID_EMULATION and event.button_index == MOUSE_BUTTON_LEFT:
			if event.pressed:
				tab_mouse_down = true
			else:
				var activate := tab_mouse_down and Rect2(Vector2.ZERO, optical_tab.size).has_point(event.position)
				tab_mouse_down = false
				if activate: review_action.emit("launcher")
		optical_tab.accept_event()
	elif _tab_confirm(event):
		review_action.emit("launcher")
		optical_tab.accept_event()

func _chat_key_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_cancel") and is_chat_open():
		close_chat()
		get_viewport().set_input_as_handled()

func _unhandled_key_input(event: InputEvent) -> void:
	_chat_key_input(event)

func _unhandled_input(event: InputEvent) -> void:
	# Control GUI dispatch does not forward every joypad event to custom Controls.
	if optical_tab.has_focus() and tab_available() and _tab_confirm(event):
		review_action.emit("launcher")
		get_viewport().set_input_as_handled()

func _tab_confirm(event: InputEvent) -> bool:
	return event.is_action_pressed("ui_accept") and not (event is InputEventKey and event.echo) or event is InputEventJoypadButton and event.pressed and event.button_index == JOY_BUTTON_A

# Interface focus is separate from the lens and from voluntary world movement.
func input_owner() -> String:
	if not menu_kind.is_empty() or is_chat_open() or accent_is_open():
		return "panel"
	return "launcher" if launcher_open else "world"

func set_launcher(value: bool, focus := false) -> void:
	launcher_open = value
	launcher_scroll.visible = value
	review_digital.visible = value
	if value and focus:
		review_digital.get_child(launcher_index).grab_focus()
	elif not value:
		var owner := get_viewport().gui_get_focus_owner()
		if owner != null and review_digital.is_ancestor_of(owner):
			owner.release_focus()
	_queue_layout()

func launcher_step(direction: int) -> void:
	launcher_index = posmod(launcher_index + direction, review_digital.get_child_count())
	review_digital.get_child(launcher_index).grab_focus()
	launcher_scroll.ensure_control_visible(review_digital.get_child(launcher_index))

func show_target(caption: String, action: String, locked: bool, can_lock: bool, indicator: Dictionary, active: bool) -> void:
	target_controls.visible = active and not caption.is_empty()
	target_caption.text = caption
	target_lock.set_meta("caption", "Release" if locked else "Lock")
	GLYPHS.decorate(target_lock, "innateLock", input_hint)
	target_lock.visible = locked or can_lock
	target_interact.visible = not action.is_empty()
	target_interact.set_meta("caption", action)
	GLYPHS.decorate(target_interact, "targetInteract", input_hint)
	target_arrow.bearing = indicator if active else {}
	target_arrow.queue_redraw()
	_queue_layout()

func panel_step(direction: int) -> void:
	var choices: Array[Button] = []
	for child in menu_content.get_children():
		if child is Button and child.is_visible_in_tree() and not child.disabled: choices.append(child)
	for child in menu_footer.get_children():
		if child is Button and child.is_visible_in_tree() and not child.disabled: choices.append(child)
	if choices.is_empty(): return
	var index := choices.find(get_viewport().gui_get_focus_owner())
	choices[posmod(index + direction, choices.size())].grab_focus()
