# COM-embodiment-interface-20261206 source receipt

**In Progress** for independent acceptance. The [authorized JSON](../contracts/20261206-COM-embodiment-interface.json) is ATLAS-CODEX-01. Work stayed in `/lab/commons-embodiment-interface-20261206` on `work/embodiment-interface-20261206`, exact base `d9c1c929ff77cd421ed6e8838a155636c1329ef2`. **No commit exists for this pass**. No staging, push, escalation, deployment, live database/service operation, external message or secondary agent. Debug owns independent acceptance, commit and integration. Physical acceptance is separate.

[Requirements/menu matrix](../20261206-EMBODIMENT-MATRIX.md) · [reuse preflight](../contracts/20261206-COM-embodiment-interface.md) · [source input manifest](20261206-COM-embodiment-source-inputs.json).

## Implemented source

- Menus derive size and position from logical safe bounds after layout, with wrapped/scrolling content and a persistent Back/Close footer. Boot/receipt use persistent Continue on the existing acknowledgment path. Removing children no longer calls `review_menu.reset_size()`, which could retain shifted centered offsets. Accent reuses the same bounded surface and restores its editor on close. A new menu closes prior chat focus. Chat Close/Escape returns browser focus to the canvas.
- Ownership selects shared yellow optical controls and player-accent glass across contextual actions, native/DOM chat, menus, loading and touch UI in either physical lens position. Ordinary navigation preserves the hinge; explicit lens/chat/bumper semantics and server progression remain. The shader draws glass/raster/grain beneath text using a non-layout Node2D child, and respects reduced motion. Missing accent resolves to existing Scouter pink / Visor teal, neutral for neutral equipment. No item/model/room ID, grant, identity binding or source model revision changed.
- Touch pads are constructed on every device rather than only when initial primary-pointer detection says coarse. Mobile capability uses native touch, `any-pointer: coarse` or `maxTouchPoints`; meaningful touch input can reveal the already-built controls. Both defaults are circles with circular acquisition bounds, separate fingers, clamped analogue movement, relative look, tap, pressed feedback, cancel and focus/modal neutralization. Arrows require explicit saved choice. Hidden artwork retains input regions. Buttons remain at least 44px high; browser input text is 16px to avoid small-text keyboard zoom.
- CSS dimensions, backing canvas/DPR and 3D scale remain separate. Existing mobile 3D scale .65 is retained; vertical FOV becomes 76° on mobile versus 70° desktop without moving the camera. `window.commonsViewportMeasurement` exposes current browser CSS/backing/DPR/safe bounds and Godot logical/window/scale/FOV information. Motion/audio/tint/touch visibility/layout preferences persist with type/range validation and unavailable-storage fallback; the existing TV motion/audio override remains.
- Actual Pocket 1.7 Text/Symbols bytes, WOFF, license and frozen map are included. Semantic fixed bindings use keyboard/mouse/touch text and device-aware positional gamepad prompts. Last meaningful mapped gamepad is selected; reconnect neutralizes input. Paired Nintendo/Joy-Con positions differ from Xbox; lone/unknown layouts receive positional fallback. Existing glyphs combine with pressed/held/disabled control feedback; no invented candidate PUA. A related static-delivery omission was repaired: the authenticated server now recognizes `.woff` as `font/woff`; GET/HEAD/auth/missing-file regression is added for supervisor execution. No broader static-file extensions or authority changes.
- Local gait now receives realised horizontal speed, fixing `local_avatar.pose(_seated(), 0.0, delta)`. Remote gait uses realised interpolation displacement. Both founders smooth walk/idle/seated changes using their existing scenes. First-person arms rest at the lower outer sides with subtle swing and contextual raise. The `_step_player` seam exposes the existing movement/view/interpolation path for native checks; no new movement authority or camera mode.

## Audit, references and provenance

Read the documentation index/current state/queue, handoff, reuse policy, decisions, controls, first transmission, camera kit, event logging and prior C007/first-transmission/finalisation/Genesis/TV contracts/receipts. The original read-only mobile playtest note adds tight framing and repeated upper-left menu drift, with Scouter not yet physically tested. Its execution-plan SHA-256 is `da11fc77150b2a8b435d8451d45b6cd797eeb09f1518bd3196e014f18ecdf321`.

