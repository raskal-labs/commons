# Commons current state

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

## December 6 · Canonical Live release

**Verified** for release 168c498 on Linux x86-64, Node 24.22.1 and Godot 4.7.2 with the pinned non-threaded Web template. Forty-six tests passed, including an explicit incumbent-schema fixture migration, no-op migration rerun, exact-subject proxy checks, canonical Garden persistence, HTTP assets, game and controller WebSockets, and startup failure feedback. The packaged PCK started headlessly. **Blocked** for production changes because the runner lacks GameCube service and LXC access. Actual authenticated edge, graphical Safari and physical devices remain **Unknown**. The earlier presentation acceptance condition was superseded by James’s Live instruction. [Release receipt](work/receipts/20261206-COM-live.md) · [Live operator guide](work/20261206-COMMONS-LIVE.md)

## December 6 · Isolated proxy transport source review

**Verified** for keyed regressions and isolated startup refusal on `77efb17`. The disposable Linux x86-64 run used Node 24.22.1 and Godot 4.7.2. The initial regression run sent synthetic localhost HTTP through the runner proxy and failed. The rerun scoped the proxy exclusion to loopback and passed 47 of 48 tests, with one skip. The passed tests include exact Live subjects, keyed HTTP/WebSocket access, profile persistence, isolated-mode configuration refusal and the Godot headless Hall and Garden rehearsals. The Web release export passed with the matching non-threaded template.

**Blocked** in this runner for the positive isolated socket fixture. Its user namespace maps only UID 0, so the non-root fixture skipped. The fixture covers direct TCP refusal, missing and forged identity, the four resident profiles across restart and origin requirements on both WebSockets. Real Caddy/Authelia integration, socket denial from a second UID, and the intended host topology remain **Unknown**. No physical devices or graphical browsers were exercised. [Proxy transport contract and adoption prerequisites](PROXY-TRANSPORT.md)

## December 6 · Production failure review on GameCube

**Verified**: production service active at release `168c498`, complete deployed checksum manifest, installed Caddy 2.11.4 and the five reported zero-byte iPhone 403s after the 09:54:37 UTC cutover. The actual route's malformed negated header matcher requires both Remote-User=raskal and Debug=skye; installed-binary isolated tests reproduce rejection of all four normal residents and verify the anchored-regex correction. Existing Authelia two-factor policy is retained. Source review base `5e13500`; Node 24.22.1, Godot 4.7.2: 47 tests passed, one non-root transport fixture skipped; integrated Web export passed. Installed headless Chromium 156.0.8078.4 rendered the exact deployed Hall and Garden via a disposable synthetic relay, joined, moved and travelled; startup failure feedback and both WebSocket upgrades passed. These are local graphical checks, not authenticated public-edge or physical-device acceptance.

**Proposed**: supervised one-line route repair, with private preparation, full-config validation, atomic reload/restore and route-only rollback commands. **Blocked**: real signed-in iPhone production gameplay until the supervising operator applies the patch and verifies it. Exact asserted subjects for the historical iPhone requests, authenticated Cloudflare headers/cache and Safari download mechanism remain **Unknown**. No production config, service, auth or data was changed by this review. [Findings](work/20261206-PRODUCTION-REVIEW.md) · [Supervised checklist](work/20261206-SUPERVISED-EDGE-FIX.md)
