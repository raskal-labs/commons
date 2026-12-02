# Portable world contracts

Specification v001 · 2026-12-02 · C002 standalone foundation Verified by independent host review; runtime activation remains separate.
[Architecture](ENGINE-ARCHITECTURE.md) · [queue](EXECUTION-PLAN.md) · [event ownership](EVENT-LOGGING.md)

`server/contracts.js` exports dependency-free, pure v1 validators. They throw `TypeError` on invalid data and return the original validated value (not a sanitized copy). Treat validated input as immutable. `effectiveTransform` returns a detached copy. Unknown fields and unsupported versions fail closed. These validators are available for later integration; the running service, database and Godot protocol are unchanged. No new persistence, action endpoint, room membership, event writer or permissions are activated here.

## Identity and revisions

All IDs are opaque, case-sensitive strings of 1–128 ASCII letters, digits, `.`, `_`, `:`, `-`, starting with a letter or digit. Do not parse an ID for permissions or rename an existing UUID. `ID_KINDS` lists world, environment, actor, character, session, room, asset, placement, itemDefinition, ownedItem, release and checkpoint. References are typed by their field, not by an ID prefix. New durable IDs should be allocated once by the authority (UUIDs), persisted and retained on import; human-readable fixture IDs carry no production allocation authority. Uniqueness is per kind in the world, except world IDs themselves; imports must detect collisions, retain a source-scoped mapping and never silently replace another entity. A bare SQLite integer key is preserved in its source mapping rather than assumed globally unique.

| Reference | Meaning and lifetime |
| --- | --- |
| worldId | Canonical logical world, retained through releases and restores. |
| environmentId | A particular Live or isolated review environment; distinct even when sharing world/content IDs. Never infer Live from worldId. |
| actorId | Private authenticated principal or explicit system/admin/import actor. Account subjects and owner keys are private mapping data. |
| characterId | Persistent embodied character, distinct from actor and connection; binding preserves it. |
| sessionId | New authority-issued connection incarnation; reconnect does not retain presence, seat claims or held input. Current player `id` already has this lifetime. |
| roomId | Stable room identity independent of layout revision or scene path. |
| assetId + revision | Exact immutable content revision. A body and its hands are separate assets with an explicit catalog pairing. |
| placementId | Stable instance in a room, independent of mesh identity and mutable pose. Several placements can pin the same asset. |
| itemDefinitionId + revision | Immutable item rules/content definition, separate from its rendered asset pins. |
| ownedItemId | Persistent owned instance/custody or stack identity; never an asset ID or equipment slot. |
| releaseId | Immutable build/deployment receipt linking source, artifact hashes and exact manifest revisions. Existing build labels are preserved as labels, not assumed unique release IDs. |
| checkpointId | Immutable protected recovery receipt, not a replacement world or an event watermark. |

Content revisions are exact nonnegative safe integers or nonempty identifier strings with the same syntax as IDs. `1` and `"1"` are different; never coerce or normalize existing version strings. The avatar catalog's Bridge Officer revision **1** and Flight Pilot revision **2** stay integers. A new baseline label must explicitly say it was assigned, not imply historical versioning. State revisions are nonnegative safe integers incremented by committed mutations; authored room revisions, asset revisions and placement state revisions are different domains.

## Room manifest v1

`validateRoomManifest` accepts exactly `schemaVersion: 1`, `worldId`, `roomId`, `revision`, `coordinates`, `aliases`, `assets`, `placements`. See the [machine-readable fixture](../server/fixtures/contracts/room-v1.json). It is a **partial test manifest**, not a complete hall inventory, deployment manifest or historical checkpoint. Its world/placement IDs and `fixture-v1` / `fixture-baseline-1` revisions are newly assigned test labels only. The chair pose is from `client/hall.tscn` and the SQLite seed; file hashes pin the current original chair scene and four existing avatar GLBs. Null author/licence fields mean Unknown, not permission to redistribute. No garden geometry or screenshot is invented.

Coordinates use `godot-rh-y-up-metres`: right-handed, +X right, +Y up, forward −Z, metre positions, radians, Godot Euler YXZ order. Transforms are relative to the room datum: `{position:[x,y,z], rotationRadians:[x,y,z], scale:[x,y,z]}`. Each component must be finite, scales strictly positive. Placement position locates the asset's authored origin; pivot metadata is descriptive and must not be applied a second time. Room datum must be recorded by the actual import, not guessed from a legacy layout. Mirrored/singular transforms require an explicitly reviewed asset derivative or a later schema, not silent conversion. Validation checks shape, not collision or a plausible reach distance.

