extends RefCounted

var attempts := 0
var remaining := -1.0

func disconnected(code: int, authenticated: bool) -> bool:
	if not authenticated or code in [1000, 1008, 4001, 4002, 4003] or attempts >= 5:
		remaining = -1.0
		return false
	remaining = minf(16.0, pow(2.0, attempts)) + randf_range(0.0, 0.25)
	attempts += 1
	return true

func step(delta: float) -> bool:
	if remaining < 0.0: return false
	remaining -= delta
	if remaining <= 0.0:
		remaining = -1.0
		return true
	return false

func reset() -> void:
	attempts = 0
	remaining = -1.0
