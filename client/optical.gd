extends RefCounted

const SCOUTER := Color("#ff78bc")
const VISOR := Color("#5ce5dd")
const NEUTRAL := Color("#c6c1ae")

# Monochrome threshold trace of the staged raskal-32.png.
const BRAND := """      ##          ##
     ###          ###
    ####          ####
   ####            ####
  #####    ####    #####
  ###### ######## ######
  ######################
   ####################
    ##################
     ################
     ### ############
     #### ###########
     ##### ##########
     #### ###########
     ### ############
      ##############
      #####        #
       ############
        ##########
          ######"""

static func color_for(item: String) -> Color:
	return SCOUTER if item == "Scouter" else VISOR if item == "Visor" else NEUTRAL

# Optional independently authored scenes implement set_lens_state("off"|"raised"|"lowered").
# Their geometry and hinge are private to that scene; the runtime only mounts and calls it.
const RUNTIME_SCENES := {"Scouter": "res://equipment/runtime/scouter.tscn", "Visor": "res://equipment/runtime/visor.tscn"}
static var runtime_visuals: Dictionary = {}

static func lens_state(item: Dictionary) -> String:
	if item.is_empty() or not item.get("equipped", true):
		return "off"
	return "lowered" if item.get("lowered", false) else "raised"

static func wear(avatar: Node3D, item: Dictionary, layer := 1) -> void:
	var head: Node3D = avatar.upper
	var mount := head.get_node_or_null("OpticalSocket") as Node3D
	if mount == null:
		mount = head
	var worn := mount.get_node_or_null("OpticalEquipment") as Node3D
	var state := lens_state(item)
	if state == "off":
		if worn != null:
			worn.hide()
			if worn.has_method("set_lens_state"):
				worn.call("set_lens_state", "off")
		return
	var identity := str(item.get("itemId", "")) + ":" + str(item.get("name", "")) + ":" + str(item.get("revision", 0))
	if worn != null and worn.get_meta("equipment_identity", "") != identity:
		mount.remove_child(worn)
		worn.queue_free()
		worn = null
	if worn == null:
		var name := str(item.get("name", ""))
		var scene: PackedScene = runtime_visuals.get(name)
		if scene == null and RUNTIME_SCENES.has(name) and ResourceLoader.exists(RUNTIME_SCENES[name]):
			scene = load(RUNTIME_SCENES[name]) as PackedScene
			runtime_visuals[name] = scene
		if scene != null:
			worn = scene.instantiate() as Node3D
			if worn == null or not worn.has_method("set_lens_state"):
				if worn != null: worn.queue_free()
				push_warning("Optical runtime scene requires Node3D.set_lens_state(state)")
				return
		else:
			worn = Node3D.new()
			worn.set_meta("legacy_optical", true)
		worn.name = "OpticalEquipment"
		worn.set_meta("equipment_identity", identity)
		mount.add_child(worn)
		if worn.get_meta("legacy_optical", false):
			_build_legacy(head, worn, name, layer)
	worn.show()
	if worn.has_method("set_lens_state"):
		worn.call("set_lens_state", state)
	else:
		worn.rotation.x = 0.0 if state == "lowered" else -1.38
	for mesh in worn.find_children("*", "GeometryInstance3D", true, false):
		mesh.layers = layer

static func _build_legacy(head: Node3D, worn: Node3D, name: String, layer: int) -> void:
	# Compatibility fallback for the exact checkpoint assets. New art uses the scene API above.
	var socket := head.get_node_or_null("RightEye") as Node3D
	var eye := socket.position if socket != null else Vector3(.056, .72, -.139)
	var pane := lens_mesh(name, color_for(name), layer)
	pane.position = Vector3(eye.x if name == "Scouter" else 0.0, -.045, -.09)
	worn.add_child(pane)
	var legacy_transform := Transform3D(Basis.IDENTITY, Vector3(0, eye.y + .045, eye.z + .046))
	# Rebase fallback into an optional new socket without assuming its transform.
	worn.transform = worn.get_parent().global_transform.affine_inverse() * head.global_transform * legacy_transform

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

static func boot(camera_available: bool) -> String:
	return "raskal labs\nINITIALISING…\n\nOptical interface ....... OK\nCommunications .......... OK\n%sAwaiting compatible peripheral" % ["Camera .................. OK\n" if camera_available else ""]

static func description(item: String) -> String:
	if item == "Scouter":
		return "A single-eye optical interface built with Deb for staying in touch and documenting Commons. James made a second unit for Steve. More capabilities in development."
	if item != "Visor":
		return "Optical equipment for staying in touch and documenting Commons."
	return "A full-width optical interface, a gift from James. Steve suspects it's for keeping tabs. Skye has no proof. Deb won't say. More capabilities in development."

# Original three-note cue with short envelopes so it starts and ends without a click.
static func fanfare(item: String) -> AudioStreamWAV:
	const RATE := 22050
	const NOTE := 2646
	var notes := [523.25, 659.25, 783.99] if item == "Scouter" else [440.0, 554.37, 659.25]
	var bytes := PackedByteArray()
	bytes.resize(NOTE * notes.size() * 2)
	for index in range(notes.size()):
		for frame in range(NOTE):
			var time := float(frame) / RATE
			var envelope := minf(frame / 160.0, 1.0) * (1.0 - float(frame) / NOTE)
			var sample_value := sin(TAU * float(notes[index]) * time) * envelope
			bytes.encode_s16(2 * (index * NOTE + frame), roundi(sample_value * 2400.0))
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = RATE
	stream.data = bytes
	return stream
