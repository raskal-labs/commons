extends Control

signal moved(value: Vector2)

var look_pad := false
var optical := false
var finger := -1
var knob := Vector2.ZERO

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func reset() -> void:
	finger = -1
	knob = Vector2.ZERO
	moved.emit(Vector2.ZERO)
	queue_redraw()

func contains(at: Vector2) -> bool:
	return get_global_rect().has_point(at) and at.distance_to(get_global_rect().get_center()) <= minf(size.x, size.y) * .5

func sample(at: Vector2) -> void:
	knob = ((at - get_global_rect().get_center()) / (minf(size.x, size.y) * .36)).limit_length()
	if not look_pad:
		moved.emit(knob)
	queue_redraw()

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_VISIBILITY_CHANGED and not is_visible_in_tree():
		reset()

func _draw() -> void:
	var fill := Color("#050a1288") if optical else Color(.05, .10, .10, .46)
	var edge := Color("#ffe275") if optical else Color(.92, .86, .70, .8)
	var radius := minf(size.x, size.y) * .5 - 2
	draw_circle(size * .5, radius, fill.lightened(.15) if finger != -1 else fill)
	draw_arc(size * .5, radius, 0, TAU, 64, edge, 2.5 if finger != -1 else 1.4, true)
	draw_circle(size * .5 + knob * radius * .64, radius * .24, edge)
	if look_pad:
		draw_arc(size * .5, radius * .4, 0, TAU, 32, Color(edge, .35), 1.0, true)
