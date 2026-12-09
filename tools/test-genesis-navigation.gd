extends SceneTree
const NAV := preload("res://genesis-release/navigation.gd")
const HALL := preload("res://hall.tscn")
var failed := 0
var checks := 0
func check(value: bool, message: String) -> void:
	checks += 1
	if not value:
		failed += 1
		if failed < 20:
			push_error(message)
func _initialize() -> void:
	call_deferred("_run")
func _run() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 1:
		quit(2)
		return
	var cases: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
	check(cases.sha256 == NAV.digest(), "Navigation digest differs")
	for sample: Dictionary in cases.samples:
		var p := Vector2(float(sample.from.x),float(sample.from.z))
		var to := Vector2(float(sample.to.x),float(sample.to.z))
		check(NAV.covered(p.x,p.y) == bool(sample.accepts), "Coverage parity at " + str(p))
		var y: Variant = NAV.ground(p)
		check((y == null and sample.height == null) or (y != null and sample.height != null and absf(float(y)-float(sample.height)) < .00002), "Height parity at " + str(p))
		check(NAV.segment(p,to) == bool(sample.step), "Segment parity " + str(p) + " -> " + str(to))
	for route: Dictionary in cases.routes:
		var previous := Vector2(.93,5.42)
		for point: Dictionary in route.points:
			var next := Vector2(float(point.x),float(point.z))
			check(NAV.segment(previous,next), "Native route rejected " + str(route.name))
			check(NAV.ground(next) != null, "Missing route ground")
			previous = next
	for sector: Dictionary in cases.sectors:
		if sector.points.is_empty():
			continue
		var previous := Vector2(float(sector.points[0].x),float(sector.points[0].z))
		for point: Dictionary in sector.points:
			var next := Vector2(float(point.x),float(point.z))
			check(NAV.segment(previous,next), "Annular route rejected")
			check(NAV.ground(next) != null, "Missing annular route ground")
			previous = next
	# Two real client scenes consume synthetic authoritative messages, without network or credentials.
	var clients: Array[Node3D] = []
	for i in 2:
		var screen := SubViewport.new()
		screen.size = Vector2i(960,540)
		screen.own_world_3d = true
		root.add_child(screen)
		var world: Node3D = HALL.instantiate()
		screen.add_child(world)
		world.set_process(false)
		world.visitor_id = "synthetic-" + str(i)
		var state := {"room":{"roomId":"genesis-garden","roomRevision":"server-export-1-compatibility", "scene":"res://garden/summer_evening_review.tscn", "title":"Genesis Garden", "gardenFixture":true,
			"navigation":{"revision":NAV.REVISION,"sha256":NAV.digest()},"visit":"synthetic", "exit":{"roomId":"hall","roomRevision":"layout-1","title":"Hall"}},
			"self":{"id":world.visitor_id,"x":.93,"z":5.42,"yaw":0,"groundY":NAV.ground(Vector2(.93,5.42)),"seated":false}, "players":[],"chair":null,"chat":[]}
		check(world._apply_room(state), "Actual client could not mount pinned Garden")
		clients.append(world)
	var target := Vector2(20.875,.125)
	for world in clients:
		world._receive({"type":"poseCorrection","self":{"x":target.x,"z":target.y,"groundY":NAV.ground(target),"seated":false}})
		check(Vector2(world.camera.position.x,world.camera.position.z).distance_to(target)<.0001,"Correction clipped expanded coordinate")
		check(absf(world.camera.position.y-world.eye_height-float(NAV.ground(target)))<.00001,"Client elevation mismatch")
		world._notification(NOTIFICATION_APPLICATION_FOCUS_IN)
		world.touch_walk = Vector2.RIGHT
		world.yaw = 0.0
		var before: Vector3 = world.camera.position
		world._move(.05)
		check(world.camera.position.x > before.x + .17, "Prediction did not expand beyond court")
		var predicted: Variant = NAV.ground(Vector2(world.camera.position.x,world.camera.position.z))
		check(predicted != null and absf(world.camera.position.y-world.eye_height-float(predicted)) < .00001,"Prediction did not sample elevation")
		world.touch_walk = Vector2.ZERO
		world._receive({"type":"player","player":{"id":world.visitor_id,"x":.18,"z":3.48,"eyeY":1.03,"seated":true}})
		check(world.garden_seated,"Seat event not applied")
		before = world.camera.position
		world.touch_walk = Vector2.RIGHT
		world._move(.05)
		check(world.camera.position == before,"Prediction moved while seated")
		world.touch_walk = Vector2.ZERO
		world._receive({"type":"player","player":{"id":world.visitor_id,"x":target.x,"z":target.y,"groundY":NAV.ground(target),"seated":false}})
		check(not world.garden_seated,"Stand event not applied")
		world.third_person = true
		world._update_view(0)
		check(world.third_camera.position.x>7,"Third-person camera stuck in court")
		world._apply_room({"room":{"roomId":"hall","roomRevision":"layout-1","scene":"res://hall-room.tscn","title":"Hall","exit":{"title":"Garden"}},"self":{"id":world.visitor_id,"x":1.1,"z":5.7,"yaw":0,"seated":false},"players":[],"chair":null,"chat":[]})
		check(world.test_room==null and world.hall.get_parent()==world,"Hall return failed")
		world.get_parent().queue_free()
	check(NAV.ground(Vector2(INF,0)) == null, "Infinite ground not closed")
	check(NAV.ground(Vector2(89,0)) == null, "Backdrop opened")
	await process_frame
	await process_frame
	print("GENESIS_NAVIGATION_CHECKS ",checks," failures=",failed)
	quit(1 if failed else 0)
