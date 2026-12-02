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
