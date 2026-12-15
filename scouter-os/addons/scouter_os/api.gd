extends RefCounted
## Versioned value contracts. No durable game state lives here.
const VERSION := "1.0.0"
const PROTOCOL := 1

class Target extends RefCounted:
	var id: StringName
	var kind: StringName
	var label := "???"
	var parts: Array[MeshInstance3D] = []
	var point := Vector3.ZERO
	var eligible := true
	var visible := true # Host-authorized visibility, including LOS/room/permissions.

class Request extends RefCounted:
	var protocol := PROTOCOL
	var sequence := 0
	var action: StringName
	var subject: StringName
	var payload: Dictionary = {}

class Result extends RefCounted:
	var accepted := false
	var message := "UNAVAILABLE"
	func _init(ok := false, text := "UNAVAILABLE") -> void:
		accepted = ok
		message = text

class Config extends RefCounted:
	var api_major := 1
	var minimum_minor := 0
	var capabilities: Array[StringName] = []
	# App: id, title, icon (0..5), capability, optional factory Callable -> Control.
	var apps: Array[Dictionary] = []
	# Menu: id, title, children Array[Dictionary] or app StringName.
	var menus: Array[Dictionary] = []
	# Setting: id, title, value, capability. Values belong to host.
	var settings: Array[Dictionary] = []
	var profile: StringName = &"pink"
	var font: Font # Host override; null uses bundled Pocket 1.7.
	var effects := true
	var reduced_motion := false
	var outline_layer := 1 << 19 # Host reserves this layer, capture cameras exclude it.
	var glyphs := {&"lock": "L", &"scan": "S", &"launcher": "TAB", &"back": "ESC"}
	var inputs := {KEY_L: &"lock", KEY_S: &"scan", KEY_TAB: &"launcher", KEY_ESCAPE: &"back"}
	var theme_ink := Color(1.0, 0.84, 0.16) # Yellow projection; host tunes luminance.
