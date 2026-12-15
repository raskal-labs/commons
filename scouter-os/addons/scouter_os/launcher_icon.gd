extends Button
var index := 0
var ink := Color(1,.84,.16)
func _ready() -> void:
	custom_minimum_size = Vector2(48,48)
	flat = true
	add_theme_color_override("font_color",ink)
func _draw() -> void:
	var c := size*.5
	var rect := Rect2(c-Vector2(11,9),Vector2(22,18))
	match index:
		0: # Camera
			draw_rect(rect,ink,false,2)
			draw_arc(c,5,0,TAU,20,ink,2,true)
		1: # Inventory
			draw_rect(rect,ink,false,2)
			draw_arc(c+Vector2(0,-9),5,PI,TAU,16,ink,2,true)
		2: # Scanner / book
			draw_rect(rect,ink,false,2)
			draw_line(c+Vector2(0,-9),c+Vector2(0,9),ink,2)
		3: # Navigation
			draw_colored_polygon(PackedVector2Array([c+Vector2(0,-12),c+Vector2(10,10),c,c+Vector2(-10,10)]),ink)
		4: # Communications
			draw_rect(rect,ink,false,2)
			for x in [-6,0,6]: draw_circle(c+Vector2(x,0),1.5,ink)
		5: # Settings
			draw_arc(c,9,0,TAU,20,ink,2,true)
			for a in range(8):
				var v := Vector2.from_angle(a*TAU/8)
				draw_line(c+v*9,c+v*13,ink,3)
		_: # Collapsed launcher
			for y in [-7,0,7]: draw_line(c+Vector2(-8,y),c+Vector2(8,y),ink,2)
