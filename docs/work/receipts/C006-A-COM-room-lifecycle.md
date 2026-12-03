# Work receipt — C006-A room lifecycle

**Verified** for the bounded C006-A rehearsal after independent verification below. Tested implementation `df83bb566d81006f041e66d2b504dcf292c531c8` on Linux x86-64 with Node 24.22.1, npm 11.19.1 and Godot `4.7.2.stable.official.ed1daf0bf`. The run used disposable SQLite, capture and export paths and synthetic proxy identities.

| Check | Result |
|---|---|
| Offline regression suite | 39 passed, including all 36 prior tests. Zero failures or skips. Prior upgrade tests used archived C003-B, C003-D and C004 code. |
| Two-client loopback | Verified authentication, Hall presence, chat and chair, Hall egress while seated, fixture presence and movement, snapshot and peer isolation, gated chat/chair/capture requests, rejected unknown exits and stale or repeated visit tokens, room-scoped pose resume and same-character session replacement into Hall. An injected audit failure preserved the source membership and rolled back the pending pose and new visit marker. The same database reopened with the rehearsal off and ordinary Hall chat and capture access. |
| Seal and recovery | Archived C005 created the pre-rehearsal seal. Verified that seal after Hall → fixture → Hall, compared every earlier audit row with the retained prefix, and sealed, recovered and verified the appended stream. The checkpoint retained the linked synthetic Hall capture and the existing partial asset manifest. SQLite and startup-ledger versions stayed at 2. |
| Native Godot headless | Native startup and the loopback scene/session harness passed. The harness tested selector cancellation and traveled from actual Hall to the fixture and back on one authenticated WebSocket. It checked fixture spawn and title, cleared input and placement state, gated controls, and retained camera, UI and Hall instance. Scene extraction preserved all 118 Hall geometry/environment nodes and all original scene subresources. |
| Web export | Godot 4.7.2 release export passed with the matching no-threads template. Browser rendering, browser keyboard, physical phones and controllers remain Unknown. |

## Reproduction

Run root `/tmp/commons-c006-a.HC0tbY`. Start with an empty environment, runner PATH, disposable HOME/TMPDIR/XDG paths and web root, and the loopback proxy exclusions in [RUNNER.md](../RUNNER.md). Populate the archive inputs with `git archive <revision> server client/assets/avatars/catalog.json package.json` and link each archive to the installed `node_modules`. Copy the existing template into disposable `XDG_DATA_HOME/godot/export_templates/4.7.2.stable/`.

- `COMMONS_TEST_C003_B_ROOT` points to the `6e9871fc0fb0695c0c0d60a889cde17e945dc75f` archive.
- `COMMONS_TEST_C003_D_ROOT` points to the `c7115b5723f02d202439d5ae126eef98fbab6b90` archive.
- `COMMONS_TEST_C004_ROOT` points to the `3e134a1c275e9715f56fa38edcc66106cafb9293` archive.
- `COMMONS_TEST_C005_ROOT` points to the `a0429fe8b22927162e8ac827c6a356d6bfa3cb70` archive.
- `COMMONS_TEST_GODOT` points to the pinned Godot executable and enables the loopback harness in `tools/rehearse-c006-a.gd`.

Run `npm --offline test`, `npm --offline run build:web -- <disposable-export-dir>`, and `COMMONS_WS_URL=ws://127.0.0.1:1/world godot --headless --path client --quit-after 120` inside the isolated environment. The Node suite starts the authenticated service on an ephemeral loopback port for the Godot harness.

## Artifact SHA-256

| Artifact | SHA-256 |
|---|---|
| `export/index.html` | `380e0fa4eb063a7c27dfac7e5bd0be2c49efda788dd519b44d9637ae55cfe239` |
| `export/index.js` | `33c94cb3175f3333b82e2a3be5e8e86f77986f0aa2042b1631f6367a4e5bb6ba` |
| `export/index.pck` | `820232c19bde45be0ff494b289808818447927181cc989b3b9a876dd532b9ad3` |
| `export/index.wasm` | `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0` |
| `xdg/godot/export_templates/4.7.2.stable/web_nothreads_release.zip` | `d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0` |
| `test.log` | `45d619bb32cdaa73ed5fb250a80ec990821a09eae39af93660a7c878f8d8d5f1` |
| `build.log` | `11eb61cd57b2e72050991afacc6a8d79e2f227493ca827d7ba0694a408be41ea` |
| `native.log` | `6d1c065383a27c36804949b6ffa4b09714470b112e5dacc0bd5aeb7b9c147c4e` |
| `client/hall.tscn` | `b5a5c67f9125d712fc0d6944e237d3c8c1fcf6d65e259d0ac6f3ee18a5ff5013` |
| `client/hall-room.tscn` | `42d73335d0e07a3d368983106ebfd9bd461b1a22e54de82b80ff150d184f70bf` |
| `client/c006-a-test-room.tscn` | `64ef0c5cf6cadc82fc6b99626952c61017d7f8a778c738f2223cd7b3ff6d1b3f` |

## Upstream decision and limits

The issued contract records the official SceneTree and manual scene-change documentation and the Godot loading demo reference. The headless run verified the selected native scene instancing and subtree operations on the pinned engine. Scene Manager Plus remains a candidate. No upstream code or assets were copied and no package was acquired. The fixture and Hall scene pins are the tracked resources above.

The server switch is `COMMONS_REVIEW_ROOM_REHEARSAL=1` on top of authenticated C005 review configuration. Unset it to return to ordinary Hall behavior. This rehearsal keeps one audit stream, the existing room-scoped pose and visit tables, and ephemeral active membership. Joining or replacing a connection starts in Hall. Fixture chat and chair are gated. Capture HTTP and UI are gated in both rooms during the rehearsal because capture authorization cannot yet follow a room visit through commit. Before extending that coverage, bind chat, capture metadata and asset references to room/layout scope, validate the active visit at capture commit, and extend checkpoint manifests and recovery checks to the additional assets.

C006-B is Blocked on verification of Stephen's exact source revision and dependencies. This run used synthetic rehearsal data and existing Hall assets. Garden import, live access, deployment, push and subsequent contracts were outside the run.

## Independent review — 2026-12-03 UTC

Independently reran the full offline suite with actual archived C003-B, C003-D, C004 and C005 server inputs and pinned Godot 4.7.2 native loopback harness: exit 0, 39 passed, 0 failed, 0 skipped. Evidence: /var/tmp/commons-c006a-review.1klcky/npm-test.log. Native Hall → test room → Hall over one authenticated WebSocket passed. All four primary Web export hashes independently matched the agent receipt; Web export execution itself is the agent's evidence. Implementation whitespace check passed. C006-A Verified for the bounded opt-in transition rehearsal. Fixture chat/chair and all rehearsal capture actions remain gated; actual garden geometry, full multi-room persistence and physical-device/browser play are outside acceptance. Garden archive integrity verified in conversation workspace (see GARDEN-SOURCE-20261202.md); transfer retry still returned DEVICE_VERSION_UNSUPPORTED. No production activation.
