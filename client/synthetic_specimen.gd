extends Node3D

# Only mounted from an explicitly scoped synthetic-room offer; never a Shield Stone asset.
func _ready() -> void:
	var mesh := MeshInstance3D.new()
	var primitive := BoxMesh.new()
	primitive.size = Vector3(.6, .6, .6)
	mesh.mesh = primitive
	mesh.position.y = .3
	add_child(mesh)
	var material := StandardMaterial3D.new()
	material.albedo_color = Color("#88d7ce")
	mesh.material_override = material
	var label := Label3D.new()
	label.text = "SYNTHETIC\nCalibration block"
	label.position.y = .9
	label.font_size = 30
	label.pixel_size = .003
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	add_child(label)
