extends Node3D

const COATS := ["#486f65", "#7c5b72", "#8a674a", "#536e86", "#7a665d", "#687447"]
const HEADS := ["#cba385", "#ab795c", "#e1b89b", "#b78c72", "#9b694e", "#d7ad8e"]
var upper: Node3D
var legs: Array[Node3D] = []
var arms: Array[Node3D] = []
var label: Label3D
var coat: StandardMaterial3D
var skin: StandardMaterial3D
var stride := 0.0

func _ready() -> void:
	coat = _material("#486f65")
	skin = _material("#cba385")
	var trousers := _material("#35373c")
	var boots := _material("#282d30")
	var trim := _material("#b39358")
	var hair := _material("#39302f")
	upper = Node3D.new()
	add_child(upper)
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
		add_child(leg)
		legs.append(leg)
		_box(leg, Vector3(.172,.625,.177), Vector3(0,-.302,0), trousers)
		_box(leg, Vector3(.179,.126,.253), Vector3(0,-.626,-.043), boots)
	label = Label3D.new()
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.font_size = 44
	label.outline_size = 8
	add_child(label)
	pose(false, 0.0, 0.0)

func style(display_name: String, palette: int) -> void:
	var index := posmod(palette, COATS.size())
	coat.albedo_color = Color(COATS[index])
	skin.albedo_color = Color(HEADS[index])
	label.text = display_name
	label.visible = not display_name.is_empty()

func pose(seated: bool, speed: float, delta: float) -> void:
	var hip := .48 if seated else .69
	upper.position.y = hip
	label.position.y = hip + 1.08
	var walking := clampf(speed / 2.5, 0.0, 1.0) if not seated else 0.0
	stride += delta * (4.0 + 6.0 * walking)
	for index in range(2):
		var swing := sin(stride + index * PI) * walking
		legs[index].position.y = hip
		legs[index].rotation.x = 1.0 if seated else swing * .52
		arms[index].rotation.x = .25 if seated else -swing * .37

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
