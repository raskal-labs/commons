# C001 — COM-integrate
Status: In Progress
Issued: 2026-12-02 UTC
Authority: user request to begin bounded Commons implementation.
Canonical queue: docs/EXECUTION-PLAN.md (COM-integrate).
Base: 89024595bffc665af92557daf82414a58cd9017e (advanced during preparation; initial reconciliation 516bfda retained).
Input runtime: origin/feature/founder-avatars at 69e501bf66940bd061c069ad677cd0262cfc548a.
Controls documentation e018907 is already incorporated by reconciliation; do not blindly replay that branch.
Workspace: /lab/commons-codex-20261202, work/codex-foundation-20261202.

## Deliverable
Integrate the founder descendant into the reconciled main in this isolated checkout, retaining all capture, character, interim avatar and documentation work. This is the first small reviewable implementation checkpoint; not a release.

## Required checks
- Read AGENTS.md, docs/README.md, CURRENT-STATE.md, EXECUTION-PLAN.md, ENGINE-ARCHITECTURE.md, CODEX-HANDOFF.md and EVENT-LOGGING.md.
- Inspect current refs, ancestry and merge conflicts. Preserve reconciled authoritative documentation; do not duplicate ancestors or replace source history. Explain any substantive conflict decisions.
- Run npm ci and npm test using disposable fixtures. Confirm the founder capture, profile/session, seat/chat and avatar behavior is retained; add targeted regression tests only if integration exposes a gap.
- Locate existing Godot 4.7.2 and matching templates if available without system modifications; attempt npm run build:web and a headless native smoke. Record commands, exit codes, counts, output/artifact hashes if generated, actual coverage. If tooling is absent or sandbox denies access, report Blocked for that check; no false pass or substitute.
- Record exact source and output revision; clean review branch apart from ignored build artifacts; commit integration and a work receipt. Do not mark Verified merely from Codex self-report. Record prior archived live build hash evidence as prior evidence, not a fresh live inspection. Physical/signed-in device tests may remain outstanding and must be explicit.

## Authority and exclusions
Only edit this review clone. No deploy, push, merge to main, system installation, service restart, production DB or capture access, workshop provisioning, changes to Stephen's garden, Gallery writes, broad refactors or new features. No copying credentials or private data. No live game grants. Preserve all source refs. Use existing local dependencies if accessible; if network or sandbox is blocked, record it, don't bypass the sandbox.
Stop after C001; C002 (COM-contracts) is a separate assignment after independent review. Keep status vocabulary from AGENTS.md.

## Receipt
Write docs/work/receipts/C001-COM-integrate.md, using TEMPLATE.md. Provide the implementation commit before the receipt commit to avoid self-referential hashes. Explicitly distinguish tests executed, previous evidence and checks not run. Include exact next action, unresolved issues, scope deviations, and confirmation of untouched live/garden environments.
