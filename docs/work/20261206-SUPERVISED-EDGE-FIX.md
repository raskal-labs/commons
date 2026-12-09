# Supervised Commons production edge repair

**Proposed; not applied.** [Evidence and review](20261206-PRODUCTION-REVIEW.md). The operator applies one matcher replacement to the existing production route, retaining Authelia, TLS, proxy credentials, four residents and port **43124**. No application deployment, export, migration, new auth layer, player key entry or service restart is needed. Do not use the rehearsal as a public destination. The complete initial-install procedure is not appropriate for this already deployed service.

## 1. Prepare and review privately on GameCube

Run as the supervising operator in Bash. These commands are instructions, not a record of executed production changes. Keep this shell and `$review` for rollback. Do not enable shell tracing or print route/env files; they contain credentials.

```bash
set -euo pipefail
umask 077
src=/lab/commons-codex-20261202
site=/etc/caddy/Caddyfile.d/commons-hosted-rehearsal.caddy
host_site=/bank/caddy/config/Caddyfile.d/commons-hosted-rehearsal.caddy
review=$(mktemp -d /bank/commons/history/commons-edge-review-XXXXXXXX)
chmod 0700 "$review"
test "$(hostname -s)" = gamecube
test "$(readlink -f /opt/commons-live/current)" = /opt/commons-live/releases/168c49864698f0fe8e0020d39d1c4170a4245d10
systemctl is-active --quiet commons-live
(cd /opt/commons-live/current && sha256sum -c --quiet SHA256SUMS)
pct exec 102 -- rc-service caddy status
cp -p "$host_site" "$review/before.caddy"
chmod 0600 "$review/before.caddy"
sha256sum "$host_site" | cut -d' ' -f1 > "$review/before.sha256"
python3 "$src/deploy/prepare-live-edge-fix.py" "$review/before.caddy" "$review/candidate.caddy"
# Exactly this diff is expected; it contains no credentials.
diff -U0 "$review/before.caddy" "$review/candidate.caddy" > "$review/matcher.diff" || test "$?" = 1
cat "$review/matcher.diff"
```

Expected sole replacement:

```diff
- @denied not header Remote-User raskal silvratik debug skye
+ @denied not header_regexp commonsResident Remote-User ^(raskal|silvratik|debug|skye)$
```

Keep the original route as rollback; do not overwrite the older deployment receipt or checkpoint. The script creates the candidate exclusively, with mode 0600, and refuses unexpected/already-fixed input. Review the diff locally before application.

## 2. Validate the whole configuration without activating it

The staged copy below lives only in CT 102's `/run`; it leaves `/etc/caddy` and the active service untouched. It keeps all other site definitions and the shared snippets, using the same absolute certificate paths.

```bash
pct exec 102 -- sh -eu -c '
    umask 077
    test ! -e /run/commons-edge-review
    mkdir /run/commons-edge-review
    cp -a /etc/caddy/Caddyfile.d /run/commons-edge-review/sites
    test "$(grep -cFx "import /etc/caddy/Caddyfile.d/*.caddy" /etc/caddy/Caddyfile)" = 1
    sed "s|^import /etc/caddy/Caddyfile.d/\*.caddy$|import /run/commons-edge-review/sites/*.caddy|" \
        /etc/caddy/Caddyfile > /run/commons-edge-review/Caddyfile
'
pct push 102 "$review/candidate.caddy" /run/commons-edge-review/sites/commons-hosted-rehearsal.caddy --perms 0600
pct exec 102 -- caddy validate --config /run/commons-edge-review/Caddyfile --adapter caddyfile \
    > "$review/validation.log" 2>&1
```

If validation fails, inspect its private log and stop before applying. Do not change auth policy or unrelated sites to make this patch pass. The correction was behaviorally tested using installed Caddy 2.11.4 and a synthetic loopback auth fixture; this full-config validation remains an operator step.

## 3. Apply the reviewed route, with automatic restore on reload failure

```bash
# Refuse a concurrent route edit since preparation.
test "$(sha256sum "$host_site" | cut -d' ' -f1)" = "$(cat "$review/before.sha256")"
pct exec 102 -- sh -eu -c '
    site=/etc/caddy/Caddyfile.d/commons-hosted-rehearsal.caddy
    test ! -e "$site.next"
    test ! -e /run/commons-edge-review/immediate-before.caddy
    cp -p "$site" /run/commons-edge-review/immediate-before.caddy
    cp -p "$site" "$site.next"
    cat /run/commons-edge-review/sites/commons-hosted-rehearsal.caddy > "$site.next"
    mv -f "$site.next" "$site"
    if ! caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile || ! rc-service caddy reload; then
        cp -p /run/commons-edge-review/immediate-before.caddy "$site.next"
        mv -f "$site.next" "$site"
        caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
        rc-service caddy reload
        exit 1
    fi
' > "$review/apply.log" 2>&1
systemctl is-active --quiet commons-live
printf '%s\n' "$(date -u +%FT%TZ)" > "$review/applied.utc"
sha256sum "$host_site" | cut -d' ' -f1 > "$review/after.sha256"
```

