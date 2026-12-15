extends Node3D

const GARDEN_PACK := "res://summer-evening.pck"
const GARDEN_SCENE := "res://garden/genesis_garden.tscn"
const EVENING_AUDIO := preload("res://assets/summer-evening.ogg")
const DESKTOP_POND := preload("res://pond.gdshader")

@onready var lighting := $WorldEnvironment as WorldEnvironment
@onready var forest_floor := $ForestFloor as Node3D

var garden: Node3D
var ambience: AudioStreamPlayer


func _ready() -> void:
	# The signed-off garden is bundled as an immutable scene pack. The native
	# lighting profile and new assets belong to this project.
	var pack_path := ProjectSettings.globalize_path(GARDEN_PACK)
	if not FileAccess.file_exists(pack_path) and OS.has_feature("template"):
		pack_path = OS.get_executable_path().get_base_dir().path_join("summer-evening.pck")
	if not ProjectSettings.load_resource_pack(pack_path, false):
		_fail("The Summer Evening scene pack is missing or unreadable.")
		return
	_register_garden_uids()
	var scene := load(GARDEN_SCENE) as PackedScene
	if scene == null:
		_fail("The Summer Evening garden could not be loaded.")
		return
	garden = scene.instantiate() as Node3D
	var inherited_environment := garden.get_node("Environment") as WorldEnvironment
	var compatibility_profile := inherited_environment.environment
	inherited_environment.free()
	var use_forward := RenderingServer.get_current_rendering_method() == "forward_plus"
	if not use_forward and DisplayServer.get_name() != "headless":
		lighting.environment = compatibility_profile
	add_child(garden)
	_configure_geometry()
	forest_floor.plant()
	if use_forward:
		_configure_lights()
		_finish_pool_stone()
		_configure_pool_reflection()
	_add_sound_control()


# Godot normally reads the UID cache at startup, before the scene pack mounts.
func _register_garden_uids() -> void:
	var cache := FileAccess.open("res://garden-uid-cache.bin", FileAccess.READ)
	if cache == null:
		return
	for index in cache.get_32():
		var uid := cache.get_64()
		var path := cache.get_buffer(cache.get_32()).get_string_from_utf8()
		if path.begins_with("res://garden/") and not ResourceUID.has_id(uid):
			ResourceUID.add_id(uid, path)


func _configure_geometry() -> void:
	# Thin leaf cards and the animated water should receive GI without contributing
	# unstable surfaces to the signed distance field.
	for path in ["Court", "Stones", "ArcadeIvy", "RingPlanting", "Moss", "DeepForest"]:
		for surface: GeometryInstance3D in garden.get_node(path).find_children("*", "GeometryInstance3D", true, false):
			surface.gi_mode = GeometryInstance3D.GI_MODE_STATIC if path in ["Court", "Stones"] else GeometryInstance3D.GI_MODE_DYNAMIC
			if surface is MeshInstance3D and surface.name.ends_with("Rill_water"):
				surface.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	var water := garden.get_node("Water") as MeshInstance3D
	water.gi_mode = GeometryInstance3D.GI_MODE_DYNAMIC
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func _configure_lights() -> void:
	var moon := garden.get_node("Moon") as DirectionalLight3D
	moon.light_energy = 0.42
	moon.light_angular_distance = 3.0
	moon.light_volumetric_fog_energy = 0.30
	var rim := garden.get_node("Rim") as DirectionalLight3D
	rim.light_energy = 0.17
	rim.light_volumetric_fog_energy = 0.12
	var seed_light := garden.get_node("SeedLight") as OmniLight3D
	seed_light.light_volumetric_fog_energy = 0.18
	var evening := garden.get_node("SummerEvening")
	for child in evening.get_children():
		if child is SpotLight3D:
			child.light_energy = 3.0
			child.light_volumetric_fog_energy = 1.45
		elif child is OmniLight3D:
			child.light_volumetric_fog_energy = 0.24
	for name in ["LanternGlow", "StringGlow", "FairyGlow"]:
		(evening.get_node(name) as Node3D).hide()
	for i in range(1, 7):
		var fixture := evening.get_node("PondLight%d" % i) as MeshInstance3D
		var light := OmniLight3D.new()
		light.name = "WaterlineFill"
		light.light_color = Color("#77d7cd")
		light.light_energy = 0.34
		light.omni_range = 0.88
		light.omni_attenuation = 1.45
		light.light_bake_mode = Light3D.BAKE_DISABLED
		light.light_volumetric_fog_energy = 0.0
		fixture.add_child(light)
		light.position.y = 0.035


func _finish_pool_stone() -> void:
	for piece: MeshInstance3D in garden.get_node("Court").find_children("Reflecting_pool_coping*", "MeshInstance3D", true, false):
		if not (piece.name.ends_with("Weathered_basalt") or piece.name.ends_with("Honed_pale_travertine")):
			continue
		var stone := piece.get_active_material(0).duplicate() as StandardMaterial3D
		stone.roughness = 0.38
		stone.clearcoat_enabled = true
		stone.clearcoat = 0.24
		stone.clearcoat_roughness = 0.31
		piece.set_surface_override_material(0, stone)


func _configure_pool_reflection() -> void:
	# The see-through pond uses its original mirrored camera so the koi remain
	# visible. Keep screen-space and fog passes on the main view only.
	var water := garden.get_node("Water") as MeshInstance3D
	var material := water.material_override as ShaderMaterial
	var reflection: Variant = material.get_shader_parameter("pool_reflection")
	material.shader = DESKTOP_POND
	material.set_shader_parameter("pool_reflection", reflection)
	var mirror := lighting.environment.duplicate() as Environment
	mirror.sdfgi_enabled = false
	mirror.ssao_enabled = false
	mirror.ssil_enabled = false
	mirror.ssr_enabled = false
	mirror.volumetric_fog_enabled = false
	mirror.glow_enabled = false
	mirror.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	mirror.adjustment_enabled = false
	for camera: Camera3D in garden.find_children("*", "Camera3D", true, false):
		if camera.get_parent() is SubViewport:
			camera.environment = mirror


func _add_sound_control() -> void:
	ambience = AudioStreamPlayer.new()
	ambience.name = "SummerEveningSound"
	ambience.stream = EVENING_AUDIO
	ambience.volume_db = -5.0
	add_child(ambience)
	var layer := CanvasLayer.new()
	layer.layer = 3
	add_child(layer)
	var toggle := CheckButton.new()
	toggle.text = "Evening sound"
	layer.add_child(toggle)
	toggle.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	toggle.offset_left = -170
	toggle.offset_right = -16
	toggle.offset_top = 14
	toggle.offset_bottom = 47
	toggle.toggled.connect(func(enabled: bool) -> void:
		if enabled:
			ambience.play()
		else:
			ambience.stop()
	)


func _fail(message: String) -> void:
	push_error(message)
	var error_label := Label.new()
	error_label.position = Vector2(24, 24)
	error_label.text = message
	add_child(error_label)
