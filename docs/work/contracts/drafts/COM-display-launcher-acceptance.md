# Draft: Display launcher and controller acceptance

**Work ID:** COM-display-launcher-acceptance
**Project / owner:** Commons
**Prospective supervisor:** Debug
**Created:** 2026-12-11 Pacific / 2026-12-12 UTC
**Status:** Proposed
**Origin and related work:** 585ae4c; server/tv-launcher.js, companion.js; existing TV receipt; Revolution inspection Dec 11.

## Proposed work

- Need / expected benefit: 585ae4c deployed; 57 pass, 1 native harness skipped, focused integration and live API probes verified. Physical acceptance and Revolution install not verified.
- Scope: Verify actual Firefox/WebGL performance on Revolution; create dedicated Bigscreen fullscreen launcher pointing to /launcher with safe exit and appropriate sleep inhibition, same authenticated account. Verify phone pairs before Enter, navigates, starts, controls, returns without re-pairing launcher. Extend game companion reconnect across room/lens transitions only after review of current revocation boundaries; use neutral reset and short-lived scoped authorization. Audit same account/host handling, invalid codes, expiry, reconnect and device-switch.
- Exclusions and authority: No weakening Authelia, no blanket input device access, no hosting migration, no new local world server. Physical input forwarding remains separate blocked work.
- Expected deliverables and acceptance: Real phone+Revolution and TV evidence, correct identity, no duplicate session, no stuck axes, launcher pairing retained and game control recoverable after travel; document installation/uninstall and refresh strategy.

## Preparation before delegation

- Re-read AGENTS.md, UPSTREAM-REUSE.md and owning specs; use existing pinned dependencies and artifacts. Record proportional upstream research and reuse/license rationale before new mechanics; prefer existing implementation.
- Reconcile current main/live revision, overlapping worktrees and any new feedback. Use disposable state; no production changes or dispatch under this draft.
- Prepare deterministic fixtures and checks first; stop on missing authority, input, or incompatible base. Record actual evidence, not inferred acceptance.

## Readiness review — 2026-12-11 Pacific

Reviewed by Debug against current source/live observations and documented receipts. Still needed as bounded candidate work, subject to the dependencies and unresolved acceptance above. Review scope, authority, branch/base and budget again before preparing an ATLAS-CODEX-01 v3 work order. No run submitted.

## December 14 reconciliation
Scouter checkpoint D covers semantic paired relay, arbitration and lens pairing preservation. Do not reimplement that protocol. Focus on physical display, controller and same-session launcher/return acceptance, exact deployed revision and only proven residual reconnect defects; coordinate with COM-scouter-acceptance.
