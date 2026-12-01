# Commons scope and design

**Scope clarification — 2026-12-01:** The broader proposal experience below is deferred. Current work plants historical, identity, manifest and event foundations, preserves the initial worlds, and delivers the shared playable foundation, equipment, basic notes/photo composer, bug reports, placed capsules and final 3D guestbook. The [entry specification](ENTRIES-CAPSULES-GUESTBOOK.md) supersedes older deferral of basic notes. See [canonical execution plan](EXECUTION-PLAN.md) for immediate versus future scope.

**One stone, one step.** Set a stone where it feels right, then settle by the pool. The next step can wait.

Commons is a private place James and Steve build together and spend time in together. It should be easy to visit, satisfying to change in small ways, and safe to come back to after a few weeks away. Debug and Skye are the intended AI participants with their own identities and explicitly granted access. These four are the only planned participants; there is no public beta or external player population.

## What exists

| Source | Status | What it establishes |
|---|---|---|
| [Godot Founding Hall on GameCube](https://commons.rsk.al/) | Verified | A live single-room prototype with multiplayer, chat, a persistent movable chair, and the camera and capture inbox from commit `0e3b281`. Browser tests exercised the camera modes and inbox. Physical iPhone Safari coverage is Unknown. |
| [Stephen’s Three.js 0.3.1 release](https://chatgpt.com/library?file_id=libfile_77db5fffe4848191a62b1e9c78e06757&account_id=personal) | Verified | Founding Hall plus Stonehenge Court, offline walkthrough, exclusive seats, shared chat, a Blender scene, and procedural sources. Archive checks and local Chromium QA passed. This is the design and asset reference for the two rooms. Its GameCube preview is Proposed. |
| [Commons object registry](https://chatgpt.com/library?file_id=libfile_86ac459f4fcc8191a8c179fed6adc0fb&account_id=personal) | Proposed | Manifest of reusable assets, instances, viewpoints, actions, and LOD policy for Stephen’s two rooms. It preserves legacy IDs and model placements. |
| [Commons context capsule](https://chatgpt.com/library?file_id=libfile_a480c4bb572081919fec6e864f952786&account_id=personal) | Proposed | Earlier Matrix and AI collaboration proposal. It records questions for Steve and Skye. |
| [Commons Space](https://chatgpt.com/space/page_6b0e73a86e9081918a2a3eb9c92338bb) | Mentioned | Project overview. The repository documents current scope and implementation planning. |

## Near-term scope

- Make both baseline rooms easy for James and Steve to enter, sit in, and revisit together.
- Try one marked, loose garden stone in Draft. Place it, rotate it, and try restoring it from a silver outline. Compare the feel on desktop and a physical phone.
- Keep one canonical published world and preserve its history. Make a draft private until its owner shares it. Let either resident undo a published change by creating a new revision.
- Keep asset identity, permission rules, inventory, capture metadata and world state portable between renderers. Consolidate the existing Three.js rooms into the Godot project for the first two-room authoring pass; preserve the originals as references. See [architecture decision](ENGINE-ARCHITECTURE.md).

## Proposed world modes

| Mode | Purpose and atmosphere |
|---|---|
| **Live** | The shared world with its authored light and colour. Published edits take effect here. |
| **Offline copy** | A cached or downloaded live revision. Cooler and quieter, like visiting after hours. Editing the copy creates an offline draft based on that revision. |
| **Draft** | A private or invited rehearsal based on a live revision. Pale light and faint silver editing traces make the changes visible in the scene. Start with one active draft per resident. |
| **History** | A walkable, read-only view of a published revision. Subtle sepia and vignette. A restore creates a new live revision. |
| **Reconciliation** | A focused view inside the draft whenever the current live layout conflicts with the draft. Show the original, current live, and proposed positions in the room. |

Keep the room name, revision and reason for the current mode available on demand. **Original colour** bypasses the atmosphere without leaving the mode. Developer captures default to original colour with the mode retained in metadata.

## Proposed editing and publication

- Preview moves, rotations, resizing and recolouring on one placed object. Use a silver path for placement, an arc for rotation, a silhouette for size, and swatches for materials. Store whole-object checkpoints so rewind restores a coherent state. Start with up to four visible placements and a pinned origin. **Resume here** continues from a selected checkpoint. **Reset trail** condenses the trail to origin and current state. **Return to origin** clears the change.
- Treat the four object categories as presets. Enforce capabilities per action and per placed object. Live-movable actions persist in Live. Their draft previews remain draft-only. Draft-movable actions may be published. Restricted objects require explicit exceptions and review. Prohibited actions are unavailable and have a recorded reason.
- Preview a diff against the current live revision before publish. Merge compatible changes by object and field, then check actual clearance, connections, attachments and seating. Present conflicting values in the room. Approval attaches to the reviewed change, and material drift invalidates that approval. Keep who can publish ordinary edits or grant an exception open for agreement.
- Log committed changes and attribution in the same transaction as the state update. Store periodic snapshots and the exact asset revisions needed to open them. Room portraits on visible changes are the first proposal. Daily portraits can reuse identical frames if both residents want a dated record. Presence, casual walking and seat claims remain session state.

## Proposed device, notes and Forge

- Camera and notepad capabilities are dormant until the server records receipt or ownership of an in-world device. Give named resident accounts equal authoring ability and give AI accounts only the capabilities agreed for them.
- Reuse one entry format for text notes and optional images. Private journal is the default. Sharing to a place, a scrapbook, or the developer inbox is deliberate. Developer submissions use a copy so private editing and shared triage can proceed independently.
- Capture stable author and entry IDs, UTC time, room/build/layout revision, distinct player and camera poses, camera and image settings, and mount/target IDs. A bounded in-view object list can be approximate and should say so. Let an authorized reader return to the viewpoint without revealing private notes.
- Start the Forge with authorized Gallery selection and one asset preview at room scale. Separate placed objects from exact asset revisions. Duplicate by issuing a new placement ID with the same asset revision. Store reusable variants only when there is a use for them. Keep physical attachment edges separate from asset ancestry.
- A later Forge can use selected assets and style references to request or revise a model. Save the result as a reviewable Gallery candidate with provenance. Preview it for silhouette, scale, clearance, and interaction before publication.

Matrix as a text entrance, live AI participants, generative Forge jobs, daily graphics jobs, and a third room are proposed. Refer to the [roadmap](ROADMAP.md) to choose the next small test.
