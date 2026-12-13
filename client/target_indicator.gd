extends Control

var bearing: Dictionary = {}
func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
func _draw() -> void:
	if bearing.is_empty(): return
	var center := size * .5
	var ink := Color("#ffe275")
	if bearing.dim: ink.a = .42
	draw_arc(center, 18, 0, TAU, 40, ink, 1.6, true)
	var direction: Vector2 = bearing.direction
	var tip := center + direction * 31
	var base := center + direction * 23
	var side := Vector2(-direction.y, direction.x) * 5
	if bearing.dim:
		draw_polyline(PackedVector2Array([base + side, tip, base - side]), ink, 2, true)
	else:
		draw_colored_polygon(PackedVector2Array([base + side, tip, base - side]), ink)
