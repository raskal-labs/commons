# Commons event log and historical preservation

Specification v001 · 2026-12-01 · implementation status: In Progress (C003 review placement, character, pose, chat, capture metadata and startup slices and initial manual ledger)
Sequencing: [EXECUTION-PLAN.md](EXECUTION-PLAN.md), COM-history-now, COM-asset-baseline, COM-audit-now, COM-event-core, COM-checkpoints. This specifies those tasks; it is not another execution queue.

## Purpose and scope

Begin recording Commons history now, before garden convergence or a permanent timeline UI. Preserve the existing meeting room (Founding Hall) and Steve's evolving garden as independently sourced histories. After acceptance of his next garden iteration, continue one unified history in Godot. All four participants (raskal, silvratik, debug, skye) share the same identity contract; system, import and administrator actions have explicit provenance.

Every committed mutation of authoritative world or database state must be accounted for, including non-visible database changes, not just noteworthy player actions. Capture authored changes to room layouts and assets through versioned source manifests and release/import events. Record persistent profile/pose, inventory, equipment, notes/capsules, guestbook, access/configuration affecting world state, create/update/delete, schema/data migration, imports, administrative edits, restoration and retirement. Ephemeral movement, presence, seat claims and routine reads need not create durable world events unless they change persisted state or represent an explicitly defined milestone. Failed/rejected requests and operational diagnostics are separate from committed mutations. Never treat a preview as Live history.

## Existing evidence and immediate action

The execution plan records a GameCube checkpoint at /bank/commons/history/gamecube-founding-hall-20261201T142049Z/ (created 2026-12-01T14:20:51Z), observed checkout e5094a5, SQLite integrity check OK, source archive, file hashes, DB backup, disk export and manual observation ledger. Actual running export source is unknown; linked capture consistency and isolated restore remain unverified. This is a prior documented receipt, not a new inspection. Real labelled screenshots, semantic room manifests and Steve's garden checkpoint remain outstanding. Do not infer original launch date, first visit or continuous coverage from this checkpoint.

Maintain source-linked manual observations until authoritative instrumentation is active in each environment. Record actual occurrence time if known, observation time, evidence, environment, scope and confidence; unknown occurrence time stays unknown. Record explicit coverage intervals and gaps, including unavailable sources, interruptions and out-of-band mutations. Later imports preserve original event identifiers, source times and evidence; do not invent missing events or rewrite observation times. Coordinate garden capture with Steve without interrupting development.

## Event contract (proposed logical schema)

Use a small append-only SQLite persistence adapter within the existing Node authority, not full event sourcing or another service. Materialized state remains authoritative. Exact table names and indexes follow inspection of current schemas.

| Field | Contract |
|---|---|
| event_id | Globally unique immutable ID; preserve on import |
| type, schema_version | Namespaced event type and payload schema version |
| class, visibility | technical mutation, narrative milestone, checkpoint, observation or coverage; independently scoped access |
| occurred_at, recorded_at | UTC instants; occurred_at may be unknown only for historical observations; recorded_at assigned at receipt |
| world_id, environment_id, stream_id, stream_seq | Stable scope and monotonically ordered committed sequence within source stream; not a global clock |
| actor_id, actor_kind, source | Authenticated stable actor or explicit system/admin/import principal; historical unknown allowed, never spoof actor from client payload |
| character_id, room_id, entity_type, entity_id | Nullable contextual stable IDs |
| revision_before, revision_after | Applicable state/revision references; distinguish world, room, placement and asset revisions |
| transaction_id, correlation_id, causation_id | Group atomic mutations, link request and derived events |
| idempotency_key | Unique within defined principal/operation scope; retries return original result |
| release_id, schema_revision | Build/release and DB schema provenance as applicable |
| payload | Versioned typed minimal facts, before/after or reversible diff/reference; preserve tombstones and hashes |
| evidence_refs | Protected checkpoint, manifest, source commit or evidence reference; no secrets or private URLs in shared projection |

