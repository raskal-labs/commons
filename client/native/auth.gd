extends Node
## Portable boundary: platform redirect/browser/credential hooks are replaceable.
## Linux uses an external system browser and ephemeral memory-only credentials.
signal signed_in
signal failed(message: String)
signal authorization_requested(url: String)

var origin := "https://commons.raskal.io"
var session := ""
var expires_at := 0
var listener := TCPServer.new()
var callback_peer: StreamPeerTCP
var callback_bytes := PackedByteArray()
var deadline := 0
var verifier := ""
var state := ""
var nonce := ""
var redirect_uri := ""
var transaction := ""
var busy := false
var ca: X509Certificate

func _ready() -> void:
	var configured := OS.get_environment("COMMONS_NATIVE_ORIGIN").strip_edges()
	if not configured.is_empty(): origin = configured.trim_suffix("/")
	if not origin.begins_with("https://") or origin.contains("@") or origin.contains("?") or origin.contains("#") or origin.trim_prefix("https://").contains("/"):
		origin = ""
	var path := OS.get_environment("COMMONS_NATIVE_CA")
	if not path.is_empty():
		ca = X509Certificate.new()
		if ca.load(path) != OK: origin = ""

func tls_options() -> TLSOptions:
	return TLSOptions.client(ca)

func valid() -> bool:
	return not session.is_empty() and Time.get_unix_time_from_system() * 1000.0 < expires_at

func _random() -> String:
	return Marshalls.raw_to_base64(Crypto.new().generate_random_bytes(32)).replace("+", "-").replace("/", "_").trim_suffix("=")

func _challenge(value: String) -> String:
	var digest := HashingContext.new()
	digest.start(HashingContext.HASH_SHA256)
	digest.update(value.to_utf8_buffer())
	return Marshalls.raw_to_base64(digest.finish()).replace("+", "-").replace("/", "_").trim_suffix("=")

func _request(path: String, body: Dictionary, bearer := "") -> Dictionary:
	var request := HTTPRequest.new()
	add_child(request)
	request.timeout = 10.0
	request.max_redirects = 0
	request.body_size_limit = 65536
	request.set_tls_options(tls_options())
	var headers := PackedStringArray(["Content-Type: application/json"])
	if not bearer.is_empty(): headers.append("Authorization: Bearer " + bearer)
	var result := request.request(origin + path, headers, HTTPClient.METHOD_POST, JSON.stringify(body))
	if result != OK:
		request.queue_free()
		return {"error": "Cannot contact Commons. Check the network, then sign in again."}
	var response: Array = await request.request_completed
	request.queue_free()
	var data = JSON.parse_string(response[3].get_string_from_utf8())
	if response[0] != HTTPRequest.RESULT_SUCCESS or response[1] != 200 or not data is Dictionary:
		return {"error": str(data.get("error", "Sign-in failed. Check your connection and sign in again.")) if data is Dictionary else "Sign-in failed. Check your connection and sign in again."}
	return data

func begin() -> void:
	if busy: return
	if origin.is_empty():
		failed.emit("A valid HTTPS Commons origin and trust store are required.")
		return
	busy = true
	session = ""
	verifier = _random()
	state = _random()
	nonce = _random()
	# A single port bind attempt; no hidden retry or client secret.
	var port := 49152 + int(Crypto.new().generate_random_bytes(2).decode_u16(0)) % 16384
	if listener.listen(port, "127.0.0.1") != OK:
		_fail("Cannot bind sign-in callback. Close other sign-ins and try again.")
		return
	redirect_uri = "http://127.0.0.1:%d/callback" % port
	deadline = Time.get_ticks_msec() + 180000
	var response := await _request("/native/authorize", {"redirectUri": redirect_uri, "state": state, "nonce": nonce, "challenge": _challenge(verifier)})
	if not busy: return
	if response.has("error"):
		_fail(str(response.error))
		return
	transaction = str(response.get("transaction", ""))
	var url := str(response.get("authorizationUrl", ""))
	if not url.begins_with("https://"):
		_fail("Commons returned an invalid sign-in URL.")
		return
	authorization_requested.emit(url)
	open_browser(url)

