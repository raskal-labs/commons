# COM-founder-embodiment-art-20261208 — candidate receipt

**In Progress: source/assets prepared; independent and resident acceptance pending.** Governing work order: user-supplied JSON `ATLAS-CODEX-01`; [preflight and boundary](../contracts/20261208-COM-founder-embodiment-art.md). Executed December 7 Pacific / December 8 UTC in `/lab/commons-founder-embodiment-art-20261208`, branch `work/founder-embodiment-art-20261208`, exact base and unchanged HEAD `bc167a8626154b94518957549276c9e446709d41`. **No commit**. No secondary agents, dependency installation, network acquisition, escalation, live system, deployment, identity/catalog mutation, push or publication. Supervisor owns integration and independent acceptance.

## Deliverables

[Candidate README](../../../assets/avatars/founder-candidate-v3/README.md) · [adapter manifest](../../../assets/avatars/founder-candidate-v3/adapter-manifest.json) · [provenance](../../../assets/avatars/founder-candidate-v3/provenance.json) · [editable Blender source](../../../assets/avatars/founder-candidate-v3/source/commons-founders.blend).

Seven GLBs and four source scene wrappers are isolated under `assets/avatars/founder-candidate-v3/`: two bodies, two same-source arm sets, Scouter, Visor and neutral fallback. Original interim scenes/GLBs/catalog and runtime code remain intact. Original authored topology, shaped cloth, layered hair, facial planes, eye/iris geometry, fingers, boots and metal/leather/cloth materials; no downloaded mesh, game asset, textures or baked lighting. Each body has a 30-bone weighted rig with idle, walk, sit and interact; each arm export has the exact source sleeve/cuff/palm/glove/digit topology/materials/weights and a camera-relative relaxed clip. Simplified faces are artistic candidates, **not an exact likeness or visual approval claim**.

James retains `flight-pilot`, standing eyes 1.51 m, full beard/moustache, dark longer wavy hair and grey temples, rust jacket, dark harness, metal buckles, fingerless gloves and blue iris `#3D82B8`. Stephen retains `bridge-officer`, standing eyes 1.71 m, swept-back hair/grey temples, neat beard, dark high collar, restrained teal piping, bare hands and blue iris `#538DA2` with smaller hazel centre `#9E925A`. Lower trousers, belt, boots, hidden garment construction and neutral-light colour choices are explicitly **interpretations**, not reconstructed film details.

Scouter is a single curved pink lens; Visor and neutral have continuous full-width lenses. Lens pivot is separate from fixed rails, earpiece, capped keyed receiver and accessory anchor. Off hides the assembly, up/down rotate only its pivot. The same GLB is proposed for worn/world/inventory/reveal contexts. Its imported static pose is raised (the last NLA track); every consumer must explicitly select its intended lowered/raised clip, as the fixture does. No separate reveal model, baked emission, hologram shader or ownership logic is introduced. Godot alpha depth pre-pass is accepted by tests; rendering/sorting acceptance remains separate.

## Reference evidence and privacy

Original retained film digest: `d12997acbd0633916a0d9a542fb8e48da494b35ef0127954985814410407a953`, duration 296.568 seconds. Read locally from the exact supplied path; no source video copy. Six 960-pixel-wide private decoded stills were actually inspected:

| Time | Use |
|---|---|
| 00:50 | Pilot cockpit hair/beard, jacket/harness and gloves; multicoloured lighting excluded as eye-colour evidence |
| 01:00 | Fingerless glove and exposed digits close-up |
| 02:36 | Pilot seated cockpit outfit/harness |
| 03:24 | Primary corridor two-shot: height contrast, outfit/hair/beard profiles and temple grey |
| 03:36 | Closer corridor profiles, officer collar, pilot harness |
| 04:36 | Bridge officer uniform/teal piping, hair, beard and bare hands |