Each asset record has `assetId`, exact `revision`, SHA-256 of the referenced bytes, repository-relative `path`, `provenance`, `dependencies`, `pivot`, `anchors`. Paths reject absolute paths and traversal. Provenance records source, exact source revision (or null), author and licence (or null). Dependencies are exact asset/revision pins resolved within the manifest; anchors have unique local IDs and asset-local transforms (e.g. seat, interaction or collision origin). Every referenced dependency must be included; a validator cannot discover missing dependencies within a GLB or scene. Hash verification and complete dependency inventory belong to import/checkpoint tooling, not pure shape validation. Source revision of the fixture assets is founder input `69e501b`; no source metadata has been rewritten.

Each placement has `placementId`, an `asset` pin, immutable `authoredTransform`, and source-scoped `aliases`. Alias records contain `{source,id}`; retain source spellings exactly. A placement alias must resolve unambiguously within its room manifest. Room aliases are separate from placement aliases. Importers must also enforce world-wide placement identity and cross-manifest alias consistency; this one-room validator cannot establish those properties. Filesystem paths and source author metadata are protected authoring data, not a peer snapshot.

Mutable placement overrides are stored separately and validated by `validatePlacementOverride`: `schemaVersion`, `worldId`, `roomId`, exact `roomRevision`, `placementId`, `stateRevision`, and a complete `transform`. No asset replacement or authored data is allowed in an override. `effectiveTransform` uses the override if present, otherwise the authored default. An authored layout upgrade requires an explicit rebase/conflict decision for every override; mismatched room revisions are rejected. Removing an override must be an attributed new state revision in the future mutation adapter, not erasure of history.

## Wire versions and server authority

Current `/world` is legacy v0, identified by absence of `schemaVersion`. Client intents are `join`, `move`, `place`, `sit`, `stand`, `chat`. Responses are `welcome`, `player`, `chair`, `chat`, `left`, `notice`. `welcome` includes self, peer presence, chair and recent chat, plus a private capture token for local access. Self may carry characterId; peers deliberately omit it and account information. HTTP `/session` and capture endpoints retain their existing separate shapes and authentication. C002 does not route v1 into these handlers or add version fields to legacy replies.

The bounded future v1 intent is:

```json
{"schemaVersion":1,"type":"placement.set","requestId":"request-1","worldId":"fixture-world","roomId":"founding-hall","roomRevision":"fixture-v1","placementId":"fixture-hall-chair","expectedRevision":7,"transform":{"position":[-3.25,0,4.5],"rotationRadians":[0,0,0],"scale":[1,1,1]}}
```

`validatePlacementIntent` rejects absent/unsupported versions, unknown operations/fields, missing request IDs and invalid transforms/revisions. Actor/session IDs, audience, asset replacement and permission claims are forbidden on this wire intent. `authorizePlacementIntent` checks a **trusted server-loaded** context: authenticated actor/session, matching world/room/layout/placement/current state revision, explicit edit permission and spatial validation result. These booleans are outputs of future server policy/collision checks, never client flags. This helper is a precondition check only; it neither implements reach/collision policy nor makes writes atomic or retries idempotent. No existing permission is widened.

A future opt-in v1 endpoint/negotiation must reject unsupported versions before mutation; never fall back to v0 after a v1 failure. Reply contract: `schemaVersion:1`, `type:command.result`, echoed `requestId`, status `committed` or `rejected`; committed results carry world/environment/room/layout, entity ID, new state revision and authoritative state. Rejections carry a bounded error code (`invalid`, `unsupported_version`, `unauthorized`, `stale_revision`, `spatial_conflict`) without private detail. These reply shapes and v1 room snapshots are specified integration requirements, not implemented validators in C002. Snapshots must carry environment/release, room/layout and entity state revisions, use audience-filtered projections and replace client predictions on reconnect.

