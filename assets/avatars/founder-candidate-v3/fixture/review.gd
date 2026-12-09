extends Node3D
## Independent visual fixture. No world, identity, network or player scripts.
## Keys: 1 idle, 2 walk, 3 sit, 4 interact; O off, U up, D down; G generic.
var players: Array[AnimationPlayer] = []
var wearables: Array[Node3D] = []
var optical_players: Array[AnimationPlayer] = []
var generic := false

func _ready() -> void:
	var environment := WorldEnvironment.new()
	environment.environment = Environment.new()
	environment.environment.background_mode = Environment.BG_COLOR
	environment.environment.background_color = Color("#263438")
	environment.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.environment.ambient_light_color = Color(.66, .78, .73)
	environment.environment.ambient_light_energy = .93
	add_child(environment)
	var key := DirectionalLight3D.new()
	key.rotation_degrees = Vector3(-35, -25, 0)
	key.light_color = Color(1, .84, .62)
	key.light_energy = 1.7
	add_child(key)
	var fill := DirectionalLight3D.new()
	fill.rotation_degrees = Vector3(-20, 130, 0)
	fill.light_color = Color(.66, .83, .89)
	fill.light_energy = .56
	add_child(fill)
	var camera := Camera3D.new()
	camera.position = Vector3(2.5, 1.6, -4.3)
	add_child(camera)
	camera.look_at(Vector3(0, 1, 0))
	camera.current = true
	var floor_mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(4, .02, 3)
	floor_mesh.mesh = box
	floor_mesh.position.y = -.03
	add_child(floor_mesh)
	for index in range(2):
		var id := "flight-pilot" if index == 0 else "bridge-officer"
		var body: Node3D = load("res://export/%s.glb" % id).instantiate()
		body.position.x = -.46 if index == 0 else .46
		add_child(body)
		var player := body.find_child("AnimationPlayer", true, false) as AnimationPlayer
		players.append(player)
		player.play("idle")
		var skeleton := body.find_child("Skeleton3D", true, false) as Skeleton3D
		var socket := BoneAttachment3D.new()
		socket.bone_name = "head"
		skeleton.add_child(socket)
		# Exported head rest origin is eyeHeight - .12, bone-local Y points up.
		var mounting := Node3D.new()
		mounting.position.y = .12
		socket.add_child(mounting)
		var wearable: Node3D = load("res://export/%s.glb" % ("scouter" if index == 0 else "visor")).instantiate()
		mounting.add_child(wearable)
		wearables.append(wearable)
		optical_players.append(wearable.find_child("AnimationPlayer", true, false) as AnimationPlayer)
		optical_players[-1].play("lowered")
	var caption := Label.new()
	caption.text = "CANDIDATE · resident approval pending\n1 Idle   2 Walk   3 Sit   4 Interact\nO Off   U Raised   D Lowered   G Neutral material"
	caption.position = Vector2(14, 14)
	add_child(caption)

func _unhandled_key_input(event: InputEvent) -> void:
	if not event is InputEventKey or not event.pressed or event.echo:
		return
	var clips := {KEY_1: "idle", KEY_2: "walk", KEY_3: "sit", KEY_4: "interact"}
	if clips.has(event.keycode):
		for player in players:
			player.play(clips[event.keycode], .2)
	if event.keycode == KEY_O:
		for wearable in wearables:
			wearable.visible = false
	if event.keycode in [KEY_U, KEY_D]:
		for index in range(wearables.size()):
			wearables[index].visible = true
			optical_players[index].play("raised" if event.keycode == KEY_U else "lowered", .2)
	if event.keycode == KEY_G:
		generic = not generic
		# Geometry stays shared; actual generic model has its own independent import tests.
		for wearable in wearables:
			for part in wearable.find_children("*", "MeshInstance3D", true, false):
				if "Lens" in part.name:
					var m := part.mesh.surface_get_material(0).duplicate() as StandardMaterial3D
					m.albedo_color = Color(.776, .757, .682, .29) if generic else Color(1, .47, .737, .33) if wearable == wearables[0] else Color(.36, .898, .867, .30)
					part.material_override = m
