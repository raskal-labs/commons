# ATLAS-CODEX-01 · embodiment interface v2 receipt

**In Progress** for independent supervisor acceptance. Executed December 7 Pacific / December 8 UTC 2026 in `/lab/commons-embodiment-interface-v2-20261208`, branch `work/embodiment-interface-v2-20261208`, exact base and unchanged HEAD **`bc167a8626154b94518957549276c9e446709d41`**. Implementation is uncommitted. No escalation, secondary agent, dependency installation, final art authoring, live operation, commit, push, integration or deployment. Supervisor owns independent regression, B reconciliation and acceptance.

[Contract/preflight](../contracts/20261208-COM-embodiment-interface-v2.md) · [requirements matrix](../20261208-EMBODIMENT-MATRIX.md) · [B asset interface](../20261208-EMBODIMENT-ASSET-INTERFACE.md). The supplied schema-version-1 JSON work order controls scope. The prior supervisor's **51/51** baseline is an input, not this run's full-suite result.

## Result

Default mobile now has the existing left circular analogue pad and relative drag anywhere in unobstructed world view. Gesture starts run after GUI dispatch, then retain finger ownership through release/cancel. A 12 logical-pixel threshold separates jitter/tap from look; release stops look. A quick release on the same reachable visible chair/bench/stone proposes its existing safe action. Empty taps, holds, changed/out-of-range targets, occluders and canceled touches do nothing. No new contextual radial is justified for these single-action walking targets. The existing communications/camera hold paths remain gated as before. The old Act/View strip stays hidden; View remains available inside Settings, and seated Stand stays visible. Optional arrows and right-circle rate look remain selectable and persist locally.

The post-receipt optical glyph uses an accent-backed compact visual inside a **56×48** logical safe-area hit region. Tap toggles the root menu; only tab-origin vertical gestures lower/raise the lens (24px threshold, 1.25× vertical dominance). A root-menu tap can close it, but swipes cannot mutate lens state through a modal. Other modals, chat, travel, photo ownership and focus/cancel take precedence. Root menu layout reserves the tab area. No acquisition, acknowledgment, future function or server mutation path is added. Shared chat/menu/Settings/Inventory remain usable with the raised lens; touch selection, keyboard T and gamepad LB Chat preserve the current lens state.

The common checkpoint's 76° mobile FOV, viewport diagnostics, font/Pocket 1.7 assets, menu scrolling/sizing, safe-area calculations and founder animation/first-person relaxed framing are retained. Art/catalog/GLB/scene files, Garden source and server/auth/profile/progression code have no tracked changes. The independent wearable scene seam mounts under an optional `Upper/OpticalSocket` and calls `set_lens_state("off"|"raised"|"lowered")`; scene geometry/hinge belongs to B. Item ID, semantic name and revision identify the mounted visual. The checkpoint geometry remains the fallback. Both founders' IDs, scales, eye heights and paired hand/body revisions are documented unchanged.

## Actual checks

Environment: Linux x86-64, Node **24.22.1**, existing lock-pinned **ws 8.23.1**, Godot **4.7.2.stable.official.ed1daf0bf**, Compatibility renderer and matching existing non-threaded Web release template. Toolchain and dependencies were read from the authorized locations; the Web template was copied into disposable `.review/xdg`. All data, native user preferences, browser scratch, build staging, captures/evidence and raw logs are disposable under ignored mode-0700 `.review/`. No private profiles or live data were opened.

