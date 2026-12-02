# C004 checkpoint and recovery

Use Node 22.16 or later in the [scoped offline runner](RUNNER.md). This workflow is for synthetic, disposable C003-E audited worlds. Keep the input spec, manifests, SQLite files, media, working copies and detailed diagnostics in private directories outside Git. The CLI emits a seal and aggregate metadata suitable for local inspection.

## Capture

1. Stop the selected disposable world gracefully, wait for its process to exit and fence restarts, independent SQLite tools, sync jobs and capture or asset writers for the whole operation. Keep source and output parents under exclusive operator control. The flag records that the operator established this fence. SQLite gives a consistent DB snapshot, and the fence keeps cross-file bytes stable. Concurrent external filesystem changes, privileged edits, mount substitution and hostile parent-directory races are outside this guarantee.
2. Obtain the exact expected stream watermark independently from the stopped world's trusted evidence, such as the C003-E startup report. Retain the same scope and system UUID. Use the tracked C002 room manifest for the synthetic world and the matching tracked repository revision for its bytes. The asset hashes and dependency pins are checked, and the operator supplies source/build/release provenance. Use JSON null for unknown values.
3. Create a private JSON spec with exactly `id` (stable checkpoint ID), `scope` (the six runtime keys `worldId`, `environmentId`, `streamId`, `roomId`, `roomRevision`, `placementId`), `systemActor` (configured system UUID), `source` (exact keys `revision`, `build`, `release`), `watermark` (integer) and `room` (the complete JSON object of the selected v1 room manifest). For the C002 fixture configure its world, room, revision and chair placement IDs as the runtime scope. The fixture pins tracked assets for part of the hall.
4. Choose a fresh output name under an existing private parent outside the source DB and asset directories. The capture directory is the runtime's `captures/` sibling of the DB. Preserve a WAL and SHM pair when present. A lone sidecar or rollback journal requires separate SQLite investigation. Keep the returned SHA-256 in an independent trusted receipt.

```sh
node server/checkpoint-cli.js capture --offline "$db" "$tracked_root" "$checkpoint" "$spec"
node server/checkpoint-cli.js verify "$checkpoint" "$seal"
```

The manifest records the capture window, source identifiers, scoped SQLite/ledger versions, ordered full-row event digest and watermark, the chair override, materialized table digests and the exact pinned room and file inventory. The DB retains the actual private rows. Verification derives required paths from the validated room and checked DB, checks regular files and hashes, and reruns the schema, integrity, capture and stream checks. The expected seal must come from trusted evidence. An attacker able to replace both artifact and trusted seal defeats hash-based authenticity.

Missing/mismatched references, unexpected capture files including orphan finals and stages, unsupported schema or scope, and stale watermark fail capture. Keep the source for investigation. A legacy capture without a creation event can be preserved with hash-matched checkpoint bytes and explicitly unknown original provenance. An empty capture directory or surplus empty capture directories carry no data. The toolkit inventories files and resolves declared dependencies, while the authored manifest owner remains responsible for discovering omitted dependencies. SQLite may update transient WAL shared-memory bookkeeping; the DB and WAL data are opened read-only. Sources and artifacts must be held stable for inspection.

## Inspect, recover and compare

```sh
node server/checkpoint-cli.js recover "$checkpoint" "$seal" "$fresh_destination"
node server/checkpoint-cli.js verify "$fresh_destination" "$seal"
node server/checkpoint-cli.js compare "$checkpoint" "$seal" "$fresh_destination" "$seal"
```

The private artifact lives under `sealed/` and carries `manifest.json`, `world.sqlite`, and any retained `assets/` and `captures/`. Inspect its manifest and database only under the same access protections. Recovery publishes a byte-identical historical copy with owner-read-only files. The recovered directory remains under operator custody. Compare reports seal, scope, event-prefix, mutable-state and authored-pin agreement. For different seals the prefix comparison checks equality of the entire included prefix, including its length. Two directories on one filesystem prove separate publication and recovery paths; independent disk recovery needs a separate storage target and exercise.

The fixture's coverage is partial. Full playable recovery needs the complete Founding Hall scene and dependency inventory, exact client Web artifacts with a release receipt, and matched client and device checks. Refuse activation from the C004 artifact. The continuation test makes a third disposable working copy, runs the existing server with synthetic credentials on loopback and the preserved audit scope, and appends one chair action. Treat that as a rehearsal confined to one process and discard its divergent stream. A future writable branch needs explicit new environment/stream identity and provenance linking its baseline. For a future authorized rollback, first capture the current state and preserve its later events, then apply recovery as an attributed new revision/event referencing both checkpoint seals and watermarks. Keep the current stream and reconcile state, assets and capture references before permitting writes.

## Interrupted publication

The toolkit writes a private sibling stage on the destination filesystem, verifies it and fsyncs payload files. It claims a fresh destination with exclusive mkdir, then uses same-filesystem rename to publish its `sealed/` child. A normal error removes only its own stage. A crash can leave a private `.commons-checkpoint-*` stage or an empty reserved destination. Verification rejects the incomplete destination. Keep failed evidence private and retry with a fresh name after re-establishing the writer fence. Directory entries are not fsynced, so a power loss can lose a publication or names even after a success response. Verify the trusted seal after interruption and again on the intended backup storage.

## C005 profile migration

For a synthetic review source, retain the existing authenticated preview and audited-startup settings, pinned room/layout and system actor. Fence writers and create and verify a pre-migration checkpoint. Start a disposable working copy on loopback with `COMMONS_REVIEW_PROFILES=1`. The migration uses SQLite user version 2 and the startup ledger version 2. Take a second checkpoint after stopping and fencing the upgraded copy, using its new watermark. Compare the original event rows against the same-length prefix of the upgraded database. Verify both seals and rehearse recovery into a fresh directory.

The C005 tools verify and recover earlier manifest v1 artifacts with SQLite user version 0 and ledger version 1 as sealed. New checkpoints use the same manifest format and add deterministic table digests for `player_accents` and `room_spawns` when the database is version 2. The read-only startup report derives the expected schema and ledger version from the database. Keep the profile flag set for upgraded working copies. An audited server start without the flag refuses the new schema. Retain the original sealed source separately.
