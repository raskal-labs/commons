# COM-scouter-os-module-20261215 — staged checkpoint

**In Progress** for supervisor integration/independent acceptance. ATLAS-CODEX-01 schema v3; exact base and unchanged HEAD `4bfbcbeb43c2d21805bb2c3e32734a1ff1265d77`, branch `work/scouter-os-module-20261215`, assigned workspace `/lab/commons-work/scouter-os-module-20261215`. Uncommitted isolated changes only. No push, deployment, live endpoint/database/service action, grants, external sharing, network acquisition, dependency install, escalation, alternate model launch, automatic retry, subagent or other-worktree write. Supervisor owns canonical repository, integration, acceptance, Atlas/Wiki updates, reconciliation and release.

Requested provider/model/runtime: OpenAI / `gpt-6.1-sol` / Codex. This worker has no trustworthy exact active-model/effort attestation in its runtime tools; actual exact model is **Unknown**, requested identity is not treated as observed evidence. No fallback model/runtime or secondary agent was launched. The system identifies Codex/GPT-6 family but does not independently establish the requested exact identifier. Supervisor must verify launch evidence.

Delivered `scouter-os/` contains its own project, reusable addon, two synthetic hosts, tests, API/version/migration/integration/removal docs, original pinned demo wearables, preservation manifest and an injection-only Commons example outside the addon. No production client/server/schema modified. See [design/status/gaps](DESIGN.md), [public API](API.md), [preflight and prior-work reconciliation](PREFLIGHT.md), [focused self-review](REVIEW.md) and [file list](FILES.txt).

| Check | Result and evidence |
|---|---|
| Final source tests | **Verified**: 103 checks, 0 failures; `.review/scouter-os/final-02/logs/addon-tests-final.log`. Includes attach/detach, two configs, capability absence, custom app/menu/settings, scan acknowledgement/cancel, version/minor/layer/ID rejection, dynamic geometry replacement, event detach, aspect layout, clean nesting and perspective suppression. |
| Actual addon package replacement | **Verified**: baseline and synthetic additive patch each pass the same 103 checks; 17 demo files retain identical hashes. Only addon files are replaced in a disposable copy. Synthetic 1.0.1 is a compatibility fixture, not a release or future-version certification. |
| Standalone import/startup | **Verified**: import and separate Field/Lab starts exit 0. Pinned Godot dummy renderer; no graphical claim. |
| Standalone Web release + PCK | **Verified**: export exit 0; final packaged startup and 103 checks pass. Tests/docs/examples excluded from shipped pack; 6 pack-boundary checks pass and the external test script exercises packed addon bytes. Sandbox editor TCP socket errors remain in import/export logs; no script/import failure. |
| Repository `npm test` | **Blocked** overall: exit 1, 7/8 test files pass; `server/world.test.js` fails after ~166.9 s. Fresh npm output reports file-level failure only, not detailed cause. Prior Sol receipt reports restricted loopback/spawn errors for that suite; this run does not claim a freshly diagnosed identical cause or rerun it automatically. |
| Chromium | **Blocked**: existing local probe fails before a page opens, `sandbox_host_linux.cc`, `shutdown: Operation not permitted`. No retry/workaround/escalation. |
| Render matrix | **Blocked**: graphical harness parses and exits 2 with explicit dummy-display guard. No PNGs generated. Both profiles/aspects/passive/lock/sweep/Compendium/notification/waypoint/first-/third-person/clean pixels are **Unknown**. Original Sol receipt likewise has no rendered A/B evidence to preserve. |
| Physical/devices | **Unknown**: no physical phone, keyboard/mouse play, touch, controller/TV/companion, GPU, signed-in resident or live capture exercised. Native headless tests are synthetic inputs/state only. |
| Integrity | **Verified**: all 59 original manifest members; all 39 preserved Sol archive source members reread and hashed; 3 copied GLBs, original callback and 3 Pocket files identical; staged addon zip reread against every current addon file. Originals unchanged. |

Environment observed: Linux x86-64, Node `24.22.1`, existing shared `ws 8.23.1`, Godot `4.7.2.stable.official.ed1daf0bf`, Compatibility/nonthreaded matching release template. Binary/template hashes match the preflight. Repository dependency access is an ignored local `node_modules` symlink to `/lab/commons-toolchain/node_modules`; no dependency acquisition. All test database/capture fixtures are disposable/synthetic in workspace TMPDIR; raw logs/app profiles stay ignored outside Git.

**XDG variance:** the order's literal `XDG_DATA_HOME=/lab/commons-toolchain/xdg-data` was used initially for import/export. Godot also initializes `user://`, producing denied shared user-data writes. No successful shared write occurred. Final run uses `.review/scouter-os/final-02/xdg-data` (plus private config/cache) and a read-only symlink to the exact shared `export_templates`. There is no alternate toolchain/template fallback. A literal shared XDG runtime pass remains **Blocked** by the no-shared-writes requirement. Full argv/environment paths are in `final-02/artifacts/checks.json` and raw initial failures are retained.

From the assigned repository root, one fresh offline reproduction (the harness refuses to overwrite prior replacement evidence):

```sh
SCOUTER_EVIDENCE="$PWD/.review/scouter-os/reproduce-01" python3 scouter-os/tests/checkpoint.py
TMPDIR="$PWD/.review/scouter-os/artifacts" npm test
```

`checkpoint.py` sets private XDG directories, links exact matching shared templates and invokes only the pinned binary. It imports/tests both hosts, repackages/replaces addon files, verifies unchanged host hashes, exports standalone Web and runs PCK tests. It performs no retries. Existing failed npm/browser attempts were not repeated. For graphical reproduction in a permitted environment, see `DESIGN.md`; a headless guard is not a rendered test.

Final review payloads: `.review/scouter-os/final-02/artifacts/`. Raw argv/exit/env metadata: `checks.json`; payload hashes: `SHA256SUMS`. Key SHA-256:

- `scouter-os-1.0.0.zip`: `d36ffa9954ab40d1220ee69432b69d7326c7f49ae030aad6fdfce0f7ccdc6fa9`
- `scouter-os-1.0.1-synthetic.zip`: `397a6491d9ef3dd245b97f17e28eaff315781bbe35349f49572f6965dd543e03`
- `web/index.pck`: `acd985749403704f7e050700c7fd2debf796c84c48bb602d6b5a7692551fce59`
- `web/index.wasm`: `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0`

Sol source preservation archive: `.review/scouter-os/preservation/sol-unique-source.tar.gz`, SHA-256 `4030015eaf07385463149dec0e143ef9ae6af175b048af8ff7a9dbe9a5f46c7f`; corresponding binary patch SHA-256 `0228df5117b7b80fffd3bbce4351ee52303993ee4970eab886f031577b30ae06`. Existing original Sol large evidence archive remains in its source checkout and is not freshly authenticated here. Preserve both before supervisor retirement decisions. Other active December 15 contract trees remain untouched; their exact registered HEAD and preservation recommendations are in the preflight. No deletion/retirement occurred.

A final private handoff archive and independent archive checksum receipt live under `.review/scouter-os/`; it includes deliverable source, final build/tests, normalized receipt and Sol source preservation, excluding app profiles, synthetic databases/captures, toolchain links and `.godot` caches. Supervisor must independently accept rendered optics and original hardware fit, exact-model attestation, full repository transport tests, actual clean capture and devices, then reconcile remaining app/service work before integration/release. This is a coherent tested checkpoint, not complete acceptance of all requested applications or visuals.
