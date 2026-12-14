# COM-founder-mpfb-20261208 — partial offline MPFB checkpoint

**In Progress** overall; **Verified** for authored source, exact stature and headless GLB/resource checks. **Blocked** for the complete current render set and facial acceptance. Supervisor owns integration and independent acceptance. No commit, push, deployment, escalation, live system, database or navigation work was performed.

Assigned branch `work/founder-mpfb-20261208`, unchanged base/HEAD `5be95361433fa040d5c93728eb65503038c0adf5`. All new tracked candidates remain uncommitted. [Contract and research preflight](../contracts/COM-founder-mpfb-20261208.md) · [Reproduction guide](../../../tools/founder-mpfb/README.md)

## Delivered evidence

All bulk inputs, reference pixels, outputs and raw logs remain under ignored `.private-mpfb/` in this assigned checkout. No reference pixels are embedded in the source or GLBs. Current deliverables:

| Item | Path relative to checkout |
|---|---|
| Reproducible morph/material/stature configuration | `tools/founder-mpfb/presets.json` |
| Blender MPFB service authoring and bounded launcher | `tools/founder-mpfb/author.py`, `run.sh`, `prepare.py` |
| Editable packed source, both characters | `.private-mpfb/output/founders-mpfb-candidate-01.blend` |
| Native authored MPFB presets | `.private-mpfb/output/flight-pilot.mpfb.json`, `bridge-officer.mpfb.json` |
| Skinned, embedded-texture exports | `.private-mpfb/output/flight-pilot.glb`, `bridge-officer.glb` |
| Measurements and actual GLB inventory | `.private-mpfb/output/measurements.json`, `glb-inspection.json` |
| Per-input provenance, SHA256, MHCLO UUIDs, attribution | `.private-mpfb/output/asset-provenance.json` (116 entries), `licenses/` |
| Current actual Blender renders | `.private-mpfb/evidence/flight-pilot-front.png`, `flight-pilot-three-quarter.png` |
| Private reference comparison; unavailable views explicitly labelled | `.private-mpfb/evidence/reference-comparison-private.jpg` |
| Godot fixture result | `.private-mpfb/output/godot-validation.json` |
| Raw logs and interruption evidence | `.private-mpfb/evidence/` |
| Disposable client/Garden/Hall inspection fixture | `.private-mpfb/fixture/`; launcher `tools/founder-mpfb/fixture.sh` |

Final artifact hashes are recorded in `.private-mpfb/output/SHA256SUMS` and `.private-mpfb/evidence/workspace-receipt.json`. These bind the uncommitted scripts/configuration and deliverables; they do not substitute for supervisor acceptance.

The actual final source was saved before the render loop. The revised render process returned **exit 143** (consistent with SIGTERM), with no causal diagnostic, during James's profile render. His front and three-quarter PNGs completed. **No automatic heavy render retry** followed. Remaining current profile/eye/material/full-body/seated views and all Stephen current views are **Blocked**. Source-based lightweight recovery exported both final GLBs and measured the seated rig. A later source audit found lazy-loaded textures not yet embedded; packing every FILE image corrected this, and the saved source now independently verifies all 15 file images packed. The final GLB hashes remain identical to the Godot-tested copies. The superseded first-pass renders/source/GLBs remain segregated under `initial-pass/`; they use earlier age/material settings and **must not be presented as the final characters**. In particular, no final side-by-side or Stephen face screenshot is claimed.

## Authorship, provenance and visual limits

Actual MPFB 2.0.18 at `d0a32e57a7f915cb2f2b95410e2117648c7bbb7e` creates the HM08 human, applies native macro/micro targets, fits system assets and imports the `game_engine` rig and weights. The source retains its authored topology, helpers and editable target keys. Export copies bake shape mixes, masks and subdivision. No primitive substitute head, rejected older head or generated illustration was used. Stable IDs are `flight-pilot` and `bridge-officer`.

The staged official system ZIP SHA256 is `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107`; all 517 entries passed CRC and extracted-byte verification. MPFB license, code license and asset license, manifest, service API/source and scripting examples 01–10 were read. Source code is GPL-3.0-or-later; bundled anatomy/targets/rigs and official system assets are separately CC0-1.0. System MHCLO/MHMAT headers explicitly name the September 2020 CC0 release and Data Collection AB, Joel Palmius and Jonas Hauquier; the ZIP lacks a separate license file. Exact full license texts are packaged. No new external asset or system package was acquired.

The actual 200×124 crop SHA256 `35df1ba259909fc57afe765dce000dfd5cc0e85b640ee88d108cb00ece645e2c` was directly inspected. The original board SHA256 supplied in the contract is `66352d7b6d77dc158d0e642fde2802b286563e22bd35c02256d9f5ff58f7a7b8`; its full pixels remain with supervisor and were not transferred or independently compared here. No identification or demographic inference was performed. Native neutral ancestry blend is simply retained as a tool setting; historical upstream skin filenames are asset identifiers.

