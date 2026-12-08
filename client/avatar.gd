extends Node3D

const AVATARS = preload("res://avatar_catalog.gd")
var model := ""
var styled_palette := -2
var model_root: Node3D
var upper: Node3D
var legs: Array[Node3D] = []
var arms: Array[Node3D] = []
var label: Label3D
var coat: StandardMaterial3D
var skin: StandardMaterial3D
var stride := 0.0
var walk_weight := 0.0
var seat_weight := 0.0

func _ready() -> void:
	label = Label3D.new()
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.font_size = 44
	label.outline_size = 8
	add_child(label)
	style("", 0)

func _build_visitor() -> void:
	coat = _material("#486f65")
	skin = _material("#cba385")
	var trousers := _material("#35373c")
	var boots := _material("#282d30")
	var trim := _material("#b39358")
	var hair := _material("#39302f")
	upper = Node3D.new()
	model_root.add_child(upper)
	var tunic := CylinderMesh.new()
	tunic.radial_segments = 6
	tunic.rings = 0
	tunic.top_radius = 0.27
	tunic.bottom_radius = 0.215
	tunic.height = 0.53
	_piece(upper, tunic, coat, Vector3(0, .27, 0))
	_box(upper, Vector3(.25,.074,.15), Vector3(0,.103,-.159), boots)
	_box(upper, Vector3(.055,.058,.025), Vector3(0,.103,-.244), trim)
	_box(upper, Vector3(.128,.095,.124), Vector3(0,.546,0), skin)
	var head := SphereMesh.new()
	head.radial_segments = 8
	head.rings = 4
	head.radius = .151
	head.height = .31
	_piece(upper, head, skin, Vector3(0,.702,0))
	_box(upper, Vector3(.226,.115,.194), Vector3(0,.824,.019), hair)
	for side in [-1, 1]:
		var s := float(side)
		_box(upper, Vector3(.028,.023,.02), Vector3(s*.056,.72,-.139), boots)
		var arm := Node3D.new()
		arm.position = Vector3(s*.264,.45,0)
		upper.add_child(arm)
		arms.append(arm)
		_box(arm, Vector3(.145,.33,.143), Vector3(s*.021,-.145,0), coat)
		_box(arm, Vector3(.10,.10,.105), Vector3(s*.026,-.34,0), skin)
		var leg := Node3D.new()
		leg.position.x = s*.115
		model_root.add_child(leg)
		legs.append(leg)
		_box(leg, Vector3(.172,.625,.177), Vector3(0,-.302,0), trousers)
		_box(leg, Vector3(.179,.126,.253), Vector3(0,-.626,-.043), boots)
func style(display_name: String, palette: int, model_id := "court-visitor") -> void:
	if model != model_id or styled_palette != palette or not is_instance_valid(model_root):
		if is_instance_valid(model_root):
			remove_child(model_root)
			model_root.queue_free()
		arms.clear()
		legs.clear()
		model = model_id
		styled_palette = palette
		var scene: PackedScene = AVATARS.BODIES.get(model_id)
		if scene == null:
			model_root = Node3D.new()
			add_child(model_root)
			_build_visitor()
		else:
			model_root = scene.instantiate()
			add_child(model_root)
			model_root.scale = Vector3.ONE * float(AVATARS.model(model_id).scale)
			upper = model_root.get_node("Upper")
			arms.assign([upper.get_node("LeftArm"), upper.get_node("RightArm")])
			legs.assign([model_root.get_node("LeftLeg"), model_root.get_node("RightLeg")])
			AVATARS.tint(model_root, palette)
		pose(false, 0.0, 0.0)
	if not AVATARS.BODIES.has(model_id):
		var index := clampi(palette, 0, AVATARS.COATS.size() - 1)
		coat.albedo_color = Color(AVATARS.COATS[index])
		skin.albedo_color = Color(AVATARS.HEADS[index])
	label.text = display_name
	label.visible = not display_name.is_empty()

func pose(seated: bool, speed: float, delta: float) -> void:
	seat_weight = move_toward(seat_weight, 1.0 if seated else 0.0, delta * 5.0) if delta > 0 else (1.0 if seated else 0.0)
	var hip := lerpf(.69, .48, seat_weight)
	upper.position.y = hip
	label.position.y = (hip + 1.09) * model_root.scale.y
	var walking := clampf(speed / 2.5, 0.0, 1.0) if not seated else 0.0
	walk_weight = move_toward(walk_weight, walking, delta * 5.0) if delta > 0 else walking
	stride += delta * (2.0 + 8.0 * walk_weight)
	for index in range(2):
		var swing := sin(stride + index * PI) * walk_weight
		legs[index].position.y = hip
		legs[index].rotation.x = lerpf(swing * .52, 1.0, seat_weight)
		arms[index].rotation.x = lerpf(-swing * .37, .25, seat_weight)

func _material(color: String) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(color)
	m.roughness = .88
	return m

func _box(parent: Node3D, size: Vector3, offset: Vector3, color: Material) -> void:
	var box := BoxMesh.new()
	box.size = size
	_piece(parent, box, color, offset)

func _piece(parent: Node3D, mesh: Mesh, color: Material, offset: Vector3) -> void:
	var part := MeshInstance3D.new()
	part.mesh = mesh
	part.material_override = color
	part.position = offset
	parent.add_child(part)
