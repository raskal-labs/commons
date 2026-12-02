# Work receipt — C001 / COM-integrate

- **Contract and issuing commit.** [C001](../contracts/C001-COM-integrate.md), issued at `a1656c7f55f4bd3b961e80d96d926d80a2ce390d` and updated at `e1e7320cb6d3d3db7d65b34ad5ae37b1c648186b`.
- **Status.** Verified — bounded integration and host checks; original sandbox run was Blocked.
- **Start and finish UTC.** 2026-12-02, approximately 07:37 to 07:38 UTC.
- **Agent, environment and branch.** Codex, Linux x86-64, Node v24.22.1, npm 11.19.1, `/lab/commons-codex-20261202`, branch `work/codex-foundation-20261202`.
- **Base and input revisions.** Reconciled main `89024595bffc665af92557daf82414a58cd9017e`, prepared branch `e1e7320cb6d3d3db7d65b34ad5ae37b1c648186b`, founder input `69e501bf66940bd061c069ad677cd0262cfc548a`, merge base `91758e99abeb9e7f1abf9910db941d97998a5c6f`. Capture `0e3b281` and character `e5094a5` are founder ancestors. Reconciliation `516bfda` is already in the branch and incorporates the controls documentation.
- **Implementation commit and output revision.** Blocked by the read-only `.git` mount. HEAD remains `e1e7320cb6d3d3db7d65b34ad5ae37b1c648186b`. The working tree contains the integration and this uncommitted receipt.
- **Delivered changes and paths.** The working tree contains the pinned capture and inbox, character persistence and sessions, interim avatars with their scenes, catalog and GLBs, export script changes, server tests, and founder README additions. Runtime and asset files match the founder input byte for byte. Bridge Officer revision 1 and Flight Pilot revision 2 retain their stable IDs and body and hand pairs.

## Acceptance criteria and executed checks

Logs and file hashes for this run are under `/tmp/commons-c001.Wz9o97/`.

| Criterion | Result and evidence |
| --- | --- |
| Required reading and ancestry | Read AGENTS.md and the required documents. Inspected local refs, merge base and founder history. All pinned inputs were already available locally. |
| Merge and documentation | The legacy three-input `git merge-tree` preview showed no conflict markers. README was the sole path touched on both sides. Kept the reconciled README and appended the founder sections. The founder delta was applied to the working tree after the merge command failed. Byte comparison covered all 32 changed paths, including the expected combined README. `git diff --check` exited 0. The SHA-256 of `integration.sha256` is `5175b1e82f05ec62c8fa0e3507778ec08655eba84ef2a72c8b13e648f33e053e`. |
| Dependency installation | Blocked. `npm ci --fetch-retries=0 --fetch-timeout=15000` exited 1 with `EAI_AGAIN` for the registry. `npm ci --offline` exited 1 with `ENOTCACHED` for pinned `ws@8.23.1`. Logs are `npm-ci.log` and `npm-ci-offline.log`. |
| Server behavior | Blocked. `npm test` with a cleared inherited environment, disposable `TMPDIR`, and disposable `COMMONS_WEB_ROOT` exited 1 with `ERR_MODULE_NOT_FOUND` for `ws`. Node reported one failed test-file entry during loading. Zero of the five test bodies ran. Capture authorization and persistence, profile/session separation, seat/chat and founder avatar assignment remain untested in this run. See `npm-test.log`. |
| Web export | Blocked. `npm run build:web -- /tmp/commons-c001.Wz9o97/web` exited 127 because `godot` was unavailable. No matching 4.7.2 executable or templates were located in the checked command paths and local tool locations. Zero export files or artifact hashes. See `build-web.log`. |
| Native smoke | Blocked. `COMMONS_WS_URL=ws://127.0.0.1:1/world godot --headless --path client --quit-after 120` exited 127 at executable lookup. The project did not start. See `native.log`. |
| Commit integration and receipt | Blocked. `git merge-tree --write-tree HEAD <founder>` failed to write an object. `git merge --no-ff --no-commit <founder>` failed to lock `ORIG_HEAD`. Staging exited 128 at `.git/index.lock`. Both commits and clean branch status remain outstanding. |

## Prior evidence and remaining coverage

- The [current-state record](../../CURRENT-STATE.md#source-and-deployment) documents the archived GameCube checkpoint `gamecube-founding-hall-20261201T142049Z`. Its three payload hashes matched the archived receipt and the then-observed `index.html`, `index.pck`, `index.wasm`, and `captures.html` matched archived bytes. The archived observation identifies checkout `e5094a5`. The running export source revision remains Unknown.
- The same prior record reports five passing founder server tests, a Godot 4.7.2 Web release export and native headless startup. No earlier result is counted in this run.
- No devices or browsers were exercised. Signed-in play, real phone input, controller input, camera rendering, and avatar body and first-person hand presentation remain outstanding.

## Scope and next action

- The working-tree preparation and uncommitted receipt are the deviations forced by the read-only Git metadata. No new tests or features were added. GameCube live service and data, Stephen’s garden, and Gallery were untouched. No fetch, push, deployment, system installation, credentials access, or live inspection occurred.
- Resume C001 with writable Git metadata in the isolated review clone. Preserve the prepared files before retrying the two-parent merge from the recorded inputs, then compare all 32 paths against the recorded manifest. Make the pinned dependency and Godot 4.7.2 with matching templates available, rerun the isolated checks, and commit the integration before updating and committing this receipt.
- Independent verification is pending until a reviewer records evidence separately. C002 remains a separate assignment.

## Independent host review — 2026-12-02 UTC

Debug reviewed the prepared integration directly on GameCube, outside the completed Codex execution, using the isolated review clone only. The original blocked receipt above is retained as evidence. No sandbox policy was changed.

- All 32 prepared files matched the recorded SHA-256 manifest. `git diff --check` passed. The staged tree `24df95410156bf74f2dee777921eec12f792201f` exactly matched the clean two-input Git merge tree. Recorded the two-parent integration commit `320fbf6e0b4dfe0ba1692703da30fbf3c9670bbf`, preserving both histories.
- `npm ci --fetch-retries=0 --fetch-timeout=15000` succeeded on the host, pinned ws 8.23.1. `npm test` with disposable TMPDIR and web root: 5 passed, 0 failed.
- Located the existing Godot 4.7.2 stable executable and matching no-threads Web export template in `/var/tmp/commons-build.4xrN1C`. No system installation. Web release export and native headless startup both exited 0. Godot warned about running as root; no physical-device or audio coverage claimed.
- Review artifacts: `/var/tmp/commons-c001-review.wl7wyz/web/`; `index.html` SHA-256 `96bf4acb345e68a19b66f7a237b872e3e913c64c82d640d69d7ad2f8c80fe517`; `index.pck` `a7087a88ee36cb8e325ea44da2dd4e03b649a9269b4f8af272a2f7db091ca7b8`; `index.wasm` `fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0`. Build and smoke logs retained in that review directory.
- C001 bounded integration checks Verified. Signed-in browser play, physical phone/controller tests and visual review remain outstanding; no release approval. Live service, live DB, garden and Gallery were not changed. Next: issue C002 / COM-contracts independently.
