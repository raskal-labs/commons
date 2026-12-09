extends RefCounted
## Candidate-only adapter; callers own persistence and validation.
const SHADER = preload("res://fixture/uniform.gdshader")
const ROLES = ["primary", "secondary", "leather", "metal"]
const SCHEMES = {
	"flight-pilot": [
		["885039", "623b2c", "333333", "a8afb0"],
		["28383f", "397a7b", "282c30", "acb6bb"],
		["455b50", "b0a17a", "40352d", "b4aaa0"]],
	"bridge-officer": [
		["222c31", "397a7b", "333333", "a8afb0"],
		["343744", "aa7855", "282c30", "acb6bb"],
		["4a5551", "92b1ad", "40352d", "b4aaa0"]]
}
static func create(id: String) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = SHADER
	material.resource_local_to_scene = true
	for i in range(4):
		material.set_shader_parameter("default_" + ROLES[i], Color(SCHEMES[id][0][i]))
	set_scheme(material, id, 0)
	return material
static func set_scheme(material: ShaderMaterial, id: String, scheme: int) -> void:
	for i in range(4):
		material.set_shader_parameter(ROLES[i], Color(SCHEMES[id][scheme][i]))
static func apply_to(model: Node, material: ShaderMaterial) -> int:
	var count := 0
	for part in model.find_children("*", "MeshInstance3D", true, false):
		for surface in range(part.mesh.get_surface_count()):
			var source: Material = part.mesh.surface_get_material(surface)
			if source != null and source.resource_name == "uniform_palette":
				part.set_surface_override_material(surface, material)
				count += 1
	return count
