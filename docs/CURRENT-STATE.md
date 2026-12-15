# Commons current state

## December 15, 2026 — isolated core interface/graphics checkpoint

**In Progress** for independent supervisor acceptance, uncommitted on exact base `4bfbcbeb43c2d21805bb2c3e32734a1ff1265d77`. Standalone menus/chat, optical suspension without destructive data changes, graphics profiles/overrides, local device preference migration/reset and innate lock provenance are implemented. **Verified** only for source/headless/package and disposable handler checks recorded in the [receipt](work/receipts/20261215-COM-core-interface-graphics.md); full transport/browser **Blocked**, physical Revolution/iPhone/Apple TV **Unknown**. No live operation, commit, push or deployment. [Reconciliation](work/20261215-COM-core-interface-reconciliation.md) and [physical checklist](work/20261215-COM-core-interface-device-checklist.md) define supervisor follow-up. Earlier production evidence below remains historical; this checkpoint does not change production.

December 15 isolated native-delivery candidate: **In Progress** on exact base `4bfbcbeb43c2d21805bb2c3e32734a1ff1265d77`, uncommitted. Same-world native authentication, signed dual export/package delivery and local installer/recovery source are staged. [Receipt](work/receipts/20261215-COM-native-production-client.md) records tests, actual artifact hashes and explicit acceptance blockers. Web/Linux export and headless native startup are **Verified** for this runner only; real simultaneous native/browser play is **Blocked** (`listen EPERM`), live OIDC/mappings and physical Revolution/iPhone/Apple TV checks **Unknown**. No live state changed; supervisor owns integration with core-interface/graphics and release.

December 15 isolated **COM-scouter-os-module-20261215** checkpoint: reusable standalone addon and two synthetic hosts staged uncommitted on `4bfbcbeb43c2d21805bb2c3e32734a1ff1265d77`; **In Progress** for supervisor acceptance. Source/replacement/PCK each pass 103 checks; standalone Web builds. Rendered/device acceptance and exact model attestation remain unresolved; repository npm suite 7/8 files passes. No production integration. [Receipt](work/receipts/20261215-COM-scouter-os-module.md).

December 13 UTC: latest production `66b36f4` on native GameCube, CT108 stopped; Sunshine on-demand (currently stopped), world remains online. Physical playtest found presentation and usability defects. [Corrective visual atlas](work/visual-reference/scouter-os/README.md) supersedes conflicting v0.1 interaction/optical design; implementation Proposed. [Sound-event seam](work/20261213-COM-sound-events.md) source checks Verified, not deployed.

December 12 Pacific isolated implementation checkpoint: **In Progress** for Debug's independent acceptance. [Scouter OS implementation receipt](work/receipts/20261212-COM-scouter-os-v01-implementation.md) records uncommitted A–D source on exact base `e13d3b7d07b7a386dd24ee7279db58bc1ac8f026`: nonmodal six-application launcher, scoped mesh targeting/independent lock, protected camera review and an explicitly synthetic scan/photo assignment, plus paired semantic commands. Native/offline evidence is bounded; full socket regression and browser rendering are **Blocked** here. Physical-device and signed-in defect acceptance remain **Unknown**. Global gameplay camera, real specimen metadata/placement, integration and release remain gated. No commit, push, deployment or live operation.

December 12 Pacific source-only checkpoint: [Scouter OS v0.1](work/20261212-SCOUTER-OS-v0.1.md), [audit](work/20261212-COM-contract-audit.md). Swipe activation Verified in 242 synthetic checks; launcher and integrated specimen remain In Progress. Prior live baseline evidence in [Dec 11 reconciliation](work/20261211-COM-pending-reconciliation.md), not freshly authenticated. Core and native host-return candidate preparations have intact DevKit receipts and await independent review.

Latest deployment checkpoint: [December 6 TV launcher receipt](work/receipts/20261206-COM-tv-launcher.md). Earlier sections retain their dated historical evidence.

Evidence captured 1 December 2026. Status applies to the stated check, environment and revision. See the [execution plan](EXECUTION-PLAN.md) for upcoming work.

## Source and deployment

