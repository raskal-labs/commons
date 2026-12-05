extends SceneTree

const MODELS := ["flight-pilot", "bridge-officer"]
const CANDIDATES := ["james", "stephen"]
const HandRig = preload("res://first_person_hands.gd")
var hall: Node3D
var camera := Camera3D.new()
var hands := HandRig.new()
var bodies: Array[Node3D] = []
var chairs: Array[Node3D] = []
var anchor: Vector3
var seated := false
var first_person := -1

func _initialize() -> void:
	call_deferred("_setup")

func _setup() -> void:
	hall = preload("res://hall-room.tscn").instantiate()
	root.add_child(hall)
	anchor = hall.get_node("Chair").position
	root.add_child(camera)
	camera.add_child(hands)
	for index in range(4):
		var resident := index % 2
		var scene := ("res://assets/avatars/%s.tscn" % MODELS[resident]) if index < 2 else (
			"res://lane-b/avatars/%s.tscn" % CANDIDATES[resident])
		var body: Node3D = load(scene).instantiate()
		if index < 2:
			body.scale = Vector3.ONE * [1.03, 1.17][resident]
		root.add_child(body)
		bodies.append(body)
		var chair: Node3D = preload("res://chair.tscn").instantiate()
		root.add_child(chair)
		chairs.append(chair)
	var hint := Label.new()
	hint.text = "Originals left · Candidates right    S Seat    1 James    2 Stephen    0 Compare"
	camera.add_child(hint)
	hint.position = Vector2(16, 16)
	_pose()
	if "--headless" in OS.get_cmdline_user_args():
		_check()

func _pose() -> void:
	for index in range(bodies.size()):
		var body := bodies[index]
		var candidate := index >= 2
		body.position = anchor + Vector3((index - 1.5) * 0.95, 0, -1.25)
		chairs[index].position = body.position
		chairs[index].visible = seated
		var hip := 0.69
		if seated:
			hip = 0.635 / body.scale.y
		var upper: Node3D = body.get_node("Upper")
		upper.position.y = hip
		upper.rotation.x = -0.04 if candidate and not seated else 0.0
		for side in ["Left", "Right"]:
			var leg: Node3D = body.get_node(side + "Leg")
			var arm: Node3D = upper.get_node(side + "Arm")
			leg.position.y = hip
			leg.rotation.x = 1.30 if seated else 0.0
			arm.rotation.x = 0.20 if seated else -0.04
		body.visible = index != first_person
	hands.visible = first_person >= 0
	if first_person < 0:
		camera.position = anchor + Vector3(0, 1.45, -4.8)
		camera.look_at(anchor + Vector3(0, 1.0, -1.25))
	else:
		var body := bodies[first_person]
		var eye: Node3D = body.get_node("Upper/LeftEye")
		camera.position = Vector3(body.position.x, eye.global_position.y, eye.global_position.z - 0.03)
		camera.rotation = Vector3.ZERO
		hands.style(MODELS[first_person % 2], 0)
		hands.step(0.0, 0.0, seated, 16.0 / 9.0)

func _input(event: InputEvent) -> void:
	if not event is InputEventKey or not event.pressed or event.echo:
		return
	match event.keycode:
		KEY_S: seated = not seated
		KEY_0: first_person = -1
		KEY_1: first_person = 2
		KEY_2: first_person = 3
		_: return
	_pose()

func _check() -> void:
	var shorter := bodies[2].get_node("Upper/LeftEye") as Node3D
	var taller := bodies[3].get_node("Upper/LeftEye") as Node3D
	var beard := bodies[2].get_node("Upper/Beard") as Node3D
	var valid := taller.global_position.y - shorter.global_position.y > 0.20
	valid = valid and is_equal_approx(beard.scale.z, 0.53)
	seated = true
	for index in [2, 3]:
		first_person = index
		_pose()
		var body := bodies[index]
		var leg: Node3D = body.get_node("LeftLeg")
		var cushion: MeshInstance3D = chairs[index].get_node("SeatCushion")
		var seat_top := cushion.global_position.y + cushion.get_aabb().end.y
		valid = valid and is_equal_approx(leg.global_position.y, seat_top)
		valid = valid and camera.position.y > seat_top and not body.visible
		for side in ["LeftHand", "RightHand"]:
			var hand: Node3D = hands.hands.get_node(side)
			valid = valid and hand.position.z < -camera.near
			valid = valid and not camera.is_position_behind(hand.global_position)
	if not valid:
		push_error("Avatar fit checks failed")
		quit(1)
		return
	print("Avatar height, beard override, seat datum and first-person hand checks passed")
	quit()
