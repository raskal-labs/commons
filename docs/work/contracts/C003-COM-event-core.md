# C003 — COM-event-core, increment A
Status: In Progress
Issued: 2026-12-02 UTC
Base: c569a78 (C002 implementation c580951, verified receipt a81425b).
Canonical queue: docs/EXECUTION-PLAN.md. Owning specs: EVENT-LOGGING.md and WORLD-CONTRACTS.md.
Authority: begin the next bounded Commons increment in the isolated review clone.

## Deliverable
Implement the first durable audit spine, not a new service or event-sourced world. Read AGENTS.md, docs/work/RUNNER.md, C002 receipt, architecture and the owning specs. Inspect existing SQLite write paths, migrations, character and capture code. Produce a dependency-free Node SQLite append-only adapter with explicit trusted world/environment/stream/actor context; versioned minimal typed event payloads; ordered per-stream sequence; immutable event IDs; UTC occurrence/record time; transaction/correlation IDs; scoped idempotency and payload fingerprint; atomic state+event writes and bounded internal read/watermark API. Keep narrative milestones distinct from technical events and private metadata out of peer responses. Document how the remaining event families will be added without prematurely implementing them.

Prove it with a disposable state mutation fixture and, if a small safe integration is possible, one actual legacy chair-placement write path under an explicit review-only configuration (no production IDs invented, no implicit activation, preserve legacy protocol and broadcast only after commit). If actual integration needs broader identity decisions, leave it as a documented separate increment rather than fabricate attribution. Inventory all remaining writable paths, including startup/schema/seed, character/pose, chat retention, capture/file and admin/import/restore. Clearly distinguish covered from not covered. No historical backfill, no invented Live firsts, no public history endpoint.

## Acceptance
- Existing 10 tests pass; add focused automated tests for ordered durable events and restart, atomic rollback on state/audit failure, stale revision rejection, duplicate request replay and conflicting payload rejection, actor/environment scope, no private content leakage, append-only update/delete guard and stream watermark.
- Exercise multiple rows/one transaction if supported; test concurrent or interleaved conflict and retry. Preserve prior legacy data in disposable fixtures; explicitly document any unimplemented import, migration, projection, or file-consistency work. No blanket claim of mutation coverage.
- Run full suite with disposable TMPDIR and COMMONS_WEB_ROOT, NO_PROXY and no_proxy=127.0.0.1,localhost,::1, and npm --offline test per RUNNER.md. Do not access external network. If tests fail, diagnose and preserve exact evidence. Godot export/native smoke only if client/build changed; otherwise record not run and why.
- Commit bounded implementation and separately commit docs/work/receipts/C003-COM-event-core.md using TEMPLATE.md. Record actual test counts, commands, exit codes, source paths, commits, remaining gaps, next concrete increment. Agent status is In Progress or Blocked until independent review; do not mark the whole COM-event-core Verified from this slice.

## Boundaries
Use only this review clone, synthetic data and disposable directories. No live service/database/captures, production activation or migration, garden, Gallery, host changes, dependency installs, push or merge to main. No credentials, no broad refactor, no timeline UI or feature grants. Do not weaken permissions. Stop after this increment; C004 checkpoint work and any remaining event instrumentation require separately reviewed contracts.
