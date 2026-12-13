extends RefCounted

# Local attention only. Actions still use existing server validation; IDs are room scoped.
# Provisional metres/seconds, exposed here for review rather than device binding claims.
const DISCOVERY_RANGE := 12.0
const LOCK_RANGE := 3.0
const RELEASE_RANGE := 3.6
const LOS_GRACE := .25
var selected := ""
var lock_source := "" # innate or optical; ordinary selection is never a lock.
var last_known := Vector3.ZERO
var known := false
var occluded := false
var behind_side := 1.0
var lost_seconds := 0.0
var visible: Dictionary = {}

func clear() -> void:
	selected = ""
	lock_source = ""
	known = false
	occluded = false
	lost_seconds = 0.0
	visible.clear()

func raise_lens() -> void:
	if lock_source != "innate":
		clear()

func release() -> void:
	lock_source = ""
	lost_seconds = 0.0

func back() -> void:
	if not lock_source.is_empty():
		release()
	else:
		clear()

func select(id: String, candidates: Dictionary, eye: Vector3, source := "optical") -> void:
	if not candidates.has(id) or not visible.get(id, false):
		return
	if selected == id and not lock_source.is_empty():
		release()
	elif selected == id and eye.distance_to(candidates[id].point) <= LOCK_RANGE:
		lock_source = source
	else:
		selected = id
		lock_source = ""
	last_known = candidates[id].point
	known = true
	lost_seconds = 0

func acquire_innate(id: String, candidates: Dictionary, eye: Vector3) -> void:
	if not candidates.has(id) or not visible.get(id, false) or eye.distance_to(candidates[id].point) > LOCK_RANGE:
		return
	selected = id
	lock_source = "innate"
	last_known = candidates[id].point
	known = true
	lost_seconds = 0

func step(delta: float, candidates: Dictionary, eye: Vector3, view: Camera3D, clear_ray: Callable) -> void:
	visible.clear()
	for id in candidates:
		var entry: Dictionary = candidates[id]
		if eye.distance_to(entry.point) > DISCOVERY_RANGE:
			continue
		# Visibility and observed positions are established from the actual active camera.
		var in_view: bool = not view.is_position_behind(entry.point) and view.get_viewport().get_visible_rect().has_point(view.unproject_position(entry.point))
		visible[id] = in_view and clear_ray.call(id, view.global_position, entry.point)
	if selected.is_empty():
		return
	if not candidates.has(selected):
		clear()
		return
	var entry: Dictionary = candidates[selected]
	var observed: bool = visible.get(selected, false)
	occluded = not observed and known and not clear_ray.call(selected, view.global_position, last_known)
	if observed:
		last_known = entry.point
		known = true
	if not lock_source.is_empty():
		# Physical reach/LOS is independent of an orbit camera's unobstructed view.
		var reachable: bool = eye.distance_to(entry.point) <= RELEASE_RANGE and clear_ray.call(selected, eye, entry.point)
		lost_seconds = 0.0 if reachable else lost_seconds + maxf(delta, 0)
		if lost_seconds >= LOS_GRACE:
			release()

# Bearing uses the last observed position only. Stable deterministic right turn directly behind.
func indicator(view: Camera3D) -> Dictionary:
	if not known or selected.is_empty() or visible.get(selected, false):
		return {}
	var local := view.global_transform.affine_inverse() * last_known
	var direction := Vector2(local.x, -local.y)
	if local.z > 0:
		if absf(local.x) > .05: behind_side = signf(local.x)
		direction.x = behind_side * maxf(absf(direction.x), .2)
	if direction.length_squared() < .00001:
		direction = Vector2.RIGHT
	return {"direction": direction.normalized(), "dim": occluded}
