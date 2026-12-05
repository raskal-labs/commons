extends RefCounted

const SCOUTER := Color("#ff78bc")
const VISOR := Color("#5ce5dd")

static func color_for(item: String) -> Color:
	return SCOUTER if item == "Scouter" else VISOR

static func wear(avatar: Node3D, item: Dictionary, layer := 1) -> void:
	var head: Node3D = avatar.upper
	var worn := head.get_node_or_null("OpticalEquipment") as Node3D
	if item.is_empty():
		if worn != null:
			worn.queue_free()
		return
	if worn == null:
		worn = Node3D.new()
		worn.name = "OpticalEquipment"
		worn.add_child(lens_mesh(item.name, color_for(item.name), layer))
		head.add_child(worn)
	var lowered := bool(item.get("lowered", false))
	var socket := head.get_node_or_null("RightEye") as Node3D
	var eye := socket.position if socket != null else Vector3(.056, .72, -.139)
	worn.position = Vector3(eye.x if item.name == "Scouter" else 0.0,
		eye.y + (0.0 if lowered else .13), eye.z - .044)
	worn.rotation.x = 0.0 if lowered else -.8

static func lens_mesh(item: String, color: Color, layer := 1) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	var pane := BoxMesh.new()
	pane.size = Vector3(.105 if item == "Scouter" else .295, .074, .025)
	instance.mesh = pane
	instance.layers = layer
	var glass := StandardMaterial3D.new()
	glass.albedo_color = Color(color, .69)
	glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	glass.roughness = .27
	glass.emission_enabled = true
	glass.emission = color
	glass.emission_energy_multiplier = .22
	instance.material_override = glass
	return instance

static func boot(item: String, camera_available: bool) -> String:
	return "rsk %s os v0.01\nraskal labs\nINITIALISING…\n\nOptical interface ....... OK\nCommunications .......... OK\n%sPeripheral support ...... READY\nAwaiting compatible device\n> _" % [item.to_lower(), "Camera .................. OK\n" if camera_available else ""]

static func description(item: String) -> String:
	if item == "Scouter":
		return "A single-eye optical interface built with Deb for staying in touch and documenting Commons. James made a second unit for Steve. More capabilities in development."
	return "A full-width optical interface, a gift from James. Steve suspects it's for keeping tabs. Skye has no proof. Deb won't say. More capabilities in development."
