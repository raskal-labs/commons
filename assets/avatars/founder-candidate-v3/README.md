# Founder embodiment art candidate

**In Progress — resident and supervisor review pending.** This is an isolated source/asset proposal for `COM-founder-embodiment-art-20261208`, contract `ATLAS-CODEX-01`, based on `bc167a8626154b94518957549276c9e446709d41`. No production catalog registration, runtime substitution, identity change, commit, deployment or Gallery publication.

- `source/commons-founders.blend`: editable original geometry, material palette, 30-bone rigs, source weights, NLA actions, matching arm copies and all three optical assemblies. Named collections separate bodies, arms and equipment. Bodies overlap at their metre-space origin intentionally; isolate a collection to edit. Enable one NLA track at a time to inspect a clip; tracks are muted in the source rest view. `source/.gdignore` keeps Godot from invoking Blender on editable sources.
- `export/`: seven portable GLBs: two complete bodies, two camera-relative arm sets, pink monocular Scouter, full-width teal Visor, neutral full-width fallback. No textures, lights, camera, footage, downloaded asset, collision or gameplay script is embedded. All geometry/materials authored in this workspace.
- `adapter-manifest.json`: candidate catalog mapping, coordinates, rig/socket/material contract, clip semantics, states and explicit integration work. It is **not** a replacement for the live catalog.
- `geometry.json`, `binary-checks.json`, `source-checks.json`, `godot-checks.json`: measured source geometry and actual exported/imported checks. The binary file is authoritative for exported counts and hashes.
- `fixture/`: independent Godot review scene and tests, with Hall light values from `client/hall-room.tscn`. No network, SQLite, captures or production world code. Keys: 1 idle, 2 walk, 3 sit, 4 interact; O off, U raised, D lowered, G provisional neutral tint. The independently exported neutral model is separately tested.

## Reproduce offline

From repository root, using the existing tools (no dependency installation):

```sh
/usr/bin/blender -b -t 2 --python tools/founder-art/build_founders.py
python3 tools/founder-art/check_assets.py
/usr/bin/blender -b -t 2 --python tools/founder-art/check_source.py
python3 tools/founder-art/write_manifest.py
/usr/bin/blender -b -t 2 --python tools/founder-art/render_review.py -- all
python3 tools/founder-art/make_review_sheets.py
```

Run Godot with `XDG_CONFIG_HOME`, `XDG_DATA_HOME` and `XDG_CACHE_HOME` set to dedicated directories inside `.private-founder-review/`, then:

```sh
/var/tmp/commons-build.4xrN1C/godot --headless --path assets/avatars/founder-candidate-v3 --editor --import
/var/tmp/commons-build.4xrN1C/godot --headless --path assets/avatars/founder-candidate-v3 --script res://fixture/test_import.gd
/var/tmp/commons-build.4xrN1C/godot --path assets/avatars/founder-candidate-v3
```

For bounded render jobs, set `COMMONS_RENDER_SELECT` to comma-separated output stems (for example `flight-pilot-front,flight-pilot-face`) while invoking `-- all`; run one job at a time.

The final Godot command opens the graphical fixture when a display is available. Headless startup verifies logic/import only, not rendered Godot appearance. Private source stills, raw logs and actual review renders live in ignored `.private-founder-review/`; they are deliberately outside distributable assets. See the [receipt](../../../docs/work/receipts/20261208-COM-founder-embodiment-art.md) for their inventory, results and known limits.

## Art and authority boundary

James remains stable model ID `flight-pilot`, with 1.51 m standing eye height; Stephen remains `bridge-officer`, 1.71 m. Candidate body scale is **1.0**, because legacy catalog scale is already incorporated into the candidate's authored world dimensions. Applying legacy 1.03/1.17 again would break fit. No collision nodes are authored: runtime collision and server authority must remain unchanged.

Eyes are geometry with explicit materials: James blue `#3D82B8`; Stephen blue `#538DA2` with a smaller hazel centre `#9E925A`. No eye colour was inferred from names, identified people or coloured film lighting. The film supplies visual design reference only. Skin and hair are broad artistic colour interpretations. Lower trousers, belt and boots are interpretations consistent with visible outfits, not recovered reference details. Faces remain deliberately simplified; recognisability and preferred detail require James/Stephen's review.

No requirement has been changed by this candidate. Existing interim assets, stable IDs and revisions remain intact. Any accepted rig adapter or runtime material change belongs to supervisor integration with lane A.
