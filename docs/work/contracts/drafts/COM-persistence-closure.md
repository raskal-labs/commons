# Draft: Audit, checkpoints and durable world contracts

**Work ID:** COM-persistence-closure
**Project / owner:** Commons
**Prospective supervisor:** Debug
**Created:** 2026-12-11 Pacific / 2026-12-12 UTC
**Status:** Proposed
**Origin and related work:** WORLD-CONTRACTS.md; EVENT-LOGGING.md; C002–C005 receipts; live deployment backups.

## Proposed work

- Need / expected benefit: Existing C002–C005 and live startup foundations partially implemented; old queue stale. Need bounded coverage/restore review.
- Scope: Map actual live schema, audited writes and historical provenance against world contracts; verify backup/capture restore isolated, release and room asset pins, event classifications, stable IDs and out-of-band gaps. Identify smallest missing adapter slices.
- Exclusions and authority: No event sourcing rewrite, private data in Git, fictional history or live migration without separate approval.
- Expected deliverables and acceptance: Coverage matrix, reproducible isolated restore with hashes, explicit remaining gaps and small follow-up contracts.

## Preparation before delegation

- Re-read AGENTS.md, UPSTREAM-REUSE.md and owning specs; use existing pinned dependencies and artifacts. Record proportional upstream research and reuse/license rationale before new mechanics; prefer existing implementation.
- Reconcile current main/live revision, overlapping worktrees and any new feedback. Use disposable state; no production changes or dispatch under this draft.
- Prepare deterministic fixtures and checks first; stop on missing authority, input, or incompatible base. Record actual evidence, not inferred acceptance.

## Readiness review — 2026-12-11 Pacific

Reviewed by Debug against current source/live observations and documented receipts. Still needed as bounded candidate work, subject to the dependencies and unresolved acceptance above. Review scope, authority, branch/base and budget again before preparing an ATLAS-CODEX-01 v1 work order. No run submitted.