`PROJECT.yaml` retains the recorded live release and adds the independent source-review checkpoint/evidence. `/lab/atlas/repo` continuity/state locations were inspected and searched without writes; no indexed Commons record was found in that supplied checkout. This is a coverage gap, **not** evidence that Atlas has no other Commons record. Supervisor Atlas reconciliation remains open. Documentation's historical default/source/deployment sections were not rewritten as new acceptance.

| Reference | Exact provenance / rights / decision |
|---|---|
| Pocket UI | Clean read-only `02c5fb2fd776c905cab4ed799e63594d3621762a`; its canonical font handoff resolves via refinement SOURCE-INDEX to local `/lab/assets/fonts/pocket/releases/v1.7`. Original ZIP SHA-256 `933d4a64f3508118614e38e329aabc4bdbbd1442bb5755e9c6ca26d4ea0396fa`. Release SHA256SUMS matches imported files. |
| Pocket Text TTF | `2eac965aeac12f5b6417e426769aa7c2fa9957522b6e2651268ea5b3edd07871` |
| Pocket Symbols TTF | `9e1bad495777c9df753b0791531c66af8d3b9f9d36b9ff69d0479bf61a25dd0d` |
| Pocket web font | WOFF `c936b9578b124000a11e5145f6e94d63b4afc70725b085e7aa2600df22da710d` |
| Pocket rights/map | Embedding/distribution notice retained verbatim; license `5d363554d677f7978dfbcb197936fc3d8d58e396052b7f93d795b2e7a326636e`; frozen map `b9ceb91892ae6aa757354f7a7022c08436caa1f0460909dca405073081a60dcd`. Existing Raskal source rights remain with their owner. No unrelated trademark/art rights inferred. Export includes notice; web output also carries `LICENSE-Pocket.txt`. |
| Refinement boundary | SOURCE-INDEX SHA `58a406f0ca38c1ea773357a20dc2c3be6dd947ad4e19e37477fd9ded7827122d`; INTEROP SHA `5243775afe8257e9b2344a0873e501f81aebdf8a015886941525ab46d38af45f`. These explicitly separate proposed candidate mappings/states. No candidate or concurrent Pocket production edits imported. `/lab/pocket` supplies older briefs, not a Git-pinned font release. |
| Actual Resonance player | `87fc9b692859b2210c5baf885602d9ec3b84cfbf`, `resonance/src/player/integrated-playback-controls.css`, hologram section around lines 630–810. Inspected bytes and committed HEAD both SHA `ed2f8a333d32b310c222ae39afd96f5b0c263b60deeed3b522083d2779415393`. Glass/accent/raster/grain/reduced motion are the reference, not a claim of identical GPU output. No applicable license found: **Reference**, original Godot/DOM drawing, no imported dependency or original source file. Rendered equivalence remains **Unknown**. |
| Garden / Shield | Existing Compatibility pack `cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b` and existing Shield GLB/source manifests unchanged. Final integrated pack probe verifies exact Garden digest and instantiates that scene. No garden redesign, asset substitution or room/camera movement. |

## Measurements and checks

Environment: Linux x86-64, Node `v24.22.1`, installed lock-pinned `ws 8.23.1`, Godot `4.7.2.stable.official.ed1daf0bf`. Existing executable `/var/tmp/commons-build.4xrN1C/godot` SHA `8d106cbe6144c2dc7e881d61d2429c1a8a76e6b22ef48bd5e48dcf934953f71e`; copied existing non-threaded release template SHA `d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0`. No installation/download. All retained data, captures/evidence, generated build files and logs are in ignored mode-0700 `.review/`; installed ws is read through an ignored dependency link. No private data/raw log is added to Git.

