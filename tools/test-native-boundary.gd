extends SceneTree

func _initialize() -> void:
	var auth = load("res://native/auth.gd").new()
	assert(auth._challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk") == "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM")
	assert(auth._random().length() == 43)
	auth.state = "fixture-state"
	auth.redirect_uri = "http://127.0.0.1:54321/callback"
	var request := "GET /callback?state=fixture-state&code=fixture-code HTTP/1.1\r\nHost: 127.0.0.1:54321\r\n\r\n"
	assert(auth.parse_callback(request).code == "fixture-code")
	for bad in [request.replace("fixture-state", "wrong-state"), request.replace("54321", "54322"), request.replace("/callback?", "/other?"), request.replace("code=fixture-code", "code=a&code=b"), request.replace("code=fixture-code", "error=access_denied")]:
		assert(auth.parse_callback(bad).is_empty())
	auth.session = "fixture"
	auth.expires_at = int(Time.get_unix_time_from_system() * 1000.0) + 10000
	assert(auth.valid())
	auth.expires_at = 0
	assert(not auth.valid())
	auth.free()
	var recovery = load("res://native/recovery.gd").new()
	for index in 5:
		assert(recovery.disconnected(1006, true))
		assert(recovery.remaining >= pow(2.0, index))
		assert(recovery.remaining <= pow(2.0, index) + 0.25)
		assert(not recovery.step(0.01))
		assert(recovery.step(30.0))
	assert(not recovery.disconnected(1006, true))
	for code in [1000, 1008, 4001, 4002, 4003]:
		recovery.reset()
		assert(not recovery.disconnected(code, true))
	assert(not recovery.disconnected(1006, false))
	print("Native boundary: RFC 7636 S256 vector, entropy shape, ephemeral expiry, bounded backoff and terminal codes passed.")
	quit()
