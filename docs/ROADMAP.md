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

## Next visit

Follow [the architecture decision](ENGINE-ARCHITECTURE.md) and the existing Codex handoff. These checkpoints are for the four intended participants, not a beta programme.

- [ ] **COM-preview** Preserve Stephen’s exact 0.3.1 reference. Reconcile Git branches and consolidate both rooms into an isolated Godot preview with its own data and compare the hall and court with Steve. Check actual iPhone and Steve’s phone for entry, chat keyboard, seating, and camera/navigation comfort.
- [ ] **COM-stone** Pick one loose dressing stone and preserve its stable ID, source model, original transform and collision. Try one place operation, a silver outline and a direct undo on touch and desktop.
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
