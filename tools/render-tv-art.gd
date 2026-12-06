extends SceneTree

const PRESENTATION = preload("res://genesis-release/presentation.gd")

func _initialize() -> void:
	call_deferred("render_art")

func render_art() -> void:
	var output := OS.get_cmdline_user_args()[0]
	var garden: Node3D = PRESENTATION.instantiate()
	if garden == null:
		quit(2)
		return
	root.add_child(garden)
	var camera := Camera3D.new()
	garden.add_child(camera)
	PRESENTATION.attach(garden, camera)
	# The authored scene's environment only; no Commons avatar, HUD or equipment.
	for node in garden.find_children("*", "CanvasLayer", true, false):
		node.hide()
	for node in garden.find_children("*", "Label3D", true, false):
		node.hide()
	camera.position = Vector3(.93, 2.16, 5.42)
	camera.look_at(Vector3(0, 1.22, 0))
	camera.fov = 70
	for spec in [["garden-landscape", 1920, 1080], ["garden-portrait", 1200, 1800], ["garden-cover", 600, 900], ["garden-icon", 256, 256]]:
		root.size = Vector2i(spec[1], spec[2])
		PRESENTATION.reflect(garden, camera)
		for i in 12:
			await process_frame
		await RenderingServer.frame_post_draw
		if root.get_texture().get_image().save_png(output.path_join(spec[0] + ".png")) != OK:
			quit(3)
			return
	var manifest := FileAccess.open(output.path_join("render.json"), FileAccess.WRITE)
	manifest.store_string(JSON.stringify({"pack": PRESENTATION.DIGEST, "scene": PRESENTATION.SCENE, "eye": [.93, 2.16, 5.42], "target": [0, 1.22, 0], "fov":70, "renderer":"gl_compatibility", "engine":Engine.get_version_info()}, "\t") + "\n")
	quit()
