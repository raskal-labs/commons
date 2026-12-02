# Work receipt — C002 / COM-contracts

- **Contract / issuing commit.** [C002](../contracts/C002-COM-contracts.md), `1196676fe533cdb2648aa43e2ff9e1819ad9ebae`.
- **Status.** Verified for the bounded standalone foundation after independent host review below; original sandbox limitations retained.
- **Start and finish UTC.** 2026-12-02, approximately 07:41–07:50 UTC; first recorded clock check 07:43:13 UTC.
- **Agent / environment / branch.** Codex, Linux x86-64; Node v24.22.1, npm 11.19.1, installed ws 8.23.1; existing `/lab/commons-codex-20261202`, `work/codex-foundation-20261202`. Existing Godot `4.7.2.stable.official.ed1daf0bf` at `/var/tmp/commons-build.4xrN1C/godot`, matching no-threads Web release template. No dependency installation or system changes.
- **Base and input revisions.** HEAD `1196676fe533cdb2648aa43e2ff9e1819ad9ebae`; C001 independent review receipt `7621887`, integration `320fbf6e0b4dfe0ba1692703da30fbf3c9670bbf`, founder assets `69e501bf66940bd061c069ad677cd0262cfc548a`. Initial working tree clean. Read C001's separate independent host review before implementation.
- **Implementation commit(s).** None: `git add` exited 128, unable to create `.git/index.lock` on read-only filesystem. HEAD unchanged. No escalation, alternate Git metadata, branch switch or sandbox workaround attempted.
- **Delivered changes and paths.** [WORLD-CONTRACTS.md](../../WORLD-CONTRACTS.md); `server/contracts.js`; `server/contracts.test.js`; `server/fixtures/contracts/room-v1.json`; npm test includes both suites. Documentation index, architecture, decisions, execution plan and current state link the bounded contract and review status. No active runtime code or existing assets changed.

## Acceptance criteria and evidence

| Criterion | Result |
| --- | --- |
| Inspect repository and independent integration receipt first | Read AGENTS.md, documentation index, current state, canonical queue, handoff, C002, C001 receipt including independent host review, architecture, event specification, source register and decisions. Inspected runtime SQL/write paths in index/characters/captures, Godot world messages/hall chair, avatar catalog, tests and build script. External source links were inventory context only; no external source retrieval or garden import. |
| Versioned specification and small machine-readable foundation | v001 specification and dependency-free pure validators for typed stable IDs, exact asset/revision pins, manifest/placement identity, transforms, defaults/overrides, aliases/provenance, strict v1 placement intent and trusted server authority preconditions. Unknown fields/versions fail closed. Not wired into the running server. |
| Representative fixture and malformed/version coverage | 5 focused tests passed, 0 failed. Cases cover all ID kinds and existing UUID/alias spellings; original GLB byte hashes and catalog numeric revisions 1/2; repeated asset placements; duplicates/ambiguous aliases, missing pins/dependencies, malformed hashes/paths/provenance/transforms; authored defaults preserved, overrides scoped by exact room revision; unsupported versions/types, spoofed authority, stale revisions and denied permissions/spatial checks. Fixture is explicitly partial and test-only, not an accepted room checkpoint. |
| Existing server tests with disposable data | Blocked: 5 tests attempted, 0 passed, 5 failed during startup after sandbox `listen EPERM: operation not permitted 127.0.0.1`. Gameplay assertions did not run. Installed dependency loads successfully. Disposable DB/capture paths are below the task TMPDIR; no live data used. |
| Compatibility and future seams | Specification records existing chair/character/provisional/session/chat/capture mappings and migration requirements. Preserves capture revision as chair state revision, existing IDs, ownership, edits and assets. Defines future event/checkpoint/item/profile/target references and explicitly unresolved production IDs, datums, inventory, transport activation and permission decisions. No persistence migrations or future runtime implemented. |
| Repository build and native smoke | Web export exited 0 with matching existing template and produced hashes below. Godot editor socket creation logged `ERR_CANT_CREATE` under network restrictions. Final native headless startup exited 0 with no errors, against a deliberately unavailable local endpoint; no connection/play coverage. |
| Receipt and contract boundary | This receipt prepared; no C003 work, deployment, push, live access, service change, garden or Gallery change. Independent review remains pending. |

## Executed commands and outputs

Private/disposable logs and artifacts: `/tmp/commons-c002.HJ1Wn4/`. Test commands clear inherited environment. Exact final commands (redirections omitted here only for readability):

