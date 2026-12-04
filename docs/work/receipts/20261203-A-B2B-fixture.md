# Lane A provisional Garden room receipt

**Verified for the bounded disposable rehearsal** on `2cd8824f5061a4e0125f837c6a8bf112990da473`. Canonical C006-B2B is **Blocked** pending Stephen's joint visual approval and subsequent authorization. This is implementation self-verification. [Contract](../contracts/20261203-A-B2B-fixture.md)

- The fixture uses `c006-b2b-garden-review-only` and `stephen-pr2-fixture-1`. The extractor uses the pinned PR2 scene and samples its central terrain. Its 29 × 29 half-metre grid supports a bounded ±7 m court rehearsal. The server validates positions and samples each accepted segment at up to 25 mm intervals. It rejects short moves into the bench and sends authoritative correction. This coverage is limited to the central court and representative test routes.
- The extracted scene retains the authored geometry and separate assembly restores PR2's lanterns and 50 foliage batches. It has no standalone camera, UI or reflection update. B1 supplies the original four bench IDs and eight paired seat anchors. The two-client test reserves two distinct Southeast places, stands at a prior walking position and verifies the persisted room pose in a recovered database.
- Presence and a bounded transient chat transcript follow the active server room. The capture API binds a private token to the authenticated proxy subject, socket and current visit. The harness checks same-visit author access, another account presenting the token, wrong-room listing, byte retrieval and rejection after departure. The existing capture transaction checks the visit again at commit and recovers the file with its audited digest. The test uses synthetic PNG bytes over HTTP. Browser framing and rendering remain Unknown. Hall capture stays gated during room rehearsal.
- The existing room confirmation stands in for the runic stone and exercises the same reversible room-change intent. Cancel retains the visit. The scene position, rune and access design remain with Stephen and the joint review.
- Reproduction used `git archive 2cd8824`, the four historical archives in the [C006-A receipt](C006-A-COM-room-lifecycle.md#reproduction), runner variables with disposable HOME/XDG/TMP and web/data roots, and Node 24.22.1, npm 11.19.1 and Godot 4.7.2.stable.official.ed1daf0bf on Linux x86-64. Ran `godot --headless --editor --path client --import`, `npm --offline test`, `npm --offline run build:web -- <Hall directory>` and `sh deploy/build-garden-room-fixture.sh <fixture directory>`. The sole authenticated server setting added is `COMMONS_REVIEW_GARDEN_FIXTURE=1`, which requires room rehearsal, proxy-only authentication, a loopback bind and explicit isolated paths. The tests use a synthetic account and gateway.
- The suite passed 40/40, including native Hall–Garden–Hall, the authenticated two-client test and verified checkpoint recovery with Garden sources, room poses and capture bytes. The native pack probe instantiated the fixture subtree and its 50 foliage batches and checked pack separation. The standard Hall export excludes all three Garden trees. Loopback HTTP returned the exact primary exported bytes. Dedicated fixture browser gameplay remains Unknown.

| Evidence | SHA-256 |
|---|---|
| Extracted `garden-room.tscn` | `0693324b04a29197edbd836d8257858a4de2b951ceb214e198c16fffc125db37` |
| Ground grid | `566cb0af52a7e9d2c1184e0ffc270ad88898050d2b5ed151cf5617027f16403a` |
| Foliage and lights assembly | `592b1f22be3fe2cbc4e43b902736f5385e98afea02c747e632f0036064d10613` |
| Fixture `index.pck` | `2c62ef7a73eb526781f45c05749f2848ae92cb15c1f1c3c137fb5356d3c006c1` |
| Hall `index.pck` | `057a6c247f71b7afd39a21d4566a9db8b7842b4f631117b36b3c05a6274e2506` |
| `verified-suite.log` | `2ecfe3528b0188204e49894041389dcc331c7601f81294e712b132c83d3e5a30` |

Artifacts are in `/tmp/commons-lane-a.aoqDvn`. The checkpoint specimen is created and cleaned up by the test. The fixture transcript and occupancy reset when the disposable process stops. One-stream recovery and representative interior routes do not establish complete Garden collision, performance, durable chat, or canonical room compatibility.
