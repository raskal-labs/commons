# Grand Atrium threshold concept — Living Threshold A

Status: **Proposed for Steve's review.** This is a reusable, isolated Godot study—not an approved
Atrium design, room integration or deployment.

The threshold is meant to feel like the Commons is changing state rather than merely passing through
a door. Two clean stone piers carry narrow silver insets and a shallow, open canopy. Water rills and
loose planting pockets soften the geometry without reducing the central approach. A seventeen-sided
Guidestone bay sits outside the walking line. The interior Atrium, inscriptions, symbolism, final stone,
plant species and lighting language remain deliberately unresolved.

## Dimensions and modular parts

- 5.4 m clear central opening; 4.65 m nominal clear height.
- Separate Structure, Path, WaterRills, PlantingPockets and GuidestoneBay groups.
- Arrival, Atrium and Guidestone interaction anchors.
- Editable exported width, height and depth values.
- Primitive study geometry only; replaceable by optimized GLB modules after approval.

The current twilight preview is a presentation aid, not a requirement that the Grand Atrium share the
Genesis Garden's perpetual twilight. The restrained palette is intended to judge massing and circulation.

## Verification

```sh
godot --headless --path studies/skye/atrium-threshold --script res://verify_threshold.gd
godot --headless --path studies/skye/atrium-threshold res://atrium_threshold_preview.tscn
```

The verifier checks the clear opening, required modular groups, paver field, paired rills, seventeen-sided
Guidestone placeholder, interaction clearance and relocation of a second independent instance.

`render_concept.py` generates the dated Blender preview and editable `.blend` presentation source from
the same stated dimensions. It is supplementary evidence; the Godot scene remains the reusable asset.

No upstream package or paid asset was used. This source uses Godot primitives and the repository's
existing engine direction. No sound is included; Steve retains sound production.
