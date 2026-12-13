# COM-scouter-os-v01-20261212 — isolated implementation receipt

**Status: In Progress for Debug's independent acceptance.** ATLAS-CODEX-01 v1. Source checkpoint only, no integration/release decision. Assigned workspace `/lab/commons-scouter-os-impl-20261212`, branch `work/scouter-os-v01-implementation-20261212`, exact base and unchanged HEAD `e13d3b7d07b7a386dd24ee7279db58bc1ac8f026`. Began December 13 00:18 UTC / December 12 Pacific. No commit, push, deployment, live-system access, new dependency, production grant, schema migration implementation or additional agent. Existing dependency link was preserved. Repository tests used disposable SQLite/capture fixtures only, including fixtures named “live”; no incumbent/live database was opened.

Governing [accepted v0.1](../20261212-SCOUTER-OS-v0.1.md), [readiness audit](../20261212-COM-contract-audit.md), [implementation preflight](../contracts/20261212-COM-scouter-os-v01-implementation.md). [Normalized receipt](20261212-COM-scouter-os-v01-implementation.json) records file lists, checks, artifact hashes and unresolved work. Ignored `.review/scouter-os/` contains raw evidence and the exact exported candidate. No physical device was exercised.

## Phase checkpoints

| Phase | Status and delivered slice | Evidence / limits |
|---|---|---|
| A | **In Progress** for acceptance; **Verified** bounded native shell/touch checks. Separate world/launcher/panel ownership; six-entry vertical scrolling launcher collapsed on lower; lowered tap and directional swipes; Tab/Start; WASD/stick nonblocking movement; arrows/D-pad focus; single confirm; hierarchical Back/Close; keyboard/stick/phone/touch rearm; saved launcher entry; protected accent drafts. Remove panel-driven two-arm raise without changing founder assets. | Baseline touch 242/242; final touch 267/267, shell 31/31, embodiment 2898/2898. Mouse drag across actual launcher retains ownership. Both founder hand transforms exercised. Signed-in reported visual defect and rendered fit remain **Unknown**. |
| B | **In Progress** for acceptance; **Verified** native geometry/lock scenarios. Inherited room-scoped chair/bench/passage IDs; real mesh inverse-hull outlines with depth testing; contextual reach/occupancy actions; separate selection, optical lock and innate lock; collision-aware strafe/camera; range/LOS release; no auto-reacquire; central bearing/behind hysteresis/vertical direction; occlusion keeps last observed position. | Targeting 34/34: actual wall occlusion, overlapping chairs, occupied seats, body-vs-orbit LOS, tangential movement, innate provenance, behind jitter and cleanup. Four exact Garden bench CPU queries pass. GPU silhouettes/performance and provisional ranges remain **Unknown**. |
| C | **In Progress** for acceptance; **Verified** bounded synthetic authority/native/bridge fixtures. Direct Camera/P, clean viewport source and capture-layer exclusions; protected preview/Save/Retake/Discard, same-byte retry, Gallery through existing protected capture APIs; nonmodal Scanner and detailed Compendium. Explicit synthetic calibration block/assignment, real navigable route, scan and independently owned durable attached photo per resident. | Five direct capture/bridge/survey/Gallery tests; native synthetic Garden 115/115; actual server handlers exercised with synthetic sockets/HTTP and real disposable SQLite/files, 831 navigable moves, both residents, replay and fresh-process resume. Uploaded fixture image is a known synthetic 1px PNG, **not** a rendered gameplay photograph. Global `CAMERA_RELEASED=false`. |
| D | **In Progress** for acceptance; **Verified** bounded handler/source-arbitration checks. Same paired socket and sequence for semantic actions/chat/legacy axes, advertised capability, action allowlist/rate/replay checks, relay then application/refusal acknowledgement. Explicit main-display action buttons; local priority, phone-neutral timeout, phone-only typing suspension. Raised lens preserves pairing; travel/revoke/disconnect still revoke. | Five direct protocol handler tests plus native semantic/timeout/concurrent-source checks within the 31 shell checks. Pairing and physical devices remain **Unknown**; independent phone Inventory/Navigation browsing remains **Proposed**. |

The synthetic gate requires `COMMONS_SCOUTER_SYNTHETIC=1`, disposable Genesis transmission mode and environment ID `scouter-synthetic-fixture`; live mode is rejected. Scan requires acknowledged, lowered optical equipment and current authorized visit. Only that room offer opts its Web camera into the fixture. The block has explicitly authored synthetic provenance/revision and uses no Shield Stone asset. Existing unique Safe Passage and founder/Garden/Pocket asset revisions are preserved. The specimen is never placed in ordinary room offers.

## Actual checks and environment

