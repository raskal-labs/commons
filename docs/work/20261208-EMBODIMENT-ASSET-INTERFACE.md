# Embodiment runtime asset interface v2

**In Progress** for independent A/B reconciliation. Work order `ATLAS-CODEX-01`, `COM-embodiment-interface-v2-20261208`, common checkpoint `bc167a8626154b94518957549276c9e446709d41`. A changes runtime only. B owns final founder/wearable geometry, source files and candidate scenes. No B assets are included or modified here. The synthetic native scene proves the callback seam, not compatibility with unseen B output.

## Stable body and hand contract

Keep IDs, catalog identity, authorship, manifests and revisions: `bridge-officer` is Stephen, scale **1.17**, eye height **1.71 m**, current body/hand asset revision **1**; `flight-pilot` is James, scale **1.03**, eye height **1.51 m**, current body/hand revision **2**. A does not re-export GLBs or edit their scenes/catalog. B must supply a new explicit revision/manifest for changed bytes, retaining body/hand pairing and stable IDs. Godot units are metres, Y up, forward is -Z. Catalog scale applies once to the body root; eye height drives the gameplay camera independently.

The current `avatar.gd` adapter expects body root children `Upper`, `LeftLeg`, `RightLeg`; `Upper` contains `LeftArm`, `RightArm`, and the preserved `RightEye` marker. Put geometry beneath those transform nodes. `pose(seated, realised_speed_mps, delta)` owns Upper/leg Y placement and leg/arm X rotation; do not move joints into arbitrary geometry without adapting this seam together. Upper hip blends between .69 and .48 local units. Label position, seated transitions and actual-displacement gait stay in A's runtime. Other authored geometry is opaque to A.

`first_person_hands.gd` expects `LeftHand` and `RightHand` transform nodes under the paired hands scene. Its cached authored Y/Z rest positions, lower outer framing, relaxed X angle, aspect-aware lateral spacing and contextual menu raise remain at the checkpoint values. Gait uses actual camera displacement, not desired stick magnitude. Do not rename these nodes or bake catalog body scaling into hands without a coordinated adapter change. Physical/rendered arm acceptance remains Unknown.

## Optional wearable scenes

A supports optional `res://equipment/runtime/scouter.tscn` and `res://equipment/runtime/visor.tscn`. These paths are a **Proposed** B integration target; no such final scenes are authored by A. The scene root must be `Node3D` and implement:

```gdscript
func set_lens_state(state: String) -> void:
    # state is exactly "off", "raised", or "lowered".
    # B owns visibility, pivot placement, transforms and animation internally.
    pass
```

Runtime mounts that root as `OpticalEquipment` under `avatar.upper/OpticalSocket` when present; otherwise under `Upper`. The optional socket is a plain Node3D, authored in the body's local units, with its full transform preserved. A applies no geometry dimensions, hinge rotation or eye offsets to a scene implementing this callback. Preserve the existing `RightEye` marker; B may place OpticalSocket relative to it. Mesh render layers are assigned recursively for remote/third-person visibility; first-person screen optics remain runtime UI. Callback implementations must tolerate repeated same-state calls and immediate state changes. `off` hides the root and receives the callback; the next state unhides it. Descendant geometry visibility is B's responsibility.

Equipment identity is item ID + semantic name (`Scouter` or `Visor`) + revision. Identity changes replace the mounted scene; model restyling recreates the avatar subtree through the existing adapter. Scene visuals never acquire equipment, acknowledge receipt or persist lens state. Those remain the existing server inventory and `opticalLens` intent. No new authoritative `off` or equip mutation is introduced: `off` is the visual state when equipment is absent (or explicitly unequipped in a supplied appearance). Saved/replicated lowered state is still explicit; ordinary menus and chat preserve it.

Until reviewed B scenes exist, the original box-pane presentation remains a compatibility fallback using the current RightEye position and current raised rotation. Those geometry assumptions are confined to `_build_legacy`; an independent scene never uses them. An invalid optional scene is rejected with a warning instead of guessing its geometry. To remove this integration seam, omit the optional scenes; the checkpoint fallback remains available.

## Required reconciliation evidence

Supervisor must pin B's exact revisions/hashes, verify licenses/manifest, check both catalog scales and camera eyes, rest/walk/seated recovery, first/third person and peers, all three visual states and both semantic names. Exercise graphical export with B's actual scenes; the synthetic callback fixture and unchanged checkpoint assets do not independently accept them. No physical iPhone/controller result is claimed.
