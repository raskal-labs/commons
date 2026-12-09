#!/bin/sh
set -eu
if [ "$#" -ne 1 ] || [ -z "$1" ]; then
    echo "Usage: $0 <disposable-export-dir>" >&2
    exit 2
fi
mkdir -p "$1"
output_dir=$(cd "$1" && pwd)
cd "$(dirname "$0")/.."
staging=$(mktemp -d)
trap 'rm -rf "$staging"' EXIT
tar --exclude=.godot --exclude=garden-inspection -cf - client assets/tv deploy/build-web.sh deploy/patch-web-loader.mjs | tar -xf - -C "$staging"
sed -i 's|^include_filter=.*|include_filter="garden/assets/*.json,genesis-release/compatibility.pack,assets/pocket/v1.7/LICENSE.txt,assets/pocket/v1.7/manifest.json,genesis-release/navigation-v1.json"|
s|^exclude_filter=.*|exclude_filter="garden/genesis_garden*,garden/verify_preview*"|' "$staging/client/export_presets.cfg"
godot --headless --editor --path "$staging/client" --import
sh "$staging/deploy/build-web.sh" "$output_dir"
