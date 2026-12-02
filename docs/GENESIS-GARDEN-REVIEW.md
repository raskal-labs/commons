# Genesis Garden review

This review imports Stephen’s Genesis Garden into the Godot 4.7.2 project. The garden opens at the pool and offers the authored camera viewpoints, four bench views, and free walking. The room uses metres, the pool centre as its origin, and negative Z as north. The authored GLBs and manifests preserve the positions of the 124 stones, including the raised outer ring and northern triliths, alongside the paths, arcade, benches, planting, moss relief, and the first cutting.

## Open the review

In Godot, open `client/project.godot`, select `garden/genesis_garden.tscn`, and run the current scene. From the repository root with Godot 4.7.2 on PATH:

```sh
godot --headless --editor --path client --import
godot --path client --scene res://garden/genesis_garden.tscn
```

For a browser review, install the matching Web export templates and run:

```sh
sh deploy/build-garden-preview.sh
```

Start the existing Commons Node server with its normal local configuration, then open `http://127.0.0.1:43120/garden/index.html`. The browser preview can also be served independently from its export directory. Use the viewpoint menu to inspect the garden and drag to look around. Walk with WASD, arrows, or the touch controls.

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
