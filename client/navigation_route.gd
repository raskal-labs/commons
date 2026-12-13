extends RefCounted
const NAV = preload("res://genesis-release/navigation.gd")

# Cardinal route through the actual pinned walkable cells, with the same segment validation.
static func route(from: Vector2, to: Vector2) -> PackedVector3Array:
	var data: Dictionary = NAV.DATA.data
	var width := int(data.width)
	var depth := int(data.depth)
	var cell := func(point: Vector2) -> int:
		return floori((point.y - float(data.minZ)) / float(data.step)) * width + floori((point.x - float(data.minX)) / float(data.step))
	var center := func(index: int) -> Vector2:
		return Vector2(float(data.minX) + (index % width + .5) * float(data.step), float(data.minZ) + (floori(float(index) / width) + .5) * float(data.step))
	var start: int = cell.call(from)
	var end: int = cell.call(to)
	var result := PackedVector3Array()
	if not NAV.covered(from.x, from.y) or not NAV.covered(to.x, to.y): return result
	var parent := PackedInt32Array()
	parent.resize(width * depth)
	parent.fill(-1)
	var queue: Array[int] = [start]
	parent[start] = start
	var head := 0
	while head < queue.size() and parent[end] == -1:
		var index: int = queue[head]
		head += 1
		for direction in [Vector2i.RIGHT, Vector2i.LEFT, Vector2i.UP, Vector2i.DOWN]:
			var x: int = index % width + direction.x
			var z: int = floori(float(index) / width) + direction.y
			var next := z * width + x
			if x < 0 or z < 0 or x >= width or z >= depth or parent[next] != -1: continue
			if NAV.segment(center.call(index), center.call(next)):
				parent[next] = index
				queue.append(next)
	if parent[end] == -1: return result
	var index := end
	while true:
		var point: Vector2 = center.call(index)
		var ground: Variant = NAV.ground(point)
		if ground == null: return PackedVector3Array()
		result.append(Vector3(point.x, float(ground), point.y))
		if index == start: break
		index = parent[index]
	result.reverse()
	# Never guide an invalid first/last shortcut around a cell corner.
	if not NAV.segment(from, center.call(start)) or not NAV.segment(center.call(end), to): return PackedVector3Array()
	result.append(Vector3(to.x, float(NAV.ground(to)), to.y))
	return result

static func bearing(view: Camera3D, point: Vector3) -> Dictionary:
	var local := view.global_transform.affine_inverse() * point
	var direction := Vector2(local.x, -local.y)
	if local.z > 0: direction.x = (1.0 if local.x >= -.05 else -1.0) * maxf(.2, absf(local.x))
	if direction.length_squared() < .00001: direction = Vector2.UP
	return {"direction":direction.normalized(), "dim":false}
