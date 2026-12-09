# Genesis Garden review

This review imports Stephen’s Genesis Garden into the Godot 4.7.2 project. The garden opens at the pool and offers the authored camera viewpoints, four bench views, and free walking. The room uses metres, the pool centre as its origin, and negative Z as north. The authored GLBs and manifests preserve the positions of the 124 stones, including the raised outer ring and northern triliths, alongside the paths, arcade, benches, planting, moss relief, and the first cutting.

## Open the review

In Godot, open `client/project.godot`, select `garden/genesis_garden.tscn`, and run the current scene. From the repository root with Godot 4.7.2 on PATH:

```sh
godot --headless --editor --path client --import
godot --path client --scene res://garden/genesis_garden.tscn
```

With the matching Web export template already available, export into a disposable directory:

```sh
sh deploy/build-garden-preview.sh "$(mktemp -d)"
```

The resulting Garden review can be served independently from its export directory. Use the viewpoint menu to inspect the garden and drag to look around. Walk with WASD, arrows, or the touch controls.

The review scene uses local camera controls and authored default placements. The pool uses a Godot reflection camera with a rippling surface. Godot’s Compatibility renderer supplies the lighting and materials. Shared garden presence, paired-seat reservations, chat and persisted object changes depend on the shared room contract and have no connection to this preview. Founding Hall remains the default project scene. Its Web preset excludes the garden files so its export stays independent.

## Compare the same views

Open the original `commons/dist/Stonehenge-Court.html` and the Godot review. Use matching window proportions and select these named views.

| View | Check |
| --- | --- |
| Plan view | Arcade surrounds the meeting court. The paths cross the expanded stone ring and the trees sit beyond it. |
| East approach | The entrance and routes around the court remain passable. |
| South seat | The tallest northern trilithon sits beyond the pool in the seated sightline. |
| Flowering stones and Ivy walk | Lavender, roses, honeysuckle and ivy retain their authored placement. |
| Moss banks | The camera follows the low changes in ground elevation while walking. |

Run the local geometry and navigation checks after importing:

```sh
godot --headless --path client --script res://garden/verify_preview.gd
```

## Source and regeneration

The source is Stephen’s December 2 server package, Object Snapshot Recovery 1, with SHA-256 `a3e9826fbb32643a35ce54a9afdf76a071720ee23a663b7f0e0822237c2a2c9d`. The package contains the Blender source, editable placement data, original Three.js room, and the standalone reference. Godot imports the original stone GLB, evening panorama and layout manifests. The remaining GLBs bake the original garden’s compact profile, with the near-detail flower meshes and authored textures. The bake writes its instance transforms to `instances.json` for Godot’s MultiMesh nodes.

Extract the original package and run `npm ci` in its `commons` directory. Then run the following from the repository root with a Chromium executable available:

```sh
node tools/bake-genesis-garden.mjs /path/to/extracted-package/commons client/garden/assets /path/to/chromium
```

Stone shapes and the earlier measured reconstruction are adapted from Anthony Johnson’s *Stone Plan* (CC BY 3.0). Approximate outlier positions are adapted from Adamsan’s *Stonehenge plan* and are offered under CC BY-SA 3.0. Ivy textures use ambientCG Leaf Set 029 (CC0). [Johnson’s plan](https://commons.wikimedia.org/wiki/File:Stone_Plan.jpg) · [Adamsan’s plan](https://commons.wikimedia.org/wiki/File:Stonehenge_plan.jpg) · [Leaf Set 029](https://ambientcg.com/a/LeafSet029)

## December 3 matched review and disposable room

Compare the untouched PR2 standalone with the B1 diagnostic using the five shared views and fixed 1280 × 720 framing in the review tool. B1 uses its compact tier for these views. Its full tier and eight original paired eye positions remain available in the diagnostic project. Stephen and the joint reviewers must approve any visual baseline before Garden convergence advances. The capture script can produce PNGs on a graphical runner. [Independent evidence and artifact locations](work/receipts/20261203-A-B2A-review.md)

The optional Hall–Garden roundtrip uses a provisional room ID and a central-court walking boundary. The fixture renders the extracted authored geometry and uses the source bench IDs for two ephemeral seats each. Its water shader runs without the standalone reflection camera. The travel confirmation button stands in for the runic stone during the rehearsal. The authored appearance, position and interaction rules of a future travel stone remain open. [Fixture receipt](work/receipts/20261203-A-B2B-fixture.md)

## December 8 · measured Genesis traversal candidate

**In Progress** for Debug's independent release acceptance; **Verified** for the isolated geometry compiler and offline checks. This applies to the exact `compatibility.pack` / `summer_evening_review.tscn`, not the earlier standalone preview. Stephen's pack, scenery, dimensions and all source manifests remain unchanged.

The candidate opens **2,254.75 m²** in **36,076 connected 0.25 m cells**, reaching the accessible stone ring and supported banks/outer paths. The outer envelope is **X −35.75…35.75 m, Z −35.25…34.5 m**; only the cells in the [supported-region map](work/20261208-GENESIS-WALKABLE-MAP.svg) are allowed. This is not an open rectangle. Pool/coping, measured physical objects, unsupported gaps, disconnected islands and backdrop remain closed. Four tested annular sectors have supported routes; four require court detours. A complete ring circuit is not claimed.

The earlier **89 m** value configures standalone free walking; the older moss grid's approximate **±36 m** extent does not itself authorize terrain. The baseline shared service restricted players to **±7 m**, with client prediction at **±6.98 m**. The new compiler measures the actual current mesh faces and exact CPU instance matrices, fills only ≤0.5 m seams backed by the authored floor beside detailed paving/moss, applies a 0.22 m body margin and 2.2 m clearance, and retains the component connected to the existing arrival. Heights are finite triangular grid samples; the measured error against 1,402,784 source samples is at most 4.65 cm, within the compiler's 5 cm threshold.

Node remains authoritative. The client uses the same versioned mask, segment crossings and height interpolation; the server limits segment length and sustained speed. `genesis-garden` / `server-export-1-compatibility` continues to identify the artwork and saved room key, while a separate navigation revision/hash identifies traversal. Existing saved records are retained and revalidated on resume. Seats, arrival poses, travel and the earlier fixture/Hall paths keep their authority and identifiers.

Graphical completion, actual browser gameplay and physical devices are **Unknown**. The conservative boundary is based on measured current-scene support, not a visual acceptance. See the [contract](work/contracts/20261208-COM-genesis-walkable-expansion.md), [geometry evidence](work/receipts/20261208-COM-genesis-walkable-geometry.json), [route evidence](work/receipts/20261208-COM-genesis-walkable-routes.json), [interface-v2 integration guidance](work/20261208-GENESIS-WALKABLE-INTEGRATION.md) and [receipt/rollback](work/receipts/20261208-COM-genesis-walkable-expansion.md). No deployment was performed by this worker.
