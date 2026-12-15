extends Node3D

@export var capture_path := ""

func _ready() -> void:
	if capture_path.is_empty():
		return
	await get_tree().process_frame
	await get_tree().process_frame
	await get_tree().process_frame
	var image := get_viewport().get_texture().get_image()
	var error := image.save_png(capture_path)
	if error != OK:
		push_error("capture failed: %s" % error)
		get_tree().quit(2)
	else:
		print("CAPTURED ", capture_path, " ", image.get_width(), "x", image.get_height())
		get_tree().quit()
