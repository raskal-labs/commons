# Canonical Commons Live cutover on GameCube

December 6 operator deployment already completed for release 168c498. Do not rerun this initial installation/migration procedure on that state. The subsequent iPhone failure has a Verified deployed Caddy matcher defect; use the [production review](20261206-PRODUCTION-REVIEW.md) and [supervised route-only repair](20261206-SUPERVISED-EDGE-FIX.md). Real signed-in production graphical acceptance remains Blocked.

This procedure uses keyed TCP. The [isolated transport contract](../PROXY-TRANSPORT.md) defines a separate topology that requires operator verification before adoption.

James authorized promotion after deployment validation. Use the four existing Authelia subjects raskal, silvratik, debug and skye. Physical-device play and Stephen’s visual review are independent follow-ups. The hosted rehearsal on ports 43122 and 43123 is excluded from migration and rollback. Production stays on the incumbent until the operator fences it and verifies a consistent copy.

## Stage the release and routes

Run in a root Bash shell on GameCube. Keep the shell for the whole procedure. Create /root/commons-live-transfer with mode 0700, transfer the verified archive privately and check its SHA-256 against the release receipt. Extract with tar -xf ARCHIVE -C /root/commons-live-transfer. Compare the extracted release revision and manifest hash with the receipt. Confirm the effective incumbent unit, named Caddy LXC and imported route. Inspect the existing Caddy site privately. Use its actual Authelia upstream at 10.64.0.203 and carry over any additional upstream transport or TLS settings used by the current policy. The packaged template assumes the existing policy uses /api/authz/forward-auth. If the observed listener, config path, ACL or protocol differs, correct the template to the observed configuration and validate before changing the current site.

~~~bash
set -euo pipefail
umask 077
src=/root/commons-live-transfer/release
backup_root=/bank/commons/history
live=/var/lib/commons-live
old_db=/var/lib/commons/commons.sqlite
edge=/etc/caddy/Caddyfile.d/commons-hosted-rehearsal.caddy
main=/etc/caddy/Caddyfile
test "$(hostname -s)" = gamecube
test "$(cat "$src/MODE")" = live
(cd "$src" && sha256sum -c --quiet SHA256SUMS)
sha256sum "$src/SHA256SUMS"
rev=$(cat "$src/REVISION")
[[ $rev =~ ^[a-f0-9]{40}$ ]]
/usr/bin/node -e 'const [major, minor] = process.versions.node.split(".").map(Number); if (major < 22 || major === 22 && minor < 16) process.exit(1)'
test -f "$old_db"
test -d "$(dirname "$old_db")/captures"
test -d "$backup_root"
test ! -e "$live"
test ! -e /etc/commons-live.env
test ! -e /opt/commons-live/current
systemctl is-active commons.service
systemctl show commons.service -p FragmentPath -p WorkingDirectory -p MainPID
pct status 102
pct exec 102 -- test -f "$edge"
pct exec 102 -- caddy validate --config "$main" --adapter caddyfile
test -z "$(ss -Hltn '( sport = :43124 )')"
cutover="$backup_root/commons-live-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -m 0700 "$cutover"
install -d -m 0700 /var/lib/commons-live-restore
test "$(stat -c %d "$cutover")" != "$(stat -c %d /var/lib/commons-live-restore)"
systemctl cat commons.service > "$cutover/commons.service.before"
git -C /lab/commons rev-parse HEAD > "$cutover/incumbent-revision"
(cd /lab/commons/public && sha256sum index.html index.js index.wasm index.pck) > "$cutover/incumbent-web.sha256"
pct exec 102 -- cat "$edge" > "$cutover/rehearsal-site.before"
grep -qF ':43123' "$cutover/rehearsal-site.before"
stage="/opt/commons-live/releases/$rev"
install -d -m 0755 /opt/commons-live/releases
mkdir -m 0755 "$stage"
cp -a "$src"/. "$stage"/
chown -R root:root "$stage"
chmod -R a+rX,go-w "$stage"
(cd "$stage" && sha256sum -c --quiet SHA256SUMS)
ln -s "$stage" /opt/commons-live/current
getent passwd commons-live >/dev/null || useradd --system --user-group --no-create-home --shell /usr/sbin/nologin commons-live
install -m 0644 "$stage/config/commons-live.service" /etc/systemd/system/commons-live.service
install -m 0600 "$stage/config/commons-live.env.example" /etc/commons-live.env
origin_key=$(openssl rand -hex 32)
{
    printf 'COMMONS_PROXY_KEY=%s\n' "$origin_key"
    printf 'COMMONS_TOKEN=%s\n' "$(openssl rand -hex 32)"
    printf 'COMMONS_STARTUP_SYSTEM_ACTOR_ID=%s\n' "$(cat /proc/sys/kernel/random/uuid)"
    printf 'COMMONS_WORLD_BUILD=%s\n' "$rev"
} >> /etc/commons-live.env
systemd-analyze verify /etc/systemd/system/commons-live.service

