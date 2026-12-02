# Work receipt — C003 / COM-event-core, increment A

- **Contract / issuing commit.** [C003](../contracts/C003-COM-event-core.md), `ceb485c70273b593d676747cbffff8a53dd21ff2`.
- **Status.** Verified for increment A after independent review; runtime integration remains In Progress.
- **Start and finish UTC.** 2026-12-02, approximately 08:47–08:51 UTC. First recorded clock check 08:47:53 UTC.
- **Agent / environment / branch.** Codex under the documented scoped runner, Linux x86-64, Node v24.22.1, npm 11.19.1, existing installed dependencies, isolated `/lab/commons-codex-20261202` on `work/codex-foundation-20261202`.
- **Base and input revisions.** Clean checkout at issuing commit `ceb485c`, on runner base `c569a78`, with C002 implementation `c580951` and independent receipt `a81425b`. Reviewed runner instructions, C002 receipt, repository queue, architecture, and owning event and portable-world specs before implementation.
- **Implementation commit.** `761732deacfcde610816f7ec5b02130c8523983c`.
- **Delivered changes and paths.** `server/event-log.js`, `server/event-log.test.js` and the npm test entry. The [event spec](../../EVENT-LOGGING.md#c003-placement-adapter) records the API, write-path inventory and follow-up; the queue and current state record bounded progress.

## Acceptance criteria and evidence

| Criterion | Result |
| --- | --- |
| Durable typed append-only events and ordered internal reads | A two-placement fixture batch persisted with distinct IDs, a shared transaction ID, UTC times, sequence 1–2 and bounded cursor reads. Reopening after closing the original connection preserved state, history and watermark. Direct update, delete and conflicting replace were rejected. |
| State and event rollback and revision conflicts | The fixture preserved legacy chair coordinates/revision and unrelated chat data. A stale second edit, a state SQL failure and a second-event insert failure were rejected. Both rows and the empty stream survived rollback; retry allocated sequences 1–2. Two SQLite connections exercised writer lock contention, stale revision after a competing commit, and retry with a refreshed revision. |
| Idempotency, scope and privacy | An identical request replayed across connections and streams without invoking state callbacks, even with a new correlation ID and reordered transform keys. Changed payload under that request key was rejected. Distinct actors and environments had independent request scope. Tests check the placement-only result and exclude fixture private text and invalid intent fields from audit records. The legacy server has no audit read or write call site. |
| Actual legacy placement gate | Deferred. Legacy `place` lacks a durable request ID, and some visitors have only connection identity. The fixture uses legacy-shaped chair SQL plus a second synthetic row and explicitly supplied test IDs. |
| Full suite and build conditions | Offline npm suite exited 0, 15 passed, 0 failed, 0 skipped. This includes five original world tests, five original contract tests and five focused C003 tests. Client and build inputs were unchanged, so Godot export and native smoke were not run. No browser, physical device, controller or signed-in deployment session was exercised. |
| Inventory and remaining coverage | The owning spec lists startup/schema/seed, character and pose, chair, chat retention, capture metadata/file, admin/import/restore, maintenance and future event paths. Migration ledger, file consistency, legacy integration, narrative milestones, shared projections, imports and checkpoint/restore remain outside the implementation. |

## Executed commands and evidence

Final command under the scoped runner, with a fresh disposable workspace and explicit loopback exclusions:

```sh
run_dir=/tmp/commons-c003.xOisiB
env -i PATH="$PATH" TMPDIR="$run_dir/tmp" COMMONS_WEB_ROOT="$run_dir/web-root" \
  npm_config_cache="$run_dir/npm-cache" NO_PROXY=127.0.0.1,localhost,::1 \
  no_proxy=127.0.0.1,localhost,::1 npm --offline test > "$run_dir/npm-test.log" 2>&1
```

| Command | Result and evidence |
| --- | --- |
| Initial focused `node server/event-log.test.js` | Exit 0, 5 passed. The preceding in-place edit of the npm script emitted a permissions-preservation warning. Inspected the resulting file and confirmed the script in both npm runs. |
| First disposable `npm --offline test` | Exit 0, 15 passed. `/tmp/commons-c003.Hrpf3F/npm-test.log` and `npm-test.exit`. |
| Final disposable `npm --offline test` | Exit 0, 15 passed. `/tmp/commons-c003.xOisiB/npm-test.log` and `npm-test.exit`. |
| `git diff --check`, `git diff --cached --check`, implementation staging and commit | Exit 0. |

**Prior evidence.** The C002 independent host receipt records 10 passing tests and cites an earlier Godot export and smoke. This run freshly verified the 10 prior tests as part of the expanded suite.

**Boundaries and residual risks.** Used synthetic data and disposable SQLite, web and cache directories. No live data, garden, Gallery, network download, deployment, remote push or merge. Audit guards protect ordinary row operations. Privileged schema edits and out-of-band legacy writers can bypass the adapter. The caller remains responsible for authority and same-connection state writes.

**Next actionable step.** Independently review and rerun C003 under the scoped runner. A separately authorized integration can define the review identity/alias and request contract for legacy chair placement, then verify post-commit broadcast and peer visibility through the actual handler. C004 checkpoint work also requires a separate reviewed contract.

**Independent verification.** Pending a separate reviewer receipt.

## Independent review — 2026-12-02 UTC

Reviewed implementation and receipt; independently ran offline npm suite with a cleared environment and disposable TMPDIR and web root. Exit 0, 15 passed, 0 failed. Evidence: /var/tmp/commons-c003-review.XBY1S6/npm-test.log. Both commits passed Git whitespace checks. Increment A Verified for its bounded adapter/fixture; actual runtime instrumentation remains In Progress. Caller must enforce authority, current state and same-connection callback invariants. No live or production changes. Next: C003-B review-only chair handler.