| Check | Actual result |
|---|---|
| `node server/contracts.test.js` | **Verified**, 5 tests pass, exit 0. |
| `node server/event-log.test.js` | **Verified**, 5 tests pass, exit 0, disposable SQLite. |
| `node server/tv-launcher.test.js` | **Verified**, 1 test passes, exit 0. |
| `node tools/interface.test.mjs` | **Verified**, 2 tests pass, exit 0: simulated CSS/DPR/backing store distinction, portrait/landscape/keyboard/insets, actual Pocket hashes/map. These are VM simulations, not browser rendering. |
| `npm --offline test` | **Blocked** overall. Bounded final attempt exits 124 after 15 seconds; four offline file jobs report success, `server/world.test.js` is canceled with pending service startup. A separate loopback probe returns `EPERM`. The original unbounded attempt was interrupted (130). No 48/49-test multiplayer success is claimed. The added WOFF HTTP test is syntax-checked but cannot be executed here. |
| Native embodiment harness | **Verified** for the final check count recorded below; no script/runtime errors in final log. Tests actual native menus, source action resolver, input ownership, both founder movement/view/peer interpolation paths, settings reload/type guards, default accent and layering. Peer snapshots and receipt acknowledgment are synthetic, not network progression. |
| Godot native startup | **Verified**, source and exact integrated PCK start headlessly, exit 0. |
| `npm --offline run build:web -- ...` | **Verified**, Hall-only export exit 0. This default preset does not contain the Garden; it is not the integrated acceptance artifact. |
| `sh deploy/build-garden-room-fixture.sh ...` | **Verified**, integrated Web export exit 0 using existing staging/build scripts and exact pack. Export/import logs include denied editor/debug TCP socket creation (`ERR_CANT_CREATE`), not script failures. |
| `tools/check-embodiment-pack.gd` against final PCK | **Verified**, exit 0: embedded Pocket notice/manifest, exact Garden digest and Garden scene instantiation. |
| Chromium / screenshots | **Blocked**: installed Playwright Chromium launch exits 1 (`Target page, context or browser has been closed` in this sandbox). No navigation to live origins, no storage-state/credentials used. No graphics-capable native display/Xvfb command available. No actual rendered screenshot produced or physical device exercised. |
| Static checks | **Verified**, `git diff --check`, Node syntax checks and shell syntax checks. |

The initial native test exposed imported FontFile duplication causing null font-data errors; the source now caches a FontVariation over actual Text/Symbols and the final run has no such errors. The initial VM assertion crossed JavaScript realms and was corrected with an array conversion. A receipt fixture initially expected closure before the server acknowledgment; it was corrected to assert that the existing authoritative acknowledgment is required. Earlier diagnostics remain in private `.review/logs/` and are not presented as final passes.

The native fixture covers 393×852, 852×393, 320×568, short 852×300 and 1152×720. It uses 12px logical margins; JS VM checks separately simulate 47px top/34px bottom insets and a software-keyboard visual height of 430px. Twelve deliberately long Settings choices stress scrolling: for raised Scouter, the measured panel is 300×753 at (46.5,49.5) in portrait and 300×369 at (276,12) in landscape; footer stays contained. Short landscape is 300×276 at (276,12). These are logical headless measurements, **not** observed iPhone pixels.

| Comparison | Baseline / source diagnosis | New source / acceptance limit |
|---|---|---|
| Movement arrows | Only `compact_mobile` creates circles; initial `(pointer: coarse)` false leaves the old arrow GridContainer. It is construction-time logic, not a saved arrow preference in this base. | Build circles unconditionally, capability/meaningful-input visibility; optional saved arrows. Historical physical session's exact detection result **Unknown**. |
| Square look | `touch_pad.gd::_draw()` explicitly draws a rectangle; the source chooses rectangular dimensions. | Circular 100×100 region, relative look, tap and pressed knob. Physical gesture validation **Unknown**. |
| Text/targets | Coarse-detected mode used 13px body / 34px buttons; failed detection used larger desktop typography/padding. | Body 16px mobile /17 desktop, labels minimum 14px, buttons 44px; compact 300px cap and smaller optical padding. Readability is a floor, not indiscriminate shrinking. |
| Mobile FOV | Vertical 70° for all. At aspect 393:852 theoretical horizontal FOV 35.8°; landscape 113.2°. | Vertical 76°; theoretical horizontal 39.6° portrait /118.9° landscape. These are geometric calculations, not rendered comparison evidence. |
| Canvas/DPR | Shell fills CSS viewport; export resize policy 2 and Godot logical scaling already exist; mobile 3D scale .65. | Preserve those boundaries and add inspectable measurements/safe bounds. Actual iPhone DPR, render resolution, appearance and performance remain **Unknown**. |

