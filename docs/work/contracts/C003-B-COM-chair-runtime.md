# C003-B — first real audited chair action
Status: In Progress
Issued: 2026-12-02 UTC
Authority: user requested a hosted rsk.al review to personally move the chair.
Base: verified C003-A adapter (761732d; independent receipt in this branch).

## Deliverable
Integrate the adapter into the actual chair placement WebSocket handler and Godot client, behind an explicit opt-in preview mode only. Existing legacy default behavior and wire compatibility remain unchanged when disabled. Use explicit configured review world/environment/stream/room/layout/placement IDs, persisted stable opaque actor mapping for authenticated proxy accounts (never raw account, name or browser/session token in audit), and explicit request ID from the client per intended move. Require authenticated proxy and stable actor in preview. Validate and authorize server-side against current occupancy, bounds, room and expected revision; never trust supplied identity. Retain old chair data. Execute update and audit in one SQLite transaction with revision guard. Publish state only after commit; idempotent replay must never rebroadcast or regress current state, even after a later change. Return a bounded private acknowledgement; reject changed request reuse, unauthenticated and stale/invalid actions. No live milestones, no audit payload in peer messages, no public audit endpoint. Provide operator-only instructions for reading the event and comparing its revision to the actual DB after James moves the chair.

## Tests and build
Use disposable DB and the scoped runner. Preserve all 15 existing tests; add actual WS end-to-end tests for authenticated preview moves, exactly one event, second client update, restart and replay/conflict, no-op/invalid/occupancy rejection, audit insert failure rollback and no broadcast, peer privacy and legacy default. Run npm --offline test with loopback exclusions. Build Godot 4.7.2 Web export with matching existing template copied into disposable XDG data; native headless smoke; record hashes and exact artifact location. Do not claim real phone coverage. Commit implementation and separate receipt with results, limits and preview configuration requirements. Document preview setup without secrets.

## Boundaries
Only isolated review clone and disposable test data. Do not start live service, deploy, change DNS/Caddy, push, access production DB/credentials, garden or Gallery. Debug independently reviews and hosts the tested preview; Codex does not deploy. Stop after C003-B. Character/chat/capture auditing and full checkpoint coverage remain separate. No undo UI yet.
