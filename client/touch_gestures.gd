extends Node

# One origin, one owner until release/cancel. New world gestures run after GUI dispatch.
const DRAG_THRESHOLD := 12.0
const SWIPE_THRESHOLD := 24.0
const TAP_MSEC := 350
var ui: CanvasLayer
var owners: Dictionary = {}
var allowed: Callable
var pick: Callable
signal tapped(target: String)
signal tab_action(action: String)

func reset() -> void:
	owners.clear()
	if is_instance_valid(ui):
		ui.circle_pad.reset()
		ui.drag_pad.reset()

func _process(delta: float) -> void:
	if not is_instance_valid(ui):
		return
	if not allowed.is_valid() or not allowed.call():
		# A root menu keeps only its tab available to close; never keep held world input.
		for index in owners.keys():
			if owners[index].role != "tab":
				owners.erase(index)
		ui.circle_pad.reset()
		ui.drag_pad.reset()
	for owner in owners.values():
		if owner.role == "right" and allowed.call():
			ui.touch_look.emit(ui.drag_pad.knob * 240.0 * delta)

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		reset()

func _input(event: InputEvent) -> void:
	if (event is InputEventScreenTouch or event is InputEventScreenDrag) and owners.has(event.index):
		continue_touch(event)
		get_viewport().set_input_as_handled()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch and event.pressed and allowed.is_valid() and allowed.call():
		if not ui.safe_rect().has_point(event.position):
			return
		begin(event)
		get_viewport().set_input_as_handled()

func begin(event: InputEventScreenTouch, role := "") -> void:
	if owners.has(event.index):
		return
	if role.is_empty():
		if ui.circle_pad.visible and ui.circle_pad.contains(event.position):
			role = "move"
		elif ui.drag_pad.visible and ui.drag_pad.contains(event.position):
			role = "right"
		else:
			role = "world"
	# Do not transfer a second finger into an already owned role.
	for owner in owners.values():
		if owner.role == role or role in ["world", "right"] and owner.role in ["world", "right"]:
			role = "ignored"
	var target := str(pick.call(event.position)) if role == "world" and pick.is_valid() else ""
	owners[event.index] = {"role": role, "start": event.position, "last": event.position,
		"distance": 0.0, "dragging": false, "time": Time.get_ticks_msec(), "target": target}
	if role in ["move", "right"]:
		var pad = ui.circle_pad if role == "move" else ui.drag_pad
		pad.finger = event.index
		pad.sample(event.position)

func continue_touch(event: InputEvent) -> void:
	var owner: Dictionary = owners[event.index]
	var at: Vector2 = event.position
	owner.distance = maxf(owner.distance, at.distance_to(owner.start))
	var valid: bool = allowed.is_valid() and allowed.call()
	if event is InputEventScreenDrag:
		if owner.role in ["move", "right"] and valid:
			(ui.circle_pad if owner.role == "move" else ui.drag_pad).sample(at)
		elif owner.role == "world" and valid:
			if owner.dragging:
				ui.touch_look.emit(at - owner.last)
			elif owner.distance >= DRAG_THRESHOLD:
				owner.dragging = true
				ui.touch_look.emit(at - owner.start)
		owner.last = at
		return
	if event.pressed:
		return
	owners.erase(event.index)
	if owner.role in ["move", "right"]:
		(ui.circle_pad if owner.role == "move" else ui.drag_pad).reset()
	if event.canceled:
		return
	var quick: bool = Time.get_ticks_msec() - owner.time <= TAP_MSEC
	if owner.role == "world" and valid and quick and not owner.dragging and owner.distance < DRAG_THRESHOLD:
		if not owner.target.is_empty() and pick.is_valid() and owner.target == str(pick.call(at)):
			tapped.emit(owner.target)
	elif owner.role == "tab" and ui.tab_available():
		var offset: Vector2 = at - owner.start
		if absf(offset.y) >= SWIPE_THRESHOLD and absf(offset.y) > absf(offset.x) * 1.25:
			# Root menu tab can close it, but swipes never mutate a lens through a modal.
			if ui.menu_kind.is_empty():
				tab_action.emit("lower" if offset.y > 0 else "raise")
		elif quick and owner.distance < DRAG_THRESHOLD:
			tab_action.emit("toggleMenu")