Example (illustrative, not historical evidence):
```json
{
  "event_id": "<uuid>",
  "type": "placement.updated",
  "schema_version": 1,
  "class": "mutation",
  "visibility": "world",
  "world_id": "<world-id>",
  "environment_id": "<live-id>",
  "stream_id": "<source-stream-id>",
  "stream_seq": 42,
  "occurred_at": "<server UTC>",
  "recorded_at": "<server UTC>",
  "actor_id": "<authenticated-actor-id>",
  "actor_kind": "participant",
  "room_id": "<room-id>",
  "entity_type": "placement",
  "entity_id": "<placement-id>",
  "revision_before": 1,
  "revision_after": 2,
  "transaction_id": "<uuid>",
  "correlation_id": "<request-id>",
  "idempotency_key": "<operation-id>",
  "release_id": "<release-id>",
  "payload": {"before": {"position": [0,0,0]}, "after": {"position": [1,0,0]}}
}
```

## Writes, ordering and coverage

Authorize and validate intent against current revision, then write state and audit records in one SQLite transaction. Allocate sequence and enforce idempotency transactionally. A failed audit insert must roll back its associated authoritative mutation; a rollback must not leave a successful event. Publish notifications only after commit; reconnect/retry must not duplicate effects. Group multi-row changes under a transaction ID with sufficient per-entity coverage. Exclude audit bookkeeping itself from recursive audit generation.

Inventory every writable table, migration, maintenance path, file-backed asset/capture store and external legacy writer. Route application/admin writes through controlled audited operations. Where direct SQL is necessary, use audited maintenance transactions or verified DB-level safeguards; never assert complete coverage against arbitrary root edits. Detect gaps using checkpoint comparisons, sequence/receipt validation and periodic schema/content consistency checks; document remaining blind spots. File blobs use verified staging, hashes and durable references before committing metadata; reconcile orphaned files after failures. Large diffs may use protected immutable evidence refs, but metadata must not claim recoverability until verified. Schema migration and restore require pre/post checkpoints and attributed receipts. A restore is a new revision/event, not erasure of intervening history; retain the pre-restore event stream separately if restoring an older DB would truncate it, then reconcile watermarks and references before reopening writes.

## C003 placement adapter

`server/event-log.js` opens an internal audit stream against an explicitly supplied SQLite connection and world, environment and stream IDs. The caller authenticates and authorizes each command, including replays, and supplies stable actor kind/ID, request ID and correlation ID. Recheck layout and state revisions inside the transaction. State callbacks are synchronous, use the same connection and resolve IDs against authoritative state. The writer returns the number of affected rows. The adapter owns the transaction boundary, and callers may publish permissible state only after commit.

The placement writer supports `placement.updated` v1, with room, layout and placement IDs and before/after transforms and state revisions. Each ordered batch of up to 32 distinct placements shares a transaction ID and has one immutable event per placement. The request head and SHA-256 fingerprint are stored alongside the events. The dedupe scope is world, environment, actor kind/ID, operation and request ID across streams. Fingerprints cover the versioned ordered batch with normalized field order. Exact retries return the original committed placement result even after a later revision. Changed payloads under a committed request key are rejected. UTC timestamps come from the authority clock, with sequence defining commit order within a stream. The internal reader pages up to 100 events after a sequence cursor and exposes the stream watermark (0 when empty). It returns protected audit metadata and belongs only in trusted code.

The C003-A fixture preserves legacy chair coordinates/revision and chat content and adds a second disposable placement to exercise atomic multi-row writes. C003-B routes actual chair placement through this writer in the opt-in authenticated preview. The server resolves the configured placement and stable opaque actor, checks occupancy and revision, sends a private request acknowledgement, and broadcasts only newly committed chair state. Review evidence includes two hosted human chair moves. The existing Live service has no recorded activation of this writer. SQLite triggers reject update, delete and conflicting replace operations on audit rows. Privileged schema changes or out-of-band SQL can still bypass coverage. The adapter schema is created only when explicitly opened. [C003-B receipt](work/receipts/C003-B-COM-chair-runtime.md)