| Check | Actual result and evidence |
|---|---|
| Four direct offline Node files with `--test-isolation=none` | **Verified**, **14 tests / 0 failures**, exit 0; `.review/logs/offline-tests.log`. Includes the existing 13 offline tests plus exact source/runtime bench identity/transform regression. |
| Full `npm --offline test` | **Blocked**, bounded at 45s, timeout exit **124**. Four file jobs pass; `server/world.test.js` is canceled while waiting for startup. Direct disposable loopback probe returns **EPERM**, exit 1 (`.review/logs/loopback.log`). `.review/logs/node-tests.log` retains the attempt. This attempt preceded the additional bench data test: final candidate has the original 51 Node cases plus one, not a claimed 52-case pass. |
| Native v2 touch fixture | **Verified**, **170 checks / 0 failures**, exit 0; `.review/logs/touch-v2-final.log`. Uses actual `Input.parse_input_event` through native dispatch, not direct gesture-helper calls. Two semantic taps and 48 tab actions observed. |
| Inherited native embodiment fixture | **Verified**, **2,952 checks / 0 failures**, clean final exit 0; `.review/logs/embodiment-final-clean.log`, logical measurements `.review/evidence/layout.json`. Five obsolete direct right-pad helper checks were replaced by the new native event fixture; the remaining menu/avatar/gait/settings/glyph/receipt cases remain. |
| Authored Garden bench query fixture | **Verified** for **four CPU-adapted bench queries plus four inert-floor checks**, exit 0; `.review/logs/garden-touch-final.log`, `.review/evidence/garden-touch.json`. Exact existing Garden meshes plus existing original PR2 placement matrices, no geometry edits. See headless limitation below. |
| Integrated Web export | **Verified**, final `deploy/build-garden-room-fixture.sh` exit 0; `.review/logs/web-export-final.log`. Existing Hall-only Web preset is not misrepresented as the integrated Garden artifact. Export/import logs contain denied editor/debug TCP socket creation (`ERR_CANT_CREATE`); no script parse/compile error. |
| Final exact PCK touch fixture | **Verified**, **170 checks / 0 failures**, exit 0; `.review/logs/pack-touch-v2-final.log`. Includes the Settings View preservation and synthetic independent wearable API, using only an external development fixture script. |
| Final exact PCK source/Garden probe | **Verified**, exit 0 and zero probe failures; `.review/logs/pack-check-final.log`. Pocket notice/manifest, exact embedded Garden digest and scene instantiation checked. The same eight CPU-adapted Garden bench/floor checks also pass against the final PCK (`.review/logs/pack-garden-touch-final.log`). |
| Native engine source and final PCK startup | **Verified**, headless `--quit-after 2`, exit 0; `.review/logs/source-startup-final.log`, `.review/logs/pack-startup-final.log`. No standalone Linux binary export was produced: repository config supplies only Web and the authorized templates supply only Web release. |
| Chromium startup | **Blocked**, existing Playwright launch exits 1 (`Target page, context or browser has been closed`), `.review/logs/browser-probe.log`. No navigation, authenticated profile, screenshot, browser gameplay or HTTP upgrade pass claimed. |
| Static/preservation checks | **Verified**, `git diff --check`, Node test syntax, unchanged tracked server/assets/founder/Garden/first-person animation files. Exact source input and payload hashes are in the adjacent manifest. |

Native fixtures simulate logical **393×852, 852×393, 320×568, 852×300, 1152×720** surfaces. They exercise repeated menu/rotation cycles, simultaneous movement/look, origin retention, tap/drag/hold/cancel, actual chair/stone triangles, seated table stone access, occlusion/reach, safe margins, tab direction/diagonal/cancel/world-origin behavior, modal precedence, saved alternatives, keyboard/gamepad view/chat and focusable tab confirmation. Native margins are 12px; the existing separate VM tests simulate **47px top / 34px bottom** safe insets and software-keyboard height. These are synthetic measurements, not iPhone pixels or physical controller acceptance.

The dummy RenderingServer returns identity when reading uploaded court MultiMesh instance transforms. The unadapted exact-Garden query investigation failed for that reason and is retained in private debug logs. The focused Garden fixture supplies the exact existing four bench placement arrays to the CPU metadata seam without changing uploaded render data; its observed Linux headless query times were approximately **4.6–8.3ms**. That validates semantic geometry math with known transforms, **not** GPU readback, graphical occlusion, rendered bench appearance or mobile query cost. Production uses engine instance transforms (or source-owned CPU placements when present); graphical acceptance remains **Unknown**.

