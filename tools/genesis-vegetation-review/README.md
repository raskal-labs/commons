# Genesis Garden vegetation partition experiment

Status: Verified for bounded diagnostic; not accepted as a runtime optimisation. Keep existing batches. Original compatibility pack, unrestricted reflection calls, Godot 4.7.2, Revolution Intel HD 530, isolated OpenGL 4.6 virtual Wayland at 1280 × 720. Two 120-frame runs per configuration and view, order original/12/8/8/12/original. Geometry and original source retained; only temporary eligible RingPlanting MultiMesh grouping changed. Excluded smaller batches, custom per-instance data, non-base materials and blended surfaces. 304 placements preserved across 13 original batches; 30 and 50 replacement batches respectively. Eleven ring batches unchanged.

| Cells | Static FPS | Moving FPS | Moving median draw calls | Moving median primitives |
|---|---:|---:|---:|---:|
| Original | 38.98 | 26.71 | 835.5 | 1684223 |
| 12 m | 38.99 | 26.81 | 864.5 | 1701729 |
| 8 m | 39.04 | 26.81 | 886.5 | 1718592 |

FPS is computed from mean frame intervals, not live gameplay. Less than 0.4% throughput gain with more draw calls; no practical benefit demonstrated. Matched east/flowers captures nearly identical; water-edge differs by 1.03/1.21% of pixels by more than ten 8-bit colour levels, not established as visual parity. No runtime change accepted. Source GLBs contain 99,320 unique alpha-masked triangles out of 148,716; material-sensitive LOD and alpha-card efficiency are better subsequent candidates. Alpha coverage is not a measured GPU bottleneck by itself. The read-only LOD inventory found all 40 ring mesh nodes at bias 1; ArrayMesh has no exposed surface_get_lods method in this build, so presence/absence of embedded LOD data is Unknown.

Replay `vegetation_partition.gd` in an isolated minimal Godot project alongside the existing `genesis-release/presentation.gd` and verified original pack, on actual Compatibility display with output directory as the user argument. Nine matched screenshots, raw reports, summary and hashes preserved under the GameCube private review evidence `revolution/vegetation-partition/`. Do not merge an unnecessary optimisation or change authoring assets. No production deployment.

## Leaf topology investigation

`inspect_cards.gd` and `leaf_card_profile.gd` run in the same isolated pack review fixture. Source audit: 24,830 disconnected cards, six vertices/four triangles each, 29.47% atlas alpha coverage. The profile validates each index pattern and UV grid, preserves vertex arrays and material resources, and replaces only eight eligible meshes with two-triangle cards. Two runs per configuration, static and moving, at 1280 × 720 with unrestricted reflection. Original/reduced moving FPS 26.74/26.47; rendered primitives 1,684,223/1,408,020. No benefit demonstrated; retain original curved cards. See checked-in summary and source audit, and private `revolution/leaf-card-investigation/` for raw data and matched screenshots. All-distance diagnostic, not a production LOD policy. Next isolate fragment shading and alpha/texture sampling cost. No runtime modification accepted.

## Material, combination and resolution investigation

Nine actual leaf UV rectangles, all four GLBs, approximately 47% card-weighted alpha-cutoff coverage; atlas-wide 29.47%. Eight-texel-guarded rectangular trimming saves no area. The material pass tests normal-off, normal/roughness/metallic sampling off, resized colour atlas, unlit, cadence and combinations. Original 26.70 FPS; normal-off 26.76, simple 26.84, atlas512 26.72, unlit 28.32, cadence 32.15, cadence+simple 32.26. Preserve original lit material. Atlas resize has no demonstrated FPS benefit; storage/VRAM not measured. The original pooled cadence-flat trial has a material reset defect and is excluded; followup_profile.gd restores all replacement materials. Corrected full-size reference/cadence/cadence-flat/cadence-flat-simple 26.09/31.13/30.95/31.11 FPS. No additional geometry/material throughput gain; retain optional reduced-card experiment for other devices and distance/memory budgets, not canonical replacement. The followup window-resizing resolution results had inconsistent framing; superseded by resolution_profile.gd with independent startup, fixed projection, native viewport/texture dimensions and matching normalized camera points (1e-6 tolerance). With 100ms reflection cadence proxy, full-size 31.98/32.00 FPS, 1152x648 34.739 FPS and 960x540 39.363 FPS. Mean frame times 31.27/31.249, 28.786 and 25.405 ms; p95 38.74/38.728, 36.191, 32.666 ms. Lower res is a demonstrable selectable trade-off, not accepted default or 3D-only UI-preserving runtime implementation. Camera path sampled over fixed 120 frames; no live gameplay or cross-device claims. Full-resolution baseline repeated at end. Evidence includes raw reports, 42 screenshot files across three profiling passes (18 material, 12 followup, 12 independent resolution), checksums and comparison sheets in private `revolution/leaf-shading-investigation/`. No production asset changes. Reviewable benchmark code only.

