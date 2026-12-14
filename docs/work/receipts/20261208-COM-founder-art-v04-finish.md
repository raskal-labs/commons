# COM-founder-art-v04-finish-20261208 — continuation receipt

**In Progress** for supervisor/resident acceptance; scoped final technical delivery **Verified**. Governing authority is the supplied `ATLAS-CODEX-01` JSON continuation work order and [owning contract](../contracts/20261208-COM-founder-art-v04.md). Executed December 8, 2026 in `/lab/commons-founder-art-v04-finish-20261208`, branch `work/founder-art-v04-finish-20261208`, unchanged HEAD/base **`a615cdf829bb25955a307dcc9c9824c6260962de`**. **No commit**. Debug owns integration and independent acceptance. No secondary agents, network acquisition, dependency installation, escalation, push, deployment, live database/capture access or gameplay edits.

## Deliverables and continuation boundary

[Candidate README](../../../assets/avatars/founder-candidate-v4/README.md), [measured adapter manifest](../../../assets/avatars/founder-candidate-v4/adapter-manifest.json), [exact package hashes](../../../assets/avatars/founder-candidate-v4/package-manifest.json), [provenance](../../../assets/avatars/founder-candidate-v4/provenance.json), [editable Blender source](../../../assets/avatars/founder-candidate-v4/source/commons-founders.blend), [palette schema](../../../assets/avatars/founder-candidate-v4/palette-schema.json), [production palette adapter proposal](../../../assets/avatars/founder-candidate-v4/PALETTE-ADAPTER.md), [reproduction runner](../../../tools/founder-art-v4/run_checks.py).

Seven final GLBs: `flight-pilot`, `bridge-officer`, their two paired `-arms` assets, `scouter`, `visor`, `generic`. Candidate revision 4 is proposed for both body/arm pairs and optical art revision 2 for all three equipment units; no catalog/registry IDs or production revisions were changed. Stable model IDs, metre-scale eyes 1.51/1.71 m, common 30-bone hierarchy and idle/walk/sit/interact convention are retained. Arm exports preserve actual source sleeves/cuffs/hands/gloves/digits and weights. Exact source-to-export checks cover all seven assets, including original fixed/moving optical geometry.

The interrupted expression build is completed. The actual retained `.private-founder-v4/approved-preliminary-review.jpg` was inspected and compared against final original renders. Faces, hair masses, body silhouettes, rust flight jacket/harness/fingerless gloves and charcoal high-collar/teal-trim/bare-hands uniform remain in that reviewed direction. The pre-existing rectangular mouth artifact is replaced by a narrower integrated lip/crease colour region on the same continuous face surface. This is the disclosed expression correction, not a new aesthetic. Stephen retains lighter brown hair with no grey and identical concentric green-blue-hazel irises; James retains darker hair, fuller beard and blue irises.

Optical raised endpoint is **88°**, reduced from the hair-intersecting **104°**. No lens duplication, side switch, disappearing mesh or alternative presentation geometry was introduced. Fixed earpieces/rails/housing stay fixed; only lens/rim/link pivot. A neutral full-width fallback is independently exported. The callback wrappers pass repeated off/raised/lowered state changes. Raw GLB static import is raised; all consumers must explicitly select state, and wrappers default to lowered.

Two export defects were found and corrected: Blender was dropping `COLOR_0` from the uniform material because its node tree did not consume vertex colour, and some primitives retained their generated UV map instead of the palette tag. The final exporter explicitly consumes colour, removes old temporary UV layers and compensates Blender-to-glTF V inversion. Source and binary checks now compare original geometry, weights, colours and exact exported palette tags; imported Godot arrays also confirm tags and colours. Source facial geometry remains editable and separate; only temporary export copies are batched.

Prior `assets/avatars/founder-candidate-v3/` and `tools/founder-art/` have **no diff** against HEAD. Before editing, current v4 assets/tooling were also preserved in ignored `.private-founder-v4/continuation-checkpoint/` with a SHA-256 inventory. The original verified workspace was read only for the supplied interface and existing private reference input; it was not modified. The prior supervisor integrity attestations are inputs, not independently repeated archive-integrity claims.

## Environment and checks

Linux x86-64; **Blender 4.3.2**, Cycles CPU, **two threads**, 24 samples, one render/export job at a time, 480×640/640×640 or smaller previews; **Godot 4.7.2 stable ed1daf0bf**, Compatibility fixture and existing nonthreaded Web template; **Node 24.22.1**. No graphical Godot session, browser, phone, controller, Apple TV, actual resident session or physical device was exercised. SQLite checks used disposable temporary files only. The staged Godot/template were reused offline; nothing was installed.

