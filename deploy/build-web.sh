#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
output_dir=${1:-"$PWD/public"}
mkdir -p "$output_dir"
output_dir=$(cd "$output_dir" && pwd)
godot --headless --path client --export-release Web "$output_dir/index.html"
node deploy/patch-web-loader.mjs "$output_dir/index.js"
cp client/web/display.js client/web/startup.js client/web/startup.css client/web/chat.js client/web/chat.css client/web/capture.js client/web/capture.css \
    client/web/captures.html client/web/inbox.js client/web/controller.html client/web/controller.js client/web/controller.css "$output_dir/"
cp client/web/launcher.html client/web/launcher.js client/web/launcher.css "$output_dir/"
cp client/assets/pocket/v1.7/PocketTextReview-Regular.woff "$output_dir/"
cp client/assets/pocket/v1.7/LICENSE.txt "$output_dir/LICENSE-Pocket.txt"
mkdir -p "$output_dir/art"
cp assets/tv/*.png "$output_dir/art/"
for asset in "$output_dir/index.wasm" "$output_dir/index.pck" "$output_dir/index.js"; do
    gzip -n -k -f "$asset"
done
