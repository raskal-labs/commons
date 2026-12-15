extends SceneTree
var world
var checks := 0
var failures := 0
func check(value: bool, text: String) -> void:
	checks += 1
	if not value:
		failures += 1
		push_error(text)
func _initialize() -> void:
	run.call_deferred()
func run() -> void:
	root.size = Vector2i(393, 852)
	root.content_scale_size = root.size
	world = load("res://hall.tscn").instantiate()
	world.third_camera.free()
	world.view_hands.free()
	world.photos.free()
	world.target_projection.free()
	world.set_script(load(OS.get_environment("COMMONS_SCOUTER_WORLD_FIXTURE") if not OS.get_environment("COMMONS_SCOUTER_WORLD_FIXTURE").is_empty() else ProjectSettings.globalize_path("res://") + "../tools/fixtures/scouter-world.gd"))
	root.add_child(world)
	world.set_process(false)
	for frame in range(3): await process_frame
	world.visitor_id = "synthetic-survey-resident"
	world.ui.lobby.hide()
	world.ui.compact_mobile = true
	world.test_room = world.GENESIS_PRESENTATION.instantiate()
	check(world.test_room != null, "Exact authored Garden can load for synthetic rehearsal")
	if world.test_room == null:
		world.queue_free()
		await process_frame
		quit(1)
		return
	world.add_child(world.test_room)
	world.hall.hide()
	world.GENESIS_PRESENTATION.attach(world.test_room, world.camera)
	world.room = {"scene":world.GENESIS_ROOM, "roomId":"genesis-garden", "stone":{}, "scouterFixture":true}
	world.passage = world.PASSAGE.new()
	world.add_child(world.passage)
	world.passage.mount({"x":.93,"z":6.18,"color":"#47dbaf"},0)
	world.item = {"itemId":"synthetic-optical", "name":"Scouter", "revision":1}
	var state := {"accepted":true,"scanned":false,"complete":false,"deferred":false,"specimen":{
		"id":"synthetic-calibration-block-v1","revision":1,"name":"Synthetic calibration block",
		"provenance":"Synthetic test primitive; not a Shield Stone", "position":{"x":20.875,"z":.125}}}
	world._apply_survey(state)
	if not world.FEATURES.OPTICAL_ENABLED:
		check(not is_instance_valid(world.synthetic_specimen) and world.survey.is_empty(), "Suspended survey cannot mount scanner content")
		world._review_action("scanner")
		world._review_action("scan")
		check(world.active_tool.is_empty() and world.sent.is_empty(), "No survey intents leave client")
		print("Suspended survey: %d checks, %d failures; historical optical assertions deferred" % [checks,failures])
		world.queue_free()
		await process_frame
		quit(1 if failures else 0)
		return
	check(is_instance_valid(world.synthetic_specimen), "Explicit fixture mounts only a labelled synthetic primitive")
	var route: PackedVector3Array = world.ROUTE.route(Vector2(.93,4.3),Vector2(20.875,.125))
	check(route.size() > 20, "Actual immutable navigation provides a route to synthetic site")
	for index in range(1,route.size()):
		check(world.GENESIS_NAV.segment(Vector2(route[index-1].x,route[index-1].z),Vector2(route[index].x,route[index].z)), "Every navigation route segment is supported by measured ground")
	check(world.ROUTE.route(Vector2(.93,4.3),Vector2(89,0)).is_empty(), "No invented route to unsupported ground")
	var point: Vector3 = world.synthetic_specimen.position + Vector3.UP*.3
	world.camera.position = point + Vector3(0,1.0,1.1)
	world.camera.look_at(point)
	world._set_lens(true)
	world._step_targets(.1)
	var id := "specimen:synthetic-calibration-block-v1"
	check(world._pick_target(world.camera.unproject_position(point)) == id, "Real synthetic mesh shares eligible stable-ID targeting")
	world._select_target(id)
	check(world._target_action(id).is_empty(), "Selection does not automatically enable scanning")
	world._review_action("scanner")
	world._step_targets(.1)
	check(world.active_tool == "scanner" and not world._input_blocked() and world._target_action(id) == "Scan", "Explicit Scanner is nonmodal and context requires accepted visible near specimen")
	world.sent.clear()
	world._review_action("scan")
	check(world.sent.size() == 1 and world.sent[0].type == "surveyScan", "Explicit scan proposes one intent to existing authority")
	check(not world.survey.scanned, "Client intent never claims durable scan completion")
	state.scanned = true
	state.discovered = "2026-12-13T00:00:00.000Z"
	world._apply_survey(state)
	world._review_action("compendium")
	check(world.ui.menu_kind == "compendium" and world._input_blocked(), "Detailed record uses restricted application panel")
	world._back()
	check(world.active_tool == "scanner" and not world._input_blocked(), "Back returns from record to passive scanner")
	for size in [Vector2i(393,852),Vector2i(320,568),Vector2i(852,300)]:
		root.size=size
		root.content_scale_size=size
		world._step_targets(.1)
		for frame in range(3): await process_frame
		check(world.ui.safe_rect().grow(1).encloses(world.ui.scanner_bar.get_global_rect()), "Scanner controls remain reachable at " + str(size))
	world._set_lens(false)
	check(world.active_tool.is_empty() and world.targeting.selected.is_empty(), "Raising clears scanner tool and optical selection")
	world._clear_survey()
	world.room.scouterFixture=false
	world._apply_survey(state)
	check(not is_instance_valid(world.synthetic_specimen) and world.survey.is_empty(), "Ordinary room offers cannot place any specimen")
	check(not world.photos.CAMERA_RELEASED, "Global gameplay camera release remains false")
	print("Synthetic survey native checks: %d, failures: %d" % [checks, failures])
	world.queue_free()
	await process_frame
	quit(1 if failures else 0)
