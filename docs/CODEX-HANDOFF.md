# Commons contributor and Codex handoff

Read the [current state](CURRENT-STATE.md), [architecture](ENGINE-ARCHITECTURE.md) and [execution plan](EXECUTION-PLAN.md). The current playable source and docs have different histories. Fetch before selecting a starting point. Work in a fresh review checkout with disposable data. Keep Stephen’s authoring environment and the GameCube live checkout separate from this work.

## Start a task

1. Pick a COM task and read its owning spec from the [documentation index](README.md). Check its dependencies and actual room/build receipts.
2. For unified runtime work, use latest documentation main plus the full `feature/founder-avatars` descendant. It already contains the capture and character commits. Use its code as one integration input instead of replaying overlapping feature ancestors.
3. Preserve the current world checkpoint and begin the durable audit alongside foundational contracts. Preserve stable IDs, source and content versions. Keep world database, captures, raw logs and credentials outside Git.
4. Follow [upstream reuse policy](UPSTREAM-REUSE.md): research existing code, built-ins and suitable upstream candidates before conventional feature implementation; put the preflight and adoption decision in the contract and receipt. Do not bypass offline runner or import dependencies without approval.
5. Submit the smallest useful review increment and record commit, checks, build, actual devices, remaining issues and next work. The [execution plan](EXECUTION-PLAN.md) has the single task queue.

## Founding player avatars — 2026-12-01

[Founder review tip `69e501b`](https://github.com/raskal-labs/commons/tree/69e501bf66940bd061c069ad677cd0262cfc548a) has editable Godot scenes in `client/assets/avatars/`, first-person hands and sleeves, four portable GLBs and preview in `assets/avatars/`, profiles in `server/characters.js` and exporter `tools/export-avatar-assets.gd`. Stephen is the taller Bridge Officer and James is the shorter Flight Pilot with fuller beard. These models are interim. Register the existing four GLBs on the next authorized Gallery pass with stable IDs, hashes, revisions and body/hand pairing. The next pass should match the court’s lighting and show more natural poses and proportions. [Interim avatars and deferred proposal](https://chatgpt.com/space/page_8dbf5332ea54819186c3df59cf2309ef)

## Garden integration

Get Stephen’s exact next revision, archive it and its semantic manifest, and import into an isolated two-room build. Compare matched views, collisions, route, transforms, seats and material quirks with Stephen. Continue development together after acceptance. Record remaining room decisions and preserve the earlier environment as reference. [COM-garden and COM-preview](EXECUTION-PLAN.md#p3--playable-spatial-foundation-and-convergence) · [Source register](SOURCES.md)

The [original reconciliation handoff](archive/2026-12-01-reconciliation-handoff.md) retains the build prompts, rationale, questions and exploratory details for the placard, Quartz Chamber, Gallery and dormant scaffolds.
