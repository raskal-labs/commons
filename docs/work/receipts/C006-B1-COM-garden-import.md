# Work receipt — C006-B1 authored garden import

**Verified** for bounded offline import and inspection on `d732a60cfdff25e074555cfe24e05f8b68f6cdfe`, pending independent review. Linux x86-64, Node 24.22.1, npm 11.19.1 and Godot 4.7.2.stable.official.ed1daf0bf. The inspection is a separate nested Godot project. [Contract](../contracts/C006-B1-COM-garden-import.md) · [Scene](../../../client/garden-inspection/inspection.tscn) · [Semantic manifest](../../../client/garden-inspection/manifest.json) · [Coverage, attribution and reproduction](../C006-B1-inspection.md)

| Check | Evidence |
|---|---|
| Source provenance | All 48 staged files matched before conversion and after implementation. Index SHA-256 `ec4ad23bb62f534d6733cbd72695e206bbcf817426cc66394e69dc278fd2af36`. The manifest records every staged SHA-256, plus inspection GLB and unchanged binary chunk hashes. Original archive SHA-256 is recorded in the [intake receipt](GARDEN-SOURCE-20261202.md). No supplied JavaScript or generator ran. |
| Native import decision | The unconverted full base GLB failed because Godot lacks the required `EXT_mesh_gpu_instancing` importer. Direct import of the unconverted ivy exposed only the default scene. Conversion preserves binary chunks and makes the three ivy patterns reachable. Fresh final import and native startup passed with zero warnings or errors. The deterministic converter's `--check` passed. No dependencies acquired. |
| Scene checks | 124 unique monument IDs and plan positions, exact GLB mesh bounds and node transforms, 20 base batches and 644 instances per tier, 6 ivy batches and 18 instances per tier, aggregate batch bounds, pool and spring coordinates, cutting source ID, moss grid parameters, three gates, four benches and eight paired positions. The test checks transforms submitted to Godot. Actual GPU readback is Unknown because the headless dummy renderer discards this instance data. |
| Existing regression suite | 39 passed, zero failures or skips. Used the four actual Git archives from the [C006-A receipt](C006-A-COM-room-lifecycle.md) with disposable data and loopback exclusions. Includes the native authenticated Hall → test room → Hall rehearsal and checkpoint compatibility. The Hall, launcher, server and schema have zero source changes. |
| Local Web build | Inspected the private no-thread Web pack and ran it with the native headless loader from an empty directory. The unchanged Hall build also exported. The parent Godot scan reported it skipped the nested project, and pack inspection confirmed the Garden resources were absent from the Hall pack. |
| Rendering and devices | Unknown. The environment had no graphical display or browser tooling and no physical device was exercised. Source view coordinates and authored assets are pinned for later comparison. There was no matched image, performance, collision or traversal verification. |

The inspection includes six GLBs and three WebP assets. The completeness matrix records the staged-only flower LOD assets, loaded-but-unplaced bank sedge, flat-water choice, omitted procedural flower and stone-face ivy placements, simplified lighting and surface overrides, and terrain without walking. The monument retains its embedded material study and its Anthony Johnson CC BY 3.0 ground-plan credit. Ivy attribution remains ambientCG Leaf Set 029 (CC0). Broader texture redistribution permissions remain Unknown. [Coverage and source credit](../C006-B1-inspection.md#source-credit-and-design-status)

## Artifacts

Disposable run root `/tmp/commons-c006b1.Yp4SsH`. Exports and raw logs remain outside Git. The archive inputs, loopback setup and clean environment follow the [runner](../RUNNER.md) and [C006-A reproduction](C006-A-COM-room-lifecycle.md#reproduction). Inspection and Hall used the same local release template.

| Artifact | SHA-256 |
|---|---|
| Staged checksum verification log | `4f1bd089b2359867d49f630cc60832fe95d73e81e6455c291112a2553b5e62e7` |
| `test.log` | `0b64d3a3a4a19d811683ab77de139cb6e78c1803bac987d4c6f1c91e01b0dffb` |
| `probe-import.log` | `3de343b32de494270a2d2542ad85bc57dcf1ccf5a18a8212597fa6f625f7ce1f` |
| `inspection-import.log` | `1754109343a8ca2a2541360fed333104134bce28ab8ed4abbf52898bf0a1e3a6` |
| `inspection-test.log` | `334f0eb4554a12fc792698c8de89fa3778b363cfecbebe85ae88c4268d42cd73` |
| `inspection-export.log` | `d0271248936e9600f11593c687499d0429c9fbb29024671ba74c905db56d2044` |
| `inspection.tscn` | `9b2d9fbc0f6ee22307231e8129a7d4aa0640a7004efa786963137f2362bc8dbe` |
| `manifest.json` | `1a5f1c3398ffd0d24c9d78af524b1cf0a0966cb3fb5f9a94c585f2501de37dad` |
| `inspection-export/index.html` | `b5eae600204e39a49f79679f619aa9dd1d70d6ccd67760921275b0932bb65ef6` |
| `inspection-export/index.pck` | `9c035b0dda5d9d78d7619ee6e091ee76fd617d3864fec858c63c85cae25209ee` |
| `hall-export/index.html` | `380e0fa4eb063a7c27dfac7e5bd0be2c49efda788dd519b44d9637ae55cfe239` |
| `hall-export/index.pck` | `f328f8fa5fb817d6d805a890abe43bcee9bec233014ee35e9490e4f6e72477ad` |
| Both `index.js` files | `33c94cb3175f3333b82e2a3be5e8e86f77986f0aa2042b1631f6367a4e5bb6ba` |
| Both `index.wasm` files | `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0` |
| `web_nothreads_release.zip` | `d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0` |