Linux `6.17.2-2-pve`, x86-64; Node `v24.22.1`, existing `ws 8.23.1`; Godot `4.7.2.stable.official.ed1daf0bf`. Native tests use the headless dummy renderer. Web target is Compatibility, non-threaded, matching existing template. Godot binary SHA-256 `8d106cbe6144c2dc7e881d61d2429c1a8a76e6b22ef48bd5e48dcf934953f71e`; Web template `d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0`. Toolchain copied from existing local staging, no acquisition. Private preferences/caches/logs remain under ignored mode-0700 `.review/`; synthetic fixtures under workspace scratch or the existing harness's `/tmp/commons-navigation-protocol-*` are disposed by tests.

| Check | Actual result |
|---|---|
| `npm test`, writable TMPDIR and pinned Godot configured | **Blocked**, exit 1: 7 test files pass, `server/world.test.js` fails. No test files skipped. |
| Direct `node server/world.test.js` | 38 tests: 1 passes, 37 fail. Failures are sandbox loopback `listen EPERM` and two sandbox `spawnSync /usr/bin/node EPERM` failures in disposable fixture verification. Exact failed names and traces are in `world-direct-final.log`. Native network/session harness is configured but cannot establish its loopback service. |
| Seven direct offline Node suites | **Verified**, 30 tests pass, zero fail: contracts 5, event log 5, TV launcher 1, interface 3, navigation 6, new capture/survey/Gallery 5, new companion 5. |
| Godot source touch / shell / target / synthetic survey / embodiment | **Verified**: 267 / 31 / 34 / 115 / 2898 checks respectively, zero failures. Logical layout evidence in `artifacts/layout-final.json`. |
| Actual-handler normal / Scouter synthetic protocol harness | **Verified**, exit 0: 534 / 831 real-navigation moves, two players, chat, seats, room travel, durable captures and fresh-process resume. Synthetic in-process adapters, **no** TCP listener or WebSocket upgrade claim. |
| Web release export and patched loader | **Verified**, exit 0; known editor socket-creation denial is logged. Initial export omitted the existing dynamically mounted Garden pack; explicit include filter fixes it. |
| Final exported PCK | **Verified**: touch 267, shell 31, target 34, survey 115; exact Garden probe zero failures; headless startup exits 0. These checks exercise the actual final candidate below. |
| Chromium/browser smoke | **Blocked**, exit 1: pre-existing Playwright Chromium fails at sandbox `shutdown: Operation not permitted`. No page/screenshot or rendering acceptance. |
| Physical iPhone, desktop input, TV/controller, companion | **Unknown**; none exercised. No external controller forwarding. |

Commands were run from the assigned workspace, without escalation. `.review/scouter-os/run-checks.sh` records raw stdout/stderr and actual command exit codes in `check-exits.tsv`; repeated names retain attempt history, with final results in the named logs. Representative exact commands (environment prefixes isolate data and supply existing tools):

```sh
TMPDIR="$PWD/.review/scouter-os/artifacts" COMMONS_TEST_GODOT="$PWD/.review/scouter-os/bin/godot" HOME="$PWD/.review/scouter-os/network-native/home" XDG_DATA_HOME="$PWD/.review/scouter-os/network-native/xdg" timeout 230 npm test
TMPDIR="$PWD/.review/scouter-os/artifacts" COMMONS_TEST_GODOT="$PWD/.review/scouter-os/bin/godot" HOME="$PWD/.review/scouter-os/network-native/home" XDG_DATA_HOME="$PWD/.review/scouter-os/network-native/xdg" timeout 215 node server/world.test.js
TMPDIR="$PWD/.review/scouter-os/artifacts" node tools/scouter-capture.test.mjs
TMPDIR="$PWD/.review/scouter-os/artifacts" node tools/scouter-companion.test.mjs
TMPDIR="$PWD/.review/scouter-os/artifacts" timeout 45 node tools/test-genesis-protocol.mjs
TMPDIR="$PWD/.review/scouter-os/artifacts" timeout 45 node tools/test-genesis-protocol.mjs --scouter
HOME="$PWD/.review/scouter-os/native-final/home" XDG_DATA_HOME="$PWD/.review/scouter-os/native-final/xdg" timeout 45 .review/scouter-os/bin/godot --headless --path client --script "$PWD/tools/test-touch-v2.gd"
HOME="$PWD/.review/scouter-os/native-final/home" XDG_DATA_HOME="$PWD/.review/scouter-os/native-final/xdg" timeout 45 .review/scouter-os/bin/godot --headless --path client --script "$PWD/tools/test-scouter-os.gd"
HOME="$PWD/.review/scouter-os/native-final/home" XDG_DATA_HOME="$PWD/.review/scouter-os/native-final/xdg" timeout 45 .review/scouter-os/bin/godot --headless --path client --script "$PWD/tools/test-targeting.gd"
HOME="$PWD/.review/scouter-os/native-final/home" XDG_DATA_HOME="$PWD/.review/scouter-os/native-final/xdg" timeout 45 .review/scouter-os/bin/godot --headless --path client --script "$PWD/tools/test-scouter-survey.gd"
HOME="$PWD/.review/scouter-os/embodiment-final/home" XDG_DATA_HOME="$PWD/.review/scouter-os/embodiment-final/xdg" COMMONS_UI_EVIDENCE="$PWD/.review/scouter-os/artifacts/layout-final.json" timeout 90 .review/scouter-os/bin/godot --headless --path client --script "$PWD/tools/test-embodiment.gd"
HOME="$PWD/.review/scouter-os/native-final/home" XDG_DATA_HOME="$PWD/.review/scouter-os/native-final/xdg" COMMONS_TOUCH_GARDEN_EVIDENCE="$PWD/.review/scouter-os/artifacts/garden-touch-final.json" timeout 45 .review/scouter-os/bin/godot --headless --path client --script "$PWD/tools/test-touch-garden-v2.gd"
HOME="$PWD/.review/scouter-os/home" XDG_DATA_HOME="$PWD/.review/scouter-os/xdg" PATH="$PWD/.review/scouter-os/bin:$PATH" timeout 100 npm run build:web -- "$PWD/.review/scouter-os/web"
TMPDIR="$PWD/.review/scouter-os/artifacts" timeout 15 node tools/probe-embodiment-browser.mjs
```

