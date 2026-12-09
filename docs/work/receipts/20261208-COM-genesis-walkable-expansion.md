# ATLAS-CODEX-01 · Genesis walkable expansion receipt

**In Progress** for Debug's independent acceptance. **Verified** for the bounded offline implementation, exact packed-source extraction and isolated candidate described here. Executed December 8, 2026, in `/lab/commons-genesis-walkable-20261208`, branch `work/genesis-walkable-expansion-20261208`, unchanged HEAD/base **`d9c1c929ff77cd421ed6e8838a155636c1329ef2`**. Changes are **uncommitted**. No escalation, dependency install, secondary agent, commit, push, deployment, live operation, live database/capture read, source-pack replacement or other-worktree edit occurred. Supervisor owns integration and independent acceptance.

[Contract/preflight](../contracts/20261208-COM-genesis-walkable-expansion.md) · [map](../20261208-GENESIS-WALKABLE-MAP.svg) · [geometry evidence](20261208-COM-genesis-walkable-geometry.json) · [route evidence](20261208-COM-genesis-walkable-routes.json) · [input/payload manifest](20261208-COM-genesis-walkable-inputs.json) · [interface-v2 guidance](../20261208-GENESIS-WALKABLE-INTEGRATION.md).

## Supported ground and closed regions

The final candidate permits **36,076 connected 0.25 m cells = 2,254.75 m²**. Necessary outer bounds are **−35.75 < X < 35.75 m; −35.25 < Z < 34.5 m**. Those bounds do **not** authorize their rectangle: the green mask in the map, and its exact `navigation-v1.json`, define the allowed region and holes. A point on/within 25 micrometres of a grid edge needs every touching cell open, preventing corner squeezing and absorbing native float rounding conservatively.

The grid origin is **(−36, −35.5)**, spacing **0.25 m**, **288 × 284 cells**, **289 × 285 height vertices**. Its extent comes from the actual packed `Moss_cushions` mesh, not a chosen free-walking radius. The exact current scene contains detailed court/path meshes and moss banks, a **19 m** stone ring, and a separate **236 × 236 m** distant floor/ridge backdrop. The standalone manifest's **89 m** walking radius is a controller setting; the older moss domain's approximate **±36 m** extent is only a sampling domain. The prior authoritative multiplayer boundary was **±7 m**, with client prediction at **±6.98 m**. The earlier fixture retains those original files and behavior.

The compiler requires complete projected triangle-union support for each detailed-ground cell. The separately measured distant floor can fill only ≤**0.5 m** seams beside that detail (paver joints and moss edges), and must itself cover the whole seam cell. It never authorizes the whole floor or the 89 m radius. Shared corner heights are then checked for finiteness, **30° maximum slope** and **0.18 m maximum cell rise**. The two measured moss faces above 30° are explicitly closed before connectivity; the seam floor cannot reopen them. Missing floor never becomes zero height. The final height range at reachable cell centres is **−0.02…0.34921 m**. Against **1,402,784** source-plane samples and clipped triangle vertices, measured grid error is **4.15 cm above / 4.65 cm below** the source; the compiler rejects a measured error over **5 cm**. This is an approximation measurement, not a graphical foot-contact acceptance.

Physical clearance uses the actual transformed source faces/bounds, **0.22 m player margin** plus conservative cell overlap and **2.2 m vertical clearance**. Obstacles include standing/fallen stones, arch posts/bases/crosspieces, full bench components, spring mouth, rocks, low tree bark/trunks/branches and the six ground-light fixtures created by the evening scene. Meshes are clipped through 3 m above the origin before obstacle projection, safely above the highest supported ground plus player clearance. Solid objects above **4 cm relative to the cell floor** block movement; floor-height decorative trim is tolerated. Soft leaves, flowers, sedge, ivy and thin woody runners remain non-solid. Triangle/bounds overestimation can close extra space; it does not permit cutting through the measured solid footprint.

Pool/water/coping (2.52 m source pool exclusion plus margin), spring, non-walkable objects, distant ridges, detail gaps beyond seam reach, unsupported terrain, steep/discontinuous cells and **2,126 otherwise-safe disconnected cells** remain closed. There are no replacement barriers or terrain/appearance edits. Graphical evidence was unavailable; the conservative detail/seam rule is the evidence boundary, not Stephen's artistic acceptance.

