# Founder concept reconstruction — partial candidate receipt

**Blocked** for acceptance. Actual editable geometry and technical evidence are preserved; the contract is not fully satisfied. Work ID `COM-founder-concept-reconstruction-20261209`, [contract/preflight](../contracts/20261209-COM-founder-concept-reconstruction.md). Assigned branch and unchanged HEAD/base: `work/founder-concept-reconstruction-20261209` / `0d6cb28e05059074cc448e6f93e7192ce3cef1fe`. No commit, push, integration, deployment, escalation or live-system operation. Supervisor owns acceptance.

Candidate root: `.review/founder-reconstruction/` (ignored, **not included by Git**). Start with its `README.md`, `VISIBLE-MISMATCHES.md`, `ADAPTER.md`, `receipt.json` and `package-manifest.json`. Retain/archive this ignored directory when handing off the workspace; the documentation alone does not contain the assets.

## Delivered evidence

| Surface | Status and measured result |
|---|---|
| Editable source | **Verified** present: `source/commons-founders.blend`, independently checked, SHA256 `d534740554d2869f9976eb91813a9932d79dff9073b0575a52c1853f288f6400`. New authored head/hair/beard/clothing geometry, material paint and reusable supplied hand/rig source. |
| `flight-pilot` / paired arms | **Verified** binary/rig scope: **29,982 / 3,552 triangles**, 21 / 6 exported meshes; James remains shorter. |
| `bridge-officer` / paired arms | **Verified** binary/rig scope: **23,796 / 3,448 triangles**, 18 / 6 exported meshes; Stephen remains taller, navy/gold. |
| Scouter / Visor | **Verified** binary/state scope: **1,436 / 2,252 triangles**; single positive-X eye pink lens versus full-width teal lens. Same standalone/worn geometry, fixed mount and 0°/88° moving pivot. |
| Deep Notch Sawtooth / Shield 17 | **Verified** exact detached input bytes, green `#379956` / red `#C63C40`, **102 / 36 triangles**. Worn local vertices/faces unchanged, translated to chest. |
| Source checks | **Verified** exact v04 rest skeleton/parents/matrices, all primary vertices normalized, finite idle/walk/sit evaluated meshes, no external image embeds. |
| Godot 4.7.2 native tests | **Verified** **50** imported rig/socket/animation/eye-height/optical assertions and **44** idempotent callback/resource assertions; isolated scene started headlessly. Body clips idle/walk/sit/interact; arms first_person_relaxed; optics lowered/raised. |
| Mesh review evidence | **Verified** **42 actual Cycles CPU renders**, two threads, plus five labelled boards. Face front/side/three-quarter, no/down/up optics, body front/side/back/three-quarter, idle/walk/sit, hands/first person, standalone optics and badges. These are not Godot screenshots. |
| Reference | **Verified** inspected exact **300×200 reduced preview**, SHA256 `dd0cd012c0e736826df44709328464fc982ca11cf7927ff1822442cbcdf87bfc`. Original 1536×1024 image was not present/inspected; original comparison **Unknown**. |
| Repository tests | **Verified** 20 direct offline checks with Node 24.22.1, `--test-isolation=none`, disposable workspace TMPDIR. Full `npm test` **Blocked**: world/transport suite stalls; 45-second bounded run cancelled that file. Independent loopback probe returns `EPERM`. No full-suite success claim. |
| Repository build | **Verified** existing `npm run build:web -- <ignored candidate output>` exited 0 using staged matching 4.7.2 nonthreaded template. Existing runtime build only; these candidate models were not integrated into it. Godot editor socket warnings retained. |
| Actual renderer / devices | Godot graphical launch **Blocked**: X11 unavailable, Wayland connection unavailable. Shader graphical output, browser/device performance, physical devices, multiplayer and room-lighting acceptance **Unknown**. No physical devices exercised. |

Exact eight GLB hashes/counts are in `binary-checks.json`; source/input/script/render/log hashes and reproduction commands are in `package-manifest.json`. Blender 4.3.2 CPU, Godot `4.7.2.stable.official.ed1daf0bf`, Node 24.22.1 on the supplied Linux x86-64 worker. One Blender process at a time, at most two threads. No external assets, packages, network acquisition, image generation or raw photographs. Supplied project rig/hands/helper code and exact badges are reused; additional art-rights confirmation is **Unknown**, not invented.

## Explicit failures and remaining work

Art acceptance is **Blocked**, not Verified. Final side renders reveal scalp exposed through James's hair, overly uniform clumps, solid shell-like beards, and poorly shaped rear head/neck/under-chin joins. Faces remain insufficiently distinct/angular; mouths/lids need refinement. Garments, pockets and boots remain too regular and simple; Stephen's tails flare mechanically in seated/walking samples. Portable paint is present, but the illustrated cel finish is not demonstrated in Godot. Full details are in the candidate's `VISIBLE-MISMATCHES.md`; no claim of clipping-free animation or faithful finished likeness.

The skinned fixture adapter preserves animation/socket semantics and scale 1 at 1.51/1.71m eye heights. It is not a drop-in replacement for the legacy `Upper/LeftLeg/RightLeg` and `LeftHand/RightHand` runtime. Palette-mask/accent integration is also **Proposed**, not implemented. See `ADAPTER.md`. No production scene/catalog/registry changes were made.

Stopped art changes at the graphical material blocker and preserved the partial candidate. Next: Debug compares these artifacts against the original full-resolution concept, uses a display-capable isolated Godot renderer, and scopes a head/scalp/beard/neck topology pass before costume polish and coordinated runtime integration. Resident/full-resolution/physical-device acceptance remains separate. Preserve existing input and c1 artifacts for comparison.

Godot's repository import generated ancillary import/texture/UID files; these were moved into the ignored candidate's `repository-generated/`, leaving runtime sources unchanged. The first unbounded test attempt was interrupted; the bounded retry and direct offline checks are recorded separately. No failures were reclassified as passes.
