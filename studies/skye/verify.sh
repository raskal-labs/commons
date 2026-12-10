#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

(
  cd resonatorium
  output=$(mktemp -d)
  trap 'rm -rf -- "$output"' EXIT
  node source/build.cjs "$output/preview.html" "$output/rooms.json"
  cmp "$output/preview.html" Commons-Skye-and-Resonatorium.html
  cmp "$output/rooms.json" godot/rooms.json
  node qa/check-listening-sightlines.cjs
  node qa/verify-input-transitions.cjs Commons-Skye-and-Resonatorium.html
  node qa/verify-stage-elevation.cjs
  node qa/verify-stage-walk.cjs
  node --test qa/verify-seat-{reservations,visits,loopback}.cjs
)
(
  cd intercom
  node --check server.mjs
  node qa/verify-compose.cjs
)
python3 - <<'PY'
import ast
from pathlib import Path

for path in sorted(Path(".").rglob("*.py")):
    ast.parse(path.read_text(), filename=str(path))
    print(f"PASS syntax {path}")
PY
