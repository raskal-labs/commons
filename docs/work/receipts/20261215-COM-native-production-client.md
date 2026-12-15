# ATLAS-CODEX-01 execution receipt — December 15, 2026

**In Progress**: uncommitted isolated candidate returned for supervisor integration and independent acceptance. Base `4bfbcbeb43c2d21805bb2c3e32734a1ff1265d77`; branch `work/native-production-client-20261215`. No commit, push, deployment, account/config grant, live system operation, network acquisition, escalation or other-worktree write. [Contract/preflight](../contracts/20261215-COM-native-production-client.md) · [owning spec](../../NATIVE-DELIVERY.md) · [operator checklist](../../../deploy/native/README.md).

## Implemented candidate and review

The existing authenticated browser export/URL/proxy login remains available. Optional native public PKCE/OIDC endpoints mint bounded in-memory world/release sessions only after server signature/issuer/audience/nonce/time/replay checks and exact existing account/character mapping. Both transports use the same world handler, authority, stable resident IDs and SQLite. There is no client-owned world database, new account system, editor or browser gameplay on the native path.

A pinned paired export builds complete Web plus standalone Linux files and an Ed25519 signed manifest. Package routes require a verified native session or existing trusted browser resident. Incompatible native/new-versioned browser clients are rejected before character admission/mutation; legacy browser joins remain compatible. Native reconnect uses bounded backoff and never queues/replays durable actions. Device preferences retain existing local storage. Installer/updater verifies trusted signature, protocol, file sizes/hashes, stages and flushes data/directories, and activates by atomic pointer. Preserved versions and rollback never restore the world DB. Desktop/Sunshine use one locked launcher and verified local executable.

The build also produces the minimal existing-service GameCube `runtime/`, offline approved ws 8.23.1 and license, required shared catalog/navigation/layout files, and `server-candidate.json` with per-file hashes. Proposed OIDC, edge, service egress, env and Revolution launcher examples are deliberately gated placeholders. Godot/component notices are generated from the pinned engine and included in both PCKs; Pocket notices remain included. No third-party executable code acquired.

Focused self-review corrected stale native credentials after revocation/reconnect exhaustion, launcher/update races, missing directory/manifest flushes, symlinked entry-point handling, callback host/state/duplicate binding, bounded JWT/session replay memory and browser-specific upgrade instructions. Retested the affected code. Exact optional editor TCP error blocks are retained in build logs and narrowly recognized; script/resource/export errors still fail. The in-memory stream fixture was fixed to model asynchronous I/O; earlier test/build failures remain in evidence. Generated unrelated import outputs from the initial clean import were moved to ignored `.review/native-production/generated-imports`, preserving them without adding them to source. Existing source/assets/provenance were not removed or revised.

## Actual environment and model evidence

Node **v24.22.1**; approved ws **8.23.1** linked locally to `/lab/commons-toolchain/node_modules`. Godot **4.7.2.stable.official.ed1daf0bf**, engine SHA `8d106cbe6144c2dc7e881d61d2429c1a8a76e6b22ef48bd5e48dcf934953f71e`; matching `XDG_DATA_HOME=/lab/commons-toolchain/xdg-data`, no shared-toolchain write. Later editor config/logs were directed into this workspace. Initial import attempted the default read-only editor settings/log paths and logged denied writes; those diagnostics were retained. `TMPDIR=/tmp` is necessary because runner default `/var/tmp` is read-only.

Requested provider/model/runtime: **openai / gpt-6.1-sol / Codex**. Actual exact backend model attestation is **Unknown**, not exposed by this session; system describes a GPT-6-based Codex agent. No fallback model or sub-agent was selected. No evidence is claimed from the contract's model label alone.

Linux templates were present at execution despite the supplied earlier absence report. Release SHA `d9f79ab89b5ae369aeed11c6052d402e8218cd503bf85b4a235f9c30c46a7c63`; debug SHA `1a291d3d15e4180b60b0af96cf6458f11fe143636d76575ddf1e23d1a3f24f2e`. Release template self-reports the exact pinned Godot version. Web template SHA `d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0`. Operator acquisition URL/archive verification and independent trust receipt remain **Blocked**; local hashes/version do not establish official acquisition provenance.