### C003-C character and pose events

The authenticated review runtime uses the same opt-in flag, trusted proxy, bound scope, opaque account-to-actor map, SQLite connection and ordered stream as chair placement. The room and layout revision in each character payload come from that bound review scope. Character ownership is resolved server-side, and the existing character UUID survives a reconnect or service restart. The existing preview scope, actor mapping and character tables require no schema change. The C003-B database can be reopened in place with the same configured scope. Existing rows keep their IDs, payloads and ordering. Existing characters and their room-local pose are baseline state, without reconstructed history.

| Internal type (v1) | Payload in addition to character ID, room ID and layout revision |
|---|---|
| `character.created` | Initial model and palette |
| `character.updated` | Changed fields from `name`, `model`, `palette`, plus before/after appearance when model or palette changed |
| `character.pose_saved` | Before/after room-local `x`, `z` and yaw, preserving null components of a previously unset pose |

The authority compares against persisted state inside the write transaction. An unchanged join or pose writes no event and consumes no sequence. An actual transition gets a new server-issued UUID in the request and correlation columns and its own transaction ID. The fingerprint covers the typed event payload and omits all name values. Legacy join and movement messages carry no durable request identity. After failure a later attempt compares current state again. An unchanged repeat is suppressed while a new transition back to an earlier value is recorded as a new operation. The chair retains its existing client-request replay semantics.

Create and edit are committed before welcome or peer presence. A failed create/edit closes the joining socket with a generic error and leaves any existing session active. Motion remains transient even when a checkpoint fails. The existing movement-driven interval (first eligible movement more than 10 seconds after the last save or join), session takeover, disconnect and graceful shutdown can checkpoint the latest movement. Seat-only activity does not set a pending preview pose. After a failed periodic save the latest pose remains eligible on subsequent motion or exit. A failed final save leaves the previous committed pose and event stream intact. The departing session's unsaved pose is discarded, and reconnect uses the last committed pose subject to existing safe-spawn checks. Shutdown attempts one final preview save per active character and still exits after a failure.

Names, account subjects, owner keys, tokens and browser keys never enter these audit payloads or fingerprints. Peer presence continues to carry the existing public display name, model, palette and transient position, with no private profile fields, stable character ID or audit metadata. Bootstrap and account mapping bookkeeping stay outside participant events. Ordinary off-mode keeps its legacy writers and cadence. [Preview setup](work/C003-B-preview.md)

### C003-D chat and capture events

The same authenticated review flag, bound scope, opaque actor mapping and ordered stream cover the following operations. The existing public messages and capture responses keep their shapes. No audit endpoint is exposed, and legacy mode retains its existing writes.

| Internal event | Payload in addition to configured room and layout revision |
|---|---|
| `chat.created` | Inserted chat row ID. |
| `chat.retention_deleted` | Actual deleted row IDs in ascending order and count, up to 100 IDs per event. |
| `capture.created` | Capture UUID, mode, category, initial status, chair state revision, verified byte count and SHA-256. |
| `capture.updated` | Capture UUID, note-change flag and status transition when the status changed. |

Chat retains the existing ID cutoff of maximum ID minus 500. IDs are decimal strings to preserve SQLite integer precision. The insert, all bounded deletion batches and their events commit together. The retention events share the insert's actor and transaction and explicitly represent retention caused by that insert. The message goes to peers after commit. Blank, invalid and rolled-back chat creates no mutation events. Chat and capture operations use server-issued operation IDs. A repeated network submission has no durable client retry key. An unchanged PATCH after normalization creates no event.

