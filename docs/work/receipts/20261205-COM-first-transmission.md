# December 5 first-transmission review receipt

**Verified** for a two-client synthetic walkthrough on the scoped Linux runner. The candidate is ready for a private walkthrough of the fixture on a graphical review machine. Actual resident access and canonical Garden adoption are separate gates. [Contract](../contracts/20261205-COM-first-transmission.md)

## Source and artifact

- Branch `work/codex-foundation-20261202`, base `918f9c7`. Authority and ownership `2985468`, clear landing and travel rollback `de99edb`, exact Web export source `cbc3b114f3cf881d1810f7137fd882530cca5812`, capture provenance option `5d8c4a4`.
- The Web export is `/tmp/commons-transmission.2DGe41/review-web`. Logs and the source pin are in `/tmp/commons-transmission.2DGe41/review-evidence`. The archive run used Node 24.22.1, Godot 4.7.2.stable.official.ed1daf0bf, matching non-threaded Web export templates and the already installed dependency lock. The PCK is about 24 MiB and the WASM about 38 MiB. These are artifact sizes.
- To build another copy from the pinned source, archive the revision into a new disposable directory, use the scoped runner with Godot 4.7.2 and its matching templates under disposable XDG, and run `sh deploy/build-garden-room-fixture.sh <private-output>` there. Use the fixture build script so the ordinary Hall export retains its Garden exclusions. Recheck the resulting hashes.

| Export | SHA-256 |
|---|---|
| `index.html` | `d2aaeb64080c94b5e1ba82e01fdc5d90bc565119d779f52d58ea3c6f4d6ece3f` |
| `index.js` | `33c94cb3175f3333b82e2a3be5e8e86f77986f0aa2042b1631f6367a4e5bb6ba` |
| `index.pck` | `93af26214753ced5f4bfe868f3c74163f0ae67be6f52c3b560b0c12a7369bc34` |
| `index.wasm` | `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0` |

## Local launch

Run from the review checkout on the graphics-capable review machine, substituting the private export path if copied there.

```sh
review_data=$(mktemp -d /tmp/commons-transmission-play.XXXXXX)
NO_PROXY=127.0.0.1,localhost,::1 no_proxy=127.0.0.1,localhost,::1 \
  node tools/review-transmission.js /tmp/commons-transmission.2DGe41/review-web \
  "$review_data" cbc3b114f3cf881d1810f7137fd882530cca5812
```

Open the two printed loopback URLs. Each represents one prebound synthetic founder on this machine. Enter Hall, approach the labeled Safe Passage stone, and use **Safe Passage**, **E**, or the gamepad south button. Confirm, wait for the Garden arrival to finish, then receive the offer and continue through boot and the receipt. Options includes reduced motion, optical tint, touch controls, Inventory and Disconnect. The launcher keeps the synthetic database and captures in the supplied private directory. Stop it with Ctrl-C. Reuse its directory to check persistence and create a fresh directory to replay both first arrivals. Launch the native two-client probe with `godot --headless --path client --script "$PWD/tools/rehearse-transmission.gd" -- <James-URL> <Stephen-URL>` against a fresh relay.

## Verification

- **Verified.** The archived checkout passed 41 repository tests. The new two-client server scenario covered direct route rejection, reach, early and cancelled passage, room audit rollback, disconnect before commit and reconnect after commit, offer eligibility, grant audit rollback, duplicate grant convergence, cross-owner acknowledgement rejection and protected ownership. The sealed checkpoint test copied a synthetic capture, verified the recovered seal, then resumed the pending receipt on a separate writable copy and acknowledged it twice. The Lane B study passed 11 checks in a separate disposable replay with its missing pinned reducer restored from local `e973d27`. Neither that reducer nor the avatar study is a runtime dependency.
- **Verified.** Godot native headless ran both room scenes and real loopback sockets, exercised both recipient boots, reduced-motion and normal transitions, camera restoration, synthesized RB tap/hold, and peer-visible worn equipment. The Web PCK loaded in an empty native probe and instantiated Hall, Garden and the passage shader resource. The pack had no private documentation, studies, server, inspection or database trees. The loopback relay served byte-identical HTML, JS, PCK and WASM. The Web artifact directory contains only client build output and static browser files.
- **Blocked, asset.** Locate Stephen’s exact fitted upright Shield 17 file and verify its geometry, material and source digest. The labeled review prism and original line rune exercise the interaction. The optical lenses are provisional, and the receipt uses a small shared yellow model with static reduced-motion presentation. No sourced fanfare is included.
- **Blocked, visual acceptance.** Compare the fixture and proposed stone/landings with Stephen before canonical Garden adoption. The scoped host had neither X11 nor Wayland nor a browser executable. Shader rendering, optical fit, screenshot composition, browser chat/photo and frame performance remain **Unknown**. The native probe does not produce photo pixels. The capture test checks scoped upload and recovery with synthetic bytes.
- **Blocked, permissions.** The local launcher grants access to the two synthetic seats on its loopback ports. Actual resident sign-in and shared access require explicit authorization. No live grant, production checkout change, system service, external host or push occurred.
- **Unknown, devices.** Real phone and controller input, touch/keyboard ergonomics and physical-device performance were not tested. The one-action fallbacks use text and keep the broader Modern preset and Pocket glyph work open. Browser Photo uses the existing clean capture viewport. Native boot omits the camera diagnostic when the browser capture bridge is unavailable.
