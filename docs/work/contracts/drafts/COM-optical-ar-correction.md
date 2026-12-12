# Draft: Optical equipment as primary AR interface

**Work ID:** COM-optical-ar-correction
**Project / owner:** Commons
**Prospective supervisor:** Debug
**Created:** 2026-12-11 Pacific / 2026-12-12 UTC
**Status:** Proposed
**Origin and related work:** FIRST-TRANSMISSION.md; CONTROL-PRESETS.md; 20261208-EMBODIMENT-MATRIX.md; client/interface.gd, world.gd, first_person_hands.gd; Dec 9 consolidation receipt; 585ae4c live; user feedback Dec 11 Pacific.

## Proposed work

- Need / expected benefit: Immediate corrective priority; December 11 playtest reports forward arms/no Scouter despite James owning and acknowledging it, lowered and saved in Genesis; source hides review_digital and tap toggles menu independently of hinge. Existing deployed gameplay pack 0d6cb28, launcher 585ae4c.
- Scope: First reproduce actual signed-in iPhone/desktop build, verify live welcome, actual exported scenes and camera/hands, distinguish cache from renderer/state bug. Preserve item ID and progression. Restore direct single tap raised→lowered+compact nonmodal root, tap raise→close root and clear AR. Back from subpanel returns to root without raising. Optional swipes/explicit keyboard/gamepad equivalence. Add brief reversible boot/hinge transition (not repeat acquisition), yellow holographic projection with pink James/teal Stephen player accent, configurable lens tint, spatially anchored context actions for existing chair/passage and eligible interactables, discreet status/nearby-player cues only for already-authorized data. Keep full-screen panels on demand, movement/look available with root, touch zones not swallowed. Design contextual projection fixtures and compare actual screenshots raised/lowered at mobile/desktop and third person.
- Exclusions and authority: No grant/reset, new target lock/scan capability, new progression, invented telemetry, radar through walls, camera/drone expansion, or founder asset replacement. Do not silently decide final HUD layout; mockups before visual acceptance. Respect reduced motion/audio, privacy/capture exclusion and menu focus. Review conflict with v2 raised menu/chat spec: direct primary lens activation supersedes root interaction, explicit chat accessibility while raised needs owner confirmation; no hidden lower-lens action.
- Expected deliverables and acceptance: Reproduce reported defect, record client revision and authoritative state without private tokens, fix and test both founder variants, saved lowered/raised reconnect, Hall/Garden, gesture/keyboard/gamepad, first/third person, focus/modal/capture, physical iPhone. Demonstrate clear visually different active AR even when tint zero; no unsupported information. Record actual render evidence and rollback-ready source/export; independent acceptance before live promotion.

## Preparation before delegation

- Re-read AGENTS.md, UPSTREAM-REUSE.md and owning specs; use existing pinned dependencies and artifacts. Record proportional upstream research and reuse/license rationale before new mechanics; prefer existing implementation.
- Reconcile current main/live revision, overlapping worktrees and any new feedback. Use disposable state; no production changes or dispatch under this draft.
- Prepare deterministic fixtures and checks first; stop on missing authority, input, or incompatible base. Record actual evidence, not inferred acceptance.

## Readiness review — 2026-12-11 Pacific

Reviewed by Debug against current source/live observations and documented receipts. Still needed as bounded candidate work, subject to the dependencies and unresolved acceptance above. Review scope, authority, branch/base and budget again before preparing an ATLAS-CODEX-01 v1 work order. No run submitted.
