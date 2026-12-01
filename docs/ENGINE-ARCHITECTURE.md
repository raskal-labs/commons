# Engine and architecture decision

**2026-12-01 sequencing clarification:** [EXECUTION-PLAN.md](EXECUTION-PLAN.md) governs dependency order. Preserve historical baselines before changes; add small atomic event and checkpoint contracts now. Defer the broad timeline/scrapbook, history viewer, rich authoring and other proposal experience. No event-sourcing rewrite. The [entry and lifecycle contract](ENTRIES-CAPSULES-GUESTBOOK.md) governs private notes/photos, development reports, shared capsules and guestbook; basic entries ship with equipment, guestbook follows garden convergence. Existing later sections are design/reference detail, not separate task queues.

Date: 2026-12-01 · Status: Proposed

## Direction

Continue the existing Godot client and Node.js / WebSocket / SQLite authoritative world service. Consolidate Stephen's Three.js 0.3.1 Founding Hall and Stonehenge Court into the existing Godot project. Preserve the original archive, authored layouts, Blender sources, GLBs, stable IDs and attribution. This is consolidation, not another engine rewrite.

Commons is a private world for James, Steve, Debug and Skye only. No public beta, external players, matchmaking, commercial scaling or public launch is planned. AI access remains subject to individually agreed permissions; do not assume Skye's approval. One stone, one step.

## Verified baseline (2026-12-01)

- GitHub main: 6f0d92fdf316cfbeef084fb11feb1930e320d654 (project documentation and handoff).
- Camera branch: 0e3b281bddd9e46ac8d15c9cb1a2aca0dbc48d65.
- Character branch and clean detached GameCube checkout at /lab/commons: e5094a5c46d89c2adbf26ba84519694273c130f0.
- GameCube commons.service active, working directory /lab/commons. Running process/build revision not independently confirmed.
- npm test on that checkout: four passing tests (multiplayer and chair persistence, gateway authorization, captures, returning characters).
- Local main and origin/main tracking ref were stale at 91758e9; fetch and reconcile before implementation.
- Godot 4.7.2 per README, Compatibility web export, threads disabled; Node >=22.16, ws, SQLite. Physical phone coverage of combined build unknown.

## Architecture

Human clients (Godot web/native) and independently authenticated AI adapters use the same validated HTTP/WebSocket world API. Node owns authoritative object state, room revisions, permissions and interaction rules. Godot owns rendering, input, camera and spatial presentation. SQLite stores committed mutable state, character records, revision history and capture metadata; transient presence and occupancy remain in memory. Git stores software and authored manifests; Gallery or approved project storage holds exact versioned assets. Matrix is an optional conversation adapter, not the world authority.

Retain client/world.gd, interface.gd, capture.gd, avatar.gd, existing scenes, web chat/capture bridges, server/index.js, characters.js, captures.js, tests and deployment scripts as working foundations. Generalize hardcoded room/chair assumptions, not the entire stack. Keep stable identities distinct for actors, characters, sessions, rooms, asset revisions and placed instances. Preserve camera and player poses separately.

One canonical Live world; Draft is a private or invited revision-based experiment, Offline is a cached revision with local changes, History is read-only, Reconciliation compares proposed changes against current Live. Restore creates a new revision. Commit changes and attribution atomically. Keep private journals and credentials outside Git and shared AI inputs.

The [event logging and historical preservation specification](EVENT-LOGGING.md) governs atomic audit records, historical evidence, asset versioning and checkpoints. The canonical execution plan determines sequencing.

## Alternatives

Godot: continue (existing investment, MIT engine, native/web export, scene tooling). Three.js: preserve as design/runtime reference; reconsider as a client only if actual phone performance warrants it. Babylon.js and PlayCanvas: capable web-first alternatives but duplicate current effort. Unity and Unreal: unnecessary migration, tooling and licensing complexity. Colyseus or distributed infrastructure: no demonstrated need for four participants. Verify exact third-party asset and dependency licenses independently.

## Codex execution sequence

1. Fetch and inspect all branches/worktrees and active deployment; reconcile documentation main with camera and character implementation in an isolated review branch. Preserve sources and live data.
2. Consolidate Founding Hall and Stonehenge Court into one Godot project. Preserve both hall layouts as references pending selection, court datum, scale, route, seat anchors, asset variants and provenance. Compare matched viewpoints, collision, navigation and touch controls.
3. Establish versioned portable room/asset/object manifests and generalize chair state to placed objects. Demonstrate one reversible stone edit using disposable fixtures, with actor, UTC time, old/new state and revision recorded atomically.
4. Retain camera modes and inbox. Scaffold text-only notes, optional images, inventory capability checks, draft checkpoints and history. Keep unfinished features dormant by default. No production migration.
5. Add scoped AI observation/action and Matrix adapter contracts with fixtures. Real AI participation follows agreement on identities, credentials and capabilities; no shared human credentials or unrestricted execution.
6. Later: shared authoring, offline reconciliation, Gallery/Forge, additional rooms and creative systems as useful.

## Acceptance and guardrails

Existing tests remain green; add tests for room isolation, stable IDs, authorization, conflict/revision handling, restart and restore, text/image entry round trips and dormant defaults. Build an isolated web export and native smoke test. Compare both rooms visually and record actual device/browser coverage, including physical phones when available. Deliver source-to-target map, review branch, test results, known differences and decisions required. Do not modify live deployment, production database, access permissions, Gallery or public-facing services without separate authorization.

