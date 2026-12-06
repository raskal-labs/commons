extends RefCounted

const PACK := "res://genesis-release/compatibility.pack"
const DIGEST := "cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b"
const SCENE := "res://garden/summer_evening_review.tscn"
static var mounted := false
static var cached_scene: PackedScene
static var reflection_at := 0

static func instantiate() -> Node3D:
	if cached_scene != null:
		return cached_scene.instantiate() as Node3D
	if not mounted:
		if FileAccess.get_sha256(PACK) != DIGEST:
			return null
		var mount_path := ProjectSettings.globalize_path(PACK)
		if OS.has_feature("template") or not FileAccess.file_exists(mount_path):
			# The exported pack is inside the Commons PCK. Mount a verified local copy.
			mount_path = "user://genesis-" + DIGEST + ".pck"
			if FileAccess.get_sha256(mount_path) != DIGEST:
				var input := FileAccess.open(PACK, FileAccess.READ)
				var output := FileAccess.open(mount_path, FileAccess.WRITE)
				if input == null or output == null:
					return null
				var remaining := input.get_length()
				while remaining > 0:
					var chunk := input.get_buffer(mini(remaining, 256 * 1024))
					if chunk.is_empty():
						return null
					output.store_buffer(chunk)
					remaining -= chunk.size()
				output.close()
			if FileAccess.get_sha256(mount_path) != DIGEST:
				return null
		if not ProjectSettings.load_resource_pack(mount_path, true):
			return null
		mounted = true
	cached_scene = load(SCENE) as PackedScene
	return cached_scene.instantiate() as Node3D if cached_scene else null

static func attach(garden: Node3D, gameplay_camera: Camera3D) -> void:
	# Keep the authoring rig alive for its scene setup and reflection API.
	# Commons owns input, camera selection and the multiplayer pose.
	garden.set_process(false)
	garden.set_process_input(false)
	garden.set_process_unhandled_input(false)
	garden.set_process_shortcut_input(false)
	for child in garden.get_children():
		if child is CanvasLayer:
			child.hide()
	gameplay_camera.make_current()
	garden.set("camera", gameplay_camera)

static func reflect(garden: Node3D, view: Camera3D, mobile := false) -> void:
	var now := Time.get_ticks_msec()
	if mobile and now < reflection_at:
		return
	reflection_at = now + 250
	garden.set("camera", view)
	garden.call("_refresh_reflection")
