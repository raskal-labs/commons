extends SceneTree
const Palette = preload("res://fixture/palette.gd")
var checks := 0
var failures: Array[String] = []
func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error(message)
func _initialize() -> void:
	call_deferred("run")
func protected_materials(model: Node) -> Array:
	var result := []
	for part in model.find_children("*", "MeshInstance3D", true, false):
		for s in range(part.mesh.get_surface_count()):
			var m: Material = part.mesh.surface_get_material(s)
			if m.resource_name != "uniform_palette":
				result.append([part, s, m, (m as StandardMaterial3D).albedo_color])
	return result
func check_imported_masks(model: Node, label: String, all_zones: bool) -> void:
	var found := {}
	for part in model.find_children("*", "MeshInstance3D", true, false):
		for surface in range(part.mesh.get_surface_count()):
			if part.mesh.surface_get_material(surface).resource_name != "uniform_palette":
				continue
			var arrays: Array = part.mesh.surface_get_arrays(surface)
			var uv: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV]
			var colours: PackedColorArray = arrays[Mesh.ARRAY_COLOR]
			check(uv.size() == arrays[Mesh.ARRAY_VERTEX].size(), label + " exported mask per vertex")
			check(colours.size() == uv.size(), label + " actual exported default colours")
			var valid := true
			var non_white := false
			for i in range(uv.size()):
				valid = valid and uv[i] in [Vector2(1,0), Vector2(0,1), Vector2(0,0), Vector2(1,1)]
				found[uv[i]] = true
				non_white = non_white or colours[i].r < .8
			check(valid, label + " exact TEXCOORD_0 zone tags after import")
			check(non_white, label + " authored cloth defaults survived export")
	check(found.has(Vector2(1,0)) and found.has(Vector2(0,1)), label + " cloth and trim coverage")
	if all_zones:
		check(found.size() == 4, label + " four independently coloured zones")
func run() -> void:
	var evidence := {}
	for id in ["flight-pilot", "bridge-officer"]:
		var body: Node3D = load("res://export/%s.glb" % id).instantiate()
		var arms: Node3D = load("res://export/%s-arms.glb" % id).instantiate()
		var peer: Node3D = load("res://export/%s.glb" % id).instantiate()
		root.add_child(body); root.add_child(arms); root.add_child(peer)
		check_imported_masks(body, id + " body", true)
		check_imported_masks(arms, id + " arms", id == "flight-pilot")
		var active: ShaderMaterial = Palette.create(id)
		var independent: ShaderMaterial = Palette.create(id)
		check(active != independent, id + " independent player material instances")
		check(Palette.apply_to(body, active) == 1, id + " one body garment batch")
		check(Palette.apply_to(arms, active) == 1, id + " one matching arm garment batch")
		check(Palette.apply_to(peer, independent) == 1, id + " peer garment batch")
		var before := protected_materials(body) + protected_materials(arms)
		check(before.size() >= 5, id + " protected biological material coverage")
		var schemes := []
		for scheme in range(3):
			Palette.set_scheme(active, id, scheme)
			var colours := {}
			for role in Palette.ROLES:
				var c: Color = active.get_shader_parameter(role)
				check(c == Color(Palette.SCHEMES[id][scheme][Palette.ROLES.find(role)]), id + " scheme %s %s" % [scheme, role])
				check(independent.get_shader_parameter(role) == Color(Palette.SCHEMES[id][0][Palette.ROLES.find(role)]), id + " no peer leakage " + role)
				colours[role] = c.to_html(false)
			schemes.append(colours)
			for protected in before:
				check(protected[0].get_surface_override_material(protected[1]) == null and protected[2].albedo_color == protected[3], id + " skin/hair/eye colour isolation")
		# Worn and presentation optical scenes are never targets of uniform adaptation.
		var item: Node3D = load("res://export/%s.glb" % ("scouter" if id == "flight-pilot" else "visor")).instantiate()
		root.add_child(item)
		check(Palette.apply_to(item, active) == 0, id + " no lens or housing palette bleed")
		check(active.shader.code.contains("UV.x") and not active.shader.code.contains("sampler2D"), id + " texture-free UV masks")
		evidence[id] = {"schemes": schemes, "protectedSurfaces": before.size(), "bodyArmsShareOneInstance": true, "peerIndependent": true}
		body.free(); arms.free(); peer.free(); item.free()
	evidence["checks"] = checks
	evidence["failures"] = failures
	evidence["status"] = "Verified" if failures.is_empty() else "Blocked"
	var file := FileAccess.open("res://palette-checks.json", FileAccess.WRITE)
	file.store_string(JSON.stringify(evidence, "  ") + "\n")
	print("PALETTE_FIXTURE ", JSON.stringify(evidence))
	quit(0 if failures.is_empty() else 1)
