"""Exercise preflight over loopback against Entry 111 and controlled host faults."""
import gzip
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import sys
from threading import Thread
from zipfile import ZipFile

release = Path(sys.argv[1])
assert sha256(release.read_bytes()).hexdigest() == "d02bde04df39b5daa8bdcd31ba870fe7e82f1cce309cac77a5abe20ff1ed8f57"
with ZipFile(release) as archive:
    assets = {
        Path(name).name: archive.read(name)
        for name in archive.namelist()
        if name.startswith("public/garden/")
    }
gzip_wasm = gzip.compress(assets["index.wasm"], compresslevel=1, mtime=0)
stage = "/staging/commons/garden/"
mime_types = {
    "index.html": "text/html; charset=utf-8",
    "index.wasm": "application/wasm",
    "index.pck": "application/octet-stream",
    "index.audio.worklet.js": "text/javascript",
    "index.audio.position.worklet.js": "application/javascript",
}


class Fixture(BaseHTTPRequestHandler):
    mode = "correct"

    def do_GET(self):
        if not self.path.startswith(stage):
            self.send_error(404)
            return
        name = self.path.removeprefix(stage) or "index.html"
        if name not in assets or (self.mode == "missing worklet" and name == "index.audio.worklet.js"):
            self.send_error(404)
            return
        if self.mode == "redirected entry" and name == "index.html":
            self.send_response(302)
            self.send_header("Location", "/sign-in/")
            self.end_headers()
            return
        mime = mime_types[name]
        body = assets[name]
        if self.mode == "stale pack" and name == "index.pck":
            body = b"older response"
        if self.mode == "wrong Wasm MIME" and name == "index.wasm":
            mime = "application/octet-stream"
            body = b"simulated response with incorrect media type"
        if self.mode == "gzip Wasm" and name == "index.wasm":
            body = gzip_wasm
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        if body is gzip_wasm:
            self.send_header("Content-Encoding", "gzip")
        self.end_headers()
        self.wfile.write(body)


checker = Path(__file__).with_name("check-garden-release.py")
with ThreadingHTTPServer(("127.0.0.1", 0), Fixture) as server:
    runner = Thread(target=server.serve_forever, daemon=True)
    runner.start()
    url = f"http://127.0.0.1:{server.server_port}{stage}"
    try:
        for mode, error in (
            ("correct", None),
            ("gzip Wasm", None),
            ("stale pack", "FAIL index.pck: served bytes differ"),
            ("wrong Wasm MIME", "FAIL index.wasm: expected application/wasm"),
            ("missing worklet", "FAIL index.audio.worklet.js: HTTP Error 404"),
            ("redirected entry", "FAIL index.html: HTTP Error 302"),
        ):
            Fixture.mode = mode
            result = subprocess.run([sys.executable, str(checker), url], capture_output=True, text=True, timeout=20)
            if error is None:
                assert result.returncode == 0 and result.stdout.count("PASS") == 5, result
            else:
                assert result.returncode == 1 and error in result.stdout and result.stdout.count("PASS") == 4, result
            print(f"{mode}: {'verified all five files' if error is None else error}")
    finally:
        server.shutdown()
        runner.join()