PCK checks replace `--path client` with `--main-pack "$PWD/.review/scouter-os/web/index.pck"`; shell/survey additionally set `COMMONS_SCOUTER_WORLD_FIXTURE="$PWD/tools/fixtures/scouter-world.gd"`, touch sets `COMMONS_TOUCH_VISUAL_FIXTURE="$PWD/tools/fixtures/optical-runtime-visual.gd"`. Pack probe uses `tools/check-embodiment-pack.gd`; startup uses `--quit-after 10`. All use isolated `HOME="$PWD/.review/scouter-os/pack-final/home" XDG_DATA_HOME="$PWD/.review/scouter-os/pack-final/xdg"`.

Initial failures are retained: `/var/tmp` EROFS corrected by writable TMPDIR; shell confirm conflict fixed; expected old tap assertions updated to accepted launcher/selection semantics; an equipment-publish queue in the expanded synthetic restart fixture was drained before movement assertions; the missing-Garden PCK probes are `pack-*-missing-garden.log`. No unresolved source/native assertion failure is claimed green by ignoring it. Final socket/browser failures remain Blocked.

## Exact candidate and handoff

Candidate directory: `.review/scouter-os/web/`, no publication. SHA-256:

- `index.pck`: `c50393d935c2f073f1fcc5663afa97399427d0ac48a4c5aa932ad590659b53dc`
- `index.wasm`: `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0`
- `index.js`: `758e5316e01b0dca8f7ed55c658734452cab7bbcfd50d0e89f4444f2294c0efc`
- Unchanged embedded Garden: `cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b`

The normalized receipt and ignored `artifacts/manifest.json` provide the complete changed-file list, source hashes, raw evidence hashes and candidate payload sizes. New Godot source UID sidecars belong with their new scripts/shader. Importer-extracted textures/imports and unrelated generated UIDs are moved to ignored `generated/`, not proposed source. No dependency-link change.

Remaining work: independently rerun full transport and browser tests; inspect actual clean images, outline visibility/thickness/partial occlusion, lock camera and both founders in first/third person; measure mobile performance and actual safe areas/keyboard; accept physical iPhone, desktop, TV/gamepad and phone concurrently. Discovery 12m, acquire 3m, release 3.6m, LOS tolerance 250ms and Q are provisional; physical target/scan/camera/shutter bindings remain Unknown and triggers are unchanged. Synthetic server scan uses authoritative horizontal facing and measured navigation, not production full 3D eye-ray authority. Gallery is an authorized ownership filter/shared inbox, not expanded privacy policy. Native capture remains the existing Web bridge capability; native logical checks do not prove a rendered photo.

Passive Comms/notification/Reply refinement, comprehensive chat draft disposition, broader Navigation map/destination browsing and independent phone read views remain Proposed. Real Shield Stone metadata/placement, joint Garden/art acceptance, signed-in defect reproduction and global gameplay camera release remain gated. Supervisor owns source integration and independent acceptance; this receipt does not authorize deployment. Rollback is to discard/revert this isolated uncommitted candidate after preserving its evidence; no live rollback is required.