Physical devices exercised: **none**. Renderer exercised: **headless dummy only**. No real Revolution GPU, browser rendering, Sunshine, Moonlight, iPhone, Apple TV, actual Authelia or mobile checks occurred.

## Tests and reproducible evidence

| Check | Status / actual evidence |
|---|---|
| `TMPDIR=/tmp npm run test:native` | **Verified**, 24 checks; log `.review/native-production/native-acceptance-checkpoint.log`. Crypto/PKCE/redirect/token failures, mapping/logout/expiry, signed manifests/installer and in-memory same-world protocol fixtures. |
| Existing non-socket regression subset | **Verified**, 30 checks; `.review/native-production/regression-subset-final.log`. Command below. This is not full world regression. |
| Godot native boundary | **Verified**, RFC 7636 S256 vector, entropy shape, callback host/path/state/duplicate/error rejection, memory expiry, five bounded retries and terminal codes; `.review/native-production/boundary-final.log`. |
| Paired Web/Linux build | **Verified** candidate export with pinned local templates and matching PCK hashes. `.review/native-production/release-checkpoint.log`, build `import.log`, `linux.log`, `web.log` retain optional editor socket errors; no script/resource/export failures. |
| Actual packaged runtime / actual exports | **Verified in-memory fixture**, `.review/native-production/packaged-runtime-restart.log`: complete exported loader/WASM/PCK plus supporting JS/CSS/font/gzip served with auth/MIME, authorized packages/denied downloads, movement/chat, stable UUIDs, reconnect pose, protocol and identity-spoof rejection, expiry/logout and continued browser fixture play. Service-module restart over same disposable DB preserves chat/pose/IDs and rejects old native credentials. Mock IdP fetch and synthetic streams; **not actual TCP/TLS or simultaneous rendered native/Web sessions**. |
| Actual native file install/update/rollback | **Verified dry run**, `.review/native-production/checkpoint-install.json`: actual signed bytes, prior/current selection, rollback twice, truncated download retains current, running marker blocks rollback. Prior/broken versions are explicitly synthetic aliases of current bytes, not historical accepted clients. |
| Common launcher / native executable | **Verified headless startup**, `.review/native-production/checkpoint-launch.log`; installed executable called via `launch.mjs`, exit 0 and `.running` cleared. GPU, input/audio and physical streaming **Unknown**. |
| Full `npm test` | **Blocked**, world/socket tests fail because `listen EPERM`; initial `/var/tmp` errors fixed by scoped TMPDIR reruns. `.review/native-production/regression.log` and `regression-tmp.log` retained. No escalation or automatic retry. |
| Source hygiene | **Verified**, `git diff --check` and Node syntax checks for touched runtime/helper modules. No dependency/lockfile change. |

```sh
TMPDIR=/tmp npm run test:native
TMPDIR=/tmp node --test --test-isolation=none --test-reporter=tap server/contracts.test.js server/event-log.test.js server/tv-launcher.test.js tools/interface.test.mjs server/genesis-navigation.test.js tools/scouter-capture.test.mjs tools/scouter-companion.test.mjs
XDG_DATA_HOME=/lab/commons-toolchain/xdg-data XDG_CONFIG_HOME="$PWD/.review/native-production/config" /lab/commons-toolchain/bin/godot --headless --log-file "$PWD/.review/native-production/boundary-final-engine.log" --path client --script ../tools/test-native-boundary.gd
node deploy/native/build.mjs NEW_OUTPUT native-candidate-20261215 PRIVATE_FIXTURE_OR_OPERATOR_SIGNING_KEY
COMMONS_TEST_EXPORT_ROOT="$PWD/.review/native-production/release-checkpoint/native-candidate-20261215" COMMONS_TEST_RUNTIME_ENTRY="$PWD/.review/native-production/release-checkpoint/native-candidate-20261215/runtime/server/index.js" TMPDIR=/tmp node --test --test-isolation=none server/native-world.test.js
node tools/native-package-rehearsal.mjs PACKAGE_DIR TRUSTED_PUBLIC_KEY PRIVATE_FIXTURE_SIGNING_KEY NEW_DISPOSABLE_INSTALL_ROOT
```

Use new output/install directories; no implicit retry or cleanup of interrupted releases. Fixture signing key is outside Git under `/tmp`; public key is `.review/native-production/fixture-release.pub`. Regenerating a fixture key changes its signature; byte-for-byte export reproducibility is not asserted. Earlier build directories are preserved, superseded by `release-checkpoint` only as the preferred review artifact. No old worktree was retired.

