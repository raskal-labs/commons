# Work receipt — C004 / COM-checkpoints

**Verified** for the bounded C004 slice after independent review below. Executed 2 December 2026 approximately 14:21–14:29 UTC in the scoped offline GameCube runner, isolated branch `work/codex-foundation-20261202`, Linux x86-64, Node v24.22.1 and npm 11.19.1. The [issued contract](../contracts/C004-COM-checkpoints.md) was at `2111793ec4a8ef4179871be34544573555f2d53f`, after independent C003-E verification. C004 implementation commit `3e134a1c275e9715f56fa38edcc66106cafb9293`.

## Executed checks

| Check | Result |
|---|---|
| Full suite | Exit 0, 32 passed, 0 failed or skipped, preserving all 28 existing tests and adding four C004 tests. Archived C003-B and C003-D servers populated fresh disposable databases for the existing actual-runtime upgrade rehearsals. |
| WAL consistency | Nonempty committed WAL verified. SQLite backup matched the source snapshot, known schema (SQLite user version 0, startup ledger version 1) and exact scoped event rows. A clean WAL-mode DB without sidecars also verified and acquired no new sidecar files. |
| Scope, authored pins and state | Verified the manifest seal, ordered event prefix, chair `(3, 4)` revision 5, SQLite integrity, exact profile/chat/capture/binding/ledger rows and exact capture bytes. Five pinned assets matched the tracked blobs and manifest. The partial fixture declares no dependencies. |
| Recovery and continuation | Two separate historical directories retained identical bytes and state and were independently verifiable by the CLI. Same filesystem device (36). The third working copy reopened on loopback using the existing server, resumed the same synthetic participant and appended one authenticated chair action, advancing sequence 12 → 13. The original prefix including IDs, ordering and fingerprints remained exact. Source DB, WAL, capture bytes and the sealed copies matched their earlier evidence. |
| Refusals | Tested the offline fence, stale watermark, scope mismatch, incompatible SQLite version, unsafe/duplicate asset paths, missing or tampered capture and asset bytes, orphan/stage files, untrusted seal, malicious manifest path, SQLite file tampering, extra payload file, symlink substitution, concurrent publication and pre-existing destinations. A missing-asset failure injected after backup and capture staging published nothing and left source bytes intact. Verification rejected a simulated empty reservation after interruption. No power-loss test. |
| Prior unknown capture | A synthetic legacy row without creation evidence retained exact bytes, with `unknown-prior-provenance` and bounded historical recovery coverage. |
| Provenance and repository | `git ls-files --error-unmatch`, `cmp` against the implementation revision's Git blobs, hash inventory and Git whitespace checks passed. The exact tested source revision is recorded; Web build and release are null. |

The final suite used the existing installed dependencies and the following offline commands. The test itself exercised all four CLI commands. Separate read-only CLI invocations verified the retained checkpoint and both recovered destinations, then compared the original and second copy. All five comparison fields were true.

```sh
run=/tmp/commons-c004-evidence.3qH2SX
git archive 6e9871f server client/assets/avatars/catalog.json package.json | tar -x -C "$run/c003b"
git archive c7115b5 server client/assets/avatars/catalog.json package.json | tar -x -C "$run/c003d"
ln -s "$PWD/node_modules" "$run/c003b/node_modules"
ln -s "$PWD/node_modules" "$run/c003d/node_modules"
env -i PATH="$PATH" HOME="$run/home" TMPDIR="$run/tmp" COMMONS_WEB_ROOT="$run/web" \
  NO_PROXY=127.0.0.1,localhost,::1 no_proxy=127.0.0.1,localhost,::1 npm_config_update_notifier=false \
  COMMONS_TEST_C003_B_ROOT="$run/c003b" COMMONS_TEST_C003_D_ROOT="$run/c003d" \
  COMMONS_TEST_KEEP_C004=1 COMMONS_TEST_C004_SOURCE=3e134a1c275e9715f56fa38edcc66106cafb9293 \
  npm --offline test > "$run/npm-test.log" 2>&1
artifact="$run/tmp/commons-c004-ty3ZQR"
seal=18cb7d1c915d9f368d0a02b1b1c2da569926bcb8b4c5d1760fb4a526d69c655b
node server/checkpoint-cli.js verify "$artifact/checkpoint" "$seal"
node server/checkpoint-cli.js verify "$artifact/historical" "$seal"
node server/checkpoint-cli.js verify "$artifact/second" "$seal"
node server/checkpoint-cli.js compare "$artifact/checkpoint" "$seal" "$artifact/second" "$seal"
```

