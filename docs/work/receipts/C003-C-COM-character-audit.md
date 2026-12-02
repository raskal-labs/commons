# Work receipt — C003-C / COM-event-core

**Verified** for the bounded C003-C slice after independent review below. Ran from approximately 09:24 to 09:29 UTC on 2 December 2026 in the scoped GameCube runner, isolated `/lab/commons-codex-20261202`, branch `work/codex-foundation-20261202`, Linux x86-64, Node v24.22.1 and npm 11.19.1 with existing dependencies. The [issued contract](../contracts/C003-C-COM-character-audit.md) was HEAD at `2b5d6f847760a66f0e2abc1de83b776154dc94b4`, following the C003-B human acceptance receipt at `63264ce`. Implementation commit `8aedc70603dd74dd40863ed3bc3365f1bef229be`.

The existing adapter in `server/event-log.js` adds typed character creation, update and pose operations. `server/characters.js`, `server/preview-chair.js` and `server/index.js` reuse the preview scope and actor mapping. `server/world.test.js` adds four loopback scenarios. The [event spec](../../EVENT-LOGGING.md#c003-c-character-and-pose-events), [portable world contracts](../../WORLD-CONTRACTS.md), [preview setup](../C003-B-preview.md), [queue](../../EXECUTION-PLAN.md) and [current state](../../CURRENT-STATE.md) record the boundaries and remaining coverage.

| Acceptance | Evidence |
| --- | --- |
| Authenticated participant character lifecycle | Synthetic proxy-authenticated WebSocket clients created, renamed, changed appearance, took over an active session and resumed after restart. The database reflected the changes by welcome. Unchanged joins and identical pose saves added no events. |
| Pose checkpoints and rollback | Actual loopback movement exercised the existing ten-second cadence, departure and SIGTERM. Seat-only activity added no persisted pose. Injected audit insert failures rolled back creation, name-only edit, appearance-only edit and pose writes. Checks covered immediate periodic recovery after removing the trigger, unchanged durable state on failed departure or shutdown, a generic join failure and continuity for the previous session. |
| Privacy, attribution and order | Tests checked an authenticated opaque actor across character and chair writes, UUID operation and transaction IDs, UTC, internal visibility, contiguous interleaved sequence and minimal payloads. Names and private mapping, token and browser-key values were absent from audit data. Peer presence retained the public display fields with no stable character ID or audit metadata. |
| C003-B compatibility and upgrade | Archived server source from `6e9871fc0fb0695c0c0d60a889cde17e945dc75f` wrote a real chair event, opaque actor and character/pose to disposable SQLite. Reopening it retained the original audit row, scope, audit schema, character row, provisional rows, pose and chair revision. A prior chair request replayed, the next character event used the same actor at the next sequence, and SQLite quick_check returned ok. Off-mode continued legacy profile and pose writes without appending to the retained audit stream. All 17 existing cases passed, including actual authenticated chair moves, replay and rollback. |

## Commands and results

The baseline was prepared from local Git with the existing dependency directory.

```sh
baseline=/tmp/commons-c003-c.8XsR9u/baseline
git archive 6e9871f server client/assets/avatars/catalog.json package.json | tar -x -C "$baseline"
ln -s "$PWD/node_modules" "$baseline/node_modules"
```

Both final runs used fresh disposable directories and this command. The archived-runtime run also passed `COMMONS_TEST_C003_B_ROOT="$baseline"` to `env -i`. The default run used the synthetic prior-state fixture.

```sh
mkdir -p "$run_dir/tmp" "$run_dir/web-root" "$run_dir/npm-cache"
env -i PATH="$PATH" TMPDIR="$run_dir/tmp" COMMONS_WEB_ROOT="$run_dir/web-root" \
  npm_config_cache="$run_dir/npm-cache" NO_PROXY=127.0.0.1,localhost,::1 \
  no_proxy=127.0.0.1,localhost,::1 npm --offline test > "$run_dir/npm-test.log" 2>&1
```

| Run | Result |
| --- | --- |
| Final default suite, `/tmp/commons-c003-c-final.NDRPsF/` | Exit 0, 21 passed, 0 failed, 0 skipped |
| Final archived C003-B upgrade suite, `/tmp/commons-c003-c-final.OmGEUy/` | Exit 0, 21 passed, 0 failed, 0 skipped |
| Implementation diff and staged whitespace checks, staging and commit | Exit 0 |

Both final run directories contain `npm-test.log` and `npm-test.exit`. Expected injected SQLite failures appear in the logs. Two earlier runs each had one test failure. The default fixture omitted its explicit review DB path in `/tmp/commons-c003-c-default.YBj8Ce/`. A rollback test in `/tmp/commons-c003-c-final.553Pko/` relied on a generated palette differing from the intended edit. Both fixtures were corrected before both final runs.

## Scope and remaining coverage

The existing authenticated review flag and database scope gate the new writes. No database schema change or historical backfill. Legacy join and move messages still lack client retry IDs. Participant saves use server-issued operation IDs for actual persisted transitions. Seat-only changes are transient in preview. Failed final saves leave the previous persisted pose for reconnect, subject to existing safe-spawn checks.

Provisional alias insertion, configured founder creation, default-model replacement and owner binding still use existing startup behavior. A separate startup/migration contract should give those writes explicitly configured trusted system or admin attribution, same-transaction events and pre/post checkpoints. Chat, capture, maintenance, schema migrations and checkpoint/restore remain outside C003-C. No browser, phone or controller was exercised. Client/build inputs were unchanged, so Godot Web export and native smoke were omitted. C003-B's two human chair moves are prior evidence in its own receipt.

Used synthetic identities and disposable local databases, captures and web roots. No deployed preview or Live access, downloads, deployment, push or merge. Independent review and rerun are pending.

## Independent review — 2026-12-02 UTC

Reviewed the bounded implementation, compatibility changes and tests. Independently executed the default offline suite in a cleared environment with disposable HOME, TMPDIR and web root: exit 0, 21 passed, 0 failed; evidence /var/tmp/commons-c003c-review.325Woy/npm-test.log. Implementation whitespace check passed. The archived C003-B upgrade rehearsal is Codex's recorded evidence, not independently repeated in this run. C003-C Verified for the bounded authenticated participant character/pose slice; founder startup, maintenance, and other event families remain In Progress or Proposed. No deployment or live data access. The existing preview is still C003-B.