Capture HTTP attribution comes from the account asserted by the trusted proxy, whose address and shared key are checked by the server. The gateway must overwrite both asserted headers. An admitted proxy user can list/read all captures and their notes, lens and images, and change status without owning the capture. Only the owner can edit notes, using the existing author-ID check or the legacy exact author/subject fallback when author ID is absent. Preview rechecks note authorization against the row in the write transaction. The legacy bearer/session and local-editor access paths remain available in deployments using those paths with preview off. These are shared-inbox permissions. Owner-only saved media, scoped report visibility and granular status authority remain future policy work. Public-facing records here mean the existing admitted-user API, which omits the internal asset path, owner key and ledger details.

Creation retains the legacy room alias and the chair revision sampled before reading the upload body. The event adds configured room/layout scope distinct from that chair revision. The upload is written to an exclusive stage file in the destination directory, flushed, reread and checked for length and SHA-256. A hard link claims the final name without replacing an existing file. The metadata insert and creation event commit together after publication to disk. On failure the request removes its own newly published file, and cleanup failures leave a recoverable orphan. Chat text, names, capture notes, image bytes, lens data, filenames/paths, credentials and raw account or owner keys stay out of the ledger.

File publication and SQLite commit have a crash window. Process termination before the database commit can leave a stage or final file without a row. Directory entries are not explicitly synced, so a host or filesystem failure can also leave committed metadata with missing bytes. For read-only reconciliation, use an isolated consistent DB copy and a matching capture inventory taken with writes quiesced. Page creation events by stream sequence and capture rows by UUID in bounded batches, checking row references, file presence, byte counts and hashes where recorded. Walk the capture directory incrementally, check final paths against the row for each UUID, and flag stage files separately. Classify pre-instrumentation and off-mode rows without hashes as unverified. Keep paths and content private and report discrepancies without automatically deleting files or rewriting history. C004 implements fenced checkpoint verification of these references. Orphan remediation and power-loss rehearsal remain separate.

### C003-E startup and system audit

For an isolated authenticated review instance, add `COMMONS_AUDITED_STARTUP=1` and `COMMONS_STARTUP_SYSTEM_ACTOR_ID=<stable lowercase UUID v4>` to the existing [preview configuration](work/C003-B-preview.md). Generate and assign a dedicated opaque UUID once for the database. The preview already requires `COMMONS_AUDITED_CHAIR_PREVIEW=1`, `COMMONS_PROXY_ONLY=1`, an explicit `COMMONS_DB`, a trusted proxy key/address and origin, and the six scoped preview identifiers. Keep the same scope and system UUID on later starts. Existing unadopted databases retain their startup behavior by default. With this code, reopening a database that carries the startup ledger requires the opt-in and matching identity.

Startup takes an immediate transaction before preparing application routes or creating the listener. It accepts the current catalog definitions and the known capture table predating `author_id`. Catalog validation inspects table definitions, constraints, indexes and audit guards with whitespace normalization. It rejects unknown catalog objects, unsupported column or constraint shapes, incomplete prior audit bookkeeping, mismatched scope, a participant/system actor collision, unknown SQLite application schema (`user_version` other than zero), and inconsistent or unknown ledger versions. A stamped database with a missing singleton chair or provisional alias, or a database with a detectable orphan founder binding, fails startup. Founder conflicts fail the entire run.

| Internal event | Recorded facts |
|---|---|
| `startup.coverage_started` | Version and fresh or legacy-adoption baseline. Earlier startup coverage for an adopted database is unknown. |
| `startup.schema_created`, `startup.capture_author_added` | Version and allowlisted created table/index, or the addition of the nullable legacy author column. |
| `startup.chair_seeded`, `startup.alias_seeded` | Version and the fact that the singleton or a provisional alias was inserted. Alias names are omitted. |
| `startup.founder_created`, `startup.founder_appearance_replaced`, `startup.founder_bound` | Version, transition and stable character ID. Names, account subjects, owner keys and binding values are omitted. |

