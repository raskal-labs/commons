# Engine and architecture decision

Continue the Godot client and Node.js WebSocket/SQLite world service. Use the existing Godot Founding Hall as the integration base, and Stephen’s two-room Three.js 0.3.1 release as a source for layouts, assets and behaviour. Import Stephen’s next garden iteration into the shared Godot project, verify it together, and continue from one repository and workshop. [Execution plan](EXECUTION-PLAN.md) · [Current state](CURRENT-STATE.md)

## Who owns what

| Layer | Responsibility |
|---|---|
| Godot web and native clients | Scene rendering, input presets, contextual hints, visual interpolation, camera and UI. Preview actions locally, submit intents, and restore from server acknowledgments and snapshots. Keep avatar and camera poses separate. |
| Node world service | Validate actor, room, command, target revision, reach and action permissions. Own committed placement, profile and item state. Sequence room-specific updates and scope data to its audience before sending. |
| SQLite | One service writer. Persist characters, durable world edits, ownership, entries and event metadata as those schemas land. C004 packages a fenced SQLite backup and pinned files in a private offline artifact. Commit each durable mutation and its audit together and acknowledge after commit. Keep transient presence, seating and movement in memory, with explicit persisted checkpoint rules. |
| Source and authored content | Git holds code, scenes and authored manifests. The asset store can hold bulk versioned sources and exports. A placed object has its own ID and pins a particular asset revision. World DB holds mutable overrides. Maintain exact versions, source aliases and derivation. |
| Access and participants | Private to James, Stephen, Debug and Skye. Separate authenticated accounts and stable character IDs. AI joins through the same scoped action surface once permissions are agreed. Proxy usernames and private profiles stay outside peer payloads. [Workshop](development/WORKSHOP.md) |

The review branches already contain browser/native input paths, chair interaction, capture and character data. Preserve their tests and migration fixtures. Current movement uses reported client poses with server bounds, and room membership, colliders and multi-room simulation still need the portable contract. Generalize the chair to authored room placements only as needed for seating and the first reversible stone edit. [Current state](CURRENT-STATE.md)

## Shared contracts

[Portable world contracts v001](WORLD-CONTRACTS.md) defines the bounded C002 schema and compatibility seam. Its standalone validators do not change the active protocol or database.

- **Rooms and reconnect.** Use stable world, room and placement IDs with room-local transforms and metre-scale convention. Separate authored defaults and persistent overrides. Include world/room revisions on snapshots and meaningful updates. On reconnect, rebind the player to the appropriate room and replace stale predictions from the server. Never carry a seat claim or movement input into a new session.
- **Identity and input.** Distinguish account, character and connection; preserve stable character IDs across account binding and hide private fields. Resolve an action against the actual preset, binding, device and context. Use the same authoring intents for keyboard, touch and gamepad. [Controls](CONTROL-PRESETS.md)
- **Commands and history.** Use stable request IDs when retries could repeat a durable mutation. Keep minimal technical audit, visible milestones and recoverable checkpoint manifests distinct. Restore as an attributed revision and enforce replay/idempotency rules. [Event logging](EVENT-LOGGING.md)
- **Items and media.** Keep source asset, exact revision, owned instance, equipped slot and rendered pose distinct. Use one entry/attachment contract for private notes, reports, capsule payloads and the guestbook. Persist recipient-specific audience/read state and project capture metadata without leaking private records. [Camera kit](CAMERA-KIT.md) · [Entries](ENTRIES-CAPSULES-GUESTBOOK.md) · [Capsules](CAPSULE-EQUIPMENT.md)
- **Clients and AI.** The world should run when an AI provider or capture worker is unavailable. Reuse ordinary authorized actions and signed-in identity for agents as appropriate. Matrix and richer agent interaction are deferred design work.

One published Live revisitable world is the direction. Rich Draft, Offline, History and Reconciliation experiences remain in the proposal archive. The immediate work is recoverable manifests, atomic events and a small reversible edit fixture. The [execution plan](EXECUTION-PLAN.md) owns the delivery order.

## Alternatives and evidence

Godot retains the existing implementation and supplies an editable scene pipeline. Keep the Three.js browser prototypes for design and behavior comparison. Revisit the browser client only if measured device performance or a concrete publishing constraint warrants it. Unity, web-first renderer replacements, and a different multiplayer stack add a port with no demonstrated advantage for the current four participants. The [original engine comparison](https://chatgpt.com/space/page_4ede45ef616c8191a16a597a85340cb7) preserves the comparative work. Verify licenses and attribution per imported asset in the [source register](SOURCES.md).

### Review room lifecycle

The root of `hall.tscn` keeps the WebSocket, camera, visitors and interface. Its initial room subtree contains actual Hall geometry from `hall-room.tscn`. During the opt-in rehearsal Godot detaches that subtree and instantiates the pinned test scene from the authoritative snapshot. Returning reattaches the Hall subtree. Arrival clears the previous room's visitors, chat, seat and placement state and applies the new camera pose. A loading timeout resets the connection so joining can establish a fresh Hall visit.