Examples of actual low-solid extents are recorded in geometry evidence: Stone 1 spans X **−0.9714…0.9778**, Z **18.3266…19.6766 m**; Stone 16 spans X **−1.1684…1.1126**, Z **−20.0553…−17.9449 m**. The southeast bench's upper component spans X **−0.54515…0.90941**, Z **3.15486…3.79560 m**, rather than relying solely on the old approximate seat rectangle. All eight existing paired seat IDs still have a valid reachable standing approach.

## Reproducible routes

From the existing arrival **(0.93, 5.42)**, cell-by-cell routes pass to these measured endpoints; the complete points and sampled height ranges are in `.review/evidence/parity.json` and are checked by Node and the native/PCK fixture:

| Route | Endpoint X, Z (m) |
|---|---|
| East / west ring access | (20.875, 0.125) / (−20.875, −0.125) |
| North bank | (−0.125, −27.875) |
| South bank, with detour | (4.375, 27.875) |
| Northeast / southwest bank | (24.875, −19.875) / (−24.875, 19.875) |
| East path | (19.875, −3.875) |
| Northwest path | (−16.625, −12.625) |
| South path | (1.625, 20.625) |

Four of eight measured annular sectors also have valid routes constrained to radius **16…26 m**, so the tests cannot pass by taking a shortcut through the court. Sectors **0, 3, 5, 6** pass; **1, 2, 4, 7** have no connected supported route within that annulus and require a court detour. The map marks the passing sectors in pink. A complete circular ring walk is **not** claimed. Broader floor-only connections require graphical/source acceptance before any further expansion.

## Source and authority

`tools/extract-genesis-navigation.gd` mounts the SHA-verified pack and instantiates the exact `summer_evening_review.tscn`. It reads original mesh templates **before** the scene converts them to GPU MultiMeshes; instance transforms come from the same pack's `instances.json`, not dummy renderer readback. Forest transforms come from the packed forest's own CPU placement metadata, including its parent transform. It separately starts the scene to extract its six static evening fixtures, excluding animated fish from compiler inputs. Two independent full extractions and compilations produced byte-identical outputs; a final extractor check also matched.

- Unchanged pack SHA-256: **`cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b`**.
- Packed instance-manifest SHA-256: **`edfb3e53070df6a20f2c3f299455f6adab430679dfa00324c3cecc971d09e3c7`**.
- Disposable geometry NDJSON SHA-256: **`f8b1a52a9265ced2e6ea43d4a3dc5c26099a5d8c62936c0d61b2d199e3844a15`**.
- New `genesis-walkable-1` navigation SHA-256: **`e10267632b74a165f7831f59be43678d842268f7ea57544b6e7c0ebea57396fa`**.

The data is derived from Stephen's exact artwork; no upstream executable code or new dependency was imported. Existing source/art attribution and source-pack manifests remain unchanged. The compiler inspected **1,483 mesh instances**, retained **25,144** suitable detailed-ground triangles plus **128** floor-seam triangles and rasterized **38,504** conservative obstacle boxes. Runtime uses only the compiled mask/heights, not those mesh arrays.

Node's Genesis room owns acceptance, finite heights and every crossed segment interval, including grazing edges/corners. Invalid coordinates, water/objects, holes, disconnected regions, segments over **0.8 m** and excess movement credit are rejected. A server-monotonic token budget preserves **3.6 m/s** speed with a bounded **0.8 m** burst; credit follows the stable character across socket replacement. Godot prediction uses the same data, triangulation and exact cell-crossing checks and samples elevation immediately. No client Y, timestamp or claimed navigation revision grants authority. Legacy Hall/fixture movement remains on its old branch.

The room stays **`genesis-garden` / `server-export-1-compatibility`**; no authored revision, identity, seat ID or saved-pose key is replaced. `roomOffer` adds a separate navigation revision/SHA; the new client refuses a missing or different offer. Unknown passage-stone ground also fails closed. Existing saved poses are retained and revalidated with the existing safe-spawn path. Poses newly inside a measured blocker/closed cell use the old arrival fallback rather than being erased. All three existing Garden arrivals, eight bench approaches and Safe Passage stone are supported. Sit/stand still reserves the existing paired seats and restores the server-recorded standing pose; travel/chat/capture logic and audit transactions are preserved.

