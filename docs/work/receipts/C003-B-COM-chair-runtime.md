# C003-B authenticated chair preview receipt

**Verified** for the isolated server integration, Web export and native startup on 2 December 2026. Implementation commit `6e9871fc0fb0695c0c0d60a889cde17e945dc75f` on `work/codex-foundation-20261202`, based on issued contract commit `db8dfbc`. Scoped GameCube runner in `/lab/commons-codex-20261202`, Linux x86-64, Node v24.22.1, npm 11.19.1 and Godot 4.7.2.stable.official.ed1daf0bf. Existing npm dependencies and the existing matching Web template were used offline.

| Check | Result |
|---|---|
| Offline npm suite | Exit 0. All 17 passed, including the original 15. The two added loopback WebSocket scenarios covered proxy authentication, a retained chair row, stable opaque actor and ignored identity claims, one audit event per accepted move, peer update and private acknowledgement, restart and replay after a later move, changed request reuse, invalid/no-op/stale/occupied rejection, and rollback without broadcast after a forced audit insert failure. The legacy test also checked for absence of preview capability and the audit table. |
| Web export | Exit 0. Complete export at `/tmp/commons-c003-b.eyTuSP/web/`. |
| Native startup | Exit 0. Headless startup with the loopback placeholder endpoint, 120 frames. |
| Operator query | Ran the documented read-only query against a disposable fixture before and after a move. The stream went from empty to sequence 1 and the event and chair revisions matched at 1. |

The injected SQLite error appeared in the test log as expected. npm reported a warning about the runner's proxy environment option. Godot reported its root-user warning. Logs and exit files are in `/tmp/commons-c003-b.eyTuSP/`.

Commands used with disposable directories and the scoped runner:

```sh
run_dir=/tmp/commons-c003-b.eyTuSP
env TMPDIR="$run_dir/tmp" COMMONS_WEB_ROOT="$run_dir/test-web" \
  NO_PROXY=127.0.0.1,localhost,::1 no_proxy=127.0.0.1,localhost,::1 \
  npm --offline test

export XDG_DATA_HOME="$run_dir/xdg" XDG_CONFIG_HOME="$run_dir/config"
export XDG_CACHE_HOME="$run_dir/cache" TMPDIR="$run_dir/tmp"
mkdir -p "$XDG_DATA_HOME/godot/export_templates/4.7.2.stable"
cp /var/tmp/commons-build.4xrN1C/xdg/godot/export_templates/4.7.2.stable/web_nothreads_release.zip \
  "$XDG_DATA_HOME/godot/export_templates/4.7.2.stable/"
npm --offline run build:web -- "$run_dir/web"
COMMONS_WS_URL=ws://127.0.0.1:1/world godot --headless --path client --quit-after 120
(cd "$run_dir/web" && sha256sum * > "$run_dir/web.sha256")
```

The complete SHA-256 manifest is at `/tmp/commons-c003-b.eyTuSP/web.sha256`. Main export hashes:

```text
9473dc46214715781a917d6319c5863688efaf63fe1c61f83f8dd86d04fa7396  index.html
33c94cb3175f3333b82e2a3be5e8e86f77986f0aa2042b1631f6367a4e5bb6ba  index.js
e2b3674390d702885de2b2fbf83b05cc1d363f32ee8547d8c23049d46dd6826d  index.pck
fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0  index.wasm
```

[Preview setup and operator verification](../C003-B-preview.md) specify the opt-in flag, trusted proxy requirements, isolated SQLite path and six scope IDs. Preview uses a single service process for transient occupancy and keeps full accepted coordinate precision. Replayed acknowledgements carry the original revision. Current chair state comes from welcome and chair messages.

**In Progress** for independent review and James’s hosted acceptance. Actual exercised environment was Linux x86-64 with Node WebSocket clients and Godot headless. Browser play, physical phone and controller coverage are Unknown. Hosting and James’s actual chair move are pending independent review. No deployment was performed.

## Independent review and hosted preview — 2026-12-02 UTC

Independent host regression suite passed 17/17 (exit 0), including actual WebSocket chair writes and intentional audit failure rollback. Evidence: /var/tmp/commons-c003b-review.SJTs2C/npm-test.log. All 16 export files matched the receipt hash manifest. Isolated release 6e9871f staged at /srv/rsk/commons-preview/releases/6e9871f; separate DynamicUser service commons-preview, separate SQLite state directory, gateway requires Authelia and restricts the preview to raskal. Direct unauthenticated origin returned 403; public-facing private-network preview edge returned 302 to authentication. Existing Commons service remains active and its edge returned 302. Fresh preview baseline chair (1.9, 1.7), revision 0, audit count 0; founder account prebound with display name James and Flight Pilot model. Runtime slice Verified for automated checks; physical iOS gameplay and actual user chair move remain In Progress. Mobile name-entry keyboard issue reported by user; not yet fixed, prebound profile avoids manual entry if session lookup works.

## Human acceptance — 2026-12-02 UTC

James reported moving the chair in the hosted preview. A read-only consistent SQLite transaction independently verified the two events below, their attribution to the intended authenticated reviewer (private mapping checked, not exported), consecutive sequence and revision chain, exact prior and resulting transforms, review environment and final persisted chair equality. PRAGMA quick_check returned ok.

| Sequence | Event ID | UTC occurrence | Revision | Resulting position (m) |
|---|---|---|---|---|
| 1 | 9254300b-8410-4aa4-ac2b-840747f4cecb | 2026-12-02T09:20:06.175Z | 0 → 1 | [-4.16678905487061,0,1.77540981769562] |
| 2 | caf3fe15-8ab6-4825-b5ca-af22faa863c1 | 2026-12-02T09:20:09.635Z | 1 → 2 | [0.560608863830566,0,3.37985563278198] |

C003-B hosted human chair acceptance Verified. Initial baseline was revision 0, position [1.9,0,1.7]. Both preview and existing Commons services remained active. Device/input method not independently established; broader mobile input, unaudited mutation families, production activation, checkpoint and undo remain separate. No live milestone awarded.

## Preview lifecycle — 2026-12-02 13:56 UTC

C003-B human testing is complete; this older hosted build is no longer needed for the next offline implementation contracts. With no established connections on preview port 43121, the temporary commons-preview.service was stopped as requested. Verified inactive and already disabled; production commons.service remains active. The isolated database, two recorded events, release directory and authenticated gateway configuration are retained for later use. No data deletion or live changes.
