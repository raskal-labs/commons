extends Control

signal moved(value: Vector2)
signal dragged(delta: Vector2)
signal tapped

var look_pad := false
var finger := -1
var start := Vector2.ZERO
var last := Vector2.ZERO
var knob := Vector2.ZERO
var travelled := 0.0

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func reset() -> void:
	finger = -1
	knob = Vector2.ZERO
	moved.emit(Vector2.ZERO)
	queue_redraw()

func _input(event: InputEvent) -> void:
	if not is_visible_in_tree() or modulate.a < .1 or get_parent().modulate.a < .1:
		if finger != -1:
			reset()
		return
	if event is InputEventScreenTouch:
		if event.pressed and finger == -1 and get_global_rect().has_point(event.position):
			finger = event.index
			start = event.position
			last = start
			travelled = 0
			if not look_pad:
				_update_move(event.position)
			get_viewport().set_input_as_handled()
		elif not event.pressed and finger == event.index:
			if look_pad and travelled < 12:
				tapped.emit()
			reset()
			get_viewport().set_input_as_handled()
	elif event is InputEventScreenDrag and event.index == finger:
		if look_pad:
			var delta: Vector2 = event.position - last
			travelled += delta.length()
			dragged.emit(delta)
			last = event.position
		else:
			_update_move(event.position)
		get_viewport().set_input_as_handled()

func _update_move(at: Vector2) -> void:
	knob = ((at - get_global_rect().get_center()) / (minf(size.x, size.y) * .36)).limit_length()
	moved.emit(knob)
	queue_redraw()

func _draw() -> void:
	var fill := Color(.05,.10,.10,.46)
	var edge := Color(.92,.86,.70,.68)
	if look_pad:
		var rect := Rect2(Vector2(1,1), size - Vector2(2,2))
		draw_rect(rect, fill)
		draw_rect(rect, edge, false, 1.0)
		var center := size * .5
		draw_line(center - Vector2(12,0), center + Vector2(12,0), edge, 1.0)
		draw_line(center - Vector2(0,12), center + Vector2(0,12), edge, 1.0)
	else:
		var radius := minf(size.x,size.y)*.5 - 2
		draw_circle(size*.5, radius, fill)
		draw_arc(size*.5, radius, 0, TAU, 48, edge, 1.4, true)
		draw_circle(size*.5+knob*radius*.72, radius*.27, edge)
