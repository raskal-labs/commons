# COM-host-return-20261210 · preparation receipt

**In Progress** for independent supervisor acceptance. Stopped before installation
or live cutover. [Authorized JSON](../contracts/20261210-COM-host-return.json),
[research preflight](../contracts/20261210-COM-host-return.md),
[migration kit and acceptance checklist](../../../deploy/host-return/README.md).

Assigned workspace `/lab/commons-host-return-20261210`, branch
`work/host-return-20261210`, base and unchanged HEAD
`0d6cb28e05059074cc448e6f93e7192ce3cef1fe`. **No commit** for this pass.
Evidence recorded 2026-12-10T10:36Z (December 10 Pacific). No integration, staging
in Git, push, deployment, package acquisition/install, privilege escalation,
live command execution, external messages or additional agents. Only assigned
workspace files and disposable synthetic test fixtures were written. Existing
consolidation checkout/assets, active garden and live GameCube checkout untouched.

## Prepared result

- **Verified** within the offline fixture boundary: stdlib Python stage builder
  validates an independently pinned full inventory for exact Live `d9c1c92`,
  preserves original revision/manifest metadata, rejects extra/corrupt/private
  entries, symlinks, non-workspace paths and overlapping directories, stages
  atomically and reruns without overwriting changed output. No actual sanitized
  live bundle was supplied, so real deployed-byte identity remains **Blocked**.
- **Verified** within plan tests: nonexecuting prepare/cutover/rollback JSON
  generation; gate failures stop plan generation; ordered fencing, current-state
  checkpoint, mapped ownership and destination startup. Both directions preserve
  the latest shared state and current pairing identity. These are reviewable
  operator plans, not a live executor; supervisor must apply them separately.
  They cannot themselves prove a real service fence or perform rollback.
- **Proposed** native templates: separate unprivileged world/stream users,
  headless Sway, AMD VAAPI, PipeWire/Pulse/WirePlumber, sandboxed Chromium,
  exact-name virtual input rules, additive firewalls, isolated stream LAN
  namespace, internal TV Caddy matcher, pinned Sunshine upstream and DNS files.
  No physical input group, blanket host trust, public TV bypass or new world code.
- **Proposed** cutover and retention: host world at .4, stream at a separately
  reserved namespace address, CT108 retained for inventoried non-3D services.
  Existing shared state stays in place; only fenced ownership changes. Obsolete
  CT hotplug hooks may be disabled by supervisor after native input acceptance;
  exact paths still need inventory. No files or services were removed from CT.

Only source examples and sanitized preflight were inspected. Private recovery
archives, live databases/captures, credentials and runtime profiles were not
opened. The supplied release pin and host/package/resource observations are
supervisor evidence, not new worker measurements. No pairing/session secret,
database record or private capture appears in this change.

## Tests and evidence

Environment: Linux x86-64 runner on kernel `6.17.2-2-pve`, Node `24.22.1`,
Python `3.13.5`, sqlite3 CLI `3.46.1`. No Godot binary found; ws dependency absent
in this checkout. No actual browser, GPU, display, phone, TV, controller or
Moonlight client exercised. **Unknown** for all physical-device acceptance.

| Check | Result and practical limit |
|---|---|
| `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s deploy/host-return -p 'test_*.py' -v` | **Verified**: 11 passed, 1 skipped out of 12. [Raw sanitized output](20261210-COM-host-return-tests.txt). |
| Fixture stage/plan safety | **Verified**: exact repeat, tamper/extra-file/stale-release/wrong-pin refusal, existing-output preservation, path/symlink/private-entry rejection, literal input names, no host/CT TV trust, every acceptance gate, ordering and mapped ownership in both directions. |
| Synthetic SQLite WAL backup | **Verified**: real backup API, integrity/foreign-key checks, stable ID and capture SHA256 preserved; rollback fixture checkpoint retains revision 2 written after revision 1 cutover checkpoint. This tests backup invariants, not an executed native-host migration. |
| Existing snapshot helper fence | **Verified**: helper refuses synthetic active-writer state before producing output; only `systemctl` observation is stubbed, no real management command invoked. |
| Existing snapshot helper full backup/restore | **Blocked** / explicitly skipped: real sqlite3 backup begins, but runner `cp -a` fails with `preserving permissions ... Invalid argument`. Original failing test was retained as a target-filesystem requirement, then explicitly classified as a skip. No change to production helper and no substituted copy command used to claim it passed. |
| `npm test` | **Blocked** for full suite, exit 1: five test-file entries passed (`contracts`, `event-log`, `genesis-navigation`, `tv-launcher`, `interface`); `world.test.js` fails to load absent `ws` (`ERR_MODULE_NOT_FOUND`). No dependencies installed. |
| `npm run build:web -- .review/host-return-build` | **Blocked**, exit 127: `godot: not found`. No new release/export built or needed for exact-byte staging. |
| `sh -n` for namespace/session helpers; `git diff --check` | **Verified**, exit 0. Shell parsing only; namespace/host commands were not executed. |
| Native unit/Caddy/nft/udev runtime validation | **Unknown**. Templates are source-review candidates; no privileged host tooling invoked. Supervisor must validate complete configs and actual device rules. |

[Evidence inventory](20261210-COM-host-return-evidence.json) records file SHA256s,
base/release pins, no-commit status and sanitized preflight hash. It covers code,
templates, owning-doc changes, contract and raw test output, excluding this receipt
and the evidence file itself to avoid circular hashes. There are no actual Live
artifact or pairing hashes in worker evidence. Tests use a synthetic `.253`
address and made-up virtual-input name; neither is an allocation/observed device.

## Remaining supervisor work

1. **Blocked**: resolve full Atlas CODEX-01/capability registry; verify exact
   package sources, Sunshine SHA256, all licenses/notices/dependencies and
   package post-install capability/udev behavior. Review resource availability
   and a no-unrelated-upgrade transaction. No upstream code imported here.
2. **Blocked**: provide/pin sanitized exact Live runtime/Web/art plus original
   manifests; independently verify real stage hashes. Preserve private state and
   identity outside Git. Verify actual host and CT mapped UID/GID and per-path
   owners, all writers, and CT non-3D unit/socket/mount inventory.
3. **Proposed**: reserve unused stream address and rehearse namespace/macvlan,
   DNS/TLS and firewall on the actual topology; prove ordinary host/CT processes
   cannot use TV trust. If isolation cannot be demonstrated, stop and revise;
   .4 trust is not a fallback.
4. **Unknown**: native AMD H.264/HEVC, Sway capture, audio, exact input hotplug,
   physical-input denial, Chromium sandbox/page and HTTP/WebSocket auth matrix.
   Review and validate full Caddy changes for both world upstreams, Sunshine,
   scoped internal TV, preserved public Authelia and four residents.
5. **Blocked**: execute current-state backup/restore and ownership/cutover/rollback
   rehearsal on target-compatible private disposable storage. Confirm both
   actual writers fenced and reboot-safe, failures never start another writer,
   and rollback retains post-cutover writes. Existing helper alone checks only
   one local service; independently fence CT and capture writers.
6. **Unknown**: physical paired Apple TV/Moonlight/controller/phone acceptance.
   Record exact devices and codec/audio/input/reconnect/return behavior; keep
   explicitly pending if unavailable. Keep pairing bytes intact and CT fallback.

Supervisor owns independent acceptance and integration. The next checkpoint is
review of this kit and the blocked prerequisites, followed by separately applied
rehearsal and cutover. CT108 and all live systems were left untouched by worker.
