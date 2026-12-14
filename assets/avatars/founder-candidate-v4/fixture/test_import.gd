extends SceneTree
## Assertions execute on the imported GLBs, independent from authoring state.
var failures: Array[String] = []
var checks := 0
var report := {}
func check(condition: bool, message: String) -> void:
	checks += 1
	if not condition:
		failures.append(message)
		push_error(message)
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	for id in ["flight-pilot", "bridge-officer"]:
		var eye := 1.51 if id == "flight-pilot" else 1.71
		var scene: PackedScene = load("res://export/%s.glb" % id)
		check(scene != null, id + " imports")
		var body := scene.instantiate() as Node3D
		root.add_child(body)
		var skeleton := body.find_child("Skeleton3D", true, false) as Skeleton3D
		check(skeleton != null and skeleton.get_bone_count() == 30, id + " 30 authored joints")
		var player := body.find_child("AnimationPlayer", true, false) as AnimationPlayer
		for clip in ["idle", "walk", "sit", "interact"]:
			check(player.has_animation(clip), id + " clip " + clip)
		var head := skeleton.find_bone("head")
		var thigh := skeleton.find_bone("thigh.L")
		var hand := skeleton.find_bone("hand.R")
		check(head >= 0 and thigh >= 0 and hand >= 0, id + " bone names")
		var socket := body.find_child(id + "__head_socket", true, false) as Node3D
		check(socket != null, id + " exported eye socket")
		player.play("idle"); player.seek(0, true)
		await process_frame
		skeleton.force_update_all_bone_transforms()
		var standing_head := skeleton.get_bone_global_pose(head).origin
		check(absf(standing_head.y + .12 - eye) < .002, id + " preserved eye height")
		check(socket.global_position.distance_to(Vector3(0, eye, 0)) < .002, id + " eye socket position")
		var rest_thigh := skeleton.get_bone_global_pose(thigh)
		var rest_hand := skeleton.get_bone_global_pose(hand)
		player.play("walk"); player.seek(.25, true)
		await process_frame
		skeleton.force_update_all_bone_transforms()
		check(not skeleton.get_bone_global_pose(thigh).basis.is_equal_approx(rest_thigh.basis), id + " walk moves thigh")
		player.play("interact"); player.seek(.65, true)
		await process_frame
		skeleton.force_update_all_bone_transforms()
		check(skeleton.get_bone_global_pose(hand).origin.distance_to(rest_hand.origin) > .08, id + " interact reaches")
		player.play("sit"); player.seek(player.current_animation_length - .001, true)
		await process_frame
		skeleton.force_update_all_bone_transforms()
		var seated_head := skeleton.get_bone_global_pose(head).origin
		check(standing_head.y - seated_head.y > .25, id + " sit lowers body")
		var knee := skeleton.get_bone_global_pose(skeleton.find_bone("shin.L")).origin
		check(knee.z < -.20, id + " seated knee goes forward")
		report[id] = {"standingHead": str(standing_head), "seatedHead": str(seated_head), "seatedKnee": str(knee), "eyeHeight": eye, "bones": skeleton.get_bone_count()}
		body.free()
	for id in ["flight-pilot-arms", "bridge-officer-arms"]:
		var arms: Node3D = load("res://export/%s.glb" % id).instantiate()
		root.add_child(arms)
		var player := arms.find_child("AnimationPlayer", true, false) as AnimationPlayer
		player.play("first_person_relaxed"); player.seek(0, true)
		await process_frame
		var skeleton := arms.find_child("Skeleton3D", true, false) as Skeleton3D
		skeleton.force_update_all_bone_transforms()
		for side in ["L", "R"]:
			var wrist := skeleton.global_transform * skeleton.get_bone_global_pose(skeleton.find_bone("hand." + side)).origin
			check(wrist.y < -.1 and wrist.z < -.15, id + " camera-relative hand " + side)
			check(absf(wrist.x) > .15, id + " hand stays lateral " + side)
		arms.free()
	for id in ["scouter", "visor", "generic"]:
		var item: Node3D = load("res://export/%s.glb" % id).instantiate()
		root.add_child(item)
		var player := item.find_child("AnimationPlayer", true, false) as AnimationPlayer
		var lens: MeshInstance3D
		var fixed: Node3D
		for o in item.find_children("*", "Node3D", true, false):
			if o.name.begins_with("SingleEyeLens") or o.name.begins_with("ContinuousLens"):
				lens = o as MeshInstance3D
			if o.name.begins_with("Fixed_earpiece"):
				fixed = o
		check(lens != null and fixed != null, id + " lens/earpiece imports")
		player.play("lowered"); player.seek(0, true)
		await process_frame
		var fixed_position := fixed.global_transform
		var down := lens.global_transform * lens.get_aabb().get_center()
		var minimum_x := INF
		var maximum_x := -INF
		for time in [0.0, .125, .25, .45]:
			player.play("raised"); player.seek(time, true)
			await process_frame
			for corner in range(8):
				var point := lens.global_transform * lens.get_aabb().get_endpoint(corner)
				minimum_x = minf(minimum_x, point.x)
				maximum_x = maxf(maximum_x, point.x)
		var up := lens.global_transform * lens.get_aabb().get_center()
		check(fixed.global_transform.is_equal_approx(fixed_position), id + " earpiece fixed")
		check(up.y > down.y + .05, id + " raised lens goes above brow")
		check(minimum_x > .01 if id == "scouter" else minimum_x < -.12 and maximum_x > .12, id + " optical width invariant")
		var material := lens.mesh.surface_get_material(0) as StandardMaterial3D
		check(material.transparency in [BaseMaterial3D.TRANSPARENCY_ALPHA, BaseMaterial3D.TRANSPARENCY_ALPHA_DEPTH_PRE_PASS], id + " alpha material")
		check(not material.emission_enabled, id + " no baked/emissive lights")
		item.visible = false
		check(not lens.is_visible_in_tree(), id + " off hides entire wearable")
		report[id] = {"downCentre": str(down), "upCentre": str(up), "sweptMinX": minimum_x, "sweptMaxX": maximum_x}
		item.free()
	report["checks"] = checks
	report["failures"] = failures
	report["status"] = "Verified" if failures.is_empty() else "Blocked"
	var file := FileAccess.open("res://godot-checks.json", FileAccess.WRITE)
	file.store_string(JSON.stringify(report, "  ") + "\n")
	print("FOUNDER_FIXTURE ", JSON.stringify(report))
	quit(0 if failures.is_empty() else 1)