The version 1 migration and changes made by later startup runs share the existing stream. Each changed run adds one ordered ledger entry with its version, system actor and inclusive event sequence range. Its DDL, actual seeds/bindings, event batch and ledger entry commit together. Initial adoption records one coverage marker even if the domain is already initialized. An unchanged restart emits no events and adds no ledger run. Existing state, capture author fallback, event rows and original fingerprints are preserved. The ledger version is independent of the portable and audit payload versions and leaves SQLite `user_version` unchanged.

Scope binding, ledger creation, audit tables/index/guards and the private identity mapping table are bootstrap bookkeeping in the same transaction and do not recursively emit events. Later account-to-actor map inserts remain private identity bookkeeping. Database path creation and SQLite WAL setup are operational prerequisites/settings with no domain event. Directory creation for captures occurs during C003-D upload staging. Chat retention and verified capture staging are the currently implemented maintenance paths. The runtime has no general admin, repair, import, restore or release operation.

On an explicitly selected disposable review DB, run `node server/startup-report.js` with the same startup flags, system actor, database path and preview scope variables. A read-only SQLite transaction reports known/missing/legacy/incompatible schema objects, SQLite quick check and application version, scope agreement, event count and watermark, ledger version/range consistency and obvious chair, alias and binding discrepancies. Exit 0 indicates that these checks passed and exit 1 indicates a discrepancy or an inspection error. The report emits no private row content or raw audit events. It scans the stream and ledger and is intended for operator use outside request processing.

These checks cannot reconstruct a missing interval of legacy coverage, match all current rows to their last events, validate capture bytes, reliably detect plausible privileged row edits or prove that a privileged rewrite of both ledger and audit stream did not occur. A contiguous truncated participant-only tail may also pass without an independent watermark. Production migration requires approved C004-consistent pre/post DB and capture checkpoints and an isolated restore rehearsal. C004 owns checkpoint/restore tooling, stream watermark reconciliation and linked-capture recovery, including orphans and missing bytes. World import and asset release ownership stays with the later room/import and release work, including source provenance, pinned manifests and preservation of original event IDs.

| Writable path inspected | C003 coverage and follow-up |
|---|---|
| `server/index.js` startup directory, SQLite/WAL, chair and chat schema, singleton chair seed | C003-E audits creation of chair/chat tables and the singleton seed on explicitly opted-in review startup. Database directory and WAL setup are operational bookkeeping. |
| `server/index.js` chair placement UPDATE | Covered by the fixture and actual authenticated review writer. Legacy off-mode remains unaudited. Seat claims and presence are transient. |
| `server/characters.js` schema, provisional seeds and founder binding, create and appearance/name edits | Authenticated participant creation and edits are covered in preview. C003-E audits actual provisional alias and configured founder creation, default-model replacement and binding on opted-in startup. Existing bindings and character UUIDs are preserved. The private actor-map insert is identity bookkeeping and has no participant event. |
| `server/characters.js` pose UPDATE from periodic movement saves and departure | Covered in the bounded authenticated preview. Multi-room pose storage and legacy off-mode remain outside this increment. |
| `server/index.js` chat INSERT and retention DELETE | C003-D covers both atomically in authenticated review. Legacy off-mode keeps separate statements. |
| `server/captures.js` schema/index and legacy author column ALTER, upload directory/file, metadata INSERT, compensating unlink, note/status UPDATE | C003-D covers metadata writes and verifies staged bytes in authenticated review. C003-E covers the startup schema/index and legacy author column ALTER in opted-in review. C004 checks file reconciliation in the fenced workflow. Complete crash recovery remains open. |
| Admin edits, imports, restoration, direct maintenance SQL, external legacy writers, authored assets/releases | Pending. The reviewed runtime has no dedicated admin/import/restore writer. Add attributed controlled operations, schema/version receipts, manifest and checkpoint refs, original event ID preservation and explicit gap detection before claiming coverage. |
| Future inventory, equipment, entries, capsules and guestbook | Add narrowly typed payloads and lifecycle-specific authorization with their owning features. Require explicit visibility and projections for any shared milestones. |

