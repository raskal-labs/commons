# Commons documentation

The Commons is a private shared 3D world for James and Stephen, with Debug and Skye as intended participants under their own scoped identities. Start in [Founding Hall](../README.md) if you want to run the game.

| If you need to… | Open |
|---|---|
| Review Stephen’s Genesis Garden in Godot | [Genesis Garden review](GENESIS-GARDEN-REVIEW.md) |
| Find what exists across Git, GameCube and Stephen’s old world | [Current state](CURRENT-STATE.md) |
| Pick up work or find out what blocks it | [Execution plan](EXECUTION-PLAN.md) |
| Understand what the game is meant to become | [Scope](SCOPE.md) and [decisions and open questions](DECISIONS.md) |
| See how the systems fit together | [Architecture](ENGINE-ARCHITECTURE.md) |
| Organize a change or hand it to Codex | [Contributor guidance](../AGENTS.md), [handoff](CODEX-HANDOFF.md) and the [Atlas profile](../PROJECT.yaml) |
| Stage, migrate, promote or roll back canonical Commons Live | [Live operator guide](work/20261206-COMMONS-LIVE.md) |
| Build the private rehearsal or review the earlier GameCube design | [Genesis integration receipt](work/receipts/20261205-COM-genesis-integration.md) and [GameCube guide](work/20261205-GAMECUBE.md) |
| Work on the shared workshop or prepare Dolphin migration | [Workshop and deployment notes](development/WORKSHOP.md) |
| Find original source packages, concept art or proof of a decision | [Source and asset register](SOURCES.md) and [Commons Space](https://chatgpt.com/space/page_6b0eb2a160a88191bccfd5b2d2960383) |

## Specifications

- [Proxy transport](PROXY-TRANSPORT.md) owns the keyed and isolated authentication boundaries.

- [Upstream reuse and candidate register](UPSTREAM-REUSE.md) owns dependency research, compatibility spikes and provenance for future implementation contracts.

- [Portable world contracts](WORLD-CONTRACTS.md) owns v1 identities, room manifests, transforms, compatibility and the bounded wire/authority seam.
- [Event logging and preservation](EVENT-LOGGING.md) owns audit, milestone visibility, manifests and recovery.
- [Controls](CONTROL-PRESETS.md) owns input mappings, the Classic and Modern presets, Pocket glyphs and gestures.
- [Camera equipment](CAMERA-KIT.md) owns views, inventory, Scouter/Visor, drones and key item reveals.
- [First transmission and optical layer](FIRST-TRANSMISSION.md) owns December 5 travel, arrival gifts, recipient naming, boot, clean-screen and lens/control amendments.
- [Player colour](PLAYER-COLOUR.md) owns editable accents, tint and capsule glow.
- [Entries and guestbook](ENTRIES-CAPSULES-GUESTBOOK.md) owns the shared composer, photo provenance, reports and the final 3D guestbook.
- [Capsule equipment](CAPSULE-EQUIPMENT.md) owns arming, deployment, audience, reading and retirement.

## Keep it current

When a decision changes, update its owning spec and add a dated note in [decisions](DECISIONS.md) if the reason would matter later. Update the task and its links in [the execution plan](EXECUTION-PLAN.md). When implementation or deployment changes, record commit, environment, build evidence and actual tests in [current state](CURRENT-STATE.md). The Space carries orientation, art and design context. Its technical links point here. Keep the [original handoff](archive/2026-12-01-reconciliation-handoff.md) and curated assets discoverable for provenance.
