extends SceneTree

const HALF_WIDTH := 1.25
const OUTER_LIMIT := 35.0

func _initialize() -> void:
	call_deferred("_verify")

func _verify() -> void:
	var args := OS.get_cmdline_user_args()
	assert(args.size() == 1)
	var desktop := (load("res://garden-desktop.tscn") as PackedScene).instantiate()
	root.add_child(desktop)
	assert(desktop.garden != null)
	var layout: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://garden/assets/henge-layout.json"))
	assert(layout.gates.size() == 3)
	var recorded := Node3D.new()
	recorded.set_script(load(args[0]))
	root.add_child(recorded)
	recorded.plant()
	var results: Array = []
	var intersections := 0
	for bearing: float in layout.gates:
		var avenue := Vector2(sin(bearing), cos(bearing))
		var across := avenue.orthogonal()
		var nearest := INF
		var rocks := 0
		var sedges := 0
		for batch: Dictionary in recorded.recorded:
			var box: AABB = batch.bounds
			for placement: Transform3D in batch.placements:
				var min_along := INF
				var max_along := -INF
				var min_side := INF
				var max_side := -INF
				for i in 8:
					var corner := placement * box.get_endpoint(i)
					var ground := Vector2(corner.x, corner.z)
					min_along = minf(min_along, ground.dot(avenue))
					max_along = maxf(max_along, ground.dot(avenue))
					min_side = minf(min_side, ground.dot(across))
					max_side = maxf(max_side, ground.dot(across))
				if max_along < layout.ringRadius or min_along > OUTER_LIMIT:
					continue
				var side_gap := maxf(0.0, maxf(min_side, -max_side))
				nearest = minf(nearest, side_gap)
				if side_gap < HALF_WIDTH:
					if batch.solid:
						rocks += 1
					else:
						sedges += 1
		intersections += rocks + sedges
		results.append({
			"bearing_deg": snappedf(rad_to_deg(bearing), 0.01),
			"nearest_bound_to_centerline_m": snappedf(nearest, 0.001),
			"rocks_intersecting": rocks,
			"sedges_intersecting": sedges,
		})
	print(JSON.stringify({"corridor_width_m": 2.0 * HALF_WIDTH, "from_center_m": layout.ringRadius,
		"to_center_m": OUTER_LIMIT, "gates": results}))
	quit(0 if intersections == 0 else 1)