| Check | Status | Actual final result |
|---|---|---|
| Independent binary checks | Verified | Exactly seven valid GLB containers; finite positions, normalized weights, skeleton/socket/clip sets, monocular invariant, fixed/pivot hierarchy, explicit blue/green/hazel iris factors, transparent/two-sided glass; no texture, camera, light, emission or private image embeds. |
| Saved source | Verified | 11,378 James body+arm vertices and 10,214 Stephen body+arm vertices checked; maximum two influences; exact source arm geometry/materials/weights. Actual evaluated seated iris drop 0.320000 m / 0.362384 m. |
| Source/GLB parity | Verified | All seven files: same source geometry; bodies/arms additionally match weights, vertex colours and mask tags, ignoring harmless seam duplication. Optical fixed/moving groups match original geometry and triangle totals. Final hashes pinned in `export-parity-checks.json`. |
| Godot rig/import fixture | Verified | **57 assertions, zero failures** on final exports; both 30-joint rigs, eyes/sockets, idle/walk/sit/interact, arm wrist framing, all optics and transparency flags. |
| Godot palette fixture | Verified | **133 assertions, zero failures**; original + two alternatives, exact imported `TEXCOORD_0` and `COLOR_0`, body/arms shared character material, independent peer instances, protected skin/hair/eyes/glass/housing. Logical/import checks, not graphical pixel validation. |
| Optical interface callbacks | Verified | **66 assertions, zero failures** across all three wrappers; repeated off/raised/lowered state, fixed mount and identical mesh resources. |
| Moving optical surface samples | Verified within stated scope | **180 cases**: four head/equipment pairings × 45 angles, every 2° from 0 to 88°. No sampled head/hair/ear/lid/brow triangle intersection with lens/rim/hinge-link triangles. Minimum sampled vertex-to-head surface separation: James Scouter **7.936 mm**, James fallback **10.945 mm**, Stephen Visor/fallback **9.265 mm**. Not a continuous-sweep, solid-volume or fixed-mount-contact proof. |
| Candidate Web release and packaged startup | Verified | Existing 4.7.2 nonthreaded template packaged final fixture; native headless startup of that exact `index.pck` exited 0, no script errors. Web browser execution/shader rendering remains Unknown. |
| Existing direct offline Node checks | Verified | **13 assertions**: contracts 5, event log 5, TV launcher 1, interface 2. Direct file commands expose the individual assertions; aggregate `--test` output reports file-level entries in this environment. |
| Full `npm test` | Blocked | Four file-level entries pass, `server/world.test.js` cannot load missing local **`ws`** (`ERR_MODULE_NOT_FOUND`). No install, replacement dependency or live fallback. |
| Existing `npm run build:web -- <private-output>` | Blocked | Existing world preset fails default discovery of matching `web_nothreads_debug.zip`/`web_nothreads_release.zip`. The candidate's explicit staged release-template preset succeeds separately; this does not establish a full world build. Engine-generated untracked client extraction/UID files were preserved under `.private-founder-v4/repository-build-generated/`, leaving no client diff. |

Final reproduction command: `python3 tools/founder-art-v4/run_checks.py --web`, exit **0**. Inspectable command/exit evidence is in candidate `validation-run.json`; detailed raw logs in `.private-founder-v4/logs/reproduce-20261208T111312Z/`. Original build/render logs remain alongside `final-build.log` and `final-render.log`. Godot editor/export logs contain denied editor socket creation (`ERR_CANT_CREATE`) in the sandbox; fixture tests and candidate packaging still exit 0. No sandbox change or escalation was attempted. Earlier failed exploratory checks exposed export/parser assumptions and were corrected before the final reproduction; prior 110 palette checks and stale binary hashes are not the final evidence.

The runner uses `--python-exit-code 1`, stops at the first failed command and does not retry or install anything. `--build --render --web` reproduces source/exports, checks, original review images and package metadata using already staged tools. Local template paths are development configuration, not a portable runtime dependency.

## Measured budgets and tradeoffs

| Final asset | Triangles | Exported vertices | Materials | GLB bytes |
|---|---:|---:|---:|---:|
| James body | 18,688 | 9,746 | 7 | 772,788 |
| Stephen body | 16,936 | 8,894 | 9 | 701,044 |
| James arms | 3,040 | 1,632 | 2 | 146,008 |
| Stephen arms | 2,464 | 1,320 | 2 | 116,844 |
| Scouter | 1,328 | 785 | 3 | 36,060 |
| Visor | 2,252 | 1,351 | 3 | 59,200 |
| Neutral fallback | 2,252 | 1,351 | 3 | 59,200 |

Total seven GLBs **1,891,144 bytes**. **Zero textures / zero allocated texture bytes**; linear vertex colours and four UV tags replace an atlas. All body/arm vertices are weighted; 27 body joints and 16 arm joints have nonzero influences, with 30 joints retained in each self-contained rig. Body-plus-intended-optics triangles are 20,016 James / 19,188 Stephen. No LOD or lossy optimization was applied.