## Actual tests and environment

Linux **6.17.2-2-pve x86-64**, Node **24.22.1**, existing lock-pinned **ws 8.23.1**, Godot **4.7.2.stable.official.ed1daf0bf**, matching non-threaded Web release template. No dependency installation or network download. Godot SHA-256: `8d106cbe6144c2dc7e881d61d2429c1a8a76e6b22ef48bd5e48dcf934953f71e`; template SHA-256: `d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0`. Data, native preferences, browser scratch and raw logs are ignored/private under `.review/` or fresh synthetic `/tmp/commons-navigation-protocol-*` directories. Protocol scratch is removed after checks.

| Check | Actual result |
|---|---|
| Exact extraction + independent repeat compilation | **Verified**: byte-identical NDJSON and navigation; final parent-transform extraction also matches. `.review/logs/extract*.log`, `generate*.log`; full inventory in `.review/evidence/navigation-inventory.json`. |
| Final direct offline Node files | **Verified**, **17 tests, 0 failures**, exit 0: existing contracts/event/TV files plus six new navigation regressions. Covers every reachable cell's finite/slope/connected properties, actual-source pin, invalid values, pool/stone/bench/spring/bounds, all eight seat approaches, saved spawn validation, narrow-hole/corner/edge/long-step rejection and stable-character speed credit. `.review/logs/offline-tests-final.log`. |
| Full `npm --offline test` | **Blocked**, bounded to **45 s**, timeout exit **124**. Four file jobs complete; `server/world.test.js` is canceled pending startup. Direct loopback probe returns **EPERM**, exit 1. `.review/logs/node-full-final.log`, `loopback.log`. The final extra stable-credit case passes in the direct suite; no full-suite pass is claimed. Final repository has 54 cases, including 37 in the transport-dependent world file. |
| Real server handlers + disposable SQLite | **Verified**, **534** valid movement updates across two players; peer sync beyond the old clamp, adversarial/long/blocked/stale/burst rejection, seated movement rejection, stand restore, chat, capture authorization, expanded-pose reconnect, Hall–Garden roundtrip, identity continuity and audit writes. Fresh child process reopens the same synthetic DB, resumes the second player's expanded pose, and verifies persisted capture bytes. Both source and staged candidate runtime pass; `.review/logs/protocol-final.log`, `candidate-protocol-final.log`. |
| Source native navigation/client fixture | **Verified**, **18,240 checks / 0 failures**, exit 0. Includes 4,000 seeded parity pairs, grid-edge sweeps, all nine routes, four annular sectors, two actual client scenes, prediction/elevation outside the court, correction, seat/stand and Hall restoration. `.review/logs/native-navigation-final.log`. |
| Actual final Web PCK navigation/client fixture | **Verified**, same **18,240 checks / 0 failures**, exit 0. Loads the embedded exact pack and navigation; `.review/logs/pack-navigation-final.log`. |
| Integrated Web release export | **Verified**, exit 0, `.review/logs/build-web-final.log`. Editor/debug socket creation logs `ERR_CANT_CREATE`; no script parse/compile error. This uses the integrated Garden build helper, not a Hall-only export. |
| Final native source and actual PCK startup | **Verified**, `--headless --quit-after 2`, both exit 0, `.review/logs/native-startup-final.log`, `pack-startup-final.log`. No standalone native binary was exported; the available release template is Web. |
| Isolated Chromium launch | **Blocked**, exit **133**, fatal sandbox-host `shutdown: Operation not permitted`. `.review/logs/browser.log`. No browser page, route, WebSocket upgrade, rendered scene or screenshot pass is claimed. |
| Preservation/static checks | **Verified**: `git diff --check`; exact unchanged pack/fixture/art manifests; other-worktree input hashes retained; no authored terrain/avatar/UI asset changes. Import byproducts archived separately after final native checks. |

