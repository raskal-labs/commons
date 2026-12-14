extends SceneTree
var events: Array = []
var failures := 0
var checks := 0
func check(condition: bool, message: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		push_error(message)
func _initialize() -> void:
	var bus = preload("res://sound_events.gd").new()
	bus.cue.connect(func(event: String, data: Dictionary) -> void: events.append([event, data]))
	var base := {"lens":false,"launcher":false,"chat":false,"seated":false,"moving":false,"phone":false,"panel":"","target":"","lock":"","action":"","route":false,"occluded":false}
	bus.observe(base)
	check(events.is_empty(), "Baseline must be silent")
	var active := base.duplicate(true)
	active.lens = true
	active.target = "fixture"
	active.lock = "optical"
	active.action = "Scan"
	active.launcher = true
	bus.observe(active)
	check(events.size() == 5, "Exactly five transition events")
	for _n in range(100): bus.observe(active)
	check(events.size() == 5, "No frame-rate duplicates")
	active.occluded = true
	bus.observe(active)
	check(events.back()[0] == "target.lost", "Occlusion transition")
	active.occluded = false
	bus.observe(active)
	check(events.back()[0] == "target.reacquired", "Reacquisition transition")
	active.lock = ""
	bus.observe(active)
	check(events.back()[0] == "target.released", "Lock release")
	active.panel = "compendium"
	bus.observe(active)
	check(events.back()[0] == "compendium.opened", "Compendium transition")
	bus.set_enabled(false)
	check(bus.publish("scan.started") and events.back()[1].audible == false, "Muted events still reconcile loops")
	bus.set_enabled(true)
	check(bus.publish("scan.progress", {"progress":.5}) and events.back()[1].audible == true, "Progress hook and mute metadata")
	check(not bus.publish("unregistered.event"), "Unknown event refused")
	var before := events.size()
	bus.reset()
	bus.observe(base)
	check(events.size() == before, "Resume baseline silent")
	var capture = preload("res://capture.gd").new()
	capture.sound_event.connect(func(event: String) -> void: bus.publish(event))
	capture._command(["sound","camera.saved"])
	check(events.back()[0] == "camera.saved", "Web camera save hook")
	before = events.size()
	capture._command(["sound","session.joined"])
	check(events.size() == before, "Browser cannot emit unrelated cue")
	capture.free()
	print("Sound-event checks: %d, failures: %d" % [checks, failures])
	quit(1 if failures else 0)
