# Private Genesis Garden inspection

The isolated Godot project at [client/garden-inspection](../../client/garden-inspection/project.godot) opens with the plan view. Select Water’s edge, East approach, Stone circle, Ivy walk or any of the eight paired eye positions. Full and compact switch the authored base and arcade ivy tiers. The project has no server connection. Godot skips the nested project when scanning and exporting the parent Commons game.

## Reproduce

Use the existing Godot 4.7.2 executable and matching non-threaded Web template from the [runner](RUNNER.md). From the repository root:

```sh
(cd .garden-source-20261202 && sha256sum -c STAGED-SHA256SUMS)
python3 tools/prepare-c006-b1.py --check
godot --headless --path client/garden-inspection --editor --import
godot --headless --path client/garden-inspection --script "$PWD/tools/test-c006-b1.gd"
godot --path client/garden-inspection
```

For a private Web artifact, use `godot --headless --path client/garden-inspection --export-release 'Private Web Inspection' /absolute/disposable/path/index.html`. Create the output directory first. Keep the artifact in the private review environment.

Run the converter without `--check` to regenerate the tracked data. It pins the checksum index, checks every staged file before writing, and reads JSON and binary GLB data. It changes the base GLB JSON to expose one source mesh per batch, copies the exact instance TRS accessor values into the [semantic manifest](../../client/garden-inspection/manifest.json), and leaves the binary chunk intact. It exposes all three authored ivy patterns in a single importable scene, also leaving their binary chunks intact. Godot's standard importer loads the meshes and embedded materials. The inspection script rebuilds the batches with MultiMesh and calculates bounds over each transformed mesh. Godot-generated mesh LOD is disabled for inspection. The remaining models and panorama/material textures are byte copies.

## Coverage

| Source assembly | Private inspection |
|---|---|
| `layout.json`, `henge-layout.json`, `bench.js` | Metres, Y up and north −Z. Pool at the Altar Stone datum. Stable bench IDs including `southeast` for the southern bench, eight places at ±0.34 m, source eye height and no seat claims. Gate bearings, the reserved south connection and walk obstacle parameters are data in the manifest. |
| Base full/compact GLBs | Authored paving and promenade, pool coping, cutting, spring/rill, four benches, nine arcade bays, vines, ferns, sedges, cypress, alder, fieldstone, floor and ridges. Each tier uses 39 meshes, including 20 batches with 644 mesh instances. Standalone component GLBs remain staged because their geometry is already assembled in the two base models. |
| `henge.js` and `stonehenge.glb` | All 124 source IDs and transforms retained as named individual solids. The source material-merging optimization is omitted for inspection. Plan collision yaw and visible mesh transform are separate evidence, particularly for shaped lintels. |
| Ivy in `room.js` | Both exact GLBs with all three patterns. Source pattern index is bay index modulo three. Within each pattern the middle bay receives the extra π rotation. Six batches and 18 mesh instances per tier. |
| `moss-ground.glb`, `ground.js` | Exact textured terrain mesh at its authored transform. The source derives a regular 0.5 m grid from vertex heights above −0.012 m and samples the two triangles per cell. Walking, triangle sampling, render order tuning and collision are outside this inspection. |
| Base surface/lighting overrides in `room.js` | Exact evening panorama and limestone/meadow base colour textures with source tiling and tint. Embedded materials remain in the source meshes. Source texture bump, per-material reflection intensity, fog, grading, PMREM environment, moon/rim and cutting lights use different algorithms and are omitted. Inspection uses neutral lighting. The source lantern list is empty. |
| `ring-garden.js` | Procedural stone-face ivy and seeded lavender/rose/honeysuckle beds omitted. Source follows nine perimeter rings on eligible stones, groups the beds into eight sectors, excludes gate corridors and switches at 21 m full or 13 m compact with 10% hysteresis. The exact near/distant GLBs stay in staging, with names and hashes in the manifest. The photographic ivy baked into stone textures is already present in the monument GLB. |
| Bank sedge and cutting snapshot | The current `room.js` loads the bank-sedge GLB without attaching it. No west-bank instances inferred from an earlier checkpoint. The cutting uses its authored baseline transform. Source snapshot offsets and participant markers are session data outside the inspection. |
| `water.js` | 80-segment flat water at Y 0.181 m, radius 2.255 m, using the authored low-quality surface colour and roughness/metalness. Reflector, ripple shader, redraw policy and padded/scissored reflection are omitted. |
| Historical placements and proposal leads | Historical `placements.json` remains a hashed reference. The reserved Grand Atrium location and the Guidestone are proposals. No threshold or Guidestone geometry is included. |

## Source credit and design status

Stephen’s December 2 handover supplies the exact study and its assembled assets. His earlier decision chose the arcade basis and the pool at the Altar Stone, with the other stones appearing newly erected. The current Inner Court proportions, planting and paired-seat prototype remain study material. Leaf Stones Study 1 and the earlier architectural alternatives are separate proofs.

The monument GLB credits Anthony Johnson’s numbered ground plan (CC BY 3.0) and identifies the geometry as reconstructed original settings with sculpted elevations. Hanging ivy uses ambientCG Leaf Set 029, photometric stereo, CC0. Both source tiers embed colour/opacity, normal and roughness maps. The staged ivy README records the atlas preparation and three authored modules. [Leaf Set 029](https://ambientcg.com/a/LeafSet029) · [ambientCG license](https://docs.ambientcg.com/license/)

The handover credits Stephen’s source photographs for the moss and ivy study. Separate distribution permissions for all other embedded texture and panorama inputs could not be established from the staged subset. The tracked assets and export are for private inspection under this contract.
