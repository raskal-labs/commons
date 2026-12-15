extends RefCounted
## Override this small interface. The host validates every request.
const API = preload("api.gd")
signal changed
func configuration() -> API.Config:
	return API.Config.new()
func targets() -> Array[API.Target]:
	return []
func records(_app: StringName) -> Array[Dictionary]:
	return []
func waypoint() -> Dictionary:
	return {} # Optional: {point: Vector3, label: String, visible: bool}.
func request(_intent: API.Request) -> API.Result:
	return API.Result.new()
