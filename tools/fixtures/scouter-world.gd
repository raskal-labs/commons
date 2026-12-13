extends "res://world.gd"

# Development-only observer. Intents never reach a socket or database.
var sent: Array[Dictionary] = []
func _send(data: Dictionary) -> void:
	sent.append(data.duplicate(true))