```sh
env -i PATH="$PATH" HOME=/tmp/commons-c002.HJ1Wn4 node server/contracts.test.js

env -i PATH="$PATH" HOME=/tmp/commons-c002.HJ1Wn4 \
  TMPDIR=/tmp/commons-c002.HJ1Wn4/tmp \
  COMMONS_WEB_ROOT=/tmp/commons-c002.HJ1Wn4/web-root npm test

env -i PATH="$PATH" HOME=/tmp/commons-c002.HJ1Wn4 \
  TMPDIR=/tmp/commons-c002.HJ1Wn4/tmp \
  COMMONS_WEB_ROOT=/tmp/commons-c002.HJ1Wn4/web-root \
  timeout 35s node server/world.test.js

env -i PATH="/var/tmp/commons-build.4xrN1C:$PATH" \
  HOME=/tmp/commons-c002.HJ1Wn4 \
  XDG_DATA_HOME=/tmp/commons-c002.HJ1Wn4/xdg \
  XDG_CONFIG_HOME=/tmp/commons-c002.HJ1Wn4/config \
  XDG_CACHE_HOME=/tmp/commons-c002.HJ1Wn4/cache \
  npm run build:web -- /tmp/commons-c002.HJ1Wn4/web

env -i PATH="/var/tmp/commons-build.4xrN1C:$PATH" \
  HOME=/tmp/commons-c002.HJ1Wn4 \
  XDG_DATA_HOME=/tmp/commons-c002.HJ1Wn4/xdg \
  XDG_CONFIG_HOME=/tmp/commons-c002.HJ1Wn4/config \
  XDG_CACHE_HOME=/tmp/commons-c002.HJ1Wn4/cache \
  COMMONS_WS_URL=ws://127.0.0.1:1/world \
  godot --headless --path client --quit-after 120

git diff --check
```

| Command | Exit/count and evidence |
| --- | --- |
| Direct focused test command | 0; 5 passed / 0 failed, `contracts-direct.log`. |
| `npm test` | 1; default runner reported file entries (contracts passed, world failed). `npm-test-final.log`, `npm-test.exit`. Do not interpret the two file entries as two test bodies. |
| Direct world test command | 1, not timeout 124; 0 passed / 5 failed. `world-direct.log` exposes each listen denial and resulting startup timeout. |
| Web export | 0; `build-web-final.log`, `build-web.exit`, `web/`. Copied the existing matching template into disposable XDG data; no installation. |
| Native headless smoke | 0; `native-final.log`, `native.exit`. |
| Diff whitespace check | 0. |
| Staging | 128; `git-add.log`, read-only `.git/index.lock`. |

Earlier diagnostic runs: `node --test server/contracts.test.js` exited 0 but reported one file entry; direct execution above confirmed five test bodies. Initial `npm test` had the same file-level failure as the final attempt. Initial Web export used the existing read-only XDG template path and generated output with socket errors; its shell command ended in `tail`, so its export exit code was not retained. Initial native smoke exited 0 but could not write Godot user logs in that XDG location. Final build/smoke use only writable disposable XDG data and retain actual exit codes. No policy was relaxed.

## Build hashes and coverage

SHA-256, final output:

- `index.html`: `96bf4acb345e68a19b66f7a237b872e3e913c64c82d640d69d7ad2f8c80fe517`
- `index.pck`: `a7087a88ee36cb8e325ea44da2dd4e03b649a9269b4f8af272a2f7db091ca7b8`
- `index.wasm`: `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0`
- Existing copied `web_nothreads_release.zip`: `d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0`

The three export hashes also match the C001 host receipt. These are fresh local export results, not evidence about the live service. No browser, physical phone, controller, signed-in session, rendering review or audio test occurred. Server behavior remains unverified in this sandbox run.

## Prior evidence, limits and next action

C001's independent host review recorded five passing server tests, Web export and native startup; those results are prior evidence only. Existing GameCube checkpoint and source inventory remain documented evidence, not newly inspected data.

Validators check structural contracts and supplied authorization preconditions, not filesystem integrity, complete dependency discovery, world-wide uniqueness, transaction atomicity, dedupe or actual collision/reach policy. Tests verify fixture file hashes separately. Manifest provenance retains Unknown author/licence values. Production IDs, full room inventories/datums, v1 reply/snapshot implementation and activation are separate decisions. Existing legacy protocol/version dispatch is unchanged.

Data/deployment boundaries respected: no live DB/captures/private profiles/credentials/logs accessed or added to Git; only synthetic fixture metadata and public source bytes are recorded. Installed dependency reused. No live service, Stephen's garden, Gallery, remote branch or sandbox configuration was changed.

Next actionable step: independent host reviewer inspects this bounded diff, runs both test suites in the isolated checkout where loopback is permitted, reviews the contract/open decisions, and commits the prepared changes and receipt with writable Git metadata. Keep live activation/migrations and C003 as separate assignments. Stop here.

Independent verification: pending until a reviewer records evidence separately.

## Independent host verification — 2026-12-02 UTC

Reviewed the implementation, fixture, compatibility specification and bounded diff. Combined npm test exited 0: 10 passed, 0 failed. Separate direct execution confirmed 5 contract and 5 world test bodies passed with isolated temporary DB/web paths and a cleared environment. Diff whitespace check passed. Evidence: /var/tmp/commons-c002-review.sCFYUv/{npm-test,contracts,world}.log. Codex's fresh Godot export and native smoke exited 0; not independently repeated in this review, and no physical devices or authenticated gameplay tested. Original sandbox failures and open production identity, inventory and protocol activation decisions remain documented.

Implementation commit: c5809518ed4c040f9d896bdf927aa87cbcb8dec3. C002 bounded standalone foundation Verified; not a live/runtime migration or approval. No push or deployment. Next: C003 event adapter, separately contracted.
