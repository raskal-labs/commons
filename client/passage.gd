extends Node3D

var hue: Color
var pulse: OmniLight3D
var stone: Node3D
var shade: ColorRect
var dark: Environment
var active_camera: Camera3D
var previous_environment: Environment
var lights := {}
var traveller: Node3D
var glow: ShaderMaterial
var particles: CPUParticles3D
var original_materials := {}
var reduced := false
var departing := false
var elapsed := 0.0
var revealing := false

const DISSOLVE = preload("res://passage_dissolve.gdshader")

func mount(spec: Dictionary, ground: float) -> void:
	hue = Color(spec.color)
	position = Vector3(spec.x, ground, spec.z)
	stone = Node3D.new()
	stone.scale = Vector3.ONE * float(spec.get("scale", 1.0))
	add_child(stone)
	var gem := preload("res://equipment/Shield-17-Gemstone-4-upright.glb").instantiate() as Node3D
	# Preserve the authored millimetre conversion, then enlarge to 1.12 m in the room.
	var mount_point := Node3D.new()
	mount_point.scale = Vector3.ONE * 40.0
	stone.add_child(mount_point)
	mount_point.add_child(gem)
	for mesh in mount_point.find_children("*", "MeshInstance3D", true, false):
		var polish := mesh.get_active_material(0).duplicate() as StandardMaterial3D
		polish.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		polish.albedo_color.a = .92
		mesh.set_surface_override_material(0, polish)
	var rune_ink := luminous(hue.lightened(.65))
	for segment in [
		[Vector2(0, -.21), Vector2(0, .21)],
		[Vector2(-.105, .22), Vector2(0, .08)],
		[Vector2(0, .08), Vector2(.105, .22)],
		[Vector2(0, .06), Vector2(.098, -.02)],
		[Vector2(.098, -.02), Vector2(0, -.075)],
		[Vector2(0, -.075), Vector2(.099, -.195)],
	]:
		var from: Vector2 = segment[0]
		var to: Vector2 = segment[1]
		var stroke := MeshInstance3D.new()
		var bar := BoxMesh.new()
		bar.size = Vector3(.018, from.distance_to(to), .014)
		stroke.mesh = bar
		stroke.material_override = rune_ink
		var center := (from + to) * .5
		stroke.position = Vector3(center.x, .54 + center.y, .185)
		stroke.rotation.z = (to - from).angle() - PI * .5
		stone.add_child(stroke)
	var sign := Label3D.new()
	sign.text = "Safe Passage"
	sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sign.font_size = 38
	sign.pixel_size = .004
	sign.position.y = 1.38
	sign.modulate = hue.lightened(.5)
	stone.add_child(sign)
	pulse = OmniLight3D.new()
	pulse.position.y = .75
	pulse.light_color = hue
	pulse.light_energy = 0.0
	add_child(pulse)

static func luminous(color: Color) -> StandardMaterial3D:
	var surface := StandardMaterial3D.new()
	surface.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	surface.albedo_color = color
	return surface

func start(view: Camera3D, room_node: Node3D, veil: ColorRect, actor: Node3D,
		is_departure: bool, reduce_motion: bool) -> void:
	active_camera = view
	previous_environment = view.environment
	shade = veil
	reduced = reduce_motion
	departing = is_departure
	elapsed = 0
	dark = Environment.new()
	dark.background_mode = Environment.BG_COLOR
	dark.background_color = Color.BLACK
	dark.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	dark.ambient_light_color = Color.BLACK
	for light in room_node.find_children("*", "Light3D", true, false):
		lights[light] = light.light_energy
	for label in room_node.find_children("*", "Label3D", true, false):
		lights[label] = label.visible
	if not reduced:
		illuminate(actor)
	update_effect(0.0)

func illuminate(actor: Node3D) -> void:
	traveller = actor
	glow = ShaderMaterial.new()
	glow.shader = DISSOLVE
	glow.set_shader_parameter("hue", hue)
	for mesh in actor.find_children("*", "MeshInstance3D", true, false):
		original_materials[mesh] = mesh.material_override