## Reproduction and supervisor checkpoint

From this assigned worktree, reuse the existing toolchain/dependencies and a disposable root. No production environment is needed:

```sh
export TMPDIR="$PWD/.review/tmp"
export XDG_DATA_HOME="$PWD/.review/xdg"
export XDG_CONFIG_HOME="$PWD/.review/home"
export PATH="/var/tmp/commons-build.4xrN1C:$PATH"
export NO_PROXY=127.0.0.1,localhost,::1
export no_proxy=127.0.0.1,localhost,::1
node server/contracts.test.js
node server/event-log.test.js
node server/tv-launcher.test.js
node tools/interface.test.mjs
COMMONS_UI_EVIDENCE="$PWD/.review/evidence/layout.json" godot --headless --path client --script "$PWD/tools/test-embodiment.gd"
sh deploy/build-garden-room-fixture.sh "$PWD/.review/genesis-web"
godot --headless --main-pack "$PWD/.review/genesis-web/index.pck" --script "$PWD/tools/check-embodiment-pack.gd"
godot --headless --main-pack "$PWD/.review/genesis-web/index.pck" --quit-after 2
```

On an independently authorized review machine with loopback/display available, run `npm test` with the pinned `COMMONS_TEST_GODOT`, then the existing `tools/review-transmission.js` / `tools/rehearse-transmission.gd` against a **fresh synthetic** database and the retained exact Web artifact. The launcher requires a new private `/tmp` directory; it must never point at live state. Run `tools/probe-embodiment-browser.mjs` with an installed Playwright module, then `tools/smoke-browser.mjs` on the disposable origin. Inspect `JSON.stringify(window.commonsViewportMeasurement)` after portrait/landscape/keyboard changes. Capture all menu matrix rows, both founders' first/third-person idle/walk/seated views, hinge positions, multitouch, reconnect, chat focus, held bumper classification and controller prompts. No physical-device compatibility is inferred from synthetic input.

The committed-HEAD `deploy/package-review.sh` intentionally cannot package this uncommitted pass. Use the working-copy fixture builder for this artifact; supervisor commits only after independent review, then prepares the reviewed package. Retain exact tested bytes because prior Godot receipts already identify imported-scene serialization variability. Source/artifact manifests identify this result; they do not claim deterministic clean-build byte equality.

Remaining work: independent source review; HTTP/font and full isolated multiplayer/profile/progression checks; graphics/GPU shader compilation and performance; rendered typography/glass/arms/seating comparison; actual iPhone rotation, safe areas, keyboard and multitouch; physical gamepad/paired and single Joy-Con behavior; Stephen's unchanged Garden/travel presentation acceptance; supervisor Atlas reconciliation. Existing physical streaming forwarding and future camera/drone systems remain excluded/separate. No deployment decision is made by this receipt.

## Final evidence ledger

Final native run: **2,957 checks, 0 failures**, exit 0; no `ERROR`/`SCRIPT ERROR` in `.review/logs/embodiment-final.log`. The additional bounds checks cover travel loading, native chat, contextual label width and two-dimensional 44px minimum targets. Loading's inherited fixed progress-bar minimum was removed so a resized narrow window can actually fit. Native chat has an explicit Close/Escape path. The final direct offline Node total is **13 tests passed** (5 contracts + 5 event/audit + 1 TV + 2 interface), distinct from the socket-blocked full-suite attempt. Source and exact packaged startup plus exact packaged Garden probe exited 0. The full new HTTP font regression still requires the supervisor's socket-capable run.

