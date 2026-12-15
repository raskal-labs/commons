extends SceneTree
const API = preload("res://addons/scouter_os/api.gd")
const Scouter = preload("res://addons/scouter_os/scouter_os.gd")
const Host = preload("res://demo/synthetic_host.gd")
var checks := 0
var failures := 0
func check(value: bool, message: String) -> void:
	checks += 1
	if not value:
		failures += 1
		push_error(message)
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	var world := Node3D.new()
	root.add_child(world)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.position=Vector3(0,0,5)
	camera.current=true
	var original_mask := camera.cull_mask & ~(1 << 19)
	camera.cull_mask=original_mask
	var mesh := MeshInstance3D.new()
	mesh.mesh=SphereMesh.new()
	world.add_child(mesh)
	var original_mesh := mesh.mesh
	var original_material := mesh.material_override
	var adapter := Host.new()
	var target := API.Target.new()
	target.id=&"fixture.one"
	target.kind=&"shape"
	target.parts.append(mesh)
	adapter.objects.append(target)
	var os := Scouter.new()
	world.add_child(os)
	var lifecycle: Array[StringName] = []
	os.lifecycle.connect(func(state: StringName): lifecycle.append(state))
	# Both hosts are upgraded by destroying/recreating the runtime, preserving host state.
	for variant in range(2):
		adapter.variant=variant
		var before_discoveries := adapter.discovered.duplicate()
		check(os.attach(adapter,camera).accepted,"attach host %s" % variant)
		check(not os.attach(adapter,camera).accepted,"double attach rejected")
		await process_frame
		os._process(.01)
		check(os.view.config.profile == (&"pink" if variant == 0 else &"teal"),"profile injection")
		check(os.rail.get_child_count()==1,"collapsed rail")
		os.command(&"launcher")
		check(os.rail.get_child_count()==(7 if variant==0 else 4),"different optional app lists")
		check(os._targets.size()==1,"passive eligible target independent of lock")
		check(os.lock_id==&"","unlocked passive label")
		check(os.command(&"lock").accepted and os.lock_id==target.id,"augmented lock")
		check(mesh.mesh==original_mesh and mesh.material_override==original_material,"host mesh/material unchanged")
		check(os.geometry.batches.size()==1,"actual geometry projection")
		var copies: Node3D = os.geometry.batches[target.id].node
		check(copies.get_child(0).mesh==mesh.mesh,"borrow exact mesh")
		check(copies.get_child(0).global_transform==mesh.global_transform,"preserve source transform")
		check(not copies.get_child(1).visible,"surface sweep absent while idle")
		if variant==0:
			check(os.command(&"scan").accepted,"scan starts")
			os._process(.5)
			check(copies.get_child(1).visible and os.scanning,"independent scan surface")
			check(not adapter.discovered.has(target.id),"animation never grants early discovery")
			os._process(2)
			check(adapter.discovered.has(target.id),"host acknowledged discovery")
			check(adapter.requests.size()==1 and adapter.requests[0].action==&"scan","typed request")
			check(os.view.notification.begins_with("DISCOVERY RECORDED"),"nonblocking notification")
		else:
			var request_count := adapter.requests.size()
			check(not os.command(&"scan").accepted,"absent capability unavailable")
			check(adapter.requests.size()==request_count,"absent service sends nothing")
		# Visibility loss cancels scanning/lock and does not leak target label/geometry.
		target.visible=false
		os._process(.1)
		check(os.lock_id==&"" and not os.scanning and os._targets.is_empty(),"LOS loss release")
		check(os.geometry.batches.is_empty(),"unauthorized target geometry removed")
		target.visible=true
		os._process(.1)
		os.command(&"lock")
		os.begin_clean_capture()
		os.begin_clean_capture()
		check(not os.layer.visible and not os.geometry.visible,"nested clean capture hides all addon presentation")
		os.end_clean_capture()
		check(not os.layer.visible,"nested capture remains clean")
		os.end_clean_capture()
		check(os.layer.visible and os.geometry.visible,"capture restore")
		os.set_presentation(false)
		check(not os.layer.visible and not os.geometry.visible and os.lock_id==&"","no third person augmentation")
		check(not os.command(&"lock").accepted,"third person commands inactive")
		os.set_presentation(true,false)
		check(not os.layer.visible,"unequip clears presentation")
		os.set_presentation(true)
		var app := &"compendium" if variant==0 else &"archive"
		check(os.open_app(app).accepted and os.panel.visible,"host-specific app definition")
		await process_frame
		check(os.content.get_child_count()>=4,"compendium uses authorized host records")
		os.close_app()
		os.show_menu(adapter.configuration().menus)
		check(os.panel.visible and os.content.get_child_count()==3,"host menu root")
		os.content.get_child(0).pressed.emit()
		check(os.content.get_child_count()==3,"host nested menu")
		os.close_app()
		var settings_id := &"settings" if variant==0 else &"preferences"
		check(os.open_app(settings_id).accepted,"host settings surface")
		var setting: CheckButton=os.content.get_child(1)
		setting.button_pressed=true
		await process_frame
		check(adapter.reduced and os.config.reduced_motion,"settings owned by host / changed event")
		os.close_app()
		if variant==1:
			check(os.open_app(&"notes").accepted,"host app replacement")
			check(os.content.get_child(1).text.begins_with("SYNTHETIC LAB"),"factory-owned app content")
		os.detach()
		check(camera.cull_mask==original_mask,"camera mask restored")
		check(not adapter.changed.is_connected(os._host_changed),"host signal disconnected")
		check(os.get_child_count()==0,"addon presentation removed synchronously")
		check(os.host==null and os._targets.is_empty(),"detach clears borrowed references")
		os.detach()
		check(adapter.discovered==before_discoveries or variant==0,"addon removal preserves host records")
		# Replace entire addon instance without changing or recreating the host adapter.
		os.free()
		os=Scouter.new()
		world.add_child(os)
		check(os.attach(adapter,camera).accepted,"replacement attach existing host")
		check(adapter.discovered.has(target.id),"upgrade preserves host discovery")
		os.detach()
	# Borrowed part identity can change without changing the target ID/part count.
	check(os.attach(adapter,camera).accepted,"attach for replacement geometry")
	os._process(.01)
	mesh.mesh=BoxMesh.new()
	os._process(.01)
	check(os.geometry.batches[target.id].node.get_child(0).mesh==mesh.mesh,"same-count mesh replacement refreshed")
	mesh.mesh=original_mesh
	os.detach()
	# No mandatory host apps, settings, capabilities or content.
	var empty := preload("res://addons/scouter_os/host.gd").new()
	check(os.attach(empty,camera).accepted,"empty host attach")
	check(os.config.apps.is_empty() and os.config.settings.is_empty(),"host controls all content")
	check(not os.open_app(&"inventory").accepted,"no mandatory inventory")
	os.detach()
	# A detached observer must not dispatch a stale request to a host.
	check(os.attach(adapter,camera).accepted,"attach for event cancellation")
	var count := adapter.requests.size()
	os.intent_sent.connect(func(_intent: API.Request): os.detach(),CONNECT_ONE_SHOT)
	var cancelled := os._send(&"settings",&"effects",{"value":false})
	check(not cancelled.accepted and adapter.requests.size()==count,"detach before request prevents delivery")
	# Optical view layout adapts both host-independent aspect ratios.
	check(os.attach(adapter,camera).accepted,"layout attach")
	for viewport_size in [Vector2i(540,960),Vector2i(1152,720)]:
		root.size=viewport_size
		await process_frame
		await process_frame
		os._layout()
		var expected_lens := preload("res://addons/scouter_os/optical_profile.gd").uniform_rect(os.view.size)
		check(os._projection.get_shader_parameter("lens_rect")==expected_lens,"projected UI uses shared lens mask")
		os._process(.01)
		check(os.geometry.batches[target.id].contour.get_shader_parameter("lens_rect")==expected_lens,"geometry uses same optical plane")
		check(os.view.size==Vector2(root.get_visible_rect().size),"view follows actual viewport")
		check(os.panel.position.x>=0 and os.panel.position.x+os.panel.size.x<=os.view.size.x,"panel fits viewport width")
		check(os.controls.position.y+48<=os.view.size.y,"context controls fit viewport height")
	os.detach()
	# Rejection and camera layer preservation.
	var invalid := BadHost.new()
	check(not os.attach(invalid,camera).accepted and os.host==null,"major mismatch rejected atomically")
	invalid.minor=1
	invalid.major=1
	check(not os.attach(invalid,camera).accepted,"unsupported minimum minor rejected")
	invalid.minor=0
	invalid.bad_ids=true
	check(not os.attach(invalid,camera).accepted,"duplicate app ids rejected")
	invalid.bad_ids=false
	invalid.bad_layer=true
	check(not os.attach(invalid,camera).accepted,"invalid outline layer rejected")
	camera.cull_mask=original_mask | (1<<19)
	check(os.attach(adapter,camera).accepted,"already reserved camera layer")
	os.detach()
	check(camera.cull_mask==original_mask | (1<<19),"preexisting layer bit retained")
	check(lifecycle==[&"attached",&"detached"],"initial instance balanced lifecycle")
	os.free()
	world.free()
	await process_frame
	print("SCOUTER TESTS: %d checks, %d failures" % [checks,failures])
	quit(0 if failures==0 else 1)

class BadHost extends "res://addons/scouter_os/host.gd":
	var major := 2
	var minor := 0
	var bad_ids := false
	var bad_layer := false
	func configuration() -> API.Config:
		var c := API.Config.new()
		c.api_major=major
		c.minimum_minor=minor
		if bad_ids: c.apps.assign([{"id":"duplicate"},{"id":"duplicate"}])
		if bad_layer: c.outline_layer=3
		return c