Against the preserved candidate, James body increases **470 triangles** (18,218→18,688), Stephen **3,966** (12,970→16,936), primarily for cohesive continuous faces and shaping. Body materials fall **16→7** and **17→9**; arms **5→2** and **3→2**. Arm triangles fall **224** each. Visor/fallback each fall **64** triangles. Exact before/after bytes, vertices, meshes and material counts are in the manifest. Residual 7/9 body materials retain sparse original biological colour layers and simple portable glass; reducing them further would require broader shader/atlas work.

Both founders reuse bone naming/hierarchy, proportional construction, the same procedural animation authoring routine and palette family; self-contained GLBs deliberately duplicate rest rigs, baked clip data, materials and arm geometry. Generic and Visor geometry is duplicated between their independent GLBs, with different glass; the same optical file is reused for worn/inventory/world/holographic presentations. No shared runtime AnimationLibrary or cross-avatar retarget playback is claimed. Actual draw calls, GPU/CPU frame time, browser memory and device performance remain **Unknown**; material counts are not a performance benchmark.

## Private review evidence and limitations

Final actual Blender output is **55 renders and 13 review sheets** (68 hashed files), with source/tool SHA-256 pinned in `review-evidence-summary.json`. Private source input hash matches the final saved `.blend`. Final sheets include:

- `.private-founder-v4/sheets/approved-preliminary-comparison.jpg`: retained actual preliminary vs final source silhouettes and faces.
- `comparison.jpg`: both founders, seated poses and first-person arms.
- `flight-pilot-body.jpg`, `bridge-officer-body.jpg`: front/side/back, three-quarter, seated and walk.
- Founder `-face-hands.jpg`, `-optical.jpg`, `-optical-clearance.jpg`: eyes, hands, interaction, worn off/no-item, raised/lowered, side fit, seated fit and fallback.
- Founder `-palettes.jpg`: film-default, coordinated-dark and field, each with matching first-person arms. These Blender previews reproduce the shader's linear colour-ratio operation; they are not graphical Godot shader screenshots.
- `equipment.jpg`: exact original source Scouter, Visor and fallback presentation geometry.

Film t204 was inspected read only for costume/relative build; existing extraction metadata and hashes are retained without copying source pixels. Source footage, private stills, captures and raw logs are ignored and excluded from the package. All review images are original model renders or layouts of those actual renders. No generated illustration substitutes for an original board.

Exact chat concept board **`85fd87164eeb529875be6c53c40ac7cf9a2bd5b7eba7bc78c459cdd084b3de2c`** is unavailable locally. Its comparison is **Blocked**, and resident artistic/likeness approval is **Unknown**. The actual approved preliminary render was available and inspected; those are different evidence boundaries.

Preserved simplification limits: broad hair-cap masses have limited individual wave detail; beard/moustache colour edges, facial profile/bevels and neutral expression remain stylised. No facial rig, exhaustive shoulder/hip/finger deformation, foot locking/IK, continuous hinge collision, fixed earpiece solid-volume fit or actual chair/room collision proof. Studio lighting is consistent across founders, not a render inside the actual Hall/Garden. Lower garments, boots, hidden seams and back construction remain disclosed film extrapolations. Portrait/aspect/contextual hand raise, true Web transparency/shader rendering, human likeness preference and physical devices remain open acceptance work.

## Supervisor next work

**Proposed:** independently pin/review exact package hashes, compare final private sheets with the held chat board and obtain resident approval. Integrate only after reconciling Skeleton3D versus legacy rigid-node body/hands adapters, candidate scale 1 versus old catalog scale, head-eye optical origin versus accessory socket, actual seats/camera offsets and per-character palette persistence/remote sync. [Palette adapter](../../../assets/avatars/founder-candidate-v4/PALETTE-ADAPTER.md) specifies compatible legacy palette handling and a separately authorized versioned four-role profile extension; no database/UI/protocol change is implemented here.

**Unknown:** actual-room graphical tests, browser/native shader pixels, mobile/resource benchmarks, portraits/landscapes, physical phone/controller/Apple TV and resident visual acceptance. **Blocked:** exact absent chat-board comparison, full world suite (`ws`) and default world Web-template discovery. No live promotion is requested or implied.

Final integrity anchor: package manifest SHA-256 `27a440463af3a32755f73d22bc3e3aea50c25b519b8e923c810a652a5f599f4a`; editable source SHA-256 `f8d43d7a60ece32d6c92956ae418b5f82a574c2b6c476bfe790908f4b376940b`. All 59 package file hashes and 68 private review file hashes were checked after packaging; `git diff --check` passed. Continuation completed approximately 11:17 UTC, under the one-hour bound (started 11:01:55 UTC).
