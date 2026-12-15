extends Control
const API = preload("api.gd")
const Profile = preload("optical_profile.gd")
const POCKET = preload("fonts/PocketTextReview-Regular.ttf")
var config: API.Config
var camera: Camera3D
var targets: Array[API.Target] = []
var locked: StringName
var notification := ""
var scanning := false
var progress := 0.0
var waypoint: Dictionary = {}
var ink := Color(1, .84, .16)
var glass_rect := Rect2()

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

func _draw() -> void:
	if config == null or camera == null: return
	ink = config.theme_ink
	glass_rect = Profile.rect(size)
	var p := glass_rect.position
	var s := glass_rect.size
	var poly := PackedVector2Array([p + Vector2(s.x*.08,0), p + Vector2(s.x*.9,0), p + Vector2(s.x,s.y*.13), p+s, p+Vector2(s.x*.035,s.y*.94), p+Vector2(0,s.y*.78), p+Vector2(0,s.y*.16)])
	var tint := Color(.98,.11,.57) if config.profile == &"pink" else Color(.08,1,.84)
	draw_colored_polygon(poly, Color(tint, .055))
	var closed := poly.duplicate()
	closed.append(poly[0])
	for width in [9.0, 5.0, 1.5]:
		draw_polyline(closed, Color(tint, .04 if width > 2 else .9), width, true)
	# Pixel grid is local to the optical glass and deliberately faint.
	if config.effects:
		for y in range(int(p.y + 12), int(p.y+s.y-12), 6):
			draw_line(Vector2(p.x+s.x*.1,y), Vector2(p.x+s.x*.89,y), Color(tint,.018))
	var center := size*.5
	if locked == &"": draw_arc(center, minf(size.x,size.y)*.045, 0, TAU, 64, ink, 2.0, true)
	for target in targets:
		if not target.visible or not target.eligible: continue
		var at := camera.unproject_position(target.point)
		var label := target.label.to_upper()
		_text(at+Vector2(-_font().get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,18).x*.5,-44), label,18)
		if locked == target.id:
			draw_colored_polygon(PackedVector2Array([at+Vector2(-6,-32),at+Vector2(6,-32),at+Vector2(0,-24)]),ink)
	if scanning: _text(center+Vector2(-38,64),"SCAN %d%%" % int(progress*100),16)
	if not notification.is_empty(): _text(p+Vector2(s.x*.09,s.y*.85),notification.to_upper(),16)
	if not waypoint.is_empty():
		var at: Vector2 = camera.unproject_position(waypoint.point)
		if waypoint.get("visible",false) and not camera.is_position_behind(waypoint.point):
			draw_arc(at,11,0,TAU,24,ink,2,true)
			_text(at+Vector2(16,0),str(waypoint.get("label", "")).to_upper(),14)
		else:
			var local: Vector3 = camera.global_transform.affine_inverse() * waypoint.point
			var direction := Vector2(local.x,-local.y).normalized()
			if direction.length_squared() < .01: direction=Vector2.RIGHT
			var bearing := center+direction*minf(size.x,size.y)*.11
			draw_arc(center,minf(size.x,size.y)*.11,0,TAU,64,Color(ink,.65),2,true)
			draw_colored_polygon(PackedVector2Array([bearing+direction*8,bearing-direction*5+direction.orthogonal()*5,bearing-direction*5-direction.orthogonal()*5]),ink)
		_text(p+Vector2(s.x*.4,26),str(waypoint.get("label", "")).to_upper(),14)

func _font() -> Font:
	return config.font if config.font != null else POCKET
func _text(at: Vector2, text: String, font_size: int) -> void:
	draw_string(_font(),at,text,HORIZONTAL_ALIGNMENT_LEFT,-1,font_size,ink)