This reloads Caddy in OpenRC CT 102. It does not restart Commons or mutate its database. It preserves the existing file owner/mode through `cp -p`. Review any unexpected errors in the private log; do not print credentials into a report.

## 4. Prove access and actual graphical gameplay

Anonymous/forged headers must still redirect or deny, for all protected resources and sockets. Run on GameCube:

```bash
for path in / /session /index.js /index.wasm /index.pck /captures /api/captures /controller; do
    code=$(curl --noproxy '*' -sS --max-time 15 -o /dev/null -w '%{http_code}' \
        -H 'Remote-User: raskal' "https://commons.raskal.io$path")
    case "$code" in 302|303|307|308|401|403) ;; *) echo "Unexpected anonymous status $code: $path"; exit 1 ;; esac
done
for path in /world /controller/socket; do
    code=$(curl --noproxy '*' -sS --http1.1 --max-time 15 -o /dev/null -w '%{http_code}' \
        -H 'Remote-User: raskal' -H 'Connection: Upgrade' -H 'Upgrade: websocket' \
        -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' \
        -H 'Origin: https://commons.raskal.io' "https://commons.raskal.io$path")
    case "$code" in 302|303|307|308|401|403) ;; *) echo "Unexpected anonymous socket status $code: $path"; exit 1 ;; esac
done
```

Use the actual iPhone's existing sign-in path and **complete the existing second factor**. Do not copy its cookies, enter an origin key or inject an auth subject. Open `https://commons.raskal.io/`, observing the final URL and Safari download behavior. With Safari remote inspection or the operator's existing signed-in browser, verify:

- `/` is 200 HTML, `/session` is 200 JSON with `proxySignIn: true`, `/index.js` JavaScript, `/index.wasm` application/wasm and `/index.pck` application/octet-stream. No Content-Disposition attachment on `/`; no HTML sign-in page masquerading as an asset. Check private/no-store, Vary, Content-Encoding, CF-Cache-Status and absence of a cached 403. Compare `/healthz` release header to `168c49864698f0fe8e0020d39d1c4170a4245d10`. Do not disable Cloudflare or broadly purge unrelated services.
- Establish the actual subject through the operator's authorized identity/session diagnostics, then privately compare `/session`'s character ID with the existing `account:<subject>` binding. A forged `Remote-User: skye` request from a raskal session must retain raskal's profile. Use existing sessions for the other residents and an outsider where available; record missing sessions as Unknown, never fabricate them.
- Both same-origin WebSockets return 101. Opening and closing a socket without join/pair leaves player progress untouched. The optional existing browser smoke accepts a private Playwright storage-state path, but is only a startup/socket check; no new login capture or tooling installation is required.
- The real player deliberately enters the rendered Hall, walks/looks, opens and cancels a menu, travels using Safe Passage, sees the **rendered authored Garden**, and completes their genuine offer/boot if desired. Verify seat/stand, chat/native phone keyboard and focus recovery, Photo/clean capture and inbox authorization. Reload/reconnect must preserve identity, room and acquired item without duplicate grants. Use another real resident for multiplayer presence/chat when available. Do not manufacture a production first arrival or equipment receipt with a test client.
- Record device, OS/browser, input method, UTC times, release and actual results. iPhone Safari gameplay is required for this incident's acceptance. A desktop Chromium pass, headless pass, HTML 200, native PCK load, or successful `/session` is insufficient. Keep acceptance **Blocked** if these observations are unavailable.

Read only the needed sanitized Caddy/Authelia facts if a failure persists: UTC, path without query, status, size, content type and authorization outcome. Do not log cookies, proxy credentials, form bodies, raw user profiles or private captures. A remaining 302 needs auth-flow investigation; 403 requires checking successful forward-auth subject and resident/backend rejection; asset MIME/download, startup error and graphics failure are distinct observations. Do not assume the matcher fixes every possible browser issue.

## 5. Route-only rollback

If the repair causes a regression, restore the exact pre-review production route. This restores its prior denial behavior as well; it does not claim a working game. No database reconciliation or incumbent service switch is needed because the application and data never changed.

```bash
test "$(sha256sum "$host_site" | cut -d' ' -f1)" = "$(cat "$review/after.sha256")"
pct push 102 "$review/before.caddy" /run/commons-edge-review/rollback.caddy --perms 0600
pct exec 102 -- sh -eu -c '
    site=/etc/caddy/Caddyfile.d/commons-hosted-rehearsal.caddy
    cp -p "$site" "$site.next"
    cat /run/commons-edge-review/rollback.caddy > "$site.next"
    mv -f "$site.next" "$site"
    caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
    rc-service caddy reload
' > "$review/rollback.log" 2>&1
test "$(sha256sum "$host_site" | cut -d' ' -f1)" = "$(cat "$review/before.sha256")"
systemctl is-active --quiet commons-live
```

Retain `$review`, release 168c498 and `/bank/commons/history/commons-live-20261206T091735Z/` privately. After success or rollback, remove the disposable CT staging directory with `pct exec 102 -- rm -rf /run/commons-edge-review`. Record the applied matcher diff, UTC, operator, validation and real browser results in a new receipt and update current state. Do not roll back live state to the incumbent after real activity without the existing fenced snapshot/reconciliation procedure in the original Live guide.
