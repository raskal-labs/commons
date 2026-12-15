extends Node3D
const Scouter = preload("res://addons/scouter_os/scouter_os.gd")
const Host = preload("res://demo/synthetic_host.gd")
const API = preload("res://addons/scouter_os/api.gd")
var runtime: Scouter
var host: Host
var camera: Camera3D
var variant := 0
var third_person := false
var native_lock := false # Entirely host owned, independent of augmented lock.
var meshes: Array[MeshInstance3D] = []
var helper: Label
var hardware: Node3D
var capture_pending := false

func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg == "--host=lab": variant=1
	var environment := WorldEnvironment.new()
	var settings := Environment.new()
	settings.background_mode=Environment.BG_COLOR
	settings.background_color=Color(.06,.12,.19)
	settings.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	settings.ambient_light_color=Color(.7,.8,1)
	settings.ambient_light_energy=.8
	environment.environment=settings
	add_child(environment)
	var light := DirectionalLight3D.new()
	light.rotation_degrees=Vector3(-40,-30,0)
	add_child(light)
	camera=Camera3D.new()
	camera.position=Vector3(0,1.3,5)
	add_child(camera)
	camera.look_at(Vector3(0,0,0))
	camera.current=true
	var floor_mesh := PlaneMesh.new()
	floor_mesh.size=Vector2(20,20)
	_add_mesh(floor_mesh,Vector3(0,-1,0),Color(.12,.24,.22))
	host=Host.new()
	host.variant=variant
	for i in range(3):
		var mesh: PrimitiveMesh
		if variant == 0:
			mesh=PrismMesh.new() if i == 0 else SphereMesh.new()
		else:
			mesh=TorusMesh.new() if i == 0 else BoxMesh.new()
		var instance := _add_mesh(mesh,Vector3((i-1)*1.6,0,-i*.5),[Color(.9,.16,.2),Color(.1,.7,.45),Color(.18,.35,.95)][i])
		meshes.append(instance)
		var target := API.Target.new()
		target.id=StringName("fixture.%s.%s" % [variant,i])
		target.kind=&"mineral" if variant == 0 else &"machine"
		target.parts.append(instance)
		target.point=instance.global_position
		host.objects.append(target)
	if variant == 1:
		host.discovered[host.objects[0].id]=true
	runtime=Scouter.new()
	add_child(runtime)
	var result := runtime.attach(host,camera)
	assert(result.accepted,result.message)
	var hud := CanvasLayer.new()
	add_child(hud)
	helper=Label.new()
	helper.text="SYNTHETIC HOST %s | TAB APPS | %s LOCK | S SCAN | T VIEW | N NATIVE LOCK | H HOST | P PORTRAIT | C CLEAN PNG\nARROWS LOOK | ESC CLOSE | DEMO ONLY — NO SERVICES" % ["FIELD" if variant == 0 else "LAB","L" if variant == 0 else "F"]
	helper.position=Vector2(12,8)
	helper.add_theme_font_size_override("font_size",14)
	hud.add_child(helper)
	# Original equipment wrapper is host owned; never loaded by addon.
	var scene: PackedScene = load("res://demo/equipment/%s.tscn" % ("scouter" if variant == 0 else "visor"))
	hardware=scene.instantiate()
	add_child(hardware)
	hardware.position=Vector3(0,0,-2)
	hardware.visible=false

func _add_mesh(mesh: Mesh, at: Vector3, color: Color) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	instance.mesh=mesh
	instance.position=at
	var material := StandardMaterial3D.new()
	material.albedo_color=color
	instance.material_override=material
	add_child(instance)
	return instance

func _unhandled_input(event: InputEvent) -> void:
	if not event is InputEventKey or not event.pressed or event.echo: return
	match event.physical_keycode:
		KEY_T:
			third_person=not third_person
			runtime.set_presentation(not third_person)
			hardware.visible=third_person
		KEY_N:
			native_lock=not native_lock
			helper.text=helper.text.split("\nNATIVE LOCK:")[0]+"\nNATIVE LOCK: "+("ON" if native_lock else "OFF")
		KEY_P:
			var window := get_window()
			window.size=Vector2i(540,960) if window.size.x > window.size.y else Vector2i(1152,720)
		KEY_H:
			# Real replacement: fresh addon instance, same host logic/interface.
			runtime.detach()
			runtime.queue_free()
			host.variant=1-host.variant
			runtime=Scouter.new()
			add_child(runtime)
			runtime.attach(host,camera)
			runtime.set_presentation(not third_person)
		KEY_C: capture_clean()
		KEY_LEFT: camera.rotate_y(.08)
		KEY_RIGHT: camera.rotate_y(-.08)
		KEY_UP: camera.rotate_x(.06)
		KEY_DOWN: camera.rotate_x(-.06)

func capture_clean() -> void:
	if capture_pending: return
	capture_pending=true
	runtime.begin_clean_capture()
	helper.hide()
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	if image != null: image.save_png("user://synthetic-clean.png")
	runtime.end_clean_capture()
	helper.show()
	capture_pending=false