The in-process server fixture intercepts `http.listen` and supplies synthetic socket/message and HTTP events to the **actual server code**. Its startup log's simulated port is not a real listener. This verifies handlers, authority and persistence, **not** TCP, HTTP parsing, WebSocket framing/upgrade, network timing, gateway access or a browser. Two native scenes are also synthetic clients, not human/device play. **No physical device was exercised.**

The compiled JSON is about **651 kB** (82,365 height vertices plus mask). A warmed Node batch of 100,000 synthetic segment checks took about **66 ms**, approximately **0.66 µs/check**, on this runner; `.review/evidence/performance.json` records the measured batch. Runtime work is bounded to the segment's crossed cells; no per-move mesh scan or path search. This is not mobile/browser/rendering performance evidence. Geometry compilation is offline and its larger NDJSON/inventory are not shipped in the Web client.

## Candidate, reproduction and rollback

Isolated review candidate: **`.review/candidate/`**, with integrated **`web/`**, staged **`runtime/`**, source-change bundle and byte inventories. It is built from the uncommitted working tree and must not be labelled as an unchanged build of its base commit. The existing `deploy/package-review.sh` archives committed HEAD; its navigation-copy fix is prepared, but that script was not used to mispackage this uncommitted work.

| Final Web file | SHA-256 |
|---|---|
| `index.pck` | `07c145ddb5c480643b33d7504c32e4825d11375694e2dfb9f4c4917b1a1d1309` |
| `index.wasm` | `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0` |
| `index.js` | `758e5316e01b0dca8f7ed55c658734452cab7bbcfd50d0e89f4444f2294c0efc` |

Reproduce within this workspace, with disposable data/configuration only. `node_modules` during the run was a temporary link to the authorized baseline's existing offline dependency tree at `/tmp/commons-mobile-release/d9c1c929ff77cd421ed6e8838a155636c1329ef2/runtime/node_modules`; it was removed after checks. Recreate that link if needed; do not install dependencies. Keep matching existing Web templates in `.review/xdg/godot/export_templates/4.7.2.stable/`.

```sh
export XDG_DATA_HOME="$PWD/.review/xdg"
export XDG_CONFIG_HOME="$PWD/.review/home"
export TMPDIR="$PWD/.review/tmp"
export PATH="/var/tmp/commons-build.4xrN1C:$PATH"
godot --headless --editor --path client --import
godot --headless --path client --script ../tools/extract-genesis-navigation.gd -- "$PWD/.review/evidence/geometry.ndjson"
node tools/generate-genesis-navigation.mjs .review/evidence/geometry.ndjson client/genesis-release/navigation-v1.json .review/evidence/navigation-inventory.json
node tools/report-genesis-navigation.mjs .review/evidence
node --test --test-isolation=none server/contracts.test.js server/event-log.test.js server/tv-launcher.test.js server/genesis-navigation.test.js
node tools/test-genesis-protocol.mjs
godot --headless --path client --script ../tools/test-genesis-navigation.gd -- "$PWD/.review/evidence/parity.json"
sh deploy/build-garden-room-fixture.sh "$PWD/.review/candidate/web"
godot --headless --main-pack "$PWD/.review/candidate/web/index.pck" --script "$PWD/tools/test-genesis-navigation.gd" -- "$PWD/.review/evidence/parity.json"
```

**Rollback:** no live change exists to roll back. The supervisor can discard this isolated candidate or reverse its source changes as one unit, including navigation, server/client readers, offer metadata and packaging. Any future authorized promotion should preserve the prior complete matching server/Web pair and the normal restorable checkpoint first. Restore that pair together if needed. Old code's saved-spawn validator rejects expanded poses outside its central court and chooses its existing safe arrival; preserve the saved records and identities, without a destructive migration/reset. Keep Stephen's original pack and earlier fixture byte-for-byte in either release.

**Unresolved / Unknown:** independent Debug acceptance; full socket-capable Node suite and packaged two-client transport rehearsal; real browser/GPU/physical-device play, chat/capture/input/performance and terrain foot-contact review; combined interface-v2 integration and gesture/occlusion checks; joint graphical judgment of the closed detail gaps and any future broader terrain. No automatic opening of those areas, no deployment and no integration decision is made by this worker.
