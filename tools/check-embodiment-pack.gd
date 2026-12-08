extends SceneTree

func _initialize() -> void:
	check_pack.call_deferred()

func check_pack() -> void:
	var failures := 0
	for file in ["res://genesis-release/compatibility.pack", "res://assets/pocket/v1.7/LICENSE.txt", "res://assets/pocket/v1.7/manifest.json"]:
		if not FileAccess.file_exists(file):
			push_error("Missing packaged source: " + file)
			failures += 1
	var presentation = load("res://genesis-release/presentation.gd")
	if FileAccess.get_sha256(presentation.PACK) != presentation.DIGEST:
		push_error("Garden source checksum differs")
		failures += 1
	var garden = presentation.instantiate()
	if garden == null:
		push_error("Garden cannot instantiate from packaged bytes")
		failures += 1
	else:
		root.add_child(garden)
		# Preserve authority: run no authored standalone input or process loop in this probe.
		garden.set_process(false)
		garden.set_process_input(false)
		garden.set_process_unhandled_input(false)
		garden.queue_free()
	await process_frame
	print("Integrated PCK / exact Garden probe failures: %d" % failures)
	quit(1 if failures else 0)
