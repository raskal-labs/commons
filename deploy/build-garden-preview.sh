#!/bin/sh
set -eu
if [ "$#" -ne 1 ] || [ -z "$1" ]; then
	echo "Usage: $0 <disposable-export-dir>" >&2
	exit 2
fi
output_dir=$1
mkdir -p "$output_dir"
output_dir=$(cd "$output_dir" && pwd)
cd "$(dirname "$0")/.."
staging=$(mktemp -d)
trap 'rm -rf "$staging"' EXIT
trap 'exit 1' HUP INT TERM

# Keep the Hall project export and its entry point separate from this review build.
cp -R client/garden "$staging/garden"
sed -e 's/^config\/name=.*/config\/name="Commons — Genesis Garden Review"/' \
    -e 's|^run/main_scene=.*|run/main_scene="res://garden/genesis_garden.tscn"|' \
    client/project.godot > "$staging/project.godot"
cat > "$staging/export_presets.cfg" <<'PRESET'
[preset.0]
name="Garden Review"
platform="Web"
runnable=true
export_filter="all_resources"
include_filter="garden/assets/*.json"
exclude_filter="garden/verify_preview.gd"

[preset.0.options]
variant/extensions_support=false
variant/thread_support=false
html/canvas_resize_policy=2
html/focus_canvas_on_start=true
html/export_icon=false
PRESET
godot --headless --editor --path "$staging" --import
godot --headless --path "$staging" --export-release "Garden Review" "$output_dir/index.html"
for asset in "$output_dir/index.wasm" "$output_dir/index.pck" "$output_dir/index.js"; do
	gzip -n -k -f "$asset"
done
