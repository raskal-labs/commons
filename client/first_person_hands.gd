extends Node3D

const AVATARS = preload("res://avatar_catalog.gd")

var hands: Node3D
var left_rest: Vector3
var right_rest: Vector3
var phase := 0.0
var weight := 0.0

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

func step(delta: float, speed: float, seated: bool, aspect: float) -> void:
	if not is_instance_valid(hands):
		return
	weight = move_toward(weight, clampf(speed / 3.6, 0.0, 1.0), delta * 5.0)
	phase += delta * lerpf(1.7, 8.5, weight)
	position.x = 0.0
	position.y = -.019 if seated else 0.0
	position.y += sin(phase * 2.0) * .008 * weight
	var spacing := clampf(aspect / 1.28, .48, 1.0)
	hands.get_node("LeftHand").position.x = left_rest.x * spacing
	hands.get_node("RightHand").position.x = right_rest.x * spacing
	hands.get_node("LeftHand").position.y = left_rest.y + sin(phase) * .022 * weight
	hands.get_node("RightHand").position.y = right_rest.y - sin(phase) * .022 * weight