## Whole-scene review and existing graphics profiles

`whole_scene_profile.gd` is a wider diagnostic, using the actual 100 ms reflection candidate presentation script (`2c72cdf`) with the original pack in the isolated candidate project. Two passes in forward/reverse order, 120 moving frames per pass, 1280x720 output. The first launch failed in Wayland startup; retry with a new socket and a brief readiness delay completed. Retain failure log. Runtime Mesa reports 26.3.2 here versus 26.2.8 in earlier passes; compare against this pass's own 30.97 FPS baseline rather than pooling across versions. Reference repeats 30.50/31.46 FPS; other repeats vary, so small gains are not firm conclusions.

| Mode | Mean-interval FPS | p95 ms |
|---|---:|---:|
| Actual cadence candidate | 30.97 | 39.871 |
| Forest excluded from reflection only | 31.34 | 38.977 |
| Omni lights hidden | 32.59 | 37.926 |
| All shadows disabled | 54.32 | 23.712 |
| Existing viewport 3D scale 75% | 35.27 | 36.525 |
| Existing viewport 3D scale 50% | 41.76 | 32.242 |
| Court hidden | 43.12 | 30.177 |
| Stones hidden | 27.25 | 43.010 |
| Deep forest hidden | 34.39 | 35.973 |

Packed scene has eleven lights, three OmniLight3D and one shadow-enabled light. Shadows-off reduces median rendered primitives from 1,001,788 to 481,173 and draw calls from 469.5 to 232, but substantially changes appearance (53.12% of water-edge pixels differ >10 colour levels). Court deletion also substantially changes appearance; hiding stones worsens measured performance despite fewer draw calls, possibly visibility/overdraw or another effect, not diagnosed. No removals accepted. Prioritise shadow distance/caster eligibility, resolution and reflection-aware quality tests rather than continuing leaf simplification. Existing `client/world.gd` already applies `Window.scaling_3d_scale` and Engine.max_fps through profiles and saved overrides; this isolated run measures that API at native output size with actual scene rendering, not complete HUD, multiplayer or profile persistence acceptance. Full-client physical-device checklist remains the next integration gate. Benchmark output and nine verified screenshots in private `revolution/whole-scene-review/`. Preserve original art, negative evidence and device-specific profiles. No runtime or production changes.

## Bounded shadow-quality experiment

Actual packed Moon directional light has 54 m shadow distance, four cascades, fade start 0.8. Two forward/reverse repeats per mode, original pack at 1280x720 with the actual reflection candidate. Mean-interval FPS: original 31.41, 32 m 30.59, 20 m 30.69, two cascades at 54 m 35.71, two cascades at 32 m 35.88. p95 39.125/40.083/39.896/34.808/34.505 ms. Two cascades at original distance is a promising selectable candidate (+13.7% FPS, same shadow reach), not accepted visual parity: 3.52% of water-edge pixels differ by >10 colour levels; motion/cascade transitions and full-client acceptance remain open. Shortening distance alone does not improve FPS; combined gain over two cascades alone is small. All five screenshots and raw data checksum-verified; private evidence `revolution/shadow-quality-review/`. No runtime code changed. End this bounded garden toolchain pilot here; keep further gameplay/quality work in Commons, separate from creative engine implementation.
