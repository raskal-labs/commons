extends RefCounted

const CATALOG = preload("res://assets/avatars/catalog.json")
const BODIES := {
	"bridge-officer": preload("res://assets/avatars/bridge-officer.tscn"),
	"flight-pilot": preload("res://assets/avatars/flight-pilot.tscn"),
}
const HANDS := {
	"court-visitor": preload("res://assets/avatars/bridge-officer-hands.tscn"),
	"bridge-officer": preload("res://assets/avatars/bridge-officer-hands.tscn"),
	"flight-pilot": preload("res://assets/avatars/flight-pilot-hands.tscn"),
}
const COATS := ["#486f65", "#7c5b72", "#8a674a", "#536e86", "#7a665d", "#687447"]
const HEADS := ["#cba385", "#ab795c", "#e1b89b", "#b78c72", "#9b694e", "#d7ad8e"]
const VIEW_LAYER := 1 << 19

static func model(id: String) -> Dictionary:
	var models: Dictionary = CATALOG.data.models
	return models.get(id, models["court-visitor"])

static func tint(root: Node3D, palette: int, fallback := false) -> void:
	if palette < 0 and not fallback:
		return
	var index := clampi(palette, 0, COATS.size() - 1)
	var coat := StandardMaterial3D.new()
	coat.albedo_color = Color(COATS[index])
	coat.roughness = .88
	var skin := StandardMaterial3D.new()
	skin.albedo_color = Color(HEADS[index])
	skin.roughness = .88
	var fingerless_gloves := root.name.begins_with("FlightPilot")
	for part in root.find_children("*", "MeshInstance3D", true, false):
		var part_name := String(part.name)
		if part_name.begins_with("Coat") and part_name != "CoatCuff":
			part.material_override = coat
		elif part_name in ["Head", "Neck", "Nose", "LeftEar", "RightEar", "GloveFingers", "Thumb"]:
			part.material_override = skin
		elif part_name.begins_with("Finger") or (not fingerless_gloves and part_name in ["Hand", "Palm"]):
			part.material_override = skin
