# Draft: Optical targeting future slice

**Work ID:** COM-target-lock
**Project / owner:** Commons
**Prospective supervisor:** Debug
**Created:** 2026-12-11 Pacific / 2026-12-12 UTC
**Status:** Proposed
**Origin and related work:** EXECUTION-PLAN.md P6; future owner review.

**Governing design:** [Scouter OS v0.1 accepted baseline](../../20261212-SCOUTER-OS-v0.1.md). Where earlier descriptions differ, use the accepted baseline; scope and release gates remain in force.


## Proposed work

- Need / expected benefit: Narrow focus/release/strafe now belongs to the first-specimen vertical slice after optical baseline; generalized targeting remains deferred. Not necessary for the initial optical-shell correction.
- Scope: Use stable eligible IDs, range/LOS, yellow optical silhouette, acquire/track/release, contextual actions and collision-aware strafe; design detect/scan separately.
- Exclusions and authority: No combat or visibility leakage, no ordinary scenery targeting.
- Expected deliverables and acceptance: Test raised/lowered, touch/gamepad/keyboard, occlusion, room transitions, disconnect and capture exclusion.

## Preparation before delegation

- Re-read AGENTS.md, UPSTREAM-REUSE.md and owning specs; use existing pinned dependencies and artifacts. Record proportional upstream research and reuse/license rationale before new mechanics; prefer existing implementation.
- Reconcile current main/live revision, overlapping worktrees and any new feedback. Use disposable state; no production changes or dispatch under this draft.
- Prepare deterministic fixtures and checks first; stop on missing authority, input, or incompatible base. Record actual evidence, not inferred acceptance.

## Readiness review — 2026-12-11 Pacific

Reviewed by Debug against current source/live observations and documented receipts. Still needed as bounded candidate work, subject to the dependencies and unresolved acceptance above. Review scope, authority, branch/base and budget again before preparing an ATLAS-CODEX-01 v1 work order. No run submitted.

## Candidate practical introduction

See [shield stone field survey](COM-shield-stone-survey.md): use one shared focus/scan contract rather than a quest-specific targeting implementation. An earlier narrow rehearsal after AR acceptance is Proposed; original queue is unchanged until reviewed.

Owner priority update: the first-specimen slice is the immediate practical target; see survey draft. This revises sequencing for that narrow rehearsal only, not later generic targeting work.