James uses narrower oval face targets and a slighter frame; Stephen uses a broader square jaw/cheek/shoulder configuration and slightly older adult shape settings. Both use native detailed eyes, skin, brows, lashes, teeth, tongue and fitted curved textured hair assets. Stephen's native blue-green eye texture receives an explicitly scripted warm hazel inner-ring derivative in **each** iris. Hair recolours preserve native alpha and strand detail; Stephen's tint is brown, with no grey recolour. Current James pixels were visually inspected; Stephen's final appearance, detailed eye colours and overall cohesion remain **Unknown** without completed current renders.

**Facial acceptance is Blocked:** the staged system pack contains no beard/moustache asset. Neither candidate has the requested beard. James's bundled short swept-back hair also lacks the reference's medium-length waves/volume, and Stephen's exact hairstyle remains unapproved. Do not count these as matching residents. Specific next source options are the official MakeHuman Community asset library's finished beard/moustache/hair MHCLO assets, or an artist-authored groom fitted to this retained HM08 source. Additional candidates must have their individual permissive license verified, exact files/hash/provenance pinned and supervisor staged; **no particular unstaged item is asserted licensed or compatible** in this offline run. Existing `short04`/`short01` CC0 pack assets are the only installed hair candidates.

Clothes are clearly marked casual placeholders (`male_casualsuit01`, `male_casualsuit03`), barefoot. Original requirements remain James's rust flight jacket/dark harness/fingerless gloves and Stephen's charcoal high collar/teal trim/bare hands. No compulsory costume pass, palette replacement or optics integration was performed.

## Measurements in metres

Bare anatomical crown-to-floor is measured on the evaluated subdivided native body **before** clothing delete masks, excluding hair and shoes. A uniform stature correction is baked into all source shape keys; exported root scale is 1. It is newly measured from MPFB geometry, independent of the old catalog multipliers. Float32 differences from target are below 0.000001 m.

| Measurement | James / flight-pilot | Stephen / bridge-officer |
|---|---:|---:|
| Target bare stature | 1.7200000 | 1.8288000 |
| Measured bare stature | 1.720000028 | 1.828800082 |
| Standing eye centres, height | 1.609172583 | 1.718693614 |
| Eye centre half-spacing ±X | 0.028571399 | 0.031722743 |
| Eye centre Blender Y (forward is −Y) | −0.125650421 | −0.131986469 |
| Native shoulder-joint centre span | 0.377487219 | 0.404079913 |
| Surface breadth in ±1 cm band at shoulder-joint height | 0.510114074 | 0.550033152 |
| Native pelvis centre height, standing | 0.918590188 | 0.988850534 |
| Upright eye above pelvis | 0.690582395 | 0.729843080 |
| Measured seated rig eye height at pelvis datum 0.48 | 1.170582294 | 1.209843159 |
| Full Godot height including native hair | 1.723937 | 1.846766 |

Eye centres come from native joint helper groups. Full XYZ for each eye, body bounds, baked transform and seated fixture centres are in `measurements.json`. Shoulder surface breadth is a reproducible slice including the upper-arm envelope, **not** a claim of clinical biacromial breadth. The seated probe actually poses thighs/calves/feet and transforms eye landmarks through the head bone. Its 0.48 m pelvis datum is an explicit measurement fixture, **not verified contact with a Commons seat**; seated renders/deformation and cloth contact are unverified.

## Actual export costs and tradeoffs

| Final GLB | Triangles | Export vertices | Materials | Textures / embedded images | Joints | Bytes |
|---|---:|---:|---:|---:|---:|---:|
| flight-pilot | 432,008 | 224,269 | 8 | 9 / 9 | 53 | 33,217,816 |
| bridge-officer | 400,088 | 209,392 | 8 | 9 / 9 | 53 | 38,870,108 |

Per-mesh triangle counts and material definitions are in `glb-inspection.json`. Body subdivision level 2 is baked for export, system parts/clothing use level 1. The editable source retains full detail. No artificial triangle ceiling or runtime LOD was imposed; no performance suitability is claimed. Albedo textures range from 512² to 2048²; each character imports eight albedo textures and a clothing normal texture. Skin, tongue and verified opaque clothing are exported opaque; native hair/brows/lashes/eye/teeth alpha is retained. Skin subsurface shading remains in Blender source and is not carried by this exported glTF material model; Godot pixel parity is Unknown. Hair uses `KHR_materials_specular`.

Exporter diagnostics report missing optional Draco library (compression is unused), repeated image-node sampler selection, and native vertices with more than four joint influences: this default GLB export keeps/normalizes the top four. The source retains original weights. Animated deformation and an export preserving additional influences need a later measured compatibility review. Do not use this candidate as a drop-in animated runtime avatar.

## Tests and actual environment

