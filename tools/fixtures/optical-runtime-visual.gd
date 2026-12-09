extends Node3D

# Synthetic API fixture. It deliberately has no lens, hinge or named geometry.
var state := "off"
func set_lens_state(value: String) -> void:
	state = value
