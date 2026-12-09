extends SceneTree
var checks := 0
var failures: Array[String] = []
func check(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		failures.append(label)
		push_error(label)
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	for id in ["scouter", "visor", "generic"]:
		var item: Node3D = load("res://scenes/%s.tscn" % id).instantiate()
		root.add_child(item)
		check(item.has_method("set_lens_state"), id + " interface callback")
		var meshes := item.find_children("*", "MeshInstance3D", true, false)
		var resources := []
		for mesh in meshes:
			resources.append(mesh.mesh)
		var fixed := item.find_child("Fixed_earpiece_housing_*", true, false) as Node3D
		var origin := fixed.global_transform
		for state in ["off", "off", "raised", "raised", "lowered", "off", "lowered"]:
			item.set_lens_state(state)
			check(item.visible == (state != "off"), id + " state " + state)
			check(fixed.global_transform.is_equal_approx(origin), id + " callback keeps mount fixed")
			var same := true
			for i in range(meshes.size()):
				same = same and meshes[i].mesh == resources[i]
			check(same, id + " callback reuses identical geometry")
		item.free()
	var report := {"status": "Verified" if failures.is_empty() else "Blocked", "checks": checks, "failures": failures}
	var file := FileAccess.open("res://callback-checks.json", FileAccess.WRITE)
	file.store_string(JSON.stringify(report, "  ") + "\n")
	print("CALLBACK_FIXTURE ", JSON.stringify(report))
	quit(0 if failures.is_empty() else 1)
