# Work receipt — C005 / COM-profiles

**Verified** for the bounded C005 slice after independent review below. The [issued contract](../contracts/C005-COM-profiles.md) at `6b8bb9f` was executed on 2 December 2026 in the scoped offline runner, branch `work/codex-foundation-20261202`. Exact tested implementation `c6ea90f4305b4ca9399cea17ccab3a1b5ad693cb`. Environment was Linux x86-64, Node v24.22.1, npm 11.19.1 and Godot `4.7.2.stable.official.ed1daf0bf` with the existing matching no-threads Web release template.

## Acceptance evidence

| Check | Result |
|---|---|
| Offline suite | Exit 0. All 36 passed, including all 32 prior tests. No skips. Local archived C003-B `6e9871f`, C003-D `c7115b5`, and C004 `3e134a1` servers populated disposable test data. |
| Account and accent | Loopback WS/HTTP verified proxy enforcement, exact provisional founder defaults, unset non-founder and first selection, changed and unchanged edits, invalid and spoofed input, peer projection, audit rollback, name/outfit edits, retained choice after founder binding, and restart/session replacement. |
| Room state | Actual Hall join and replacement resumed the authoritative pose. Synthetic room and layout fixtures verified isolation and invalid Hall pose fallback. Failed first-entry audit rolled back the visit and character creation. Reconnect and replacement reused the visit marker. An unscoped legacy pose stayed in the original columns and the authority used a fresh spawn. |
| Migration and earlier checkpoints | The archived C004 server created a C003-E ledger-v1 database and archived C004 code sealed it at watermark 13. An injected adoption audit failure rolled back the version, new tables and events. The upgraded checkout retained the original event rows, IDs, fingerprints, character UUID and legacy pose and preserved chair, character, chat, capture and actor table digests. SQLite schema and startup ledger version 2 refused downgrade and unsupported newer schema. The new tools verified both seals and the recovered post-checkpoint. Post/recovered comparison returned true for all five fields. |
| Godot | Web release export and native headless startup each exited 0. The native check used a deliberately unavailable loopback endpoint and exercised project startup. |

## Reproduction

The final run used `/tmp/commons-c005.qOOJs9`. Populate empty `c003b`, `c003d`, and `c004` directories using `git archive <revision> server client/assets/avatars/catalog.json package.json` and link the already installed repository `node_modules` into each. Copy the existing 4.7.2 Web template into `xdg/godot/export_templates/4.7.2.stable/` inside the disposable root. The following shows the test and build environment and commands. The run saved separate exit files and logs.

```sh
run=/tmp/commons-c005.qOOJs9
offline() {
  env -i PATH="$PATH" HOME="$run/home" TMPDIR="$run/tmp" COMMONS_WEB_ROOT="$run/web" \
    XDG_DATA_HOME="$run/xdg" XDG_CONFIG_HOME="$run/home/config" XDG_CACHE_HOME="$run/cache" \
    NO_PROXY=127.0.0.1,localhost,::1 no_proxy=127.0.0.1,localhost,::1 \
    npm_config_cache="$run/cache/npm" npm_config_update_notifier=false \
    npm_config_audit=false npm_config_fund=false \
    COMMONS_TEST_C003_B_ROOT="$run/c003b" COMMONS_TEST_C003_D_ROOT="$run/c003d" \
    COMMONS_TEST_C004_ROOT="$run/c004" "$@"
}
offline env COMMONS_TEST_KEEP_C005=1 \
  COMMONS_TEST_C005_SOURCE=c6ea90f4305b4ca9399cea17ccab3a1b5ad693cb npm --offline test
offline npm --offline run build:web -- "$run/export"
offline env COMMONS_WS_URL=ws://127.0.0.1:1/world godot --headless --path client --quit-after 120
```

The retained synthetic artifact root is `/tmp/commons-c005.qOOJs9/tmp/commons-c004-pwqfR7/`. The checkpoint CLI ran `verify` on `checkpoint`, `post-checkpoint`, and `post-recovered` with their recorded seals, then `compare` on the two post copies. Each invocation exited 0. The initial migration test used an abbreviated Git revision where the archived tool requires a full hash. The final run used the full archived revision.

| Artifact under the run root | SHA-256 |
|---|---|
| Pre-migration manifest, watermark 13 | `b1214ba80a6dcb5a7d5f3b6304b0af50213815c9397548c043460fe0c1434c9b` |
| Pre-migration SQLite | `174066a31d125a2ea51f6acb635acccd0131111c0e6f807706660196ca285a84` |
| Post-migration manifest, watermark 20 | `dfd3c209e0c0acbbc2d4c5a30e565b912207231308a702d0a922eaadc7f4694e` |
| Post-migration SQLite | `401a2e852e7f7d93784cd785bc145c642bfe8bd8dfbd40a089ad1ee9d8a01110` |
| `export/index.html` | `883b74dc99c8eec72bc9ff70f00285cab5be96de4a7a8dc886c9f2e0c0a18143` |
| `export/index.js` | `33c94cb3175f3333b82e2a3be5e8e86f77986f0aa2042b1631f6367a4e5bb6ba` |
| `export/index.pck` | `4f112ff39de2c23dc53fd7f5e0e4aa3894258c389ab8538507074b3795a81a87` |
| `export/index.wasm` | `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0` |
| Copied Web template | `d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0` |
| `test.log` | `7d289ec7f19c6ebbc677fb29fbfa1b6cff83af96d9296b458f22d61208aefb4c` |
| `build.log` | `bea308e46f5ff173343a3e61e0fd3384cc8665930b66a416156ff69d289320e5` |
| `native.log` | `6d1c065383a27c36804949b6ffa4b09714470b112e5dacc0bd5aeb7b9c147c4e` |
| `checkpoint-cli.log` | `c3ed218ff3f7265445c96e28381df728fe6deaac05d1d07110b12bdabd741a6a` |

## Decisions and limits

The profile uses a labeled sRGB hex editor and swatch in the existing HUD. Chosen defaults are James pink `#ef78ad` and Stephen teal `#39b8ae`. The first-entry record is internal and dedupes per character, room and layout. It establishes server admission only. The pre/post manifests use the partial tracked Hall fixture and recovery directories share the same filesystem. Browser play, accessibility tooling, physical phones and controllers remain Unknown. Native iOS name entry, LLDAP verification, participant provisioning, and playable multi-room transitions are separate.

Synthetic loopback and disposable files only. No live or hosted access, deployment, push, capsule implementation or C006 work. Independent review is pending.

## Independent review — 2026-12-02 UTC

Reviewed the room-scoped pose, profile authorization, migration and Godot interface changes. Independently reran the complete offline suite with actual archived C003-B, C003-D and C004 inputs: exit 0, 36 passed, 0 failed. Evidence: /var/tmp/commons-c005-review.qpl9Ha/npm-test.log. Implementation whitespace check passed. Independently checked the four primary Web export SHA-256 hashes against the receipt; all matched. Godot export/native execution is Codex's evidence, not a second independent build. C005 Verified for the bounded opted-in profile and Hall spawn foundation. First entry is an internal server-admission marker, not full visit tracking or a narrative milestone. Actual LLDAP mapping, physical device interaction, complete room navigation and production migration remain separate. No live changes.
