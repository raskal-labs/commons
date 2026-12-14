# Founder candidate v0.4 — interrupted build continuation

**In Progress** for independent/resident acceptance; technical evidence is scoped in the [receipt](../../../docs/work/receipts/20261208-COM-founder-art-v04-finish.md). No runtime integration, commit or deployment. Preserved v3 candidate remains the rollback baseline.

Seven `export/*.glb` assets and editable `source/commons-founders.blend` retain `flight-pilot` and `bridge-officer`, world eye heights 1.51/1.71 m, common 30-bone hierarchy, body idle/walk/sit/interact and matching first-person arms. James keeps rust flight jacket/harness/fingerless gloves; Stephen keeps dark high collar/teal trim/bare hands. Blue irises for James; identical concentric green-blue-hazel irises for Stephen, no grey hair. Lower garments/boots and hidden construction are extrapolated.

Actual reviewed preliminary appearance is preserved. The interrupted expression build replaces the rectangular mouth artifact with a narrow integrated colour crease; the same lens pivots now stop at 88° rather than the hair-intersecting 104°. Uniform export now carries original linear vertex colours and correct mask tags. No face/uniform redesign or runtime authority change.

Read [adapter manifest](adapter-manifest.json), [provenance](provenance.json), [palette schema](palette-schema.json) and [palette adapter](PALETTE-ADAPTER.md) before integration. Candidate dimensions already use world metres: use scale 1, never reapply legacy catalog scales. The skeleton requires an adapter for the legacy rigid-node avatar/hands code. Optical scene wrappers implement the interface-v2 `set_lens_state` callback and attach at the eye origin. No baked HUD/lights, collision geometry, external textures or new dependencies.

Open this directory as its own Godot 4.7.2 project. Fixture keys: 1 idle, 2 walk, 3 sit, 4 interact; O off, U raised, D lowered; G neutral glass preview; P/H founder palettes; F first-person; Tab founder. G is a same-geometry neutral material preview; the independent generic full-width GLB is tested separately. This scene does not persist player state.

Reproduction from repository root (Blender 4.3.2; two threads, one heavy job at a time):

```sh
python3 tools/founder-art-v4/run_checks.py --build --render
```

Set `COMMONS_BLENDER` and `COMMONS_GODOT` to already staged executables when defaults differ. No download/install/retry occurs. The Web preset points to the supplied local matching nonthreaded 4.7.2 template; change that development-only path for another machine. Run `write_manifest.py` after final checks/docs to refresh exact hashes. Raw logs, source footage, actual renders and review sheets stay in ignored `.private-founder-v4/`; `package-manifest.json` excludes private media and import caches.

Rendered review boards include front/side/back, faces, poses, first person, optical states and alternate uniform previews. Exact chat-board SHA256 comparison remains **Blocked** because the file was not transferred. Artistic approval, actual-room fit, continuous/solid-volume clipping, graphical Godot/Web rendering, device performance and physical devices remain **Unknown**. See receipt for measured counts and known simplification limits.
