# Draft: Shield stone field survey

**Work ID:** COM-shield-stone-survey
**Project / owner:** Commons
**Status:** Proposed
**Origin:** James, December 11 Pacific / December 12 UTC — a small quest involving Stephen's shield stone models, camera, scanning and lock-on.
**Dependencies:** COM-optical-ar-correction; COM-target-lock; CAMERA-KIT.md; existing capture and room/placement authority.

## Owner priority — first specimen vertical slice (2026-12-11 Pacific)

The first stone is the current deliverable; the survey is the practical acceptance scenario for the optical OS, not a reason to implement the whole quest before that OS works. Keep the broader survey concept below as follow-on. Group feature-level drafts into one coordinated implementation sequence with independent review checkpoints and one shared runtime/UI, not duplicate parallel systems.

### Playable loop

1. After normal optical acquisition (or for an existing owner on reconnect), an authored system assignment invites the resident to calibrate the field equipment by cataloguing one specimen. Accept, defer, reopen and track it without forced progression.
2. Lower lens with one tap. Active AR shows compass, nonmodal application access, actual thick yellow outlines on eligible visible objects, proximity actions, and optional chat monitor. Raised clears projections; ordinary Back/Close never raises. Actionable notifications and device-aware explicit Reply work independently of the assignment.
3. Track the first survey site with an arrow/marker and optional walkable yellow ground trail, calculated from existing Genesis navigation data; guidance can be disabled, routes around obstacles, and clears on arrival. Guide to an area rather than expose hidden object coordinates if search is part of the experience.
4. Discover one authentic approved stone; approach, select, lock/release, orbit or strafe, and scan within validated range and visibility. Distinguish discovery outline from lock focus and scan; scanning is explicit, not an automatic proximity trigger.
5. Receive a concise identification notification; open the permanent compendium record with actual approved name, asset revision, provenance, observed characteristics, location and discovery timestamp. Inspect the model. Use the existing camera to frame, capture clean image, review/save/retake and optionally attach to record. A photo is optional for scan completion.
6. Assignment records first specimen as complete, restores free exploration and permits revisit. Keep per-resident progress and no duplicate records; both founders can complete independently.

### Grouped feature contracts

A. Optical OS shell: implement COM-optical-ar-correction including previously documented arms/lens regression, nonmodal HUD, application routing/back/close/minimize, module preferences, chat notifications/reply and basic authored dialogue/notification events.
B. World interaction + navigation: shared stable object capability IDs, outlines/reach prompts, narrow COM-target-lock focus/strafe, compass/waypoint/arrow/trail with authoritative navigable routes, cancellation and arrival.
C. Scanner + compendium + camera integration: one authored specimen, explicit scan and persistent idempotent discovery record, model preview, existing camera capture/review/attach, no invented properties or separate photo store.
D. Assignment + dialogue + first specimen integration: small authored briefing/accept/defer/track/complete, persistent progress/resume, approved placement, safe replay, coherent physical playtest. These are one vertical slice, not a general quest editor or NPC framework.

### Release gate

First implement/rehearse against disposable state, then independent rendered and physical acceptance on mobile/desktop/controller, both founder variants, raised/lowered reconnect, collision/occlusion, chat and movement concurrency, clean capture, existing Safe Passage and no unintended grants. Record exact source/export revision, actual screenshots and test receipts. Promote only after explicit release authorization. Exact specimen and placement remain unresolved; obtain approved original/metadata and Stephen's placement agreement. Do not use the unique Safe Passage stone as a relocated quest prop.

### Follow-on, explicitly not part of first slice

Additional authentic stones and authored decoy comparison challenges, clue-only exploration, final Hall display, extended assignment/dialogue functionality, drone acquisition/flight/follow/hold/recall/remote camera introduced when a later survey site warrants aerial inspection. Reuse COM-equipment-drone-next, camera and scan/quest foundations; no second OS or quest-specific flight system. Preserve this direction while deferring implementation.

## Candidate experience (design review, not execution authority)

A short optional field survey in Genesis Garden, using a small selection of Stephen's approved photo-derived stone meshes (three specimens proposed; exact roster and locations require asset inventory and his approval). A simple task card explains the objective. Players explore, see yellow AR discovery silhouettes, select a specimen, lock focus while walking around it, scan at valid range/line of sight, and optionally document it with the existing camera. Present a concise specimen record: approved name, observed color/form, in-world discovery location, player and scan time, optional linked photograph. A field collection displays individual progress and an optional consented shared contribution view. Finish with a modest survey completion acknowledgement, no required grind or unapproved equipment grant. Let players freely revisit stones.

## Boundaries and acceptance

- Detect (automatic AR discovery), lock-on (explicit reversible focus), scan (explicit identification/record), and camera (manual documentation) are distinct reusable capabilities. A scan does not require a photo; optional photo evidence is attached explicitly. Keep normal gameplay usable; no forced new progression.
- Prefer authored metadata, stable asset/revision and placement IDs; never infer material/mineral/chemical identification from an image or invent provenance. Preserve source geometry, color, scale and authorship. Verify each exact asset and license; do not redraw unavailable stones.
- Shield 17 already serves as passage equipment in the deployed world. Do not relocate, repurpose, replace, or duplicate its unique functional placement, or alter either founder badge. Any scan of that object must preserve existing travel behavior. Additional collectible specimens are separate placements only with approval.
- No procedural quest engine, combat, scanner upgrade tree, new camera pipeline, compulsory collection or public sharing. Reuse capture and audit authority, validate range/visibility/eligibility server-side, idempotent discovery record per stable specimen and character, prevent duplicate progress across reconnect. Use a separate isolated review fixture first.
- Acceptance: both founders can independently find, lock/unlock, scan and document actual approved specimens on touch/keyboard/gamepad; no x-ray detection, camera obstruction, unwanted input capture or persistent lock after room exit; clean photos, accurate authored records, persisted progress, no changed passage/progression. Demonstrate one complete short playthrough and real rendered evidence; resident approval before any live placement.

## Readiness and sequencing

The existing repository contains Shield 17 Gemstone 4; separate project areas contain other candidate meshes, including founder badge exports. The full Stephen stone set, authoritative source hashes, intended scale, placement locations and acceptance are not verified. Inventory the exact approved source originals before choosing a roster. No asset acquisition, placement, execution or deployment authorized by this draft. The proposed survey could move the narrow targeting/scan rehearsal earlier than the older P6 queue after AR acceptance, but that sequencing change requires review; no duplicate targeting implementation.
