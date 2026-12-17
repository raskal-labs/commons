# Genesis Garden vegetation partition experiment

Status: Verified for bounded diagnostic; not accepted as a runtime optimisation. Keep existing batches. Original compatibility pack, unrestricted reflection calls, Godot 4.7.2, Revolution Intel HD 530, isolated OpenGL 4.6 virtual Wayland at 1280 × 720. Two 120-frame runs per configuration and view, order original/12/8/8/12/original. Geometry and original source retained; only temporary eligible RingPlanting MultiMesh grouping changed. Excluded smaller batches, custom per-instance data, non-base materials and blended surfaces. 304 placements preserved across 13 original batches; 30 and 50 replacement batches respectively. Eleven ring batches unchanged.

| Cells | Static FPS | Moving FPS | Moving median draw calls | Moving median primitives |
|---|---:|---:|---:|---:|
| Original | 38.98 | 26.71 | 835.5 | 1684223 |
| 12 m | 38.99 | 26.81 | 864.5 | 1701729 |
| 8 m | 39.04 | 26.81 | 886.5 | 1718592 |

FPS is computed from mean frame intervals, not live gameplay. Less than 0.4% throughput gain with more draw calls; no practical benefit demonstrated. Matched east/flowers captures nearly identical; water-edge differs by 1.03/1.21% of pixels by more than ten 8-bit colour levels, not established as visual parity. No runtime change accepted. Source GLBs contain 99,320 unique alpha-masked triangles out of 148,716; material-sensitive LOD and alpha-card efficiency are better subsequent candidates. Alpha coverage is not a measured GPU bottleneck by itself. The read-only LOD inventory found all 40 ring mesh nodes at bias 1; ArrayMesh has no exposed surface_get_lods method in this build, so presence/absence of embedded LOD data is Unknown.

Replay `vegetation_partition.gd` in an isolated minimal Godot project alongside the existing `genesis-release/presentation.gd` and verified original pack, on actual Compatibility display with output directory as the user argument. Nine matched screenshots, raw reports, summary and hashes preserved under the GameCube private review evidence `revolution/vegetation-partition/`. Do not merge an unnecessary optimisation or change authoring assets. No production deployment.
