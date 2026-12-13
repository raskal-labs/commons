extends SceneTree
var world
var ui
var checks := 0
var failures := 0
func check(value: bool, text: String) -> void:
	checks += 1
	if not value:
		failures += 1
		push_error(text)
func settle() -> void:
	for frame in range(3): await process_frame
func _initialize() -> void:
	run.call_deferred()
func tick() -> void:
	world._step_targets(.1)
func run() -> void:
	root.size = Vector2i(393, 852)
	root.content_scale_size = root.size
	world = load("res://hall.tscn").instantiate()
	root.add_child(world)
	world.set_process(false)
	await settle()
	ui = world.ui
	world.visitor_id = "synthetic-targeting"
	ui.lobby.hide()
	ui.compact_mobile = true
	world.room = {"stone": {}, "visit": {}, "exit": {"title": "Fixture"}}
	world.passage = world.PASSAGE.new()
	world.add_child(world.passage)
	world.passage.mount({"x": 4, "z": 4, "color": "#47dbaf"}, 0)
	world.item = {"itemId": "synthetic-optical", "name": "Scouter", "revision": 1}
	world._set_lens(true)
	var point: Vector3 = world.chair.global_position + Vector3.UP * .6
	world.camera.position = point + Vector3(0, 1, 4)
	world.camera.look_at(point)
	tick()
	var screen: Vector2 = world.camera.unproject_position(point)
	check(world._pick_target(screen) == "seat:Chair", "Distant eligible chair uses inherited room-scoped ID")
	world._select_target("seat:Chair")
	check(world.targeting.selected == "seat:Chair" and world.targeting.lock_source.is_empty(), "Distant deliberate select is independent of lock")
	world._select_target("seat:Chair")
	check(world.targeting.lock_source.is_empty() and world._target_action("seat:Chair").is_empty(), "Second distant activation cannot lock or claim reach")
	var copies: Array = world.target_projection.copies["seat:Chair"]
	check(copies.size() > 0 and copies[0].mesh == world.target_candidates["seat:Chair"].parts[0].mesh, "Outline reuses actual eligible surface mesh")
	check(copies[0].layers == world.target_projection.LAYER and copies[0].material_override.shader == world.target_projection.OUTLINE, "Outline has its own capture-excluded depth-tested layer")
	world.camera.position = point + Vector3(0, .9, 1.3)
	world.camera.look_at(point)
	tick()
	check(world._target_action("seat:Chair") == "Sit", "Reach exposes valid contextual action")
	world._select_target("seat:Chair")
	check(world.targeting.lock_source == "optical", "Second near activation deliberately locks with optical provenance")
	world._select_target("seat:Chair")
	check(world.targeting.selected == "seat:Chair" and world.targeting.lock_source.is_empty(), "Deliberate locked target tap releases, preserving selection")
	world._review_action("innateLock")
	check(world.targeting.lock_source == "innate", "Explicit physical lock has independent innate provenance")
	world._set_lens(false)
	check(world.targeting.lock_source == "innate", "Raising preserves valid independently acquired physical lock")
	world._back()
	check(world.targeting.selected == "seat:Chair" and world.targeting.lock_source.is_empty(), "Back releases lock before clearing selection")
	world._back()
	check(world.targeting.selected.is_empty(), "Second Back clears selection")
	world._set_lens(true)
	tick()
	world._select_target("seat:Chair")
	world._set_lens(false)
	check(world.targeting.selected.is_empty(), "Raising clears optical selection")
	world._set_lens(true)
	tick()
	world._select_target("seat:Chair")
	world.camera.rotation.y += PI
	tick()
	var indicator: Dictionary = world.targeting.indicator(world.camera)
	check(not indicator.is_empty() and indicator.direction.is_finite() and not indicator.dim, "Directly behind target has stable central bearing, no false occlusion")
	world.camera.look_at(point)
	tick()
	check(world.targeting.indicator(world.camera).is_empty(), "Visible selected target removes central arrow")
	# Partial overlap and actual wall geometry suppress picks, outline, action, and live updates.
	var blocker := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(1.5, 2.5, .15)
	blocker.mesh = box
	world.hall.add_child(blocker)
	blocker.global_position = world.camera.global_position.lerp(point, .5)
	var known: Vector3 = world.targeting.last_known
	for frame in range(3): tick()
	check(world._pick_target(screen).is_empty() and not world.targeting.visible.get("seat:Chair", false), "Occluding real geometry blocks selection and discovery")
	check(not copies[0].visible and world._target_action("seat:Chair").is_empty(), "No through-wall silhouette or contextual action")
	world.chair.position.x += .2
	tick()
	check(world.targeting.last_known == known and world.targeting.indicator(world.camera).dim, "Hidden moving target retains dim last observed position")
	world.hall.remove_child(blocker)
	blocker.free()
	world.chair.position.x -= .2
	world.camera.look_at(point)
	tick()
	world.targeting.acquire_innate("seat:Chair", world.target_candidates, world.camera.position)
	blocker = MeshInstance3D.new()
	world.hall.add_child(blocker)
	blocker.mesh = box
	blocker.global_position = world.camera.global_position.lerp(point, .5)
	tick()
	check(world.targeting.lock_source == "innate", "Short LOS interruption has bounded tolerance")
	for frame in range(3): tick()
	check(world.targeting.lock_source.is_empty() and world.targeting.selected == "seat:Chair", "Sustained LOS loss releases physical lock to selection")
	world.hall.remove_child(blocker)
	blocker.free()
	tick()
	check(world.targeting.lock_source.is_empty(), "Visibility restoration never automatically reacquires lock")
	world.targeting.acquire_innate("seat:Chair", world.target_candidates, world.camera.position)
	world.camera.position.z += 5
	for frame in range(4): tick()
	check(world.targeting.lock_source.is_empty(), "Range hysteresis releases independently of optical state")
	# Innate focus works with no optical item; local attention grants no equipment.
	world.camera.position = point + Vector3(0, .9, 1.3)
	world.camera.look_at(point)
	world.item = {}
	world.lowered = false
	tick()
	world.targeting.acquire_innate("seat:Chair", world.target_candidates, world.camera.position)
	check(world.targeting.lock_source == "innate" and world.item.is_empty(), "Physical focus is independent of optical ownership")
	world._select_target("")
	check(world.targeting.selected == "seat:Chair", "Empty tap cannot silently release physical lock")
	world._back()
	world._select_target("")
	check(world.targeting.selected.is_empty(), "Empty tap clears unlocked selection only")
	# Current source navigation is the sole Garden movement boundary; Hall strafe sweeps geometry.
	blocker = MeshInstance3D.new()
	blocker.mesh = box
	world.hall.add_child(blocker)
	blocker.position = Vector3(4, .5, 5)
	check(not world._strafe_clear(Vector3(4, 1.62, 5.3), Vector3(4, 1.62, 5.13)), "Lock strafe body sweep stops at actual geometry")
	check(world._strafe_clear(Vector3(5, 1.62, 5.3), Vector3(5.1, 1.62, 5.3)), "Unobstructed tangential movement remains possible")
	world.hall.remove_child(blocker)
	blocker.free()
	# Real overlapping chairs never promote the obscured one or claim an occupied seat's action.
	world.room.tableSeats = []
	var other: Node3D = world.hall.get_node("NorthChair")
	var other_position := other.position
	other.position = world.chair.position + Vector3(0,0,-.35)
	world.camera.position = point + Vector3(0,.9,1.3)
	world.camera.look_at(point)
	tick()
	check(world._pick_target(world.camera.unproject_position(point)) == "seat:Chair" and not world.targeting.visible.get("seat:NorthChair", false), "Overlapping eligible geometry selects front surface and hides obscured identity")
	world.visitors["synthetic-occupant"] = {"seated":true,"seat_id":"hall/south"}
	check(world._target_action("seat:Chair").is_empty(), "Occupied table seat never advertises Sit")
	world.visitors.erase("synthetic-occupant")
	other.position = other_position
	world.room.erase("tableSeats")
	tick()
	world.targeting.acquire_innate("seat:Chair", world.target_candidates, world.camera.position)
	var start: Vector3 = world.camera.position
	world.wait_for_keys_up = false
	world.stick_rearm = false
	world.touch_walk = Vector2.RIGHT
	world._move(.05)
	check(world.camera.position.x > start.x and absf(world.camera.position.distance_to(point) - start.distance_to(point)) < .05, "Locked real movement strafes tangentially through existing collision path")
	world.touch_walk = Vector2.ZERO
	# Orbit-camera sight alone must not maintain a physical lock through an eye-level occluder.
	blocker = MeshInstance3D.new()
	var small := BoxMesh.new()
	small.size = Vector3(.3,.6,.15)
	blocker.mesh = small
	world.hall.add_child(blocker)
	blocker.global_position = world.camera.position.lerp(point,.5)
	world.third_camera.position = point + Vector3(1.3,2,3)
	world.third_camera.look_at(point)
	world.third_camera.make_current()
	for frame in range(4): tick()
	check(world.targeting.visible.get("seat:Chair",false) and world.targeting.lock_source.is_empty(), "Visible third-person target still releases when physical eye LOS is blocked")
	world.hall.remove_child(blocker)
	blocker.free()
	world.camera.make_current()
	world.targeting.last_known = world.camera.global_transform * Vector3(.001,0,2)
	world.targeting.known = true
	world.targeting.visible["seat:Chair"] = false
	var right: Dictionary = world.targeting.indicator(world.camera)
	world.targeting.last_known = world.camera.global_transform * Vector3(-.001,0,2)
	var left: Dictionary = world.targeting.indicator(world.camera)
	check(right.direction.dot(left.direction) > .99, "Directly-behind subpixel bearing noise cannot flip the arrow")
	world.targeting.last_known = world.camera.global_transform * Vector3(0,5,0)
	check(world.targeting.indicator(world.camera).direction.y < -.99, "Vertical target bearing stays finite and points up")
	world._clear_targets()
	check(world.targeting.selected.is_empty() and world.target_projection.copies.is_empty(), "Room/disconnect cleanup removes all target references and outlines")
	await settle()
	print("Targeting checks: %d, failures: %d" % [checks, failures])
	world.queue_free()
	await process_frame
	quit(1 if failures else 0)
