extends SceneTree

# Run under either standalone project, with the output directory as a user argument.
const VIEWS := {
	"water-edge": [Vector3(.93, 2.16, 5.42), Vector3(0, 1.22, 0)],
	"east-approach": [Vector3(21.5, 1.68, -4.57), Vector3(0, 1.5, 0)],
	"stone-circle": [Vector3(22.9, 16.5, -24.7), Vector3(1, 1.72, -1.4)],
	"ivy-walk": [Vector3(1.30, 1.56, 2.64), Vector3(2.563, 2.42, 4.776)],
	"south-seat": [Vector3(.1821291277, 1.19, 3.475230781), Vector3(-.3, 2.95, -10)],
}


func _initialize() -> void:
	call_deferred("_review")


func _review() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 1 or not DirAccess.dir_exists_absolute(args[0]):
		push_error("Pass an existing disposable output directory.")
		quit(2)
		return
	var b1 := ResourceLoader.exists("res://inspection.tscn")
	var scene: Node3D = load("res://inspection.tscn" if b1 else "res://garden/genesis_garden.tscn").instantiate()
	root.size = Vector2i(1280, 720)
	root.add_child(scene)
	if b1:
		scene.install_detail(1)
	for layer in scene.find_children("*", "CanvasLayer", true, false):
		layer.hide()
	scene.set_process(false)
	var camera: Camera3D = scene.get_node("Camera")
	camera.fov = 70
	var views := {}
	var failed := false
	for id: String in VIEWS:
		var pose: Array = VIEWS[id]
		camera.position = pose[0]
		camera.look_at(pose[1])
		if not b1:
			scene._refresh_reflection()
		views[id] = {"eye": Array([pose[0].x, pose[0].y, pose[0].z]), "target": Array([pose[1].x, pose[1].y, pose[1].z]), "fov": camera.fov}
		if DisplayServer.get_name() != "headless":
			await RenderingServer.frame_post_draw
			await RenderingServer.frame_post_draw
			failed = root.get_texture().get_image().save_png(args[0].path_join(id + ".png")) != OK or failed
	var manifest := FileAccess.open(args[0].path_join("views.json"), FileAccess.WRITE)
	if manifest == null:
		quit(1)
		return
	manifest.store_string(JSON.stringify({"viewport": [1280, 720], "views": views}, "\t") + "\n")
	quit(int(failed))
