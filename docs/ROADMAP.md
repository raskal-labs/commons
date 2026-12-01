# Draft roadmap and tasks

This is a proposal for discussion and sequencing. The first milestone should fit into one visit together. Move an idea forward when it offers something you and Steve can experience or safely try.

| Work | Status | Evidence or exit condition |
|---|---|---|
| Godot Founding Hall and capture inbox | Verified | GameCube runs the camera commit. Desktop and touch-emulated Chromium and server recovery were tested. [Camera branch](https://github.com/raskal-labs/commons/tree/feature/capture-inbox) |
| Stephen’s two-room release | Verified | Archive checks and isolated server and browser checks passed. [Release package](https://chatgpt.com/library?file_id=libfile_77db5fffe4848191a62b1e9c78e06757&account_id=personal) |
| GameCube two-room preview and physical phone checks | Proposed | Steve and James can open and compare both rooms privately, including chat and seats. |
| One stone, one step | Proposed | Move one marked loose stone in Draft and bring it back by touching its silver outline. |
| Shared authoring and world history | Proposed | A resident can preview, share and publish one allowed edit, then walk a previous live revision and restore it as a new revision. |
| Camera and notes as an in-world item | Proposed | A resident receives the device and sends a text-only note to the same inbox as a capture. The note carries enough context to return to its location. |
| Forge and reusable assets | Proposed | Place one existing Gallery model at scale, duplicate it as a second instance, and keep revisions traceable. |
| Matrix, AI participation and generated models | Proposed | Each has a concrete use case for the residents and an agreed access boundary before implementation. |

## Execution order and outstanding tasks (2026-12-01)

This is the canonical implementation queue; the architecture decision governs technical choices. All unchecked work is Proposed unless a specific blocker is recorded. Workshop setup is the intended next task, using host root when needed; confirm any new access grants with the relevant participant. Production cutover, public exposure and Gallery registration remain separate approval gates.

- [ ] COM-integrate: fetch all refs; inspect ancestry and active deployment; integrate founder avatars (includes camera and character persistence), modern controls and current main in an isolated worktree. Preserve all branches until tests and review pass. Run npm ci/test/build:web, native smoke and record actual phone coverage; merge verified baseline and sync refs without switching live checkout.
- [ ] COM-workshop: inspect Proxmox host access, Fedora 44 template, storage, networking and resource limits; provision unprivileged commons-workshop with reproducible configuration. Prefer native systemd, audit Docker usage and use Podman/Quadlet only when justified. Keep live service separate.
- [ ] COM-storage: inspect /bank; establish dedicated project subtree and narrow bind mounts for assets, shared materials, drafts, state and staging. Validate UID/GID mappings, ACLs, SQLite-consistent backups and restore; do not expose unrelated data.
- [ ] COM-identity: map raskal, silvratik, debug, skye to LLDAP and stable game actors; establish separate homes, shared commons group, worktrees, scoped permissions and individual SSH public keys. Verify private network access and recovery before disabling password/root SSH. Missing keys or AI connection authorization block only the affected identity; document actual access methods.
- [ ] COM-garden: coordinate with Steve, identify active old-infrastructure garden source and revision, preserve checksummed baseline and attribution; implement repeatable incremental import with stable IDs, conflict detection and parity review. Keep his existing workspace operational and accept subsequent revisions until agreed cutover.
- [ ] COM-preview: consolidate both rooms and garden into isolated Godot review build, preserve original sources and compare layouts, collision, navigation, camera and touch. Review with Steve.
- [ ] COM-controls: reconcile modern controls and founder avatar handoffs, retain first-person assets and existing camera/inbox. Preserve latest control decisions; verify dormant defaults and avoid silently enabling unfinished features.
- [ ] COM-stone: prove one reversible attributed placement edit with disposable data, revision history and restore.
- [ ] COM-release: report tests, source mappings, known differences, access verification and open decisions; obtain separate approval before production cutover.

### Future planning note: Dolphin

Proxmox is temporary. Recreate or migrate the Fedora workshop under Incus on Dolphin; carry provisioning, persistent /bank data, ACL/UID mappings, network configuration and backups. Verify restore before cutover. Quadlet remains an option for application services. This is a migration note, not an immediate Dolphin implementation dependency.

## Next visit

Follow [the architecture decision](ENGINE-ARCHITECTURE.md) and the existing Codex handoff. These checkpoints are for the four intended participants, not a beta programme.

- [ ] **COM-preview-review** Preserve Stephen’s exact 0.3.1 reference. Reconcile Git branches and consolidate both rooms into an isolated Godot preview with its own data and compare the hall and court with Steve. Check actual iPhone and Steve’s phone for entry, chat keyboard, seating, and camera/navigation comfort.
- [ ] **COM-stone-review** Pick one loose dressing stone and preserve its stable ID, source model, original transform and collision. Try one place operation, a silver outline and a direct undo on touch and desktop.
- [ ] **COM-review** Ask Steve which parts of the court should stay fixed, what can be casually changed, and what deserves a shared review. Record the answers in [decisions](DECISIONS.md).

## After the first visit

- [ ] **COM-draft** Add rotation and a short checkpoint trail. Save one private draft and let its owner invite a viewer or collaborator. Verify that a draft-only preview of a Live prop is labelled in the publish review.
- [ ] **COM-history** Write attributed revisions, retain a snapshot and exact assets, reopen a prior live revision, and restore it as a new revision. Compare two overview images. Add scheduled daily work only once the portrait is useful and cheap to run.
- [ ] **COM-conflict** Exercise two residents editing the same object and two different objects that block the same route. Use one in-room reconciliation view. Preserve a local draft on a phone disconnect and recheck it on reconnect.
- [ ] **COM-device** Add server-checked item ownership, notes with optional images, explicit journal/share/report destinations, and viewpoint return links. Include separate player and camera poses and an approximate object shortlist only where it adds value.
- [ ] **COM-forge** Start with a single existing Gallery asset and pin its revision. Prove a second placement can be edited independently before accepting model-generation requests.
- [ ] **COM-future** Revisit Matrix, AI roles, generation providers, and additional rooms when James and Steve have a specific experience to try.

## Maintenance guard

At each checkpoint ask what the two residents can do together now, and what they would come back to after a month away. Favour recoverable edits, one dependable backup, and simple authoring controls. Use the compact foliage for comparison before adding new LODs. Keep publication and asset review proportional to the change.

## Garden convergence clarification — 2026-12-01

Import Steve's next garden iteration as the intended convergence milestone. Preserve and verify that revision in the unified Godot project, then continue development together from the shared repository and workshop. The old infrastructure remains available until the import is accepted and Steve is ready; retain it as a recoverable reference afterward. Incremental import tooling is useful for transition and future asset ingestion, but indefinite parallel development or repeated legacy synchronization is not the plan. Coordinate the next revision and acceptance with Steve; do not assume it is already delivered.

## Immediate historical baseline and event logging — 2026-12-01

Priority now, before branch integration or garden convergence: establish the Commons historical record for both existing environments. Begin recording every committed world or database mutation (including schema/data migrations, imports, deletes, restores and administrative changes), with UTC occurrence time, observation time if different, actor/source, environment, stable entity IDs, before/after or recoverable diff, revision and transaction correlation. Use atomic audit records for authoritative writes; cover out-of-band database changes via controlled write paths or database audit mechanisms and verify coverage. Do not log credentials, private journal contents or unnecessary sensitive values; protect audit storage and retain recoverable backups. Do not conflate transient movement with persisted mutations. Until instrumentation is deployed, maintain a manual source-linked ledger and explicitly mark coverage gaps; never fabricate earlier events. Preserve existing database and linked files using consistent read-only snapshots/backups before modifying anything.

- [ ] COM-history-now: record initial checkpoint for current meeting room and garden, identifying actual running builds, source commits, database/schema revisions, snapshot hashes and capture times. Capture actual screenshots of each room from representative overview and detail viewpoints, with camera pose and source revision; retain originals plus annotated copies. Do not substitute generated imagery. Coordinate access to Steve's active garden without interrupting his work.
- [ ] COM-asset-baseline: inventory every unique model, object, material, texture and other asset; distinguish asset identity/revision from placed instance identity and room revision. Record existing version labels verbatim, hashes, paths, provenance and dependencies; where no version exists assign an explicitly new baseline revision without implying prior history. Produce labelled screenshot overlays or keyed contact sheets and machine-readable manifest, including repeated instances without duplicating asset identities.
- [ ] COM-audit-now: start manual ledger immediately and implement/test durable mutation audit coverage for both environments where authorized; record gaps and exact activation time. Verify create/update/delete, migrations, rollback, restart and restore; avoid production changes without separate authorization. Preserve source history during next garden import and carry baseline/event IDs into unified timeline.

These tasks precede the existing execution queue; the later history UI remains a separate milestone. Store large screenshots and snapshots in approved project storage, with manifests and non-sensitive event references in Git. Actual screenshots, inventories and instrumentation are not complete merely because this task is recorded.
