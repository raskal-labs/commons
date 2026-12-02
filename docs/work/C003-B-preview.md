# C003-B audited chair preview

Use an isolated preview service and a private, writable SQLite path in its own review directory. The capture directory is created alongside the database. Use the Web export from the C003-B receipt and point `COMMONS_WEB_ROOT` at that export. Run one service process per review database, since chair occupancy lives in that process. Keep the review database and its sidecars outside Git and outside the served Web root. An existing isolated chair row is retained with its coordinates and revision.

Enable `COMMONS_AUDITED_CHAIR_PREVIEW=1` and `COMMONS_PROXY_ONLY=1`. Set `COMMONS_DB` to the explicit review database path. Supply the existing service settings `COMMONS_TOKEN`, `COMMONS_PROXY_KEY`, `COMMONS_PROXY_ADDRESS` and `COMMONS_ORIGIN` through the private runtime configuration. The gateway must authenticate and admit only intended reviewers, overwrite inbound `Remote-User` and `X-Commons-Proxy-Key` headers, and forward the authenticated account and shared proxy key on the WebSocket upgrade and capture HTTP requests. Keep the origin reachable only by the trusted gateway. Use stable, distinct account subjects. The service persists a UUID per subject and records that UUID as the audit actor.

Set all six identifiers explicitly using the portable ID syntax. Choose the values for the review artifacts in use and use them consistently across restarts. The service binds these values to the review database at first preview startup. Use a separate review database for a different scope.

| Variable | Example review value |
|---|---|
| `COMMONS_PREVIEW_WORLD_ID` | `commons-review-world` |
| `COMMONS_PREVIEW_ENVIRONMENT_ID` | `chair-review-env` |
| `COMMONS_PREVIEW_STREAM_ID` | `chair-review-stream` |
| `COMMONS_PREVIEW_ROOM_ID` | `founding-hall` |
| `COMMONS_PREVIEW_LAYOUT_REVISION` | `hall-review-1` |
| `COMMONS_PREVIEW_CHAIR_ID` | `founding-hall-chair` |

In the authenticated preview, leave the chair unoccupied, select Move chair, and choose an open floor point away from the table. A second signed-in reviewer can observe the new chair location. The private acknowledgement identifies the action by request ID and returns its status with the action revision on commit or replay. The client takes its current chair state from the ordinary chair messages.

## Verify James’s action as the operator

Run this on the preview host with access to the private review database. Set `review_db` to its path, then run the command immediately before and after James moves the chair, with no other chair edits during the check.

```sh
node --input-type=module - "$review_db" <<'JS'
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.argv[2], { readOnly: true });
try {
  console.log(db.prepare(`
    SELECT e.event_id, e.stream_seq, e.actor_id, e.request_id, e.occurred_at, e.payload,
           c.x AS stored_x, c.z AS stored_z, c.revision AS stored_revision
    FROM chair AS c
    JOIN preview_chair_scope AS s ON s.id = 1
    LEFT JOIN audit_events AS e
      ON e.world_id = json_extract(s.config, '$.worldId')
      AND e.environment_id = json_extract(s.config, '$.environmentId')
      AND e.stream_id = json_extract(s.config, '$.streamId')
      AND e.type = 'placement.updated'
      AND json_extract(e.payload, '$.placementId') = json_extract(s.config, '$.placementId')
    WHERE c.id = 1
    ORDER BY e.stream_seq DESC LIMIT 1
  `).get());
} finally {
  db.close();
}
JS
```

The first run may show a chair row with empty event fields. Compare the two runs for a one-step stream sequence increase, counting the empty sequence as zero. The new event's `payload.before.revision` should equal the first stored revision. Its `payload.after.revision` and `payload.after.transform.position` should match the second stored revision and `[stored_x, 0, stored_z]`. Keep the raw output private. Record the event ID, revision comparison, build, device and input method in the review result.


## C003-C isolated upgrade

C003-C uses the same settings and review database scope. Existing audit rows, actor IDs, character UUIDs and hall-local pose survive reopening with the same scope. No schema migration or history backfill is required for this slice. Keep the database and audit rows private. Founder seeding and configured bindings remain unaudited startup operations. See the [event spec](../EVENT-LOGGING.md#c003-c-character-and-pose-events) for activation scope and failure behavior.
