extends RefCounted
# Same immutable cells, triangulation and exact segment crossings as server/genesis-navigation.js.
const DATA := preload("res://genesis-release/navigation-v1.json")
const REVISION := "genesis-walkable-1"
static func digest() -> String:
	return FileAccess.get_sha256("res://genesis-release/navigation-v1.json")
static func _open(col: int, row: int) -> bool:
	var d: Dictionary = DATA.data
	return col >= 0 and row >= 0 and col < int(d.width) and row < int(d.depth) and d.mask[row][col] == "1"
static func covered(x: float, z: float) -> bool:
	if not is_finite(x) or not is_finite(z):
		return false
	var d: Dictionary = DATA.data
	var u: float = (x - float(d.minX)) / float(d.step)
	var v: float = (z - float(d.minZ)) / float(d.step)
	var cols: Array[int] = [floori(u)]
	var rows: Array[int] = [floori(v)]
	if absf(u - roundf(u)) < 1e-4:
		cols = [roundi(u) - 1, roundi(u)]
	if absf(v - roundf(v)) < 1e-4:
		rows = [roundi(v) - 1, roundi(v)]
	for col in cols:
		for row in rows:
			if not _open(col, row):
				return false
	return true

static func ground(point: Vector2) -> Variant:
	if not covered(point.x, point.y):
		return null
	var d: Dictionary = DATA.data
	var u: float = (point.x - float(d.minX)) / float(d.step)
	var v: float = (point.y - float(d.minZ)) / float(d.step)
	var col := floori(u)
	var row := floori(v)
	var dx := u - col
	var dz := v - row
	var stride := int(d.width) + 1
	var i := row * stride + col
	var a: Variant = d.heights[i]
	var b: Variant = d.heights[i + 1]
	var c: Variant = d.heights[i + stride]
	var e: Variant = d.heights[i + stride + 1]
	for value: Variant in [a,b,c,e]:
		if value == null or not is_finite(float(value)):
			return null
	return (1.0 - dx - dz) * a + dx * b + dz * c if dx + dz <= 1.0 else (dx + dz - 1.0) * e + (1.0 - dz) * b + (1.0 - dx) * c
static func segment(from: Vector2, to: Vector2, limit := .8) -> bool:
	if not covered(from.x, from.y) or not covered(to.x, to.y) or from.distance_to(to) > limit:
		return false
	var d: Dictionary = DATA.data
	var times: Array[float] = [0.0, 1.0]
	for axis in 2:
		var delta := to[axis] - from[axis]
		if delta == 0.0:
			continue
		var origin := float(d.minX) if axis == 0 else float(d.minZ)
		var spacing := float(d.step)
		var a := (from[axis] - origin) / spacing
		var b := (to[axis] - origin) / spacing
		for edge in range(floori(minf(a,b)) + 1, ceili(maxf(a,b))):
			var t := (origin + edge * spacing - from[axis]) / delta
			if t > 0.0 and t < 1.0:
				times.append(t)
	times.sort()
	for i in times.size():
		var at := from.lerp(to, times[i])
		if not covered(at.x, at.y):
			return false
		if i > 0:
			at = from.lerp(to, (times[i] + times[i - 1]) * .5)
			if not covered(at.x, at.y):
				return false
	return true
