# Focused code review — 2026-12-15

Worker self-review, **Verified** for the listed structural checks, **not independent acceptance**. Reviewed the public contracts, attach/detach/signal ownership, camera-layer restoration, dynamic mesh identity, input/app/settings dispatch, host boundary, geometry/shaders, Compendium preview, synthetic fixtures, export filters, replacement harness and source provenance.

Fixed within this slice and retested:

- Adding geometry directly to a Viewport from a parent's `_ready()` hit Godot's busy-child guard. Geometry now belongs to the runtime as a top-level Node3D; clean startup/tree exit and detach tests pass.
- Dynamic target parts can change mesh identity without changing count. Batches now compare part instance/resource identity, rebuild only that presentation group, and preserve source materials/transforms. A replacement regression check passes.
- An intent observer may detach before delivery. Dispatch now captures the host and cancels if attach identity changes; a regression verifies no stale host request. Version/layer/duplicate-ID validation is atomic before allocation.
- A camera in a different viewport would render geometry in the wrong world. Attach rejects a mismatched or unattached viewport context.
- Clean capture is nested; third-person/unequip clears local lock/scan; detach restores the originally owned camera bit without resetting unrelated bits, disconnects host signal and removes all owned nodes synchronously. All covered by focused tests.
- A final optical review found projection beyond the lens boundary. Yellow UI, geometry contour and scan sweep now share the same asymmetric lens-mask coordinates; both aspect ratios assert identical uniforms. Rendered clipping remains Unknown.
- Projection raster now covers yellow text and acquisition/waypoint marks as well as launcher controls, while leaving nonyellow glass/neutral backing unchanged by shader condition. Boolean setting glyph modulation is yellow. Pixel claims remain Unknown.
- Compendium wire/solid switching was refined to a separate solid reconstruction shader with a progressing height reveal; reduced motion presents a static final model. No wireframe scan exists in world geometry.

Shared XDG data is read-only. Initial runtime/export attempts with the order's literal shared `XDG_DATA_HOME` caused denied user-data creation; no successful shared write was observed. Final reproduction uses private workspace XDG directories linked read-only to the **same exact pinned matching templates**, with no alternate binary/template or acquisition. This operational variance is explicit in the receipt. Initial failures, the earlier 85-check checkpoint and export payloads remain private as intermediate evidence; final 103-check artifacts are separately identified.

Remaining review risks: shaders have not executed on a graphical renderer; partial occlusion/alpha ordering, view-plane/physical-glass alignment, projected contour directional arrow, original avatar/socket fit, complex/skinned meshes, preview mesh allocation/performance and physical/accessibility/input ownership need independent review. Camera/Gallery/Comms services and persistent async discovery are intentionally incomplete; unavailable responses must remain truthful. The injected example is a design seam, not approved production integration. There are no host authoritative writes or production call sites in the addon.
