# Compendium preliminary content catalogue

Status: Proposed. Owner request December 13 2026. No runtime code imports this directory; every scan binding is disabled. Existing deployed version 66b36f4 has no real specimen scans. The synthetic fixture in server/scouter-survey.js remains isolated and must not be promoted by renaming it. Source inventory: server/index.js, server/garden-fixture.js, client/hall-room.tscn, client/garden/assets/layout.json and henge-layout.json, docs/GENESIS-GARDEN-REVIEW.md, docs/FIRST-TRANSMISSION.md, COM-shield-stone-survey draft. Earlier Garden source manifests do not prove exact current compatibility.pack geometry or discoverability.

## Data ownership

- Git-authored content: stable specimen/type ID, name, category, provenance, approved model/thumbnail references, eligible runtime placements, allowed stages, versioned descriptions. Draft descriptions are not approved lore. Never send undiscovered future descriptions to clients. Content IDs are independent of scene node names and filenames.
- Server world state: stable individual instance ID and current authored stage/revision where appropriate. Repeated species may share one catalogue entry; different unique objects retain independent IDs. Stage advancement is an explicit server-authoritative event, not inferred from elapsed time or the number of scans.
- Resident discoveries: extend existing SQLite/audit authority rather than a parallel database. Durable first/last observed timestamps, observed stage and content revision, scan event IDs, optional capture references. Use the existing actor/character/world/environment identity scope. Per-resident visibility; no automatic knowledge because another resident scanned.
- Separate editorial description revisions from world development stages. A spelling correction need not trigger a new discovery; a changed world stage is discoverable only by a new valid scan. Preserve what the resident knew before rescanning, with immutable history. Current catalogue text may resolve to a compatible corrected edition without granting new facts. Never invent future stages.
- A scan must bind actual object ID, server-approved current stage, range, visibility, visit and equipped acknowledged lens. Successful server commit is idempotent for retries; repeated same-stage scans can refresh last seen without duplicate entries. Cancelled scans produce no discovery. Do not leak future-stage knowledge or undiscovered coordinates.

## Example

First Cutting: the earlier authored layout already names the object genesis.cutting, three-leaf stage, east-bud and west-bud sockets, growth unassigned. Version 001 is a draft description of that stage only. Later authors may add a new immutable description file and stage binding when an actual world evolution is approved. No automatic growth schedule or proposed biological stages are enacted.

Mysterious Red Stone: first existing-artifact draft text from the current Scouter design. Its passage functionality remains independent from optional scanning; the separate Shield survey still needs approved additional specimen placement and photo acceptance. Teal stone identity/relationship is unresolved, so candidate IDs are not a canon decision. No invented stone set, creatures, rooms, materials, or future capabilities.

## Next integration

1. Confirm catalogue and lore with founders; verify exact current scene bindings including mounted Garden pack, plant type IDs, koi, first cutting, actual plaque text and stone identities. Separate common interaction affordances (chairs, benches) from scan discovery.
2. Add narrow server-authoritative catalogue loader and schema validation, revision/instance/stage resolver, discovery events and migration with rollback; real scan path and model preview reuse the established Scouter rules.
3. Rehearse new stage/re-scan, repeated species, repeated request, interruption, future-content isolation, per-resident history, persistence, clean capture and existing travel. Deploy only after authorized acceptance. No map/minimap dependency.
