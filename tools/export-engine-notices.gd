extends SceneTree

func _initialize() -> void:
	var arguments := OS.get_cmdline_user_args()
	if arguments.size() != 1:
		push_error("Provide one staged engine-notices output path.")
		quit(1)
		return
	var file := FileAccess.open(arguments[0], FileAccess.WRITE)
	if file == null:
		push_error("Cannot write staged engine notices.")
		quit(1)
		return
	file.store_string("Godot " + Engine.get_version_info().string + "\n\n" + Engine.get_license_text() + "\n\nBundled component attribution:\n" + JSON.stringify(Engine.get_copyright_info(), "  ") + "\n\nBundled component licenses:\n" + JSON.stringify(Engine.get_license_info(), "  ") + "\n")
	file.close()
	quit()
