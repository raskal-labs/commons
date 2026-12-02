#!/bin/sh
set -eu

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then
    echo "Usage: sh deploy/install-garden.sh SOURCE.zip [web-root]" >&2
    exit 2
fi

archive=$1
project_root=$(CDPATH= cd "$(dirname "$0")/.." && pwd)
web_root=${2:-"$project_root/public"}
archive_sha=dd6d0e3bf1e388bdf89039f8239c08c016b7812fdd64cf65d6a227fd2d5f35ac
garden_sha=16666b7a15b7eaea453dcee87aa1f55c8e84a0259eee7bd07d5661570aaed8d7

verify_sha() {
    digest=$(sha256sum) || return 1
    [ "${digest%% *}" = "$1" ]
}

if ! verify_sha "$archive_sha" < "$archive"; then
    echo "Garden source archive checksum mismatch." >&2
    exit 1
fi

mkdir -p "$web_root/garden"
temp=$(mktemp "$web_root/garden/.index.XXXXXXXX")
trap 'rm -f -- "$temp"' EXIT
unzip -p "$archive" commons/dist/Stonehenge-Court.html > "$temp"
if ! verify_sha "$garden_sha" < "$temp"; then
    echo "Standalone garden checksum mismatch." >&2
    exit 1
fi

chmod 644 "$temp"
mv -fT -- "$temp" "$web_root/garden/index.html"
printf '%s\n' 'Genesis Garden preview installed at /garden/index.html'
