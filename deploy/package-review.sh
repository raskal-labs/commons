#!/bin/sh
set -eu
mode=review
if [ "${1:-}" = "--live" ]; then
    mode=live
    shift
fi
if [ "${1:-}" = "--help" ]; then
    echo "Usage: $0 [--live] NEW_RELEASE_DIR"
    echo "Build a private review or Live package from the committed HEAD in a new directory. No install or activation."
    exit 0
fi
if [ "$#" -ne 1 ]; then
    echo "Usage: $0 [--live] NEW_RELEASE_DIR" >&2
    exit 2
fi
cd "$(dirname "$0")/.."
revision=$(git rev-parse HEAD)
release=$1
mkdir "$release"
release=$(cd "$release" && pwd)
source_dir=$(mktemp -d)
trap 'rm -rf "$source_dir"' EXIT
git archive "$revision" | tar -xf - -C "$source_dir"
sh "$source_dir/deploy/build-garden-room-fixture.sh" "$release/web"
mkdir -p "$release/runtime/client/assets/avatars" "$release/config"
cp -r "$source_dir/server" "$release/runtime/"
rm -r "$release/runtime/server/fixtures"
rm "$release/runtime/server/"*.test.js
cp "$source_dir/client/assets/avatars/catalog.json" "$release/runtime/client/assets/avatars/"
for asset in garden/assets/layout.json garden/assets/henge-layout.json garden-fixture/garden-ground.json genesis-release/navigation-v1.json; do
    install -D -m 0644 "$source_dir/client/$asset" "$release/runtime/client/$asset"
done
mkdir "$release/runtime/client/garden-inspection"
node -e 'const fs = require("node:fs"); const {seats} = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); fs.writeFileSync(process.argv[2], JSON.stringify({seats}) + "\n");' \
    "$source_dir/client/garden-inspection/manifest.json" "$release/runtime/client/garden-inspection/manifest.json"
cp "$source_dir/package.json" "$source_dir/package-lock.json" "$release/runtime/"
# Reuse the runner's installed, lock-pinned ws only. Don't package its hidden install state.
test "$(node -p "require('./node_modules/ws/package.json').version")" = "$(node -p "require('./package-lock.json').packages['node_modules/ws'].version")"
mkdir "$release/runtime/node_modules"
cp -r node_modules/ws "$release/runtime/node_modules/"
if [ "$mode" = review ]; then
    mkdir "$release/runtime/tools"
    cp "$source_dir/tools/review-transmission.js" "$release/runtime/tools/"
    cp "$source_dir"/deploy/commons-candidate* "$source_dir/deploy/commons.caddy.example" "$release/config/"
else
    cp "$source_dir"/deploy/commons-live.* "$source_dir/deploy/verify-live-copy.mjs" \
        "$source_dir/deploy/live-snapshot.sh" "$source_dir/tools/smoke-browser.mjs" "$release/config/"
fi
printf '%s\n' "$mode" > "$release/MODE"
printf '%s\n' "$revision" > "$release/REVISION"
(cd "$release" && find . -type f ! -name SHA256SUMS -print0 | LC_ALL=C sort -z | xargs -0 sha256sum) > "$release/SHA256SUMS"
printf '{"revision":"%s","manifest":"SHA256SUMS","mode":"%s"}\n' "$revision" "$mode"