read -r -p 'Observed Authelia upstream from Caddy: ' authelia
[[ $authelia =~ ^(https?://)?10\.64\.0\.203(:[0-9]+)?$ ]]
# Feed the Caddy credential substitution through stdin so the key stays out of argv.
printf 's|__ORIGIN_KEY__|%s|g\n' "$origin_key" |
    sed -f - -e "s|__AUTHELIA_UPSTREAM__|$authelia|g" "$stage/config/commons-live.caddy.example" > "$cutover/live.caddy"
sed 's/10\.64\.0\.4:43124/10.64.0.4:43120/' "$cutover/live.caddy" > "$cutover/incumbent.caddy"
cat > "$cutover/maintenance.caddy" <<'CADDY'
commons.raskal.io {
    header Strict-Transport-Security "max-age=31536000"
    header Cache-Control "private, no-store"
    respond "Commons maintenance. Try again shortly." 503
}
CADDY
pct exec 102 -- rc-service caddy status
caddy_user=caddy
edge_group=$(pct exec 102 -- id -gn "${caddy_user:-root}")
install_route() {
    pct push 102 "$1" /run/commons-cutover.site --perms 0600
    pct exec 102 -- sh -euc '
        site=$1; config=$2; group=$3
        trap "rm -f /run/commons-cutover.site \"$site.next\" \"$site.previous\"" EXIT
        cp -p -- "$site" "$site.previous"
        install -m 0640 -o root -g "$group" /run/commons-cutover.site "$site.next"
        mv -f -- "$site.next" "$site"
        if ! caddy validate --config "$config" --adapter caddyfile || ! rc-service caddy reload; then
            mv -f -- "$site.previous" "$site"
            caddy validate --config "$config" --adapter caddyfile
            rc-service caddy reload
            exit 1
        fi
    ' bash "$edge" "$main" "$edge_group"
}
for route in live incumbent maintenance; do
    pct push 102 "$cutover/$route.caddy" /run/commons-candidate.Caddyfile --perms 0600
    pct exec 102 -- caddy validate --config /run/commons-candidate.Caddyfile --adapter caddyfile
    pct exec 102 -- rm /run/commons-candidate.Caddyfile
done
install_route "$cutover/maintenance.caddy"
test "$(curl -sS -o /dev/null -w '%{http_code}' https://commons.raskal.io/)" = 503
~~~

Caddy passes the asserted subject only from Authelia. Confirm the effective global configuration has no cache bypass or credential logging and that the imported site is unique. The Live service accepts the configured private Caddy source and the independent origin key. The installer keeps the route file readable by Caddy and restores the last route on validation or reload failure.

## Fence and migrate the incumbent

Identify and stop every incumbent DB and capture writer, including external timers or sync jobs. Confirm the fence against open file handles and keep it until Live is deployed or rollback is complete. A conflict, missing capture or failed comparison holds maintenance. The script verifies a SQLite backup and media inventory on private storage. It preserves original owners, IDs, capture bytes and historical timestamps. Browser-only profiles stay with their incumbent owners.

~~~bash
install -d -m 0755 /etc/systemd/system/commons.service.d
test ! -e /etc/systemd/system/commons.service.d/99-commons-live-fence.conf
printf '[Unit]\nConditionPathExists=!/etc/commons-live-incumbent-fenced\n' \
    > /etc/systemd/system/commons.service.d/99-commons-live-fence.conf
touch /etc/commons-live-incumbent-fenced
systemctl daemon-reload
systemctl stop commons.service
test "$(systemctl show commons.service -p MainPID --value)" = 0
# Confirm other writer fences here.
sh "$stage/config/live-snapshot.sh" commons.service "$old_db" "$cutover/incumbent" | tee "$cutover/incumbent.manifest"
restore="/var/lib/commons-live-restore/${cutover##*/}"
mkdir -m 0700 "$restore"
cp -a "$cutover/incumbent"/. "$restore"/
(cd "$restore" && sha256sum -c --quiet SHA256SUMS)
test "$(sqlite3 -readonly "$restore/commons.sqlite" 'PRAGMA integrity_check')" = ok

install -d -m 0700 -o commons-live -g commons-live "$live"
cp -a "$restore/commons.sqlite" "$restore/captures" "$live/"
chown -R commons-live:commons-live "$live"
migrate_live() (
    set -a
    source /etc/commons-live.env
    set +a
    cd "$stage/runtime"
    runuser -u commons-live -- /usr/bin/node server/index.js --migrate-live
)
migrate_live > "$cutover/migration.json"
migrate_live > "$cutover/migration-repeat.json"
cmp "$cutover/migration.json" "$cutover/migration-repeat.json"
node "$stage/config/verify-live-copy.mjs" "$restore/commons.sqlite" "$live/commons.sqlite" | tee "$cutover/comparison.json"
sqlite3 -readonly "$live/commons.sqlite" .dump | sha256sum > "$cutover/live-migrated.logical.sha256"
systemctl start commons-live.service
systemctl is-active commons-live.service
~~~

## Check the origin and promote the public site

Verify the direct spoof from LXC 102 before switching. Then verify the keyed origin from that same LXC and match the exact release. After reload, run the unauthenticated checks against the public host using its normal certificate. Any failure after reload returns the site to maintenance while the operator diagnoses or rolls back.

~~~bash
probe=http://10.64.0.4:43124
test "$(pct exec 102 -- curl --noproxy '*' -sS -o /dev/null -w '%{http_code}' \
    -H 'Remote-User: raskal' "$probe/healthz")" = 403
{
    printf 'header = "Remote-User: raskal"\n'
    printf 'header = "X-Commons-Proxy-Key: %s"\n' "$origin_key"
} > "$cutover/origin.curl"
pct push 102 "$cutover/origin.curl" /run/commons-origin.curl --perms 0600
pct exec 102 -- curl --noproxy '*' -fsS -D - -o /dev/null \
    --config /run/commons-origin.curl "$probe/healthz" | tr -d '\r' | grep -Fxi "X-Commons-Release: $rev"
pct exec 102 -- rm /run/commons-origin.curl
rm "$cutover/origin.curl"
install_route "$cutover/live.caddy"
public_denial() {
    local path=$1
    shift
    local code
    code=$(curl -sS --http1.1 --max-time 12 -o /dev/null -w '%{http_code}' \
        -H 'Remote-User: raskal' "$@" "https://commons.raskal.io$path") || return 1
    case "$code" in 302|303|307|308|401|403) ;; *) printf 'Unexpected status %s for %s\n' "$code" "$path" >&2; return 1 ;; esac
}
for path in / /session /index.wasm /index.pck /captures /api/captures /controller; do
    public_denial "$path" || { install_route "$cutover/maintenance.caddy"; exit 1; }
done
for path in /world /controller/socket; do
    public_denial "$path" -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' \
        -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' -H 'Origin: https://commons.raskal.io' \
        || { install_route "$cutover/maintenance.caddy"; exit 1; }
done
~~~

Using existing authorized sessions, check all four exact subjects and an outsider where available. Compare each signed-in /session profile ID with the migrated SQLite owner binding using a private result. On GameCube, query sqlite3 -readonly /var/lib/commons-live/commons.sqlite with SELECT owner, id FROM characters WHERE slot=0 AND owner IN ('account:raskal','account:silvratik','account:debug','account:skye'). From a raskal session, add a forged Remote-User skye header and confirm the profile ID remains raskal’s. Verify same-origin upgrades for /world and /controller/socket and reject an unrelated Origin. The browser check opens both sockets and closes before joining or pairing. Run it on a machine with the approved Playwright module and browser installed, using private storage-state files from existing Authelia sessions. Also check the authenticated asset MIME types and capture inbox ownership. The Live gameplay test already exercises durable changes against a fixture. Leave genuine first visits to the participants.

~~~bash
# On the browser test machine, using the script from release/config and the exact release revision:
node smoke-browser.mjs https://commons.raskal.io/ webkit /private/commons-raskal-state.json "$rev"
# On GameCube, after successful edge validation:
systemctl disable commons.service
systemctl enable commons-live.service
date -u +%FT%TZ | tee "$cutover/cutover.utc"
~~~

Record the actual sessions, browsers, origin IP, active route, service, release, migration watermark and UTC cutover. If Playwright or hardware is unavailable, record coverage from the actual signed-in browser and HTTP/WebSocket clients used.

## Roll back

Run in the same GameCube operator context. Start with maintenance. Stop Live and seal its complete DB/media checkpoint before reopening anything. If staging failed before the Live service ever started, there can be no Live activity. From maintenance, verify the original incumbent and resume at its rollback transport block using the preserved original DB. A logical DB or capture difference from the migrated baseline holds maintenance until the candidate changes have been reconciled. Keep the sealed candidate intact. The incumbent rollback route uses the same private transport, Authelia, resident gate and independent origin key. The existing incumbent token, checkout and database stay in place.

~~~bash
install_route "$cutover/maintenance.caddy"
systemctl stop commons-live.service
systemctl disable commons-live.service
test "$(systemctl show commons-live.service -p MainPID --value)" = 0
# Confirm other candidate writers are fenced here.
rollback="$cutover/live-stopped-$(date -u +%Y%m%dT%H%M%SZ)"
sh "$stage/config/live-snapshot.sh" commons-live.service "$live/commons.sqlite" "$rollback" | tee "$cutover/rollback.manifest"
sqlite3 -readonly "$rollback/commons.sqlite" .dump | sha256sum > "$cutover/live-stopped.logical.sha256"
cmp "$cutover/live-migrated.logical.sha256" "$cutover/live-stopped.logical.sha256"
diff -r --no-dereference "$cutover/incumbent/captures" "$rollback/captures"

sqlite3 -readonly "$old_db" .dump | sha256sum > "$cutover/incumbent-current.logical.sha256"
sqlite3 -readonly "$cutover/incumbent/commons.sqlite" .dump | sha256sum > "$cutover/incumbent-backup.logical.sha256"
cmp "$cutover/incumbent-current.logical.sha256" "$cutover/incumbent-backup.logical.sha256"
diff -r --no-dereference "$(dirname "$old_db")/captures" "$cutover/incumbent/captures"

cat > /etc/commons-live-incumbent-transport.env <<ENV
COMMONS_HOST=10.64.0.4
COMMONS_PORT=43120
COMMONS_ORIGIN=https://commons.raskal.io
COMMONS_PROXY_ONLY=1
COMMONS_PROXY_ADDRESS=10.64.0.202
COMMONS_PROXY_KEY=$origin_key
ENV
cat > /etc/systemd/system/commons.service.d/98-commons-live-rollback-transport.conf <<'UNIT'
[Service]
EnvironmentFile=/etc/commons-live-incumbent-transport.env
IPAddressDeny=any
IPAddressAllow=10.64.0.202/32
UNIT
rm /etc/commons-live-incumbent-fenced
systemctl daemon-reload
systemctl enable --now commons.service
systemctl is-active commons.service
test "$(pct exec 102 -- curl --noproxy '*' -sS -o /dev/null -w '%{http_code}' \
    -H 'Remote-User: raskal' http://10.64.0.4:43120/healthz)" = 403
install_route "$cutover/incumbent.caddy"
public_denial /
public_denial /api/captures
~~~

Repeat the signed-in identity, capture and game WebSocket checks against the incumbent. Its original export and controls remain in its existing checkout. Keep the candidate snapshot, port and release receipt available for reconciliation.
