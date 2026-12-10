# Concurrent object-snapshot startup study

Status: isolated review source. Nothing here is connected to the Commons runtime, Garden route,
production database or deployment.

This study exercises one narrow recovery rule: several server processes may open the same SQLite
room-object snapshot at once, but only one may seed the authored baseline. Later starters must read
the committed set, preserve newer object revisions and fail closed if their authored revision differs
or the stored set is incomplete.

The fixture uses synthetic world/environment/room IDs. `genesis.cutting` is retained only as the
stable object ID observed in the supplied Garden snapshot client; its fixture transform is not a
claim about the approved Garden layout.

## Design boundary

- Server-owned SQLite transaction using `BEGIN IMMEDIATE` and a 10-second busy timeout.
- One bootstrap receipt per world/environment/room/layout scope, pinned to a canonical SHA-256.
- Complete object-ID comparison on every startup; no best-effort merge or silent repair.
- Existing state revisions and transforms survive restart.
- No HTTP endpoint, multiplayer authority, permission policy, edit command, migration or deployment.

No upstream package was adopted. The implementation uses the repository's existing Node/SQLite
stack and adds no dependency or licence surface.

Run with Node 22.16 or later:

```sh
node --test studies/skye/object-snapshots/qa/verify-concurrent-startup.mjs
```
