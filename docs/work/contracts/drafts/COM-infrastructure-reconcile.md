# Draft: Infrastructure continuation review (reuse existing contracts)

**Work ID:** COM-infrastructure-reconcile
**Project / owner:** Commons
**Prospective supervisor:** Debug
**Created:** 2026-12-11 Pacific / 2026-12-12 UTC
**Status:** Proposed
**Origin and related work:** /lab/commons-host-return-20261210; /lab/commons-core-20261210; P1 workshop/storage/identity; COM-tv-input.

## Proposed work

- Need / expected benefit: Native host return and Commons Core already have prepared separate worktrees; do not duplicate or execute them. Old workshop/storage/identity tasks may overlap.
- Scope: Read and preserve Dec 10 existing host return/Core contracts and receipts; update live release assumptions to 585ae4c; reconcile workshop/LLDAP/storage against Core and actual hosts; split only missing work. Require migration/recovery and access review. Physical TV input forwarding blocked, prefer browser controller on Revolution; retain existing Sunshine pairing.
- Exclusions and authority: No migration, package install, Matrix rollout, privileges, shared credentials, or changes to production until explicitly authorized.
- Expected deliverables and acceptance: Document existing contracts, inputs/deltas, conflict-free sequencing, recovery and separate authorization gates.

## Preparation before delegation

- Re-read AGENTS.md, UPSTREAM-REUSE.md and owning specs; use existing pinned dependencies and artifacts. Record proportional upstream research and reuse/license rationale before new mechanics; prefer existing implementation.
- Reconcile current main/live revision, overlapping worktrees and any new feedback. Use disposable state; no production changes or dispatch under this draft.
- Prepare deterministic fixtures and checks first; stop on missing authority, input, or incompatible base. Record actual evidence, not inferred acceptance.

## Readiness review — 2026-12-11 Pacific

Reviewed by Debug against current source/live observations and documented receipts. Still needed as bounded candidate work, subject to the dependencies and unresolved acceptance above. Review scope, authority, branch/base and budget again before preparing an ATLAS-CODEX-01 v3 work order. No run submitted.

## December 14 reconciliation
Existing COM-host-return-20261210 and COM-core-20261210 executions completed; do not redispatch. Reported native GameCube production 66b36f4, CT108 stopped; Sunshine on demand. Verify actual host/receipt and current shared workspace/recovery needs before proposing only missing infrastructure changes. Preserve distinct live operation approvals.
