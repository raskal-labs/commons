# Work receipt — C003-D / COM-event-core

**Verified** for the bounded C003-D slice after independent review below. Codex worked from approximately 09:31 to 09:35 UTC on 2 December 2026 in the scoped runner on Linux x86-64, Node v24.22.1 and npm 11.19.1. The isolated branch was `work/codex-foundation-20261202` at [contract issuance](../contracts/C003-D-COM-chat-capture-audit.md) `fd719b8`, with C003-C implementation `8aedc70` and independent review `57dfa15`. Implementation commit `1edb8cd20d58d8cda70dbeeac7ea7439eebaba86`.

The implementation extends `server/event-log.js`, `server/index.js` and `server/captures.js`, with two loopback scenarios in `server/world.test.js`. The event spec, portable contracts, queue, current state and preview runner guidance describe the scope and remaining work. No database schema change was required.

| Acceptance | Evidence |
| --- | --- |
| Chat insertion and retention | Two authenticated WebSocket clients saw the committed chat. Synthetic baseline rows yielded 206 actual deletions, recorded in batches of 100, 100 and 6. The expected 500 rows remained. Blank and non-string submissions left state and events unchanged. A failure injected in the second retention event rolled back the insert, deletions and events. A peer move round-trip confirmed absence of a chat broadcast after failure. Restart restored the committed chat. |
| Capture creation and failure handling | An authenticated HTTP upload stored bytes that matched the input and the SHA-256 and length in the event. The chair state revision matched the prior chair move. A file blocking directory creation produced an HTTP failure and was preserved. An injected audit insert failure after file publication rolled back the capture row and removed all new files. |
| Capture edits and access | Owner note edit and peer status edit committed. Denied peer note edit could not change status in the same request. Invalid status, normalized unchanged values, empty PATCH and repeated status created no events. An injected event failure rolled back both note and status. Proxy credentials were required even with a session token, and a mismatched browser origin was rejected. Admitted peer list, detail, image and HEAD retained existing access. Restart restored capture metadata, image bytes and the ledger. |
| Scope, ordering and privacy | Tests checked ordered interleaving across character, chair, capture and chat operations, opaque proxy actor reuse across WS and HTTP, distinct peer actor, bounded row ID payloads, and internal visibility. Audit rows excluded synthetic chat, names, notes, asset paths, lens and untrusted identity claims. Chat broadcast and capture API records retained their existing fields without audit or owner identifiers. |
| Compatibility | All 21 prior tests passed, including chair replay and pose continuity. Both the synthetic upgrade fixture and an archived C003-B runtime verified preservation of existing audit rows, scope, opaque actors, character data and chair revision. Preview-off capture creation, note edit and chat succeeded without appending to the retained stream. |

## Commands and results

Used the installed dependencies. Prepared the archived runtime from local Git.

```sh
git archive 6e9871f server client/assets/avatars/catalog.json package.json | tar -x -C "$baseline"
ln -s "$PWD/node_modules" "$baseline/node_modules"
```

For each test run, created fresh disposable directories and used the following command. The archived run also passed `COMMONS_TEST_C003_B_ROOT="$baseline"` to `env -i`.

```sh
mkdir -p "$run_dir/tmp" "$run_dir/web-root" "$run_dir/npm-cache"
env -i PATH="$PATH" TMPDIR="$run_dir/tmp" COMMONS_WEB_ROOT="$run_dir/web-root" \
  npm_config_cache="$run_dir/npm-cache" NO_PROXY=127.0.0.1,localhost,::1 \
  no_proxy=127.0.0.1,localhost,::1 npm --offline test > "$run_dir/npm-test.log" 2>&1
```

| Run | Result |
| --- | --- |
| Initial suite, `/tmp/commons-c003-d.UR1FwI/` | Exit 0, 23 passed, 0 failed, 0 skipped |
| Final default suite, `/tmp/commons-c003-d-final.kfwZEh/` | Exit 0, 23 passed, 0 failed, 0 skipped |
| Final archived upgrade suite, `/tmp/commons-c003-d-final.dBaVPE/` | Exit 0, 23 passed, 0 failed, 0 skipped. Archived runtime at `/tmp/commons-c003-d-baseline.9OpUYm/`. |
| Git implementation whitespace checks, staging and commit | Exit 0 |

Run directories contain `npm-test.log` and `npm-test.exit`. Injected SQLite failures and the blocked capture directory error appear as expected. Actual clients were Node WebSocket and HTTP on loopback. Browser, physical phone and controller coverage is Unknown. Client and build inputs were unchanged, so Godot Web export and native headless checks were omitted. Hosted chair checks are prior evidence in the [C003-B receipt](C003-B-COM-chair-runtime.md).

## Decisions and limits

Chat and capture operations use server-issued IDs. Legacy transport supplies no durable client retry key. Chat retention is attributed to the insertion that caused it. Capture hash verification covers the staged upload. The filesystem and SQLite commit have a crash window and directory entries are not explicitly synced. The [event spec](../../EVENT-LOGGING.md#c003-d-chat-and-capture-events) records the bounded read-only reconciliation approach and existing shared-inbox access, including the legacy author fallback and peer status edits. Power-loss behavior, forced cleanup failure, automatic recovery and matching snapshot tooling were not exercised. Startup seeds and schema changes, admin/import/restore and maintenance remain outside this slice. No historical backfill or milestones were generated.

Used synthetic content and disposable local databases, captures, caches and web roots. No deployed preview or live services/data were accessed. No downloads, deployment, push or merge. Next action is independent review of C003-D and a scoped offline rerun.

## Independent review — 2026-12-02 UTC

Reviewed transaction boundaries, capture staging/verification, cleanup behavior, authorization and the implementation diff. Independently ran the default offline suite in a cleared environment with disposable HOME, TMPDIR and web root, loopback proxy exclusions and npm update checks disabled: exit 0, 23 passed, 0 failed. Evidence: /var/tmp/commons-c003d-review.1GLNYO/npm-test.log. Implementation whitespace check passed. Archived C003-B upgrade rehearsal is Codex's recorded evidence, not independently repeated here. C003-D Verified for the bounded chat/capture audit slice. Filesystem crash consistency, existing shared-inbox access policy, startup/schema/maintenance coverage and checkpoint/restore remain separate; the existing preview remains on C003-B. No deployment or live data changes.
