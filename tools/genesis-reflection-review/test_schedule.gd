extends SceneTree
const P = preload("res://presentation.gd")
class ProbeGarden extends Node3D:
	var camera: Camera3D
	var calls := 0
	func _refresh_reflection() -> void:
		calls += 1
var checks := 0
var failures: Array[String] = []
func check(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		failures.append(label)
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	var g := ProbeGarden.new()
	var g2 := ProbeGarden.new()
	var vp := SubViewport.new()
	vp.size = Vector2i(640,360)
	var c := Camera3D.new()
	var c2 := Camera3D.new()
	root.add_child(g)
	root.add_child(g2)
	root.add_child(vp)
	vp.add_child(c)
	vp.add_child(c2)
	P.attach(g,c)
	P._reflect_at(g,c,false,1000)
	check(g.calls == 1, "initial desktop")
	P._reflect_at(g,c,false,1099)
	check(g.calls == 1, "desktop limit")
	P._reflect_at(g,c,false,1100)
	check(g.calls == 2, "desktop catchup")
	P._reflect_at(g,c2,false,1101)
	check(g.calls == 3 and g.camera == c2, "camera change")
	P._reflect_at(g,c2,true,1102)
	check(g.calls == 4, "mobile profile change")
	P._reflect_at(g,c2,true,1351)
	check(g.calls == 4, "mobile 250 ms limit")
	P._reflect_at(g,c2,true,1352)
	check(g.calls == 5, "mobile catchup")
	P._reflect_at(g2,c2,true,1353)
	check(g2.calls == 1, "garden change")
	vp.size = Vector2i(800,450)
	P._reflect_at(g2,c2,true,1354)
	check(g2.calls == 2, "viewport resize")
	P._reflect_at(g2,null,false,1355)
	check(g2.calls == 2, "missing camera safe")
	P.attach(g2,c)
	P._reflect_at(g2,c,false,1356)
	check(g2.calls == 3, "attach resets deadline")
	P._reflect_at(g2,c,false,1455)
	check(g2.calls == 3, "new desktop deadline")
	P._reflect_at(g2,c,false,1456)
	check(g2.calls == 4, "new desktop catchup")
	print(JSON.stringify({"checks":checks,"failures":failures,"scope":"deterministic scheduling fixture, not rendered candidate integration"}))
	quit(0 if failures.is_empty() else 1)
