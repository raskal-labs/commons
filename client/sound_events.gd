extends RefCounted
# Semantic local audio seam. No audio assets, networking, or persistent logging.
signal cue(event: String, context: Dictionary)
signal enabled_changed(enabled: bool)
const EVENTS = [
	"session.joined", "session.left", "room.entered", "room.change_requested",
	"passage.revealed", "passage.departure", "passage.arrival", "passage.complete", "passage.cancelled",
	"equipment.offer", "equipment.boot", "equipment.received", "equipment.ready", "equipment.lens_lowered", "equipment.lens_raised",
	"ui.launcher_opened", "ui.launcher_closed", "ui.focus_changed", "ui.panel_opened", "ui.panel_closed",
	"ui.chat_opened", "ui.chat_closed", "ui.notice", "ui.view_changed", "ui.setting_changed",
	"target.selected", "target.cleared", "target.locked", "target.released", "target.lost", "target.reacquired",
	"interaction.available", "interaction.seated", "interaction.stood", "interaction.place_started", "interaction.place_cancelled", "interaction.chair_saved", "interaction.refused",
	"movement.started", "movement.stopped", "navigation.started", "navigation.cancelled", "navigation.arrived",
	"comms.received", "comms.sent", "companion.pair_code", "companion.input_active", "companion.input_idle",
	"scan.requested", "scan.started", "scan.progress", "scan.cancelled", "scan.identified", "scan.refused",
	"compendium.opened", "compendium.entry_opened", "compendium.entry_closed", "compendium.discovered",
	"camera.opened", "camera.closed", "camera.shutter", "camera.preview_ready", "camera.capture_failed",
	"camera.save_started", "camera.saved", "camera.save_failed", "camera.retake", "camera.discard",
	"camera.gallery_opened", "camera.gallery_closed", "camera.gallery_failed", "camera.photo_opened",
	"tutorial.started", "tutorial.step_completed", "tutorial.completed", "boot.line_printed", "boot.completed"
]
var enabled := true
var previous: Dictionary = {}
func set_enabled(value: bool) -> void:
	if enabled == value: return
	enabled = value
	enabled_changed.emit(value)
func publish(event: String, context: Dictionary = {}) -> bool:
	if event not in EVENTS: return false
	# Subscribers receive events even when muted so they can reconcile loops.
	# Context is local bounded presentation data, never message content or secrets.
	var data := context.duplicate(true)
	data["audible"] = enabled
	cue.emit(event, data)
	return true
func observe(state: Dictionary) -> void:
	# One transition per actual change, independent of frame rate or repeated UI rebuilds.
	if previous.is_empty():
		previous = state.duplicate(true)
		return
	for key in ["lens", "launcher", "chat", "seated", "moving", "phone"]:
		if state.get(key, false) == previous.get(key, false): continue
		var active := bool(state.get(key, false))
		var names: Dictionary = {"lens":["equipment.lens_raised","equipment.lens_lowered"],"launcher":["ui.launcher_closed","ui.launcher_opened"],"chat":["ui.chat_closed","ui.chat_opened"],"seated":["interaction.stood","interaction.seated"],"moving":["movement.stopped","movement.started"],"phone":["companion.input_idle","companion.input_active"]}
		publish(names[key][int(active)])
	for key in ["panel", "target", "lock", "action", "route", "occluded"]:
		var old: Variant = previous.get(key, "")
		var new: Variant = state.get(key, "")
		if old == new: continue
		match key:
			"panel":
				if old != "": publish("ui.panel_closed", {"panel":old})
				if new != "":
					publish("ui.panel_opened", {"panel":new})
					if new == "compendium": publish("compendium.opened")
			"target":
				if new == "": publish("target.cleared")
				else: publish("target.selected")
			"lock":
				if old != "": publish("target.released", {"source":old})
				if new != "": publish("target.locked", {"source":new})
			"action":
				if new != "": publish("interaction.available", {"action":new})
			"route":
				if bool(new): publish("navigation.started")
			"occluded":
				if state.get("target","") != "" and previous.get("target","") == state.get("target",""):
					publish("target.lost" if bool(new) else "target.reacquired")
	previous = state.duplicate(true)
func reset() -> void:
	previous.clear()