Each extracted still has a timestamp, extraction recipe and SHA-256 in `provenance.json`. Requested timestamps refer to nearest decoded frames, not a claim of frame-accurate scene boundaries. The sampling contact sheet was only discovery evidence. No face identification or photoreal reconstruction was performed. Existing Commons optical concepts and interim preview were supporting references; current FIRST-TRANSMISSION/CAMERA-KIT requirements override old concept captions.

All extracted imagery, actual PNG renders, review sheets, temporary test files and raw logs stay in ignored `.private-founder-review/`, protected by directory permissions. They are **not candidate/release assets**. Do not add this directory to Git or publish it. The release-facing JSON carries source metadata and hashes, not film bytes or personal stills.

## Actual environment, checks and budgets

Linux x86-64; Blender **4.3.2**, Cycles CPU **two threads**, one render/export job at a time; Godot **4.7.2 stable ed1daf0bf**, Compatibility renderer, separate disposable fixture; Node **24.22.1**. No browser, phone, controller, Apple TV, GPU display session or resident session was exercised. No production database or captures opened. SQLite checks used workspace-private disposable temporary directories.

| Check | Status | Actual result / evidence |
|---|---|---|
| Binary GLB checks | **Verified** | Seven GLBs: headers/lengths, finite positions, all weights normalized, expected bone/socket/animation sets, joint diversity, explicit linear iris values, fixed-vs-pivot hierarchy, monocular width invariant, alpha/two-sided glass, no textures/cameras/lights/emission/reference embeds. `binary-checks.json`; raw `binary-checks-final.log`. |
| Saved editable source | **Verified** | All original body/arm vertices resolve to authored bones with weights summing to 1; maximum two influences. FP mesh/material/weight copies match source body components. Actual evaluated skinned irises drop 0.320000 m / 0.362384 m when seated. `source-checks.json`; raw `source-checks-final.log`. |
| Godot import and fixture assertions | **Verified** within scope | All seven imports; **57 checks, zero failures** on final bytes. Exact eyes, 30-bone rigs, idle/walk/sit/interact, forward seated knees, camera-relative lateral hands, raised lens centres >5 cm above lowered, earpiece unchanged, monocular/full-width bounds, alpha/no emission/off visibility. `godot-checks.json`; raw `godot-tests-final.log`. |
| Native standalone fixture startup | **Verified** for headless logic | `--headless --quit-after 3`, exit 0; no runtime script errors. Raw `godot-fixture-start-final.log`. Import/editor logs also include sandbox socket-denial messages; the initial default editor-settings save outside the workspace was denied. Subsequent commands explicitly redirected all XDG config/data/cache inside the private workspace. No escalation attempted. |
| Existing repository tests | **Blocked** for full suite | `npm test` cannot resolve existing `ws` dependency for `server/world.test.js`; no dependency installed. Four other file entries reported passing. Direct execution verified **13 actual tests**: contracts 5, event-log 5, TV launcher 1, interface 2. Raw `repository-tests.log` and four `*-direct.log` files. No multiplayer/world regression claim. |
| Repository Web build | **Blocked** | `npm run build:web -- <workspace-private output>` with isolated XDG tool directories reaches export but lacks matching `4.7.2.stable/web_nothreads_{debug,release}.zip` templates there; export exits nonzero. No download or fallback/live build. Raw `repository-build.log`. Import-generated unrelated untracked sidecars were removed. |
| Actual render evidence | **Verified** for Blender studio previews only | **43 final-source PNG renders and 10 review sheets**. Final source review uses 24 samples, no denoising, modest 480×640 / 640×640 / 640×480 / 640×320 images. Private render/sheet inventory and SHA-256: `.private-founder-review/review-evidence.json`. Warm Hall-style key/cool Garden-style fill; **not actual room screenshots or Godot graphical approval**. |

