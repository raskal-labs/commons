# Work receipt — C006-B2A Garden reconciliation

**In Progress pending independent review.** Local offline acceptance is **Verified** for merge `c863221641685777e4b80d468b7da9f174ebe72f` on `work/codex-foundation-20261202`. The first parent is `7f0c009d8a50868ed9e2762c534653e2fe48d587`, which includes the C006-B1 receipt at `a109332`. The second parent is pinned PR2 `e971176740cece0495b55619b3795d57d9429c65`, retaining drakoswolf-lgtm’s original commit and exact authorship. PR1 `0d2bc062765501387e3fd478ba447fdf48a24142` remains pinned as historical standalone reference. [Contract](../contracts/C006-B2A-COM-garden-reconcile.md) · [PR intake](STEPHEN-PR-INTAKE-20261202.md)

The current-state conflict was resolved by keeping the newer intake evidence and adding the PR2 review reference. Git comparisons verified that PR2’s Garden subtree and bake source match the pinned commit exactly. The current Hall, its launcher and build script, the server, and the nested C006-B1 inspection match the first parent. The Hall preset explicitly excludes both Garden directories. The Garden export stages its own project with the Garden entry scene and now requires an explicit output directory. The no-argument invocation exits 2.

## Baseline and coverage

Use Stephen’s compact playable scene as the preferred visual review baseline. Use the unchanged B1 project for full/compact source comparisons, semantic data and paired viewpoint inspection. The local preflight compared these two existing Godot implementations using the pinned handover. No third conversion, new geometry, addon or runtime dependency was needed. [Garden review and source credits](../../GENESIS-GARDEN-REVIEW.md) · [B1 inspection coverage](../C006-B1-inspection.md)

| Surface | PR2 compact review | C006-B1 reference |
|---|---|---|
| Source and stones | The original stone GLB, panorama and two layout manifests match staged source byte for byte. The henge data match B1, including all 124 unique stone IDs. The native check loaded 124 stone meshes. | Both authored base and arcade-ivy tiers remain inspectable, with original binary chunks retained in the converted GLBs. The pinned converter check and all 48 staged checksums passed. |
| Vegetation and materials | Court, ivy, moss and four planting GLBs are derived layers. Their buffers and images are embedded. The native check loaded 934 placements in 50 MultiMesh batches. The compact bake selects the near-detail foliage and supplies no working distance-tier switch. Godot Compatibility lighting, material import and reflection still need comparative rendering checks. | The native check covered 20 base batches with 644 instances and six ivy batches with 18 instances per tier. B1 retains the panorama and limestone/meadow textures. Its simplified lighting, flat water and omitted procedural flowers and stone-face ivy limit visual comparison. The batch counts describe different assemblies. |
| Pool, ground and walking | The pool shader uses a local reflection camera. Moss samples a 145 × 145 half-metre height grid with triangle interpolation. The verifier checked relief, pool/outer upright/bounds rejection, a passable east approach, and a clear point when leaving a bench. | The transparent pool and authored terrain are inspection evidence. B1 tests landmarks, gate data and placement bounds. |
| Cameras and benches | Water’s edge is the entry view. Plan, East approach, South seat, Flowering stones, Ivy walk and Moss banks are among the comparison views. The native verifier checked South seat’s camera position. Four bench centres match B1 by stable ID and coordinates. | Eight paired eye positions come from the same four benches and are retained for inspection. Paired seat reservations and shared room presence remain Proposed. |

