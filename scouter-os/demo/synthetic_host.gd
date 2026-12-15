extends "res://addons/scouter_os/host.gd"
## Disposable in-memory fixture. None of these records represent production items.
var variant := 0
var objects: Array[API.Target] = []
var discovered: Dictionary = {}
var reduced := false
var effects := true
var requests: Array[API.Request] = []
var destination_visible := true
var destination := Vector3(2,0,-2)

func configuration() -> API.Config:
	var config := API.Config.new()
	config.profile=&"pink" if variant == 0 else &"teal"
	config.reduced_motion=reduced
	config.effects=effects
	if variant == 0:
		config.capabilities.assign([&"targeting",&"scan",&"camera",&"inventory",&"compendium",&"navigation",&"communications",&"settings"])
		config.apps.assign([
			{"id":&"camera","title":"CAMERA / GALLERY","icon":0,"capability":&"camera"},
			{"id":&"inventory","title":"INVENTORY","icon":1,"capability":&"inventory"},
			{"id":&"compendium","title":"SCANNER / COMPENDIUM","icon":2,"capability":&"compendium"},
			{"id":&"navigation","title":"NAVIGATION","icon":3,"capability":&"navigation"},
			{"id":&"communications","title":"COMMUNICATIONS","icon":4,"capability":&"communications"},
			{"id":&"settings","title":"SETTINGS","icon":5,"capability":&"settings"}])
		config.menus.assign([{"id":"field","title":"FIELD TOOLS","children":[{"title":"OBSERVATIONS","app":&"compendium"},{"title":"PATH","app":&"navigation"}]},{"title":"PREFERENCES","app":&"settings"}])
	else:
		config.capabilities.assign([&"targeting",&"compendium",&"settings"])
		config.apps.assign([
			{"id":&"archive","title":"SHAPES ARCHIVE","icon":2,"capability":&"compendium","surface":&"compendium"},
			{"id":&"preferences","title":"DISPLAY OPTIONS","icon":5,"capability":&"settings","surface":&"settings"},
			{"id":&"notes","title":"LAB NOTES","icon":4,"factory":_notes}])
		config.menus.assign([{"title":"LAB","children":[{"title":"SHAPES","app":&"archive"},{"title":"NOTES","app":&"notes"}]},{"title":"DISPLAY","app":&"preferences"}])
		config.inputs={KEY_F:&"lock",KEY_TAB:&"launcher",KEY_ESCAPE:&"back"}
		config.glyphs[&"lock"]="F"
	config.settings.assign([{"id":&"reduced_motion","title":"REDUCED MOTION","value":reduced,"capability":&"settings"},{"id":&"effects","title":"PIXEL EFFECTS","value":effects,"capability":&"settings"}])
	return config

func _notes() -> Control:
	var label := Label.new()
	label.text="SYNTHETIC LAB\nHOST REPLACEMENT APP"
	return label

func targets() -> Array[API.Target]:
	for target in objects:
		target.label="SYNTHETIC " + str(target.kind).to_upper() if discovered.has(target.id) else "???"
	return objects

func records(app: StringName) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	match app:
		&"compendium", &"archive":
			for target in objects:
				if discovered.has(target.id): result.append({"id":target.id,"label":target.label,"mesh":target.parts[0].mesh})
		&"inventory": result.append({"id":"fixture.lens","label":"SYNTHETIC OPTICAL EQUIPMENT — HOST OWNED"})
		&"communications": result.append({"id":"fixture.message","label":"SYNTHETIC MESSAGE: OBSERVE THE COLOURED SHAPES"})
		&"camera": result.append({"label":"SYNTHETIC CAPTURE REQUESTS ONLY — NO SAVE SERVICE"})
		&"navigation": result.append({"label":"SYNTHETIC DESTINATION — COMPASS GUIDANCE"})
	return result

func waypoint() -> Dictionary:
	return {"point":destination,"label":"SYNTHETIC BEACON","visible":destination_visible}

func request(intent: API.Request) -> API.Result:
	requests.append(intent)
	if intent.protocol != API.PROTOCOL or intent.action not in configuration().capabilities: return API.Result.new(false,"UNAVAILABLE")
	if intent.action == &"scan":
		for target in objects:
			if target.id == intent.subject and target.eligible and target.visible:
				discovered[target.id]=true
				changed.emit()
				return API.Result.new(true,"DISCOVERY RECORDED — SYNTHETIC " + str(target.kind))
		return API.Result.new(false,"TARGET NO LONGER AUTHORIZED")
	if intent.action == &"settings":
		if intent.subject == &"reduced_motion": reduced=bool(intent.payload.get("value",false))
		elif intent.subject == &"effects": effects=bool(intent.payload.get("value",true))
		else: return API.Result.new(false,"UNKNOWN SETTING")
		changed.emit()
		return API.Result.new(true,"SETTING UPDATED")
	return API.Result.new(false,"NO SERVICE IN THIS FIXTURE")