The future writer must authenticate first, resolve membership and target from server state, validate intent, enforce expected revision and idempotency, then commit state plus audit atomically and reply after commit. Dedupe scope is environment + actor + operation + requestId, with payload fingerprint: identical retry returns original result; different payload under that key is rejected. Recheck revisions in the write transaction to avoid time-of-check races. Presence and movement remain transient; persisted pose is separately audited. C003-B implements the bounded authenticated chair preview with its existing legacy transport extension and durable placement request replay. C003-C uses the same scope and private stable actor mapping for authenticated character creation, name/appearance edits and persisted pose checkpoints. These character operations use server-issued operation IDs. Legacy join and move messages provide no durable client retry identity. Hall-local pose storage retains the existing x/z/yaw columns, with configured room and layout revision recorded on new events. Multi-room persistence remains future work. C003-E versions the bounded startup schema for authenticated review databases that explicitly opt in. [Event logging](EVENT-LOGGING.md#c003-c-character-and-pose-events)

C003-D uses the same authenticated review scope and actor stream for chat insertion and retention, capture creation and actual capture note/status changes. These operations use server-issued IDs. The existing chat and HTTP transport supports no durable client retry ID for them. Capture chair state revision retains its legacy meaning and is recorded separately from the configured room layout revision. Existing access policies and response shapes are retained. [Event logging](EVENT-LOGGING.md#c003-d-chat-and-capture-events)

## Compatibility and migration plan

Inspection covered `server/index.js`, `characters.js`, `captures.js`, `client/world.gd`, `hall.tscn`, avatar catalog, source register and event specification. No new tables or migration SQL run in C002.

| Existing record | Required future mapping and preservation |
| --- | --- |
| `chair` singleton integer id=1, x/z/revision | Explicit source alias `sqlite.chair:1`, plus capture mount alias `founding-hall.chair`; assign one durable placement ID once. Preserve x/z and revision as mutable override, y=0, identity rotation/scale; authored default remains [1.9,0,1.7]. Other static hall chairs need distinct IDs. Occupant is transient session state, cleared at restart. |
| `characters` UUID, owner/slot, name/model/palette, x/z/yaw | Retain UUID, owner-slot uniqueness, user edits and catalog IDs/revisions. Add actor mapping separately without substituting account subject for characterId. Existing x/z/yaw are hall-local poses; add explicit room/datum with a documented default and retain null poses. Validate spawn safety on entry as today. Rehearse browser-to-account binding with sanitized fixtures in COM-profiles. |
| `provisional_players` id/owner | Preserve steve/james aliases and existing binding. No rebinding, default reset or subject inference. Authenticated review uses the existing opaque actor map. Audited founder bootstrap/binding and verified LLDAP mappings remain future work. |
| In-memory `players`, active sessions, seat claims, captureSessions | Do not migrate as durable identity. New session/presence IDs and new capture tokens after reconnect; never expose private owner/token fields to peers. |
| `chat` integer id/name/text/time and retention | Preserve records and existing retention behavior; add room association only through explicit migration policy. Historical display names cannot establish actor attribution. No invented events for past messages. |
| `captures` UUID, room/build/revision, author/author_id, lens, asset, notes/status/time | Preserve UUID, bytes/path, timestamps, display author and private author_id, existing authorization including legacy fallback. `room=founding-hall` is a retained alias. `revision` is **chair state revision at capture**, not a room/asset revision. `build` is the original label, not a fabricated release receipt. Lens poses are recorded camera provenance, not authority for player pose. No retrospective release/actor/room-revision certainty. |
| Existing capture `author_id` ALTER and startup seeds | C003-E validates known schemas before adoption and records actual startup changes and a separate migration ledger for the opted-in review DB. Legacy capture rows retain the author fallback. Earlier startup coverage stays unknown after adoption. Other databases retain legacy startup by default. |

The bounded [startup migration ledger](EVENT-LOGGING.md#c003-e-startup-and-system-audit) is versioned separately from wire and manifests. Later migrations require pre/post consistent checkpoints, atomic schema/state/audit where supported, and rollback and restart tests on sanitized prior-schema fixtures. Preserve source IDs, exact revisions, unknown attribution and capture file consistency. Restore is a new attributed revision with retained prior event streams. Production migration and activation remain outside this contract.

## Reserved integration seams and unresolved choices

- Event core owns eventId/type/payload version, private actor attribution, world/environment/release and optional room/character/placement/asset references, before/after state revisions, transaction/correlation/dedupe IDs and protected evidence refs. Follow [event logging](EVENT-LOGGING.md); no fictional historical backfill or Live firsts in review environments.
- Checkpoints pin authored manifests, overrides, exact assets/hashes, DB schema/release IDs and per-stream watermarks, plus capture inventory, time window and consistency gaps. `checkpointId` is not a database file path; raw data stays outside Git.
- Items use separate definition/revision, owned instance, custody, equipment slot and render asset pins. Entries/capsules need audience-filtered projections; an ID never grants read access. No item tables, grants or capsule lifecycle are implemented here.
- Profiles retain stable character IDs with private actor mappings and room-aware persisted poses. Actual account bindings, editable accents, room entry/first-visit events and physical-device checks remain COM-profiles/preview work.
- Target lock later identifies eligible entities by kind + stable ID + room/revision, validates equipped visor, range/line of sight and authorized projection. No combat, target acquisition or outlines are added.
- Unknown: production world/environment/actor IDs, complete hall/garden asset IDs, actual room datums and dependency/anchor inventories, missing author/licence records and exact running build provenance. Test fixture labels must never be promoted automatically.
- Proposed: opt-in v1 transport/negotiation, response/snapshot implementation, deployment ID allocation and numeric state revision rollover policy. These require their owning runtime slices. Publication/stone editing permissions and AI scopes remain open in [decisions](DECISIONS.md).

C002 ends at this specification, standalone validators and fixture tests. Full persistence migrations, multi-room gameplay, event core, checkpoints, profile binding, controls and target lock remain separate assignments.
