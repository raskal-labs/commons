extends "res://forest-floor.gd"

var recorded: Array[Dictionary] = []

# Record the real generator output before handing transforms to the renderer.
func _batch(label: String, mesh: Mesh, placements: Array, solid: bool) -> void:
	recorded.append({"label": label, "bounds": mesh.get_aabb(), "placements": placements, "solid": solid})
