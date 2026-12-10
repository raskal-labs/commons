# Genesis Garden · Forward+

This desktop edition mounts the same koi-refined Summer Evening scene pack as the server export. It carries over the garden layout, Deep Forest, all 16 viewpoints, the paper lanterns and fairy lights, and the three elapsed-time koi. The garden runs offline.

## Open on desktop

1. Extract the entire ZIP.
2. In Godot 4.7.2, import `project.godot` from the extracted folder and let the asset import finish.
3. Press **F6** with `garden-desktop.tscn` open, or **F5** to play the project.
4. Pick a viewpoint from the top-left menu. Use WASD, arrow keys or the directional pad to walk and drag to look. Enable **Evening sound** to hear the crickets and frogs.

Use a desktop GPU that supports Godot's Forward+ renderer. The first launch may pause while the engine builds shader pipelines. For the web edition, use the existing server export.

## Lighting and materials

`twilight.tres` contains the HDR panorama, AgX, SDFGI, SSAO, SSIL, SSR, volumetric fog at 0.0065, and the glow and contrast settings. The garden's existing WorldEnvironment is replaced at launch. The court and stones contribute to SDFGI and the foliage receives light without contributing thin leaf geometry to the distance field. Highlight lighting is warm on exposed trilith faces and cooler on the waterline.

The transparent pond keeps its planar reflection camera so swimmers stay visible. The reflection camera skips the screen-space and volumetric passes to reduce the cost of drawing the scene twice. SSR picks up detail on the opaque coping and other suitably glossy surfaces.

The floor layer uses sector-based MultiMeshes for 38 mossy rocks and 1,323 sedge clumps. It keeps the three entry corridors clear and leaves the arcade, seats and stone placements in their original locations. The rock GLB embeds albedo and normal maps plus packed ambient occlusion and roughness. Metallic and emission are disabled. Existing purposeful light sources retain emissive materials.

## Sources

- [Qwantani Dusk 2 (Pure Sky)](https://polyhaven.com/a/qwantani_dusk_2_puresky) by Greg Zaal and Jarod Guest, Poly Haven, CC0. The included HDR panorama is the 2K version.
- [Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01) by Kless Gyzen, Poly Haven, CC0. Packed into one GLB with its 1K surface maps.
- `summer-evening.pck` is the exact scene pack from the web folder of Server Export 1. SHA-256 `cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b`. The native audio loop uses the synth guide tracks from that release.

## Verify

```sh
godot --headless --path . --editor --import
godot --headless --path . --script res://qa/verify.gd
godot --headless --path . --script res://qa/verify-desktop-koi.gd
```

The check verifies the scene, asset import channels, light profile, preserved reflection binding, koi motion, foliage instance counts and sound toggle.

The second check uses the mounted desktop scene to verify koi heading and conservative clearance from the pond fixtures. This release was checked headlessly. A desktop GPU run is pending. To reproduce the pack swap from the original server ZIP, use `qa/build-desktop.py`.

## Walkway planting clearance

The three gate bearings now reserve the intended approach corridors through the outer forest floor. The check projects each generated mesh bounding box onto a 2.5 m wide approach corridor, from 19 m to 35 m from the pool centre. The previous desktop package overlapped those corridors with three rocks and 84 sedge clumps. The revised package clears all three. These are bounds-based checks of the added desktop floor planting.

Check from the Godot project directory after importing assets:

```sh
godot --headless --path . --script res://qa/verify-entrances.gd -- "$PWD/qa/recorded-floor.gd"
```

This desktop release uses the same scene pack as Server Export 1. The server export remains separate. Live Forward+ rendering and visual clearance inspection are pending.
