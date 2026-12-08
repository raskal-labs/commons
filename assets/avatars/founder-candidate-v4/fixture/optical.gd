extends Node3D
## Candidate implementation of the interface-v2 callback; no ownership/persistence.
var _player: AnimationPlayer
func _ready() -> void:
	_player = find_child("AnimationPlayer", true, false) as AnimationPlayer
	set_lens_state("lowered")
func set_lens_state(state: String) -> void:
	if _player == null:
		_player = find_child("AnimationPlayer", true, false) as AnimationPlayer
	if state not in ["off", "raised", "lowered"]:
		push_warning("Invalid candidate lens state: " + state)
		return
	visible = state != "off"
	if state != "off" and _player != null:
		_player.play(state)
		_player.seek(0, true)
		_player.pause()