| Surface | Status | Observed evidence |
|---|---|---|
| GitHub default branch | Verified | Documentation baseline [`5f2ad18`](https://github.com/raskal-labs/commons/commit/5f2ad189315c07b723ebc7d5b950f22210e9fa17) has the Godot single-room client and baseline Node service. Two isolated server tests passed. |
| GameCube live service | Verified | `commons.service` active with `/lab/commons/server/index.js`, clean detached checkout [`e5094a5`](https://github.com/raskal-labs/commons/commit/e5094a5c46d89c2adbf26ba84519694273c130f0), serving `/lab/commons/public`. Edge returned a 302 and unauthenticated origin `/healthz` returned a 403 in proxy-only mode. Signed-in play, current server-byte provenance and exact browser-export source commit remain Unknown. |
| Live export and historical backup | Verified | Checkpoint `gamecube-founding-hall-20261201T142049Z` contains a SQLite backup, source tar, web-export tar and initial ledger. All three payload hashes match the receipt and SQLite integrity is OK. Current `index.html`, `index.pck`, `index.wasm` and `captures.html` match their archived bytes. The copied database has chair, chat, characters and captures. |
| Feature ancestry | Verified | [Capture `0e3b281`](https://github.com/raskal-labs/commons/tree/0e3b281bddd9e46ac8d15c9cb1a2aca0dbc48d65) → [character `e5094a5`](https://github.com/raskal-labs/commons/tree/e5094a5c46d89c2adbf26ba84519694273c130f0) → [founder avatars `69e501b`](https://github.com/raskal-labs/commons/tree/69e501bf66940bd061c069ad677cd0262cfc548a). Founder passes five isolated server tests, including identity and captures. Godot 4.7.2 produced a fresh Web release export and the native project started headlessly. The pre-reconciliation default-branch/founder merge preview was clean. The three feature refs remain independently traceable. |
| Controls design source | Verified | [`e018907`](https://github.com/raskal-labs/commons/commit/e018907f4dd1cfbab4cda81daa4fb987f44668c3) adds remap-aware Pocket glyphs. Six design files on that branch, including original mockup copies, are incorporated in this documentation change. |
| Local branches and worktrees | Verified | Seven registered GameCube worktrees inspected. The capture and character staging trees had untracked dependency links. The live and other inspected staging trees had no reported edits. No issues or PRs were returned by GitHub search at discovery. |
| Workshop | Proposed | GameCube `pct` inventory accessible. No named Commons workshop among the listed containers. Proxmox LXC is the immediate design, Incus on Dolphin is later. [Workshop](development/WORKSHOP.md) |
| Garden source and handover | In Progress | Dec 2 Object Snapshot Recovery 1 archive received; ZIP CRC and all 172 root hashes verified in conversation workspace. GameCube transfer Verified; import investigation In Progress and matched review Proposed. [Intake receipt](work/receipts/GARDEN-SOURCE-20261202.md). Stephen’s pinned Godot scene supplies the compact playable review. Joint comparison and shared-room integration remain pending. [Garden review](GENESIS-GARDEN-REVIEW.md). Preserve prior 0.3.1 reference separately. [Sources](SOURCES.md) |

## Features

| Workstream | Evidence and gap | Status |
|---|---|---|
| Founding Hall, movement, seats and chat | Main and founder tests verify two visitors, chat, exclusive occupancy and saved chair positions. One Godot scene with server bounds on reported player positions and transient occupancy. Chair manipulation and keyboard on a physical phone need current play checks. | Verified |
| Capture modes and inbox | Capture descends into both character and founder branches. Branch source and tests cover capture authorization, provenance and restart. Current web artifact includes capture files. Confirm signed-in Photo, Selfie, Debug and Tripod, native keyboard and clean output on devices. | Verified |
| Character resume | Character and founder source support stable saved characters and appearance. Founder tests verify browser resume, separate sessions and provisional resident profiles. Production founder binding, editable accent and room-specific resume are separate work. | Verified |
| Interim avatars | Godot scene sources and body/hand exports at `69e501b`; Bridge Officer revision 1 and bearded Flight Pilot revision 2. Prior Chromium visual QA recorded in the Space. Actual two-room matching and Gallery ingestion await their tasks. | Verified |
| Event and asset history | Initial manual ledger and archive exist. The isolated review branch has bounded atomic audit for chair, participant character and pose, chat and capture metadata. Hosted evidence covers chair. Full capture-file recovery, semantic manifests, version-labelled real screenshots and restore rehearsal remain open. | In Progress |
| Two-room Godot build, Modern controls, Pocket HUD | Documented for implementation. The reference Three.js release and the live single-room Godot build are separate. | Proposed |
| Player accents, visor, drones, consumable capsules, shared entry composer and 3D guestbook | Specifications and visual concepts exist. Existing capture inbox is the reusable precursor. No runtime feature assets for drones or capsules were identified in the inspected Git branches. | Proposed |
| AI participants and deferred proposal | Scoped AI access is open. Rich Live/Draft/Offline/History UI, scrapbook, Forge, Matrix and Quartz Chamber are later design tracks. | Proposed |

## Checks still needed

- Identify the running build revision from a deploy/build receipt. Record which physical phones, browsers and controller profiles actually pass the tested loop.
- Rehearse a consistent database and linked-capture restore. Record exactly which audit history begins at instrumentation and which prior events are evidenced by the ledger.
- Locate Stephen’s authoring source, authenticate its next revision, capture exact original room viewpoints and settle the Founding Hall layout and stone-edit permissions together.
- Read missing original chat transcripts and unsupported attachments. [Source coverage](SOURCES.md)

## C002 review workspace — 2 December 2026

Verified for standalone foundation: [portable world contract v001](WORLD-CONTRACTS.md), standalone validators and a partial fixture are prepared on base `1196676` in the existing isolated workspace. Five focused contract tests passed; the existing five server tests are Blocked by sandbox loopback `listen EPERM`. Godot 4.7.2 Web export and native headless startup exited 0; the export logged denied editor socket creation. No browser or physical device was exercised. Git staging is Blocked by read-only `.git`; implementation and receipt remain uncommitted. Independent host review subsequently passed all 10 tests; implementation and receipt committed. Original sandbox failures retained in receipt. See the [C002 receipt](work/receipts/C002-COM-contracts.md) for commands, hashes, limitations and the contract boundary. No active protocol, database, deployment or garden change.

## C003 review workspace — 2 December 2026

Verified for C003 increment A; runtime integration remains In Progress. The internal SQLite audit adapter and disposable placement fixture exercise atomic state/event writes, request replay and protected stream reads. See the [C003 receipt](work/receipts/C003-COM-event-core.md) for the tested revision, environment and remaining coverage. Increment A had no runtime call site.

## C003-B review workspace — 2 December 2026

Verified in the scoped runner for authenticated preview chair placement on `6e9871f`. All 17 offline tests passed, and Godot 4.7.2 Web export and native headless startup exited 0. Independent hosted review and two human chair moves are Verified. Device and input method for those moves were not independently established. See the [C003-B receipt](work/receipts/C003-B-COM-chair-runtime.md) for artifact location, hashes, preview configuration and verification limits.


## C003-C review workspace — 2 December 2026

Verified after independent review. The isolated authenticated review runtime audits participant creation, changed name/appearance fields and persisted room-local poses in the existing chair stream. The offline suite and synthetic C003-B upgrade rehearsal are recorded in the [C003-C receipt](work/receipts/C003-C-COM-character-audit.md). Startup seeds/bindings, general schema migration and checkpoint/restore remain separate. C003-D covers chat and capture writes. C003-C has no hosted activation or client build change. Browser, physical phone and controller coverage for this increment are Unknown.


## C003-D review workspace — 2 December 2026

Verified after independent review. The local authenticated review runtime audits chat insertion and retention, capture creation with verified staged bytes, and actual note/status changes. Evidence and remaining file recovery and access limits are in the [C003-D receipt](work/receipts/C003-D-COM-chat-capture-audit.md). Hosted activation, browser, phone and controller checks are outside this run.


## C003-E review workspace — 2 December 2026

Verified after independent review. Opted-in authenticated review startup now validates known SQLite schema shapes and records the coverage boundary and actual schema, seed and founder-binding changes with a dedicated system actor. The [C003-E receipt](work/receipts/C003-E-COM-system-audit.md) records the offline suite, the disposable pre/post migration checks and the remaining detection limits. The run used local Node HTTP and WebSocket clients. Browser, physical phone and controller coverage for this increment are Unknown. Production migration requires separate approval and C004 checkpoint tooling.

## C004 review workspace — 2 December 2026

Verified for the bounded offline recovery slice after independent review of implementation `3e134a1`. The offline suite passed 32 tests, including both archived upgrade rehearsals. An audited synthetic WAL-backed world recovered to two separate directories, and an isolated working copy appended a chair action after the archived watermark. The room and asset manifest is partial, both destinations share a filesystem, and no Godot build, browser or physical device was exercised. [C004 receipt](work/receipts/C004-COM-checkpoints.md) · [Operator guide](work/C004-operator.md)

## C005 review workspace — 2 December 2026

Verified for the bounded C005 slice after independent review. The opt-in authenticated review runtime supports persistent player accents, an in-play editor, Hall spawn validation, scoped pose persistence and technical room entry dedupe. The [C005 receipt](work/receipts/C005-COM-profiles.md) records the archived upgrade, checkpoint verification, Godot artifacts and device limits.

## C006-A review workspace — 2 December 2026

Verified for the bounded C006-A rehearsal after independent verification. The opt-in authenticated rehearsal transitions between actual Founding Hall and a disposable test room on one Godot session. The [C006-A receipt](work/receipts/C006-A-COM-room-lifecycle.md) records the implementation commit, loopback and native checks, Web export and recovery evidence. Browser and physical-device play remain Unknown. GameCube now holds the verified December 2 garden source; C006-B1 bounded import investigation is In Progress.

## C006-B1 review workspace — 2 December 2026 Vancouver

Verified for bounded offline Garden import on `d732a60`, pending independent review. The separate Godot inspection loads authored geometry and both base/arcade ivy tiers. All 48 staged checksums and 39 regression tests passed, including the native C006-A rehearsal. The private Web pack and Hall pack built separately. Graphical comparison, GPU instance readback, browser play and physical devices remain Unknown. [C006-B1 receipt](work/receipts/C006-B1-COM-garden-import.md)

## December 3 lane A review workspace

Fresh archived C006-B2A offline reproduction Verified. Garden convergence remains In Progress pending joint visual approval with Stephen. A separate disposable Garden room and bounded controls rehearsal passed 40 isolated tests from implementation `2cd8824` on Node 24.22.1 and Godot 4.7.2. Standalone PR2, B1, Hall and fixture Web packs loaded in the native headless probe, and their primary files passed loopback HTTP transfer checks. Graphical rendering, browser gameplay and physical devices remain Unknown. [Round receipt](work/receipts/20261203-A-round.md)

## December 5 first-transmission candidate

**Verified** for private synthetic server and Godot headless rehearsal through both recipient boots. The candidate uses the imported disposable Garden fixture. **Blocked** for the exact fitted Shield 17 asset, joint Garden visual acceptance and actual participant access. Graphical performance, browser play and physical input remain **Unknown**. The [review receipt](work/receipts/20261205-COM-first-transmission.md) records the source revision, artifact, launch, tests and recovery.


## December 5/6 finalisation

**Verified** for the disposable review build at `842381d` on Linux x86-64. The exact Gemstone 4 runs in both review rooms. Forty-four repository tests, native Godot rehearsals, packaged PCK startup and loopback transfer passed. Neutral equipment ownership and same-owner phone chat passed protocol checks. No physical devices were exercised. **Blocked** for production adoption until Stephen accepts the Garden and travel presentation and the production migration and edge are verified. The earlier exact-asset blocker is resolved for the selected runtime parent. [Finalisation receipt](work/receipts/20261205-COM-finalisation.md) · [GameCube design](work/20261205-GAMECUBE.md)

## December 5 · Genesis Garden Server Export 1 integration

**Verified** in the disposable multiplayer review package at `abe49ba`. Stephen’s supplied Compatibility scene runs on the existing Hall–Garden route, with Commons camera and multiplayer authority. The paired phone sends sticks, buttons and triggers with local input priority and a neutral timeout. All 44 repository tests and the packaged native two-client rehearsal passed. **Blocked** for live promotion until Stephen’s acceptance, canonical production state migration and the authenticated host cutover checks. Physical and graphical device coverage remains **Unknown**. [Integration receipt](work/receipts/20261205-COM-genesis-integration.md) · [Operator guide](work/20261205-GAMECUBE.md)

## December 6 · CT108 TV launcher and exact Garden artwork

**Verified** deployed release `bd35b1a677f4d6c5703cb4589c8b9d744f93ee46` on the LXC lineage: one-page James/Stephen selection, Controller instructions, persisted motion/audio settings, Enter World and safe return/switch. Only CT108 `/tv/` bypasses TV login; ordinary internal/public traffic retains Authelia and all four resident subjects. Actual Sway Chromium launcher and the exact pack's environment-only landscape/portrait/cover/icon pixels inspected. Sunshine points to a real cover; no Moonlight banner support is claimed. All 48 tests and exact packaged native rehearsal passed. Fenced backup/restore and all 13 baseline table comparisons passed; old service disabled and Sunshine pairing/cert bytes preserved. **Blocked**: virtual input forwarding, whose next mount-namespace prototype was rejected by automatic approval review; no device bridge remains installed. Real Apple TV/controller/phone/audio gameplay is **Unknown**, with earlier Apple TV HEVC success reported by James. [Receipt and rollback](work/receipts/20261206-COM-tv-launcher.md) · [Trust contract](work/contracts/20261206-COM-tv-launcher.md).


## December 6 · embodiment and universal optical source review

**In Progress** for independent acceptance on uncommitted `work/embodiment-interface-20261206`, exact base `d9c1c929ff77cd421ed6e8838a155636c1329ef2`. Shared optical styling in both lens positions, circular touch default, bounded nested menus, pinned Pocket 1.7 assets, modest mobile FOV, preference persistence and both founders' movement/pose fixes are implemented. **Verified** only for the direct offline Node suites, native logical/input/avatar fixtures and integrated Web pack checks recorded in the [receipt](work/receipts/20261206-COM-embodiment-interface.md). Full multiplayer/profile/progression regression is **Blocked** by sandbox loopback denial; Chromium launch is **Blocked** here. Rendered appearance, iPhone dimensions/keyboard/readability and physical controllers remain **Unknown**. No commit, integration, deployment or live mutation. Debug owns independent review and the next acceptance boundary. [Requirements/menu matrix](work/20261206-EMBODIMENT-MATRIX.md).

## December 7 Pacific · embodiment interface v2 source review

**In Progress** for independent supervisor acceptance in assigned clean worktree `work/embodiment-interface-v2-20261208`, exact base/unchanged HEAD `bc167a8626154b94518957549276c9e446709d41`. Default left circle/world drag/object tap, optical tab tap/up/down, raised-lens shared chat, optional circles/arrows and a geometry-independent B wearable callback seam are implemented. Native/offline/build checks and their exact limitations are in the [v2 receipt](work/receipts/20261208-COM-embodiment-interface-v2.md). Full Node network regression and Chromium startup are **Blocked** by sandbox restrictions; actual phones/controllers/rendered appearance remain **Unknown**. [Matrix](work/20261208-EMBODIMENT-MATRIX.md) · [asset contract](work/20261208-EMBODIMENT-ASSET-INTERFACE.md). No final art, live state, commit, integration, push or deployment.

## December 8 · isolated Genesis traversal candidate

**Verified** for exact packed-scene extraction, a shared server/client navigation candidate with **2,254.75 m²** of connected ground, **17** direct offline Node tests, actual-handler synthetic two-player/persistence checks, **18,240** native checks against both source and final PCK, integrated Web release export and headless startup. **In Progress** for independent Debug acceptance. Base/unchanged HEAD `d9c1c929ff77cd421ed6e8838a155636c1329ef2`; worker changes are uncommitted. Original pack, fixture, Hall and authored assets are preserved; no live operation, commit or deployment. Full Node transport checks and Chromium are **Blocked** by sandbox socket restrictions; graphical/physical-device coverage is **Unknown**. [Receipt/rollback](work/receipts/20261208-COM-genesis-walkable-expansion.md) · [Map](work/20261208-GENESIS-WALKABLE-MAP.svg) · [Interface-v2 guidance](work/20261208-GENESIS-WALKABLE-INTEGRATION.md).

## December 9 source consolidation

See [consolidation receipt](work/receipts/20261209-COM-consolidation.md). Source integration and disposable tests Verified; live remains d9c1c92. Alternative art and transport branches remain isolated. Physical acceptance and live promotion remain separate.