## Synthetic evidence

The capture window was 14:28:03.728–14:28:03.735 UTC. The disposable working copy is under `work/` beside `checkpoint/`, `historical/` and `second/` in the synthetic artifact directory above.

| Item | SHA-256 |
|---|---|
| Manifest seal | `18cb7d1c915d9f368d0a02b1b1c2da569926bcb8b4c5d1760fb4a526d69c655b` |
| SQLite backup (106496 bytes) | `90adfa14caf9dd9ef26553551fc6195f52209d056513e5784255b963da13b1bf` |
| Exact event prefix through watermark 12 | `5879f10e3e6604e0b187fe073a93d2f44a33db0f272568c4160a717461438fa4` |
| Synthetic capture (12 bytes) | `4353a1de7e0dcc4e87350e22d5c9ee9f3e70e8ce9c31533ec991bee8870c4814` |
| Chair scene (2735 bytes) | `14218f6867df17c16074259674358750e6a8c9954bb1382b0dcef80c634b6917` |
| Bridge Officer body / hands | `507c2797914968e4397031ea8f4bb2737a5aa004f9464bdf5e136758b04f93ff` / `8d1afeb560b2c81ab06a23bb662afcc8843f1bbca9fa09962535de1c4222e857` |
| Flight Pilot body / hands | `e2d661c81756116ad512d854fc9cb20dd9a1d890799af3a31f6c56713a61fe63` / `6ab1642513235fbf2f85d91fc03e2974fb26c6ef23643e3b3d49821d9b30b41c` |
| `npm-test.log` | `94aa5d73c0f033edbc627d6ce96e6c8ec8abe0d2f7e5827c7e5a72ce006ba3dd` |
| `verify.log` | `555f62a4f400547c76248499c6db650889dfc814f9a1434675711e34186aac41` |
| `compare.log` | `501895eedcdac6b6a0cce9bea65b98aee7b70a3be4d602018c642b8f088283be` |

## Coverage limits

Node HTTP and WebSocket loopback exercised the authenticated server. Client and build inputs did not change, so Web export and native smoke were omitted. No browser, physical phone or controller was exercised. Complete authored room/dependency inventory, exact Web release artifact, matched client play and a separate storage target are required for broader recovery claims. The writer fence depends on operator control. File fsync and staged publication leave directory durability and power-loss behavior unverified. [Operator guide](../C004-operator.md)

Only synthetic disposable data and repository source/assets were used. No live or hosted preview access, history access, downloads, deployment, push, garden or Gallery changes. No production rollback, migration or continuation was performed. C005 was not started. Independent review and its separate evidence remain pending.

## Independent review — 2026-12-02 UTC

Reviewed the checkpoint implementation, manifest/inventory verification, offline fence, staged publication and recovery boundaries. Independently reran the full suite with fresh disposable directories and both actual archived C003-B and C003-D servers: exit 0, 32 passed, 0 failed, 0 skipped. Evidence: /var/tmp/commons-c004-review.zEi6F7/npm-test.log. Implementation whitespace check passed. C004 Verified for the bounded offline checkpoint and isolated historical recovery slice. The fixture covers one partial room, not complete authored dependencies or exact Web release; distinct directories are not separate disk recovery. Production migration, actual historic-world restoration, broader device/play checks, physical durability and independent storage remain outstanding. No live data changes or deployment.
