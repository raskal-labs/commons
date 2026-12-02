# C002 — COM-contracts
Status: Proposed
Authority: user request to begin Commons implementation, after independent C001 integration review.
Base: 7621887 (integration 320fbf6). Canonical queue: docs/EXECUTION-PLAN.md.

## Deliverable
Define and implement the portable world-contract foundation in a bounded review increment. Inspect current runtime, database schema, client messages, asset catalog, event specification and source inventory first. Produce a versioned specification and small machine-readable contract/schema module with fixture-based tests covering stable IDs, asset/revision and placement identity, room-local transforms, authored defaults vs mutable overrides, aliases/provenance, versioned wire messages and server authority. Specify migration compatibility with existing chair, character, session and capture data and the future event, checkpoint, item, profile and target-lock contracts. Identify any unresolved decisions explicitly. Keep existing behavior compatible and avoid speculative infrastructure; implementation of full persistence migrations, multi-room gameplay, event core and combat remains separate.

## Acceptance
Run existing server tests plus focused contract tests with disposable data; validate representative room manifest fixtures, malformed inputs and version handling; record exact commands and coverage. If the sandbox denies Git writes, leave the changes and receipt for independent host review; do not weaken sandbox restrictions. No deployment, push, live data access, service changes, Garden or Gallery changes. Stop after this contract; C003 is a separate assignment.

Write docs/work/receipts/C002-COM-contracts.md using TEMPLATE.md. Include status, implementation evidence, blockers and next action. Do not claim Verified without independent review.