func scatter() -> void:
	particles = CPUParticles3D.new()
	var spark := SphereMesh.new()
	spark.radius = .025
	spark.height = .05
	spark.radial_segments = 5
	spark.rings = 2
	spark.material = luminous(hue.lightened(.35))
	particles.mesh = spark
	particles.amount = 65
	particles.one_shot = true
	particles.lifetime = .65
	particles.explosiveness = .65
	particles.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	particles.emission_box_extents = Vector3(.23, .55, .2)
	particles.gravity = Vector3(0, .8, 0)
	particles.initial_velocity_min = .3
	particles.initial_velocity_max = 1.6
	particles.emitting = false
	add_child(particles)
	particles.global_position = traveller.global_position + Vector3.UP * .9
	particles.emitting = true

func reveal(reduce_motion: bool) -> void:
	if stone.visible:
		return
	stone.show()
	if reduce_motion:
		return
	revealing = true
	var material := ShaderMaterial.new()
	material.shader = DISSOLVE
	material.set_shader_parameter("hue", hue)
	material.set_shader_parameter("strength", 1.0)
	material.set_shader_parameter("dissolve", 1.0)
	var meshes := stone.find_children("*", "MeshInstance3D", true, false)
	var original := {}
	for mesh in meshes:
		original[mesh] = mesh.material_override
		mesh.material_override = material
	pulse.omni_range = 5.0
	pulse.light_energy = 3.0
	traveller = stone
	scatter()
	var animation := create_tween().set_parallel()
	animation.tween_method(func(value: float) -> void: material.set_shader_parameter("dissolve", value), 1.0, 0.0, 1.25)
	animation.tween_property(pulse, "light_energy", 0.0, 1.5)
	animation.chain().tween_callback(func() -> void:
		revealing = false
		for mesh in original:
			if is_instance_valid(mesh):
				mesh.material_override = original[mesh]
		if is_instance_valid(particles):
			particles.queue_free()
			particles = null
	)

func update_effect(delta: float) -> void:
	elapsed += delta
	var fade := smoothstep(0.0, .33, elapsed) if departing else 1.0 - smoothstep(.2, .92, elapsed)
	shade.color.a = fade if reduced else 0.0
	if not reduced:
		active_camera.environment = dark if fade > .02 else previous_environment
		for object in lights:
			if object is Light3D:
				object.light_energy = lights[object] * (1.0 - fade)
			else:
				object.visible = lights[object] and fade < .15
		var phase := fposmod(maxf(0, elapsed - .36), .64) / .64
		pulse.omni_range = 1.0 + phase * 10.0
		pulse.light_energy = sin(phase * PI) * 4.0 if departing and elapsed > .36 else fade * 1.8 if not departing else 0.0
		glow.set_shader_parameter("strength", smoothstep(.45, .9, elapsed) if departing else fade)
		glow.set_shader_parameter("dissolve", smoothstep(1.12, 1.68, elapsed) if departing else 0.0)
		if not departing or elapsed > .63:
			for mesh in original_materials:
				if is_instance_valid(mesh):
					mesh.material_override = glow
		if not departing and elapsed >= .55:
			restore_materials()
		if departing and elapsed > 1.12 and particles == null:
			scatter()
	# Cover the scene swap while the departure is fully occluded.
	if departing and not reduced and elapsed >= 1.68:
		shade.color.a = smoothstep(1.68, 1.86, elapsed)

func reset() -> void:
	if is_instance_valid(active_camera):
		active_camera.environment = previous_environment
		active_camera = null
	for object in lights:
		if is_instance_valid(object):
			if object is Light3D:
				object.light_energy = lights[object]
			else:
				object.visible = lights[object]
	lights.clear()
	if is_instance_valid(shade):
		shade.color.a = 0
	restore_materials()
	if is_instance_valid(particles):
		particles.queue_free()
	particles = null
	pulse.light_energy = 0

func restore_materials() -> void:
	for mesh in original_materials:
		if is_instance_valid(mesh) and mesh.material_override == glow:
			mesh.material_override = original_materials[mesh]
	original_materials.clear()