Open decisions: hall layout, ordinary publication rights, Skye placard and Quartz Chamber design, AI access boundaries, phone performance. See [existing handoff](CODEX-HANDOFF.md) for source archives, asset registry and infrastructure detail. This decision supersedes earlier Three.js-first sequencing where inconsistent; it does not approve unresolved creative or access decisions.

## Shared workshop infrastructure — 2026-12-01

Use Fedora 44 Minimal in a dedicated unprivileged system container named commons-workshop. Proxmox LXC is the immediate provider on GameCube; Incus on Fedora Dolphin is the long-term provider. Proxmox is not part of Dolphin's target architecture. Verify actual Proxmox host access, template availability, storage, resource headroom and network configuration before provisioning; do not assume the current Debian guest is the hypervisor.

First integrate founder avatars (including camera and character work) and modern controls into main in an isolated worktree, preserving documentation and testing the combined web build. Local and remote branch refs were synchronized at main 4ec0a40, camera 0e3b281, character e5094a5; live checkout remains detached at e5094a5. Do not switch or restart live deployment as part of integration.

Workshop: independent participant identities (James, Steve, Debug, Skye), project-scoped permissions, individual worktrees, shared assets/staging, isolated draft world and development database. AI access requires scoped credentials and agreed capabilities, not unrestricted host shell or shared human credentials. Keep live world separate. Use existing identity gateway where appropriate.

Prefer native systemd services inside the LXC for Godot build tooling, Node and SQLite. Audit any Docker/Compose usage: use native services for simple workloads, Podman for justified OCI workloads, Quadlet for persistent container services. No Docker daemon, privileged nesting, or broad host mounts by default. Rootless nested Podman is conditional on verified compatibility; otherwise use native services or separately isolated host-managed containers. Pin dependencies and document actual Fedora compatibility.

Version-control provisioning, package versions, service definitions, permission model, network/storage requirements and backup/restore procedures. Separate persistent project data from OS; migration to Incus may require rebuilding and transferring data with UID/GID mapping, ACL, network and mount adjustments rather than direct import. Verify restore before cutover. Dolphin migration is a future planning note, not a current dependency. Follow the canonical execution queue in ROADMAP.md. Workshop setup is the intended next task; production cutover and external access grants remain separate approval gates.

## Host access and persistent storage clarification — 2026-12-01

James authorizes using his existing root account for current GameCube host administration, Git synchronization and workshop setup. This supersedes earlier host-side non-root execution preferences for this task; it does not grant participants or AI agents unrestricted host root access. Do not copy host root credentials into the workshop. Inside commons-workshop establish four individual identities with appropriate least-privilege permissions and separate credentials. Keep the container unprivileged.

Use /bank on GameCube for persistent Commons workshop data, including assets for now. Inspect existing paths and ownership first; propose a dedicated Commons subtree (e.g. /bank/commons/workshop) rather than exposing all of /bank. Bind-mount only required subdirectories into the LXC, with read-only asset mounts where practical and writable staging/state mounts where required. Keep live and workshop databases separate; do not mount the live database writable into the workshop. Account for unprivileged LXC UID/GID mappings and ACLs without recursively changing unrelated ownership. Document mount mappings, backup coverage (bind mounts may be excluded from container backups), consistent SQLite backups, and Incus migration. Gallery remains the longer-term asset integration; /bank is the immediate storage location. Existing production deployment remains unchanged unless separately authorized.

## Canonical workshop identities and SSH — 2026-12-01

Use exact Linux usernames raskal (James), silvratik (Steve), debug (Debug), skye (Skye), matching existing LLDAP identities and corresponding game accounts. These names supersede earlier display-name-only account descriptions. Verify LLDAP mappings and preserve stable game actor IDs; do not assume LDAP and Linux numeric IDs coincide. Each participant needs independent SSH public-key access to the workshop. Reuse verified existing public keys where available; otherwise generate keys in each participant's own trusted environment and enroll only public keys. Never commit, share or copy private keys into the repo or reuse host root keys as participant credentials. AI access must use separately scoped credentials and approved access paths. Disable password and direct root SSH login in the workshop after verifying individual access and recovery via host console. Restrict SSH to approved private network/VPN paths; do not expose publicly by default. Use individual home directories, a shared project group and narrowly scoped ACLs; no blanket sudo. Test each authorized login and cross-user isolation, and document key rotation/revocation and identity mapping. Missing public keys or unverified identities are blockers for the corresponding account's access, not reasons to invent credentials.

Steve's garden remains under active development in the old infrastructure. Preserve that environment and use repeatable incremental imports with stable IDs, provenance and explicit conflict review. See COM-garden in ROADMAP.md and the concurrent garden handoff.

## Garden convergence clarification — 2026-12-01

Import Steve's next garden iteration as the intended convergence milestone. Preserve and verify that revision in the unified Godot project, then continue development together from the shared repository and workshop. The old infrastructure remains available until the import is accepted and Steve is ready; retain it as a recoverable reference afterward. Incremental import tooling is useful for transition and future asset ingestion, but indefinite parallel development or repeated legacy synchronization is not the plan. Coordinate the next revision and acceptance with Steve; do not assume it is already delivered.