## Artifacts and checksums

Review root: `.review/native-production/release-checkpoint/native-candidate-20261215/`. This is a **fixture-signed uncommitted candidate**, not a production release. Source base `4bfbcbeb43c2d21805bb2c3e32734a1ff1265d77`; staged pre-import source inventory fingerprint `f46deb0db50b7b3a50c95539929ae69876d0e052827b9676b1e2c73ea9434179`. Build-input inventory includes the exact staged runtime/helpers; later supporting fixture-selector/restart assertions do not change packaged runtime bytes. Source inventory and server inventory let the supervisor compare without assuming the base commit contains this work.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `linux/commons.x86_64` | 73519416 | `d9f79ab89b5ae369aeed11c6052d402e8218cd503bf85b4a235f9c30c46a7c63` |
| `linux/commons.pck` | 22242976 | `8af6ddbe0c263da6724942ed36d394c83d946399a9424f86128cbc5894030ce8` |
| `web/index.html` | 1373 | `47717cb420ea19271493c1243cf11a065ceabbb9a958bf210a7c0ed101c44de3` |
| `web/index.js` | 279896 | `758e5316e01b0dca8f7ed55c658734452cab7bbcfd50d0e89f4444f2294c0efc` |
| `web/index.wasm` | 39514754 | `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0` |
| `web/index.pck` | 22242976 | `8af6ddbe0c263da6724942ed36d394c83d946399a9424f86128cbc5894030ce8` |

[Full artifact SHA256SUMS](../../../.review/native-production/release-checkpoint/SHA256SUMS) SHA `266c3c231a3c16905a4548f7a563b4650bf65f99c877272f42b06e7f1d38fb67` (86 files); [source inventory](../../../.review/native-production/release-checkpoint/source-files.json) SHA `5287a07944962f49df077d2d70d505850cae635f599782e92b75f55f7e53a050`; signed manifest SHA `b378271d32d17f620e5c5300bb1df95983bb3923ab7a56189703067af9c96db6`; server inventory SHA `8ecee165f918182bca42a76dc81f690b5e2f8d97a70324e6597cc8c03572ecc4`. Final verification passed all **86/86** checksum entries and all **51** runtime-inventory files; packaged server/helper bytes match the current production source. Launch/update markers are cleared. Reproduce with `sha256sum -c SHA256SUMS` from the build root. [Machine receipt](../../../.review/native-production/receipt.json) records paths, test log hashes, model limitations and blockers. [Changed-file inventory](../../../.review/native-production/changed-files.txt) lists every source/doc file; local node_modules symlink and generated artifacts are ignored.

## Unresolved work and independent acceptance

- **Blocked:** real socket world regression, mock-IdP HTTP/TLS and actual simultaneous rendered Web/Linux play; runner denies loopback listeners. Must run the complete release compatibility/recovery matrix on an authorized disposable host, including actual current/prior Web/Linux releases, independent Web rollback, failed updates, restart and network loss.
- **Unknown:** installed Authelia schema/client registration/loopback-port policy, actual issuer+subject/existing UUID mappings and LLDAP target/service binding. Supplied supervisor discovery evidence is recorded in the checklist, not independently rechecked. Candidate registration/config examples intentionally need private operator values and validation.
- **Unknown:** live edge topology/routing, service egress/DNS allowances, separate trusted release key provisioning, Node availability and reviewed helper paths on Revolution. Checked-in systemd hardening requires exact separately approved issuer/DNS allowances; proposed drop-in is not applied.
- **Unknown / acceptance gate:** own session logout/revocation is tested; immediate central IdP logout/disable propagation is not implemented. Issued native sessions can survive central revocation until their maximum 15-minute expiry. Supervisor must accept that bound or authorize a further revocation integration before production acceptance.
- **Blocked:** independent official acquisition/source/archive verification receipt for newly present Linux templates; no unpinned substitute/download used.
- **Blocked:** COM-core-interface-graphics-20261215 integration and proof that no disabled feature reappears. Existing camera-release gate is untouched. Native boundary does not import Scouter. Supervisor must resolve overlapping `client/world.gd` hunks, not overwrite other contract work.
- **Unknown:** physical Revolution native GPU/audio/display/controller, Sunshine/Moonlight, iPhone browser, Apple TV streaming; crash/power-loss behavior on actual target filesystem; future Android/iOS redirect/credential adapters and mobile exports/signing (not implemented here).
- **Unknown:** exact actual backend model attestation. Requested label is not proof.

