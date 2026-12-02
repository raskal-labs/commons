# Work receipt — C003-E / COM-event-core

**Verified** for the bounded C003-E slice after independent review below. Codex ran the [issued C003-E contract](../contracts/C003-E-COM-system-audit.md) on 2 December 2026, approximately 13:59–14:07 UTC, in the scoped isolated checkout on `work/codex-foundation-20261202`, Linux x86-64, Node v24.22.1 and npm 11.19.1. Local contract issuance was `bca0241d1785ace1b0882fdf21fe091fddf63efa` over base `404f965`. The archived upgrade fixture uses independently reviewed C003-D `c7115b5723f02d202439d5ae126eef98fbab6b90`. Implementation commit `898d26185f794f46ae490d80abb1509492d7bb5d`.

The [event spec](../../EVENT-LOGGING.md#c003-e-startup-and-system-audit) records activation flags, the startup write inventory, the internal event and ledger contract, and report operation. `server/startup-audit.js` coordinates known schema validation, adoption, domain DDL and seeds using shared transactional audit code. `server/startup-report.js` opens SQLite read-only for operator checks. The implementation updates the portable contracts, execution queue, decisions and current state.

| Acceptance | Evidence |
| --- | --- |
| Fresh authenticated startup | Before listening, an empty catalog committed coverage, six created domain tables/index objects, a chair seed, two aliases, founder creation and binding. Startup events shared one transaction and the configured opaque system UUID. All were internal and carried no raw subjects, names or owners. The founder UUID survived join, the next chat event used a distinct participant actor at sequence 13, and identical restart left events and the ledger unchanged. |
| C003-D adoption and continuity | Local archived C003-D created real character, chair, chat, capture and pose events, with one participant mapping and a separate existing founder. Consistent SQLite backups opened read-only before and after migration. Both passed `PRAGMA integrity_check`. The prior catalog and rows matched exactly, including chair, chat, two characters, two aliases (one bound), one capture, scope, participant mapping, all five event IDs/fingerprints and sequence 1–5. SQLite `user_version` stayed 0. The new version 1 ledger run pointed only to sequence 6, the legacy-adoption marker with earlier startup coverage unknown. The original chair request replayed and the character resumed with the same UUID. A later actual founder appearance replacement and binding used sequences 7–8 in a second ledger run, preserving the participant UUID, name and pose. |
| Actual legacy capture migration | A separate disposable 12-column capture fixture with a preserved chair and one old capture row had no audit stream before startup. SQLite online backups taken with writes quiesced before and after startup both passed `PRAGMA integrity_check`. The capture gained only nullable `author_id`, which remained null on the retained row. Authenticated HTTP still applied the old author fallback. The version 1 ledger referenced sequences 1–8, including one actual author-column migration and no historical capture creation event. |
| Fail closed and rollback | Child process tests observed exit 1 before any listener announcement for missing authenticated review mode, invalid actor, conflicting founder binding, mismatched scope or actor, missing opt-in on an adopted DB, unknown version, incompatible schema, missing chair and removed ledger with surviving startup events. A connection-local trigger failed an audit insert after executing DDL. The ALTER, index, startup ledger and earlier events rolled back. A real founder uniqueness failure also rolled back DDL, founder writes and events before listener startup. Restart with startup auditing disabled on the unadopted preview DB exercised the prior capture migration without an E ledger or system events. Existing ordinary legacy behavior passed the original suite. |
| Read-only coverage and integrity | The operator CLI returned exit 0 for a current database. Tests changed a ledger version, added an out-of-band chat column and removed the chair row. The CLI returned exit 1 and identified the relevant schema/version/seed discrepancy without emitting private values or raw events. An audited restart refused to recreate the chair after deletion. |

## Commands and evidence

The archived run used existing dependencies and local Git objects.

```sh
git archive c7115b5 server client/assets/avatars/catalog.json package.json | tar -x -C "$baseline"
ln -s "$PWD/node_modules" "$baseline/node_modules"
```

Each suite used fresh disposable directories. The archived run also passed `COMMONS_TEST_C003_D_ROOT="$baseline"` to `env -i`.

```sh
mkdir -p "$run_dir/tmp" "$run_dir/web-root" "$run_dir/npm-cache" "$run_dir/home"
env -i PATH="$PATH" HOME="$run_dir/home" TMPDIR="$run_dir/tmp" COMMONS_WEB_ROOT="$run_dir/web-root" \
  npm_config_cache="$run_dir/npm-cache" npm_config_update_notifier=false \
  npm_config_audit=false npm_config_fund=false \
  NO_PROXY=127.0.0.1,localhost,::1 no_proxy=127.0.0.1,localhost,::1 \
  npm --offline test > "$run_dir/npm-test.log" 2>&1
```

| Run | Result |
| --- | --- |
| Final default suite, `/tmp/commons-c003-e-final.P6s7r0/` | Exit 0, 28 passed, 0 failed, 0 skipped. |
| Final archived C003-D suite, `/tmp/commons-c003-e-final.uiiGBB/` | Exit 0, 28 passed, 0 failed, 0 skipped. |
| Implementation whitespace checks, staging and commit | Exit 0. |

Each run directory contains `npm-test.log` and `npm-test.exit`. The tests created and checked the disposable backups with Node SQLite `backup()` and removed them with the fixtures. The first focused run in `/tmp/commons-c003-e-dev.YNpVn9/` had two test failures. One expectation omitted the subsequent chat event from the watermark, and the synthetic capture ID did not match the existing HTTP route's ID format. Both fixtures were corrected before the full runs. The earlier independent C003-D receipt records 23 passing tests and the archived upgrade input.

## Decisions, limits and boundaries

The ledger uses version 1 and one sequence range per changed run. The system UUID is required only for explicit authenticated review adoption and subsequent starts of that database in this version. The existing streams, ledger and scope bootstrap do not emit recursive audit events. Compatibility deliberately accepts the known SQLite catalog definitions and the single explicitly supported old capture schema. Existing linked capture content was created only as synthetic test data. The DB backup rehearsal did not perform a paired capture restore or a power-loss test.

The report cannot reliably detect plausible privileged SQL edits, coordinated audit and ledger rewrites, contiguous participant-only tail truncation without an independent watermark, missing capture bytes or uninstrumented historical writes. C004 tooling and separate approval gate any production migration. General checkpoint, linked-file reconciliation/recovery, import, restore and asset release work remain with their owning contracts.

Client and build inputs were unchanged, so Godot export and native startup checks were omitted. Only Node WebSocket and HTTP loopback clients were used. Browser, physical phone and controller coverage is Unknown. The run used synthetic disposable data in the review checkout. There was no live or deployed preview access, download, deployment, push or merge. C004 was not started.

**Independent verification.** Pending review and a separate offline rerun.

## Independent review — 2026-12-02 UTC

Reviewed startup schema validation, system attribution, migration transaction and report paths. Independently ran the full offline suite with a fresh disposable HOME, TMPDIR, cache and web root, loopback exclusions, and an actual archived C003-D server from c7115b5; exit 0, 28 passed, 0 failed. Evidence: /var/tmp/commons-c003e-review.aDNdzg/npm-test.log. Implementation whitespace check passed. C003-E Verified for the bounded opted-in startup audit and integrity-report slice. The previous event IDs and fingerprints, data and schema migration rollback were exercised in the independent suite. Privileged tampering, linked-file crash recovery, future admin/import/restore actions and production adoption remain outside this verification. No live or preview changes.