func open_browser(url: String) -> void:
	if OS.shell_open(url) != OK: _fail("Open the system browser for sign-in, then try again.")

func parse_callback(request: String) -> Dictionary:
	var parts := request.get_slice("\r\n", 0).split(" ")
	var fields := {}
	if parts.size() != 3 or parts[0] != "GET" or not parts[1].begins_with("/callback?") or parts[2] != "HTTP/1.1": return {}
	var host := ""
	for header in request.split("\r\n"):
		if header.to_lower().begins_with("host:"):
			if not host.is_empty(): return {}
			host = header.substr(5).strip_edges()
	if host != redirect_uri.trim_prefix("http://").trim_suffix("/callback"): return {}
	for pair in parts[1].trim_prefix("/callback?").split("&"):
		if not pair.contains("="): return {}
		var key := pair.get_slice("=", 0).uri_decode()
		if fields.has(key): return {}
		fields[key] = pair.substr(pair.find("=") + 1).uri_decode()
	if fields.get("state") != state or not fields.has("code") or str(fields.code).is_empty() or fields.has("error"): return {}
	return fields

func _process(_delta: float) -> void:
	if not busy: return
	if Time.get_ticks_msec() > deadline:
		_fail("Sign-in timed out. Sign in again.")
		return
	if listener.is_connection_available() and callback_peer == null:
		callback_peer = listener.take_connection()
	if callback_peer == null: return
	callback_peer.poll()
	if callback_peer.get_available_bytes() > 0:
		var count := callback_peer.get_available_bytes()
		if callback_bytes.size() + count > 8192:
			_fail("Invalid sign-in callback. Sign in again.")
			return
		callback_bytes.append_array(callback_peer.get_data(count)[1])
	if callback_bytes.get_string_from_utf8().contains("\r\n\r\n"):
		var fields := parse_callback(callback_bytes.get_string_from_utf8())
		var accepted := not fields.is_empty()
		var message := "Sign-in received. Return to Commons." if accepted else "Sign-in rejected. Return to Commons and try again."
		callback_peer.put_data(("HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nCache-Control: no-store\r\nConnection: close\r\nContent-Length: %d\r\n\r\n%s" % [message.length(), message]).to_utf8_buffer())
		callback_peer.disconnect_from_host()
		callback_peer = null
		listener.stop()
		callback_bytes.clear()
		if not accepted: _fail("Sign-in callback did not match. Sign in again.")
		else: _finish(str(fields.code))

func _finish(code: String) -> void:
	var response := await _request("/native/session", {"transaction": transaction, "code": code, "state": state, "redirectUri": redirect_uri, "verifier": verifier})
	if not busy: return
	_clear_pending()
	if response.has("error"):
		failed.emit(str(response.error))
		return
	session = str(response.get("session", ""))
	expires_at = int(response.get("expiresAt", 0))
	if not valid():
		session = ""
		failed.emit("Session expired. Sign in again.")
		return
	signed_in.emit()

func _clear_pending() -> void:
	busy = false
	listener.stop()
	if callback_peer != null: callback_peer.disconnect_from_host()
	callback_peer = null
	callback_bytes.clear()
	verifier = ""
	state = ""
	nonce = ""
	transaction = ""
	redirect_uri = ""

func _fail(message: String) -> void:
	_clear_pending()
	failed.emit(message)

func logout() -> void:
	var old := session
	session = ""
	expires_at = 0
	_clear_pending()
	if not old.is_empty(): await _request("/native/logout", {}, old)

func invalidate() -> void:
	session = ""
	expires_at = 0
	_clear_pending()

func _exit_tree() -> void:
	_clear_pending()
	session = ""