Intermediate diagnostics are retained, including a local/global tab-coordinate bug, the headless default 64×64 fixture viewport, explicit raw joypad confirmation mapping and a cleanup-order mistake that temporarily removed generated GLB import metadata before a native rerun. Metadata was restored and the clean final runs above supersede those attempts. Final review also constrained Garden Sit classification to the four pinned bench mesh names so floor within a bench volume cannot act. A native exit code alone is not treated as success: final native logs must also have their success marker and no script/runtime errors. Generated import byproducts are archived under `.review/import-byproducts/` after final source checks, rather than presented as art changes.

## Exact artifact

Final integrated Web directory: **`.review/genesis-web-final/`**. Earlier `.review/genesis-web/` and earlier logs are superseded. These are review artifacts, not deployed files. Source and full payload inventories are in [source inputs](20261208-COM-embodiment-v2-inputs.json); the manifest excludes itself and this receipt from its hash cycle. Manifest SHA-256: `b2b33a5af5c293aea2cb7e84f41e257014d9a18d34c8a6a0574fbe16d6ae3a89` (25 source inputs, 31 Web payload files).

| File | Bytes | SHA-256 |
|---|---:|---|
| `index.pck` | 45071152 | `9e3865b6a4b0a041340c87ff9838b9f0c537ed38889a85b528b87bf22e972a18` |
| `index.wasm` | 39514754 | `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0` |
| `index.js` | 279896 | `758e5316e01b0dca8f7ed55c658734452cab7bbcfd50d0e89f4444f2294c0efc` |

Godot executable SHA-256: `8d106cbe6144c2dc7e881d61d2429c1a8a76e6b22ef48bd5e48dcf934953f71e`. Existing Web template SHA-256: `d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0`. Embedded unchanged Garden pack: `cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b`. Final PCK hash above includes the View preservation and bench-versus-floor classification rebuild; the machine-readable manifest is authoritative for all payload bytes.

## Reproduction and remaining work

Use only disposable data/user directories and the pinned tools. Before source-native checks, run the headless editor import so the unchanged GLB's generated loader metadata exists; those byproducts are deliberately not authored art or tracked changes. Reuse the existing Web template under the disposable XDG data tree. No dependency installation is needed.

```sh
export TMPDIR="$PWD/.review/tmp"
export XDG_DATA_HOME="$PWD/.review/xdg"
export XDG_CONFIG_HOME="$PWD/.review/home"
export PATH="/var/tmp/commons-build.4xrN1C:$PATH"
node --test --test-isolation=none server/contracts.test.js server/event-log.test.js server/tv-launcher.test.js tools/interface.test.mjs
godot --headless --editor --path client --import
COMMONS_UI_EVIDENCE="$PWD/.review/evidence/layout.json" godot --headless --path client --script "$PWD/tools/test-embodiment.gd"
godot --headless --path client --script "$PWD/tools/test-touch-v2.gd"
COMMONS_TOUCH_GARDEN_EVIDENCE="$PWD/.review/evidence/garden-touch.json" godot --headless --path client --script "$PWD/tools/test-touch-garden-v2.gd"
sh deploy/build-garden-room-fixture.sh "$PWD/.review/genesis-web-final"
COMMONS_TOUCH_VISUAL_FIXTURE="$PWD/tools/fixtures/optical-runtime-visual.gd" godot --headless --main-pack "$PWD/.review/genesis-web-final/index.pck" --script "$PWD/tools/test-touch-v2.gd"
godot --headless --main-pack "$PWD/.review/genesis-web-final/index.pck" --script "$PWD/tools/check-embodiment-pack.gd"
```

Supervisor must independently rerun the full Node suite with the pinned Godot in a permitted disposable relay; check both WebSocket upgrades and font/HTTP delivery; verify graphical/native/browser targeting (especially Garden instances and tap-time query cost), real safe areas, OS edge gestures, keyboard/rotation/multitouch, chat focus and physical gamepads. B's actual exact revisioned assets must pass the documented socket/state contract in a separate reconciliation run. No physical device was exercised. Garden/travel artistic acceptance and prior TV input-forwarding blockers remain separate. No integration or deployment decision is made here.