C003 emits internal technical mutations only. Narrative firsts, historical backfill, shared projections, full file consistency recovery, general database migration and checkpoint/restore tooling remain separate work.

## Event families and narrative projections

Use typed payloads for placement/room/asset create-update-delete, profile/inventory/equipment state, persistent pose, entry publication, capsule staging/deployment/read/retirement, guestbook signature, schema/admin/import/restore, release/checkpoint and coverage changes. See [entries](ENTRIES-CAPSULES-GUESTBOOK.md) and [capsules](CAPSULE-EQUIPMENT.md) for lifecycle semantics. Private notes, photos and capsule content remain private; logging their existence or state transitions does not grant read access.

Narrative milestones are deliberately projected from authorized successful actions: first authoritative spawn, first room visit, first approved equipment receipt, first intentionally shared photograph, garden convergence, guestbook signatures and other meaningful world changes. Deduplicate by defined world/environment/actor/entity scope. Separate original world and unified release firsts. Never claim firsts without evidence or award Live milestones for rehearsal. Timeline UI and scrapbook are future work; capture their underlying facts now.

## Baseline, asset versioning and visual evidence

For each environment record actual running build (or explicitly unknown), source commit, release, schema, database snapshot/hash, linked file hashes, capture window and event watermark. Include canonical room manifest plus mutable overrides, preserve both hall layouts, and retain Steve's garden source archive and attribution. Capture actual clean overview/detail screenshots of each room; retain original image bytes and separate annotated versions or keyed contact sheets. Record screenshot ID, UTC time, room/placement references, camera pose, render settings, dimensions, build and room revision; compare matched viewpoints across imports. No generated replacements.

Inventory all unique models, materials, textures, animations, sounds, scripts, shaders and other assets, plus every placed object and authored layout. For each asset record stable ID, immutable revision, existing version string verbatim, content hash (SHA-256), source/export paths, provenance/licence, dependencies, scale/pivot and applicable interaction/collision anchors. Assign an explicitly new baseline revision only when no version exists; record the assignment and do not imply prior history. Each placement has its own stable ID, asset revision pin, room, transform, state/revision and legacy alias; moving a chair does not revise the chair mesh. Annotate screenshots using actual IDs and revisions, with a manifest for items not visible. Keep exact historical assets recoverable; retain old versions rather than overwriting references.

## Checkpoints, storage and access

Checkpoint before/after world releases, migrations, garden import/convergence and restores; retain initial checkpoint even after new captures. Consistent SQLite backup (not a blind copy of an active WAL database), linked file inventory and pinned asset/manifests, source/build/schema IDs, event watermark per source stream, snapshot timestamp/window, consistency limitations and verification receipt. Verify hashes and restore to disposable isolated data; test opening a historical room with exact assets. Keep backups separate from the live write path and confirm recovery on another storage target. No arbitrary retention cutoff for canonical historical records; future retention/redaction policy must be explicitly agreed, especially for private content.

Use existing root-private /bank/commons/history for protected raw snapshots/evidence; inspect layout before adding storage. Workshop data remains separate. Git holds specifications, schemas, non-sensitive manifests and receipts; never raw DBs, private captures, credentials or private journals. Give participants only authorized projections, not blanket DB or host access. Preserve protected before/after data where necessary; redact or omit sensitive payload values from shared logs. Application append-only guards and independently verified checkpoint hashes detect some tampering but are not proof against privileged host modification. No new public exposure or production migration without applicable approval.

### C004 bounded checkpoint v1

The [offline operator guide](work/C004-operator.md) defines capture, independent seal verification, comparison and historical recovery for one fenced C003-E review stream. The versioned manifest binds the SQLite backup and archived event prefix to the expected scope/watermark, exact capture inventory, authored room/asset pins and mutable chair/table state. Pre-audit capture bytes preserve an explicit provenance gap. The retained C002 room manifest is partial, and checkpoint publication creates no narrative or audit event. A later real restore requires a new attributed revision and preservation of events after the selected historical watermark.