No independent acceptance, production registration/mapping, database migration, release activation, Atlas/Wiki update or retirement is claimed. Supervisor owns all of those actions.

## Prior unique work and reconciliation recommendations

Read-only local object resolution verified these full revisions from existing reconciliation records:

| Recorded revision | Exact local commit |
|---|---|
| `70a9f25` | `70a9f257fd89864d57f6cbee9005517e606477dd` |
| `f572a89` | `f572a899f2e3ad77d2449276877d1188b8905c66` |
| `8e74252` | `8e74252c72ee59f90a9b9fc74cda7d635efde736` |
| `69d5364` | `69d5364fcda99f283fe7ff3716b9d816cd9323ab` |
| `e973d27` | `e973d270bbc998cc90c0e29c90984d673e11da67` |
| `77efb17` | `77efb179a349e55c38e767409ac67a376f6e7f13` |
| `5930bbd` | `5930bbda14be125f9b2e58e15eeac05a1da80daf` |
| `c0cceab` | `c0cceab9a9c0aadcedbb4d1d9822cbb3d944a5ee` |
| `d231658` | `d231658f8c71edd22756b84bcf30e577eac03781` |
| `d107e19` | `d107e197f576f1af9b3ea3a3f64561e9cf9abf4f` |
| `0a2f15b` | `0a2f15b30d493ba35f61840e1e49f0d345525118` |
| `d68acf3` | `d68acf38e0bb2e0cb945c28b95d2c5603cee0fb8` |
| `4d00918` | `4d00918f30c46649d3e6cbcbd6392d1037366d39` |
| `645cf2f` | `645cf2f114ab46096685d41e9f2ad05944a7186e` |
| `bae4173` | `bae4173d22828c6b5f208f9c6217c659dce4cece` |
| `d9c1c92` | `d9c1c929ff77cd421ed6e8838a155636c1329ef2` |
| `015d9f3` | `015d9f35ccb9d4a61b624b2068f78e2daf58114d` |

Preserve Core `70a9f25`, host-return `f572a89`, founder art `8e74252`, historical records `69d5364`, independent side-study `e973d27`, transport alternatives `77efb17`/`5930bbd`, Skye `c0cceab`/`d231658`, Atrium `d107e19`/`0a2f15b` and object snapshot `d68acf3`/`4d00918`. Do not adopt transport alternatives or side-study runtime into this order. Historical host-return is a preparation for `d9c1c92`; the production reference is separately `66b36f449f6b1658fda70e84f1f2adc1ea3eb79c`, so do not rerun old cutover scripts. Dated prior Scouter orders at `645cf2f`/`bae4173` are recorded as replaced/undispatched in the existing reconciliation notes; retain their source/evidence and reconcile status with the supervisor, not by automatic deletion.

All five registered worktrees initially had HEAD `4bfbcbeb43c2d21805bb2c3e32734a1ff1265d77`: canonical `/lab/commons`, this assigned native checkout, `core-interface-graphics-20261215`, `scouter-os-module-20261215` and `scouter-runtime-20261214` (branch `work/scouter-runtime-canonical-20261214`). No unique committed tip was visible at that metadata checkpoint; other-worktree uncommitted material remains **Unknown**, uninspected and untouched. Keep active graphics/Scouter/native work until independent acceptance; then supervisor should compare unique bytes/receipts, archive recoverably, integrate accepted work and retire only obsolete checkouts. No branch/worktree deletion or automatic retirement was performed.

Existing Dec 14 preservation receipt records `/bank/commons/history/branch-retirement-20261214/commons-all-refs.bundle`, SHA `f380d36f939178e1e6e8ee0e64295bd28fcb38ee5f9a125265294c447c2bf42b`, independently restored there at that earlier checkpoint. This run did not open or reverify that external archive. Supervisor should reverify archive and per-ref recovery before any further retirement. The supplied Revolution Scouter snapshot tar remains historical, not a release input; its contents/revision were not inspected in this run.