Private evidence: `.review/evidence/layout.json` has the full measured panel matrix; `.review/logs/` has commands' output/exit files and retained earlier diagnostics. `.review/genesis-web/` is the integrated Web artifact; `.review/web/` is only the earlier Hall export. Generated Godot import byproducts for unchanged Shield/Garden resources were removed from the source diff after testing; the original GLB/pack bytes and tracked manifests were untouched. Review build caches remain ignored.

### Separately reported inherited work

- Physical Apple TV/controller forwarding remains the earlier independently blocked workstream and was not operated here.
- The broader camera spec's collision-aware third-person boom remains separate: the existing runtime still clamps its original offset to room bounds. This pass changes intended mobile FOV and avatar presentation, not that camera mechanic.
- Canonical editable Genesis convergence, resident Garden/travel acceptance, clean rendered capture review and actual device acceptance remain prior open gates. The Hall-only default export is intentionally not the complete Garden package; use the existing integrated fixture builder as above.

### Exact retained artifact and source inputs

Input manifest SHA-256: `5d4ed613a6da36e693fc854ad52bc835f5b5ce8893c229d3db50a129638e159c`. It hashes 45 changed source/specification inputs and all retained Web payload files; the receipt and manifest are excluded from their own content hash cycle. Full Web SHA256SUMS hash: `dcd2eb7ea11f14d15d37c6935b6d7f0559ddfec72fb0dcf0bedb8af4438b2074`.

| Payload | Bytes | SHA-256 |
|---|---:|---|
| `index.pck` | 45056592 | `9ff298eaf59763886e1115c851354f6148aeb979aa712d5570539325a4072094` |
| `index.wasm` | 39514754 | `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0` |
| `index.js` | 279896 | `758e5316e01b0dca8f7ed55c658734452cab7bbcfd50d0e89f4444f2294c0efc` |
| `PocketTextReview-Regular.woff` | 11540 | `c936b9578b124000a11e5145f6e94d63b4afc70725b085e7aa2600df22da710d` |

Exact changed files (including this receipt and the manifest; no staged files):

```text
.gitignore
PROJECT.yaml
client/assets/pocket/actions.json
client/assets/pocket/v1.7/LICENSE.txt
client/assets/pocket/v1.7/PocketSymbolsReview-Regular.ttf
client/assets/pocket/v1.7/PocketSymbolsReview-Regular.ttf.import
client/assets/pocket/v1.7/PocketTextReview-Regular.ttf
client/assets/pocket/v1.7/PocketTextReview-Regular.ttf.import
client/assets/pocket/v1.7/PocketTextReview-Regular.woff
client/assets/pocket/v1.7/PocketTextReview-Regular.woff.import
client/assets/pocket/v1.7/controller-map.json
client/assets/pocket/v1.7/manifest.json
client/avatar.gd
client/export_presets.cfg
client/first_person_hands.gd
client/input_prompts.gd
client/input_prompts.gd.uid
client/interface.gd
client/optical_glass.gdshader
client/optical_glass.gdshader.uid
client/touch_pad.gd
client/web/chat.css
client/web/chat.js
client/web/display.js
client/web/shell.html
client/world.gd
deploy/build-garden-room-fixture.sh
deploy/build-web.sh
docs/CAMERA-KIT.md
docs/CONTROL-PRESETS.md
docs/CURRENT-STATE.md
docs/DECISIONS.md
docs/EXECUTION-PLAN.md
docs/FIRST-TRANSMISSION.md
docs/README.md
docs/work/20261206-EMBODIMENT-MATRIX.md
docs/work/contracts/20261206-COM-embodiment-interface.json
docs/work/contracts/20261206-COM-embodiment-interface.md
docs/work/receipts/20261206-COM-embodiment-interface.md
docs/work/receipts/20261206-COM-embodiment-source-inputs.json
package.json
server/index.js
server/world.test.js
tools/check-embodiment-pack.gd
tools/interface.test.mjs
tools/probe-embodiment-browser.mjs
tools/test-embodiment.gd
```