Linux 6.17.2-2-pve x86_64 runner, Node v24.22.1, existing Blender 4.3.2 and Godot `4.7.2.stable.official.ed1daf0bf`. No browser, physical phone, TV, controller or other physical device was exercised. One Blender job at a time, two CPU threads; OMP/OpenBLAS bounded to two. Other navigation-workstream resource state is **Unknown** beyond the isolated runner's visible inventory.

| Check | Status and evidence |
|---|---|
| Staged pins/hash/license/archive/extracted bytes | **Verified**, `prepare.py`, source/asset manifest and staged license texts |
| Actual native MPFB generation and stature assertions | **Verified**, source, presets, `author.log`, `measurements.json` |
| Final current renders | **Verified** only James front/three-quarter; remaining views **Blocked**, `render-interruption.json` |
| Saved native source proof | **Verified**, 19,158 native vertices per body, 32 / 35 shape keys, 53 rig bones each, all 15 FILE images packed, embedded script/config text matches; `source-verification.json` |
| Source-based export/material correction | **Verified**, `finalize-materials.log`, valid GLB headers/buffers, embedded images, source packed textures |
| Seated rig eye measurement | **Verified** at explicit pelvis datum; actual chair fit **Unknown**, `seated-measurement.log` |
| Godot GLB import, native bones, material/texture resources, root scale and body crown | **Verified**, `godot-validation.log` and JSON, no assertion failures |
| Pinned Garden pack SHA256 and actual Hall/Garden scene instantiation with both avatars | **Verified** headlessly at room scales `(1,1,1)`; all context pixels/contact/collisions **Unknown** |
| `npm test` | **Blocked**: world suite cannot import missing pre-existing dependency `ws`; other three files pass. No package install attempted. `npm-test.log` |
| `node --test server/contracts.test.js server/event-log.test.js server/tv-launcher.test.js` | **Verified**, 3 files passed, exit 0, `offline-tests.log` |
| Repository `npm run build:web -- <private-output>` | **Verified**, exit 0 using staged matching non-threaded Web template; `build-web.log` and `.private-mpfb/build-web/`. This is the unchanged baseline build, not an integrated founder build. |
| Python syntax / Git whitespace | **Verified**, `py_compile` and `git diff --check`; final audit recorded in evidence |

Godot editor logs sandbox-denied socket creation and root/nested-project warnings; import, Web build and validation still exit 0. No server was started and no live data was read. Build-generated source-tree import sidecars/textures/UIDs were moved into `.private-mpfb/build-imported-files/`, with hashes and initial-clean-state evidence in `build-generated-files.json`; tracked art and optics bytes remain unchanged.

## Proposed integration and remaining work

1. **Blocked — art:** stage proven permissive finished beard/moustache and appropriate hair assets; finish actual current front/three-quarter/profile/eye/skin-lip/full-body/seated renders. Current James lacks beard and waves; Stephen's current appearance is unreviewed. Resident and independent artistic acceptance remain separate.
2. **Proposed — avatar adapter:** replace the primitive `Upper`/arm/leg assumptions in a later isolated adapter with native skeleton control/retargeting. Native pelvis is already inside the full body; do not add the old `.69` hip offset. Set both new catalog scales to **1**; do not reuse `1.03`/`1.17`. Native glTF front is +Z versus the existing Commons primitive face's −Z, so verify/apply a 180° Y adapter when mapping facing/yaw. Preserve stable IDs, authored asset revisions, uniforms and original optics packages.
3. **Proposed — camera/interaction:** standing optical anchors are ground + **1.6091726 m / 1.7186936 m**, replacing old catalog eye values 1.51 / 1.71 only during authorized integration. Use those same measured optical anchors for view/interaction rays and separately verify reach/collision. No Garden rescaling.
4. **Proposed — seats:** retain each authored seat/room transform. Resolve a pelvis datum from actual buttock/cloth contact, then upright eye = pelvis datum + **0.6905824 / 0.7298431 m**, with pose offsets measured again for leaning. The old `SEATED_HEIGHT=1.03` and `.65` stature adjustment are not calibration for these rigs. Hall chair cushion top in current source is **0.635 m** (`0.59 + 0.09/2`), so the 0.48 pelvis fixture cannot be asserted a fitted Hall chair pose. Verify feet, thighs, arm clearance and Garden bench eye anchors before adopting values.
5. **Unknown — runtime/device quality:** retargeting, >4-weight behavior, alpha ordering, skin shading, optical fit, animation, performance/LOD decisions, actual Garden/Hall context images and physical devices. Headless staging positions are fixture coordinates, not accepted placement/contact.
6. **Blocked — complete repository tests:** supervisor must provide/install the already locked `ws` dependency in an authorized environment and run full tests. No dependency or permission escalation was attempted here.

Removal/rollback is simply removal of these uncommitted tools/docs and the ignored private authoring/fixture directories after supervisor preserves useful artifacts. No production registration, catalog replacement, migration or live rollback is needed.
