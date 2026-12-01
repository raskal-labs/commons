# Design decisions

| Topic | Status | Working position |
|---|---|---|
| Scope and tone | Verified | James chose **One stone, one step** as the project’s guiding phrase. Commons should remain a place for the two residents to relax and make small changes together. |
| One published world | Proposed | Keep one canonical live timeline. Drafts are experiments based on a revision. Historical views come from published Live revisions. |
| Baseline and renderer | Proposed | Preserve Steve’s 0.3.1 court and Founding Hall as reference. Consolidate into the existing Godot project with the Node/WebSocket/SQLite backend. Preserve Three.js as reference. See [architecture decision](ENGINE-ARCHITECTURE.md). |
| Authoring permissions | Proposed | Named resident identity, equal authoring powers, one private active draft per resident initially, and separate publication checks. Which actions require both residents is open. |
| Camera and notepad | Proposed | One lore device unlocks both capabilities. Journal entries are private by default. Explicitly shared reports have their own lifecycle. Existing deployed camera access currently follows sign-in. |
| Asset provenance | Proposed | Stable asset and placement IDs with immutable asset revisions. Record derivation separately from scene attachment. Retrieve one existing Gallery asset before using generator services. |
| Scheduling and AI | Proposed | Record meaningful world changes as they happen. Consider daily portraits and Matrix or AI participation when the two residents have a concrete use for them. AI participation requires distinct identities and agreed access. |

| Workshop | Proposed | Fedora 44 unprivileged Proxmox LXC now, Incus on Dolphin later; native services preferred, Podman/Quadlet when justified. |
| Identities and storage | Proposed | raskal, silvratik, debug, skye; individual SSH keys, LLDAP/game mapping, scoped /bank bind mounts. |
| Concurrent garden work | In Progress | Steve continues in old infrastructure; incremental import and agreed cutover, no forced freeze. |

## Open discussion with Steve

- What makes the court feel like Commons, and which elements should keep their current place and character?
- Which changes should either resident publish on their own? Which would you both want to see first?
- What should the in-world device feel like? What would you keep privately or leave for the other person?
- Which one thing would be fun to try together the next time you open the room?

## Garden convergence clarification — 2026-12-01

Import Steve's next garden iteration as the intended convergence milestone. Preserve and verify that revision in the unified Godot project, then continue development together from the shared repository and workshop. The old infrastructure remains available until the import is accepted and Steve is ready; retain it as a recoverable reference afterward. Incremental import tooling is useful for transition and future asset ingestion, but indefinite parallel development or repeated legacy synchronization is not the plan. Coordinate the next revision and acceptance with Steve; do not assume it is already delivered.

## Proposal deferral and history seeds — 2026-12-01

Defer the broad proposal experience; record meaningful milestones and authoritative committed mutations now, and preserve recoverable world checkpoints before and after changes. Distinguish narrative events, technical audit and snapshots; never invent historical firsts. See [canonical execution plan](EXECUTION-PLAN.md).

## Entries, capsules and guestbook — 2026-12-01

Basic notes and photo entries, bug reports and placed discovery capsules are part of the scouter/drone milestone, not deferred with the broader proposal. Final tangible step after garden convergence: a shared actual 3D guestbook with optional prompts on login and explicit sign-out. Separate private mutation metadata, development history and shared narrative events. Lifetime/collection policies are independent; permanent read-in-place is the recommended starting default, subject to review. See [entry contract](ENTRIES-CAPSULES-GUESTBOOK.md).

## Player colour and light capsules — 2026-12-01

Capsules are glowing light balls for now. Choose a player colour at setup, editable anytime; Stephen defaults teal and James pink. The colour determines visor/scouter appearance and associated camera/device background tint. All UI text boxes and holograms remain yellow; use the selected accent as glass backdrop only when needed. See [player colour](PLAYER-COLOUR.md) for replication, provenance and visual acceptance. Active capsule recolouring is a proposed implementation rule, not a fixed design decision.

## Capsule consumables and deployment — 2026-12-01

Empty capsules use a basic physical model, armed capsules glow in the player's colour and persist privately under a unique UUID, and deployed capsules become authorized world light orbs. Disarm before deployment refunds the consumable; only successful placement/throw/drone-drop enters world history. Read-specific glow and retirement after reading, hard expiry or oldest-first capacity are in scope. Exact range/height/TTL/cap values and multi-recipient expiry interpretation are proposed tuning choices. See [capsule equipment](CAPSULE-EQUIPMENT.md), which supersedes earlier permanent default.

Capsule tuning update (2026-12-01): proposed implementation defaults selected by user: 7 days after all intended recipients read, maximum 30 days from deployment, 100 active capsules world-wide. Oldest-first capacity retirement and the earlier-of-deadlines rule remain. Not live settings.