| Export | Triangles | Mesh/material batches | GLB bytes |
|---|---:|---:|---:|
| James body | 18,218 | 16 | 698,016 |
| Stephen body | 12,970 | 17 | 523,492 |
| James arms | 3,264 | 5 | 136,132 |
| Stephen arms | 2,688 | 3 | 113,216 |
| Scouter | 1,328 | 9 mesh objects | 36,548 |
| Visor | 2,316 | 15 mesh objects | 58,004 |
| Neutral | 2,316 | 15 mesh objects | 58,012 |

Texture count/bytes: **zero**. Body source triangle ceilings 20k; arms 4k; optical 2.5k. One geometry tier, no LOD, no mobile/crowd performance claim. Source rest bounds and exported hashes are in the measured JSON files. Source editor components remain separate; bodies/arms batch by material for export.

## Review entry points

Private sheets under `.private-founder-review/sheets/`: `comparison.jpg`, `equipment.jpg`, and each founder's `*-body.jpg`, `*-face-hands.jpg`, `*-optical.jpg`, `*-optical-clearance.jpg`. They cover front/side/back/three-quarter, face and eye close-ups, actual seated/walk/interact deformation, matching FP arms/hands, off/up/down, neutral on both, side hinge clearance and seated optics. The off column reuses the actual face render without a wearable. Presentation frames render the same source optical geometry used for fit. No source-film still is composited into a sheet.

Reproduction scripts: `tools/founder-art/build_founders.py`, `check_assets.py`, `check_source.py`, `write_manifest.py`, `render_review.py`, `make_review_sheets.py`. `COMMONS_RENDER_SELECT` bounds render jobs by explicit output stems. Raw logs retain failures and superseded work: default denoising unavailable; initial duplicate vertex-group naming prevented correct binding; first root translation used the wrong bone-local axis; first hinge sign lowered the lens; a long final render job terminated with code 143. These were corrected deliberately, without automated retry loops. Final checks/renders supersede the earlier outputs. No fabricated screenshots.

## Remaining work and acceptance boundary

- **Proposed:** James/Stephen review recognition, naturalness, detail level, colours, hair, both eyes and preferred equipment shape. These requirements are visually subjective and are not signed off by automated checks.
- **Proposed:** lane A integration adapter. Existing runtime expects rigid `Upper/LeftArm/RightArm/LeftLeg/RightLeg`; candidate uses Skeleton3D/AnimationPlayer. Existing hands expect direct LeftHand/RightHand nodes; candidate uses the same weighted bones. Existing palette tinting matches mesh names; candidate batches by material. Current optical code rotates a whole generated box; candidate rotates only lens_pivot. Exact mapping, sockets, scales, material roles and state semantics are documented in the adapter manifest. **No silent runtime substitution.**
- **Unknown:** actual Hall/Garden chair and seated camera alignment, selfie/two-client optical fit, portrait/landscape first-person framing, reduced-motion transition, real Godot alpha sorting and physical-device performance. The authored seat/eye drops differ from the legacy seated camera policy; integrate and compare explicitly, do not infer fit from this pose fixture.
- **Unknown:** actual-room graphical matching and final hinge/hair clearance through all motions. Front/side/seated studio previews exist, but there is no collision solver or exhaustive hair-surface intersection proof.
- **Mentioned:** no facial animation, IK, foot locking, slope handling, retargeting or LOD in this candidate. The four requested pose/action capabilities are authored and checked in isolation.
- **Blocked:** full repository/world regression and Web export until supervisor supplies approved existing dependency/template tooling in a later run. No installation was attempted.

Final evidence sealed at 2026-12-08 04:10 UTC (December 7 Pacific), within the 5,400-second work limit. `git diff --check` passed; tracked `client/`, `server/`, all four interim GLBs and the original exporter compare unchanged to the base. All source/export hashes were rechecked against the measured evidence.

No requirements changed, so no new product decision is asserted. Owning art specification, execution queue and current state link this candidate as **In Progress**. Rollback is omission: remove the candidate source/tooling/docs at integration review; production resources never reference them. Gallery registration and all live mutations remain the supervisor's later work.
