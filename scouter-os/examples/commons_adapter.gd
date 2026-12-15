extends "res://addons/scouter_os/host.gd"
## Design-only opt-in example, outside addon. Do not instantiate in production.
## The caller injects approved, already authorized interfaces; no Commons path/service import.
var config_provider: Callable
var authorized_targets: Callable
var authorized_records: Callable
var validated_requests: Callable
var authorized_waypoint: Callable

func configuration() -> API.Config:
	return config_provider.call() if config_provider.is_valid() else API.Config.new()
func targets() -> Array[API.Target]:
	var result: Array[API.Target] = []
	if authorized_targets.is_valid(): result.assign(authorized_targets.call())
	return result
func records(app: StringName) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	if authorized_records.is_valid(): result.assign(authorized_records.call(app))
	return result
func waypoint() -> Dictionary:
	return authorized_waypoint.call() if authorized_waypoint.is_valid() else {}
func request(intent: API.Request) -> API.Result:
	return validated_requests.call(intent) if validated_requests.is_valid() else API.Result.new()
