"""Verify the exact Entry 111 assets served at a Garden directory URL."""
import argparse
import gzip
from hashlib import sha256
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

EXPECTED_TYPES = {
    "index.html": {"text/html"},
    "index.wasm": {"application/wasm"},
    "index.pck": {"application/octet-stream"},
    "index.audio.worklet.js": {"text/javascript", "application/javascript", "application/x-javascript"},
    "index.audio.position.worklet.js": {"text/javascript", "application/javascript", "application/x-javascript"},
}


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, message, headers, new_url):
        return None


def served_digest(response):
    encoding = response.headers.get("Content-Encoding", "identity").lower()
    if encoding not in {"identity", "gzip"}:
        raise ValueError(f"Unexpected Content-Encoding {encoding}")
    stream = gzip.GzipFile(fileobj=response) if encoding == "gzip" else response
    digest = sha256()
    try:
        while block := stream.read(256 * 1024):
            digest.update(block)
    finally:
        if stream is not response:
            stream.close()
    return digest.hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("garden_url", help="The final Garden directory URL, including the trailing slash.")
    args = parser.parse_args()
    base = urlsplit(args.garden_url)
    if (base.scheme not in {"http", "https"} or not base.hostname or base.username is not None
            or base.query or base.fragment or not base.path.endswith("/")):
        parser.error("Use the final http(s) directory URL ending in /, without credentials or a query.")

    manifest = Path(__file__).with_name("GARDEN-SHA256SUMS")
    checksums = {}
    for line in manifest.read_text(encoding="utf-8").splitlines():
        digest, archive_path = line.split("  ", 1)
        checksums[Path(archive_path).name] = digest
    if checksums.keys() != EXPECTED_TYPES.keys():
        raise ValueError("The public file manifest is incomplete.")

    opener = build_opener(NoRedirects())
    failures = 0
    for name, content_types in EXPECTED_TYPES.items():
        route = "" if name == "index.html" else name
        request = Request(urljoin(args.garden_url, route), headers={
            "Accept-Encoding": "gzip, identity",
            "Cache-Control": "no-cache",
        })
        try:
            with opener.open(request, timeout=15) as response:
                if response.status != 200:
                    raise ValueError(f"expected HTTP 200, received {response.status}")
                content_type = response.headers.get_content_type()
                if content_type not in content_types:
                    raise ValueError(f"expected {', '.join(sorted(content_types))}, received {content_type}")
                if served_digest(response) != checksums[name]:
                    raise ValueError("served bytes differ from the release")
                print(f"PASS {name} ({content_type})")
        except (URLError, OSError, EOFError, ValueError) as error:
            failures += 1
            print(f"FAIL {name}: {error}")
    return int(failures != 0)


if __name__ == "__main__":
    raise SystemExit(main())
