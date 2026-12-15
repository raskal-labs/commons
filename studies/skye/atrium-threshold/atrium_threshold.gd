@tool
extends Node3D
class_name CommonsAtriumThreshold

@export_range(4.8, 7.0, 0.1) var clear_opening_width := 5.4
@export_range(4.2, 6.0, 0.1) var clear_opening_height := 4.65
@export_range(10.0, 15.0, 0.1) var overall_width := 12.0
@export_range(1.6, 3.5, 0.1) var threshold_depth := 2.4

const STONE := Color("899093")
const STONE_DARK := Color("535b5f")
const SILVER := Color("b9ced2")
const WATER := Color("3193a8")
const GREEN := Color("315e46")
const BLOOM := Color("bd7d9c")
const PAVER := Color("777c78")

func _ready() -> void:
	build()

func material(color: Color, metallic := 0.0, roughness := 0.8, emission := Color.BLACK) -> StandardMaterial3D:
	var result := StandardMaterial3D.new()
	result.albedo_color = color
	result.metallic = metallic
	result.roughness = roughness
	if emission != Color.BLACK:
		result.emission_enabled = true
		result.emission = emission
		result.emission_energy_multiplier = 1.8
	return result

func box(parent: Node3D, id: String, at: Vector3, size: Vector3, color: Color,
		metallic := 0.0, roughness := 0.8, rotation_z := 0.0) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.name = id
	var mesh := BoxMesh.new()
	mesh.size = size
	node.mesh = mesh
	node.position = at
	node.rotation.z = rotation_z
	node.material_override = material(color, metallic, roughness)
	parent.add_child(node)
	return node

func cylinder(parent: Node3D, id: String, at: Vector3, radius: float, height: float,
		color: Color, sides := 16, metallic := 0.0, roughness := 0.8) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.name = id
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius
	mesh.bottom_radius = radius
	mesh.height = height
	mesh.radial_segments = sides
	node.mesh = mesh
	node.position = at
	node.material_override = material(color, metallic, roughness)
	parent.add_child(node)
	return node

func group(id: String) -> Node3D:
	var node := Node3D.new()
	node.name = id
	add_child(node)
	return node

func build() -> void:
	for child in get_children():
		child.free()

	var structure := group("Structure")
	var path := group("Path")
	var water := group("WaterRills")
	var planting := group("PlantingPockets")
	var guidestone := group("GuidestoneBay")

	var pier_x: float = clear_opening_width * 0.5 + 1.05
	for side in [-1.0, 1.0]:
		var side_value: float = side
		var prefix: String = "West" if side_value < 0 else "East"
		box(structure, prefix + "Plinth", Vector3(side_value * pier_x, 0.18, 0),
			Vector3(2.0, 0.36, threshold_depth + 1.3), STONE_DARK)
		box(structure, prefix + "Pier", Vector3(side_value * pier_x, 2.65, 0),
			Vector3(1.35, 4.9, 1.35), STONE)
		box(structure, prefix + "SilverInset", Vector3(side_value * pier_x, 2.65, 0.69),
			Vector3(0.42, 3.8, 0.035), SILVER, 0.82, 0.2)
		var beam_x: float = side_value * (clear_opening_width * 0.25 + 0.72)
		box(structure, prefix + "CanopyRib", Vector3(beam_x, clear_opening_height + 0.62, 0),
			Vector3(clear_opening_width * 0.58, 0.28, 0.42), SILVER, 0.9, 0.18, side_value * 0.13)
		box(water, prefix + "Rill", Vector3(side_value * (clear_opening_width * 0.5 + 0.35), 0.055, 0),
			Vector3(0.42, 0.06, threshold_depth + 3.2), WATER, 0.1, 0.15)
		for z in [-1.45, 1.45]:
			var z_value: float = z
			cylinder(planting, "%sPocket%s" % [prefix, "N" if z < 0 else "S"],
				Vector3(side_value * (overall_width * 0.5 - 0.65), 0.24, z_value), 0.7, 0.48, STONE_DARK, 20)
			for offset in [-0.28, 0.0, 0.3]:
				var offset_value: float = offset
				cylinder(planting, "%sLeaf%s_%s" % [prefix, str(z), str(offset)],
					Vector3(side_value * (overall_width * 0.5 - 0.65) + offset_value, 0.62, z_value + offset_value * side_value),
					0.16, 0.72 + abs(offset_value), GREEN, 8)
			cylinder(planting, "%sBloom%s" % [prefix, str(z)],
				Vector3(side_value * (overall_width * 0.5 - 0.55), 0.86, z_value - 0.1), 0.12, 0.18, BLOOM, 9)

	for row in range(-3, 4):
		for column in range(-2, 3):
			box(path, "Paver_%s_%s" % [row, column], Vector3(column * 0.94, 0.025, row * 0.88),
				Vector3(0.84, 0.05, 0.76), PAVER.lightened(0.03 * ((row + column) % 3)))

	var guide_x: float = clear_opening_width * 0.5 + 1.95
	cylinder(guidestone, "GuideBase", Vector3(guide_x, 0.18, -1.55), 0.72, 0.36, STONE_DARK, 20)
	cylinder(guidestone, "Guidestone", Vector3(guide_x, 1.36, -1.55), 0.48, 1.18,
		SILVER.darkened(0.18), 17, 0.72, 0.24)
	box(guidestone, "GuideLight", Vector3(guide_x, 1.42, -1.08), Vector3(0.15, 0.03, 0.03),
		Color("b8f8ff"), 0.2, 0.1)

	var arrival := Marker3D.new()
	arrival.name = "ArrivalAnchor"
	arrival.position = Vector3(0, 0, threshold_depth * 0.5 + 3.4)
	add_child(arrival)
	var atrium := Marker3D.new()
	atrium.name = "AtriumAnchor"
	atrium.position = Vector3(0, 0, -threshold_depth * 0.5 - 3.4)
	atrium.rotation.y = PI
	add_child(atrium)
	var interaction := Marker3D.new()
	interaction.name = "GuidestoneInteractionAnchor"
	interaction.position = Vector3(guide_x, 1.15, -0.72)
	interaction.rotation.y = PI
	add_child(interaction)