The handover archive SHA-256 is `a3e9826fbb32643a35ce54a9afdf76a071720ee23a663b7f0e0822237c2a2c9d` per the intake. Attribution remains with Stephen and source contributors, including Anthony Johnson (CC BY 3.0), Adamsan for approximate outlier positions (CC BY-SA 3.0), and ambientCG Leaf Set 029 (CC0). Broader texture redistribution permissions are Unknown. [Archive intake](GARDEN-SOURCE-20261202.md) · [PR2 source and regeneration notes](../../GENESIS-GARDEN-REVIEW.md#source-and-regeneration)

## Offline acceptance

Linux x86-64, Node 24.22.1, npm 11.19.1 and Godot `4.7.2.stable.official.ed1daf0bf`. Disposable artifact root `/tmp/commons-c006b2a.LLaMkp`. The run used a Git archive of the merge, installed dependencies, disposable HOME/XDG/TMP, SQLite and capture/web directories, and loopback proxy exclusions. The four historical server inputs and native harness followed the C006-A receipt. [Runner](../RUNNER.md) · [Archive revisions and reproduction](C006-A-COM-room-lifecycle.md#reproduction)

- Combined project headless import and `res://garden/verify_preview.gd` passed. Nested inspection import and `tools/test-c006-b1.gd` passed separately. The combined import and Hall export logged the expected nested-project skip warning.
- `npm --offline test` passed all 39 tests with zero failures or skips. The native harness traveled Hall → fixture → Hall over one authenticated loopback WebSocket. Archived upgrade and recovery checks ran with the actual Git revisions.
- `npm --offline run build:web -- <disposable Hall directory>` and `sh deploy/build-garden-preview.sh <disposable Garden directory>` passed with the same pinned no-threads template. Pack inspection found neither Garden tree in Hall and no Hall, B1 inspection or development verifier in the Garden pack. The Garden pack contained all three JSON manifests. Headless loading from the exported packs verified their configured entries and instantiated `res://hall.tscn` and `res://garden/genesis_garden.tscn`. The packed Garden loaded all four benches and 50 batches.
- Matched visual parity, GPU transforms, continuous collision, route coverage, browser play, performance and physical devices are **Unknown**. No graphical display, browser, phone or controller was exercised.

## SHA-256

| Input or artifact | SHA-256 |
|---|---|
| Original `stonehenge.glb` | `19c6101317a67c86813fcbf7663dc06b85923a98718682ec38f4bff86f4917bd` |
| Original `evening.webp` | `4a27b0263fb74a4dded946bd5c074407f7465da74a1a1aad0e3e5b7f2bd47b9f` |
| Original `layout.json` | `23d586b5b63ca2386be9e6da25d22dab72fac3e3e8a412bc901dda1cf0f90fcb` |
| Original `henge-layout.json` | `211b2777befcc6df77e7f7ca75b15a354460ca5f8fc81bac0c86591315f2b89c` |
| Derived `court.glb` | `90b754de282dd7b7e9f81b0c2af3767eaf7b4290a418227f70593a6b3c485b77` |
| Derived `ivy.glb` | `18c11be15a4f9e48a51ce52207e5ccb0bf2efb5b0fee29395a04563ca99a8755` |
| Derived `moss.glb` | `5ba100d7e1fbea58115f5b3981ba0b1d133de5b5a9062d2f6f535dd5a0c4bcb2` |
| Derived `planting-0.glb` | `75c9fc40c43e821115b3d168c27d85c622d8fb89b450bf2441aa40e3472b7110` |
| Derived `planting-1.glb` | `21c34cf517775ecd6940f521eaad2d30a55dc13f7d86efa649012ba9757b0a0d` |
| Derived `planting-2.glb` | `45c5d51c7b361faed9ae828f54bd03b1a09268ccdd5dc19ed628cd06aa90cba9` |
| Derived `planting-3.glb` | `39009fa56cb3bcd26d7ceb642faf644e3ba991c524a21aa9076af7ff7879fab2` |
| `instances.json` | `4f3d6f67da8cc7f1e4cc5d4e541f39b2a5a39cfa814e6a00f570e743aacb050c` |
| `genesis_garden.tscn` | `ae7362788fc580090a9225faf76bc10ab123669f349c6013350128b35796e792` |
| B1 `manifest.json` | `1a5f1c3398ffd0d24c9d78af524b1cf0a0966cb3fb5f9a94c585f2501de37dad` |
| `web_nothreads_release.zip` | `d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0` |
| Hall `index.html` | `380e0fa4eb063a7c27dfac7e5bd0be2c49efda788dd519b44d9637ae55cfe239` |
| Hall `index.pck` | `90b8abcc3ebdd9ebce0796c9c55537855e3e0c4d2c0b20aad975fb664d24ad20` |
| Garden `index.html` | `015763ce30fd1f78624473c63b62e06b7b4c208e6a22e0c53fbfefa3a3aa2d20` |
| Garden `index.pck` | `e56c39deffb419cb9ecdffb6f96f5784981110e8ea60bdbf58c0b7d24e428580` |
| Both `index.js` | `33c94cb3175f3333b82e2a3be5e8e86f77986f0aa2042b1631f6367a4e5bb6ba` |
| Both `index.wasm` | `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0` |
| `test.log` | `d9962bf23733cb9da9f76cc019b90d8455c245b12c4a5260501f847e656fe3fc` |
| `pr2-native.log` | `23f10ceb423f565ef8846b60f41e5135779400a88d20ca4a9530326419426a1f` |
| `b1-native.log` | `334f0eb4554a12fc792698c8de89fa3778b363cfecbebe85ae88c4268d42cd73` |

## B2B seam and review gate

A later contract can attach a scene-only subtree containing the court, stones, arcade ivy, ring planting, moss, water surface and lighting through the C006-A room lifecycle. The preview camera, local walking/input/UI and reflection-camera update currently share the PR2 root and would need to be independent of that subtree. Authoritative movement and persisted poses need server-validated collision, ground samples, walk and pose bounds against the pinned layout. Runic travel remains the design lead. This merge has no Garden runtime registration.

Independent review must reproduce the acceptance checks and confirm the chosen baseline. Joint matched-view review with Stephen remains pending. The run used local pins and disposable data. It performed no fetch, bake, legacy script execution, dependency acquisition, push, deployment or later contract work.
