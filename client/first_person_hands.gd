extends Node3D

const AVATARS = preload("res://avatar_catalog.gd")

var hands: Node3D
var left_rest: Vector3
var right_rest: Vector3
var phase := 0.0
var weight := 0.0
var raised := 0.0

func style(model: String, palette: int) -> void:
	if is_instance_valid(hands):
		remove_child(hands)
		hands.queue_free()
	var scene: PackedScene = AVATARS.HANDS.get(model, AVATARS.HANDS["court-visitor"])
	hands = scene.instantiate()
	add_child(hands)
	left_rest = hands.get_node("LeftHand").position
	right_rest = hands.get_node("RightHand").position
	AVATARS.tint(hands, palette, model == "court-visitor")
	for part in hands.find_children("*", "MeshInstance3D", true, false):
		part.layers = AVATARS.VIEW_LAYER
		part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func step(delta: float, speed: float, seated: bool, aspect: float, contextual_raise := false) -> void:
	if not is_instance_valid(hands):
		return
	weight = move_toward(weight, clampf(speed / 3.6, 0.0, 1.0), delta * 5.0)
	phase += delta * lerpf(1.7, 8.5, weight)
	raised = move_toward(raised, 1.0 if contextual_raise else 0.0, delta * 4.0)
	position = Vector3(0, -.04 - (.019 if seated else 0.0) + raised * .10, .04)
	position.y += sin(phase * 2.0) * .004 * weight
	# Keep hands at the lower outer edges of each aspect's view, never squeeze toward centre.
	var half_width := .40 * tan(deg_to_rad(38.0)) * aspect
	var spacing := clampf(half_width * .78, .12, .38)
	for index in range(2):
		var hand := hands.get_node("LeftHand" if index == 0 else "RightHand") as Node3D
		var rest := left_rest if index == 0 else right_rest
		var side := -1.0 if index == 0 else 1.0
		hand.position = Vector3(side * spacing, rest.y + sin(phase + index * PI) * .012 * weight, rest.z)
		hand.rotation.x = lerpf(-.24, .18, raised) + sin(phase + index * PI) * .035 * weight
