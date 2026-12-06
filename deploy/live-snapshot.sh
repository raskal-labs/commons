#!/bin/sh
# Run with all SQLite and capture writers fenced for the supplied service.
set -eu
umask 077
if [ "$#" -ne 3 ]; then
    echo "Usage: $0 STOPPED_SERVICE DATABASE NEW_SNAPSHOT_DIRECTORY" >&2
    exit 2
fi
service=$1
database=$2
destination=$3
media="$(dirname "$database")/captures"
test "$(systemctl show "$service" -p MainPID --value)" = 0
test "$(systemctl show "$service" -p ActiveState --value)" = inactive
test -f "$database"
test ! -L "$database"
test -d "$media"
test -z "$(find "$media" ! -type d ! -type f -print -quit)"
mkdir -m 0700 "$destination"
destination=$(realpath "$destination")
case "$destination" in
    *[!a-zA-Z0-9/_.-]*) echo "Snapshot path contains unsupported characters" >&2; exit 2 ;;
esac
sqlite3 -readonly "$database" ".backup '$destination/commons.sqlite'"
cp -a "$media" "$destination/captures"
test "$(sqlite3 -readonly "$destination/commons.sqlite" 'PRAGMA integrity_check')" = ok
test -z "$(sqlite3 -readonly "$destination/commons.sqlite" 'PRAGMA foreign_key_check')"
(
    cd "$destination"
    find commons.sqlite captures -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > SHA256SUMS
    sha256sum -c --quiet SHA256SUMS
    sha256sum SHA256SUMS
)
