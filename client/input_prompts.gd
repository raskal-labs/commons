extends RefCounted

const SYMBOLS = preload("res://assets/pocket/v1.7/PocketSymbolsReview-Regular.ttf")
const TEXT = preload("res://assets/pocket/v1.7/PocketTextReview-Regular.ttf")
static var mixed_font: FontVariation
static var active_device := -1
const MAP = preload("res://assets/pocket/actions.json")

static func family() -> String:
	var devices := Input.get_connected_joypads()
	if devices.is_empty():
		return "generic"
	var device: int = active_device if devices.has(active_device) else devices[0]
	return family_for_name(Input.get_joy_name(device))

static func family_for_name(value: String) -> String:
	var device_name := value.to_lower().replace("joycon", "joy-con")
	# Only SDL's mapped paired/standard layouts. A lone Joy-Con has no assumed face mapping.
	if "joy-con" in device_name and not ("l/r" in device_name or "l+r" in device_name or "paired" in device_name or "combined" in device_name):
		return "generic"
	if "nintendo" in device_name or "switch" in device_name or "joy-con" in device_name:
		return "nintendo"
	if "playstation" in device_name or "dualshock" in device_name or "dualsense" in device_name or "ps4" in device_name or "ps5" in device_name:
		return "playstation"
	if "xbox" in device_name or "xinput" in device_name:
		return "xbox"
	return "generic"

static func prompt(action: String, device: String, profile := "") -> String:
	var binding: Dictionary = MAP.data.get(action, {})
	if device != "gamepad":
		return str(binding.get(device, "Tap" if device == "touch" else ""))
	var control := str(binding.get("gamepad", ""))
	var labels := {
		"south": {"xbox": "\ue000", "nintendo": "\ue001", "playstation": "Cross", "generic": "South"},
		"east": {"xbox": "\ue001", "nintendo": "\ue000", "playstation": "Circle", "generic": "East"},
		"west": {"xbox": "\ue002", "nintendo": "\ue003", "playstation": "Square", "generic": "West"},
		"lb": {"xbox": "\ue005", "nintendo": "\ue005", "playstation": "L1", "generic": "LB"},
		"rb": {"xbox": "\ue006", "nintendo": "\ue006", "playstation": "R1", "generic": "RB"},
	}
	var selected := family() if profile.is_empty() else profile
	return str(labels.get(control, {}).get(selected, control))

static func decorate(button: Button, action: String, device: String) -> void:
	if not button.has_meta("caption"):
		button.set_meta("caption", button.text)
	button.set_meta("prompt_action", action)
	var caption := str(button.get_meta("caption"))
	var hint := prompt(action, device)
	button.text = caption + ("  ·  " + hint if not hint.is_empty() and device != "touch" else "")
	button.accessibility_name = caption
	button.tooltip_text = caption + (" (" + hint + ")" if not hint.is_empty() else "")
	# Pocket Symbols contains the frozen controller PUA only; text remains the fallback.
	if mixed_font == null:
		mixed_font = FontVariation.new()
		mixed_font.base_font = TEXT
		mixed_font.fallbacks = [SYMBOLS, ThemeDB.fallback_font]
	button.add_theme_font_override("font", mixed_font)
