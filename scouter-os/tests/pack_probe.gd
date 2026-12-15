extends SceneTree
func _initialize() -> void:
	var failures := 0
	for path in ["res://tests/run.gd", "res://docs/API.md", "res://examples/commons_adapter.gd"]:
		if FileAccess.file_exists(path):
			push_error("Development file leaked into pack: "+path)
			failures+=1
	for path in ["res://addons/scouter_os/scouter_os.gd", "res://demo/main.gd", "res://addons/scouter_os/fonts/LICENSE.txt"]:
		if not FileAccess.file_exists(path) and not ResourceLoader.exists(path):
			push_error("Runtime file missing: "+path)
			failures+=1
	print("PACK BOUNDARY: 6 checks, %s failures" % failures)
	quit(0 if failures==0 else 1)