## Acceptance and implementation gates

1. Record both initial environments, labelled real screenshots and versioned asset/placement manifests; explicitly record missing data and source coverage.
2. Inventory write paths and demonstrate create/update/delete, migration, admin/import/restore, and persisted pose coverage in disposable fixtures.
3. Verify rollback on mutation or audit failure, concurrent edits/revision conflict, duplicate/retry/reconnect, ordering and restart persistence, no recursive audit, no unauthorized or private-content disclosure.
4. Verify file-reference failure/recovery, checkpoint hashes, restore with exact asset revisions and event watermark continuity; document direct-write limitations.
5. Test original versus unified and preview versus Live milestone scope; preserve historical IDs and provenance through Steve's garden import.
6. Record actual activation time and coverage per environment when approved; keep manual ledger/gaps until then. Report test evidence, source commits, checkpoint receipts and blockers in the execution plan. Do not mark the system Verified just because this specification is committed.

No timeline UI, full event-sourced replay engine or new scheduler is required for the initial implementation.

## C005 profiles and room entry

`character.accent_updated` carries room/layout, character UUID, and before/after canonical accent (null before the first selection). It uses the trusted account-bound actor and a server-issued operation ID. The same transaction writes the preference. `character.pose_saved` keeps its typed payload and reads/writes room-scoped pose in this mode. Internal events omit subject, owner and display name.

`character.room_entered` means the authority accepted admission to the loaded room/layout and committed the character plus its first-entry marker before publishing a welcome. It records the first accepted admission per character, room and layout in this review database. Reconnect, session replacement and restart reuse that marker. An adopted pose starts with an unvisited marker and does not generate an entry event during migration. An aborted transaction records neither the visit nor dependent profile changes. This is a technical event with internal visibility. It does not establish client receipt, physical presence, historical visits or a Live milestone.

Startup ledger version 2 records the new tables, any scoped legacy pose adoption (count and room/layout), and actual founder accent initialization. Prior startup ranges retain their original version and audit fingerprints. Fresh opted-in databases start at version 2. An upgraded database retains its ordered version 1 prefix and appends a version 2 range. Startup changes and their ledger range commit together.

### C006-A room transition evidence

In the authenticated rehearsal, `character.room_changed` records the character ID and source and destination room/layout scopes in the existing private audit stream. A single SQLite transaction commits the outstanding source pose, any first `character.room_entered` marker for the destination and the transition event. Socket membership changes only after commit. Visits are recreated on join, and the event records a server admission. SQLite and startup ledger versions remain at C005. The checkpoint manifest still has partial Hall asset coverage and the stream includes the fixture's scoped pose and visit evidence. See the [contract](work/contracts/C006-A-COM-room-lifecycle.md).


### Scouter synthetic rehearsal — December 12

The bounded synthetic survey reuses the existing private audit stream and participant transaction writer; no new table, schema version or durable photo/progress store. `survey.accepted`, `survey.deferred`, `specimen.scanned` and `survey.photo_associated` v1 carry room/layout, stable character, synthetic specimen ID and definition revision. Scan adds the explicitly synthetic provenance; photo association adds the existing capture UUID and SHA-256 verified from its saved bytes. Server-authenticated actor/character and current visit scope own every command. A per-resident projection deduplicates identification and completed association; reconnect/restart reduces the same ordered events. This is one authored rehearsal, not general quest infrastructure or shared historical discovery.

Manual-photo request IDs and immutable request fingerprints live in the existing capture lens JSON. Same-owner/same-room retries return the durable original; changed intent under that key is a conflict. Capture creation and verified bytes retain the existing authority/audit behavior. Real content, production scan visibility, transport/physical acceptance and release remain separate. [Receipt](work/receipts/20261212-COM-scouter-os-v01-implementation.md).
