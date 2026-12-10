# COM object-snapshot concurrent-startup receipt

Date: 2026-12-10  
Status: Branch Verified; pull-request CI pending  
Scope: isolated source study only

## Provenance and overlap preflight

- Repository: private `raskal-labs/commons`.
- Base: default branch `0d6cb28e05059074cc448e6f93e7192ce3cef1fe`.
- Open PR #3 (`review/skye-source-20261210`) was green and had no review threads when this work
  began. This study uses a separate branch and separate paths.
- The latest private Commons journal was Entry 127. The exact Garden 0.2 A/B proof and active Garden
  art are not modified.
- Existing C004 checkpoint tooling protects whole fenced database snapshots; this study covers only
  deterministic initialization of a room-object projection under concurrent process startup.
- Reuse decision: Build with the existing Node `node:sqlite` standard-library stack. No dependency,
  package download, outside asset or licence was added.

## Implemented boundary

- Atomic authored baseline publication, scoped by world/environment/room/layout.
- Canonical authored-set hash and exact object count retained in a bootstrap receipt.
- Existing state revisions survive restart.
- Authored mismatch or incomplete persisted state fails closed.
- No runtime route, permissions, client payload, production migration or deployment.

## Verification

On Linux x86-64 with Node v24.22.3, the focused suite passed all four tests. It covers twelve
simultaneous first starters, eight simultaneous restart readers after a revision-7 object move,
mixed valid/conflicting starters, and incomplete-state rejection without repair. Twenty consecutive
full-suite repetitions passed, exercising 600 child-process starts. Exact source hashes and limits are
recorded in `studies/skye/object-snapshots/qa/results-20261210.txt`.

The branch workflow at commit `477ee16998fc14b36de5630f3c5eb266ff621834` installed the locked
dependencies and passed both the repository-wide suite and focused concurrent-startup suite on
GitHub's Linux runner with pinned Node 22.16.0. Run `48534336454` completed successfully. A pull
request and its independent event run remain pending.

## Continuation

After review, a separate authorized integration slice may bind this store to an authenticated,
audience-filtered room snapshot and an audited mutation adapter. Do not infer that integration or
promote the synthetic fixture IDs.
