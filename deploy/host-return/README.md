# Native host return · supervisor review kit

**In Progress** for independent acceptance. Worker output is an immutable offline
stage builder and ordered, nonexecuting preparation/cutover/rollback plans.
Nothing here installs packages, runs host management commands, transfers secrets,
changes a live route, or starts a service. The supervisor owns those actions.
Do not run the namespace template in a worker checkout.

Authority: [work order](../../docs/work/contracts/20261210-COM-host-return.json).
Evidence: [receipt](../../docs/work/receipts/20261210-COM-host-return.md).
The owning prior deployment spec is [LXC deployment](../lxc/README.md).

## Inventory and immutable source boundary

| Surface | Pin / location / status |
|---|---|
| Canonical source checkpoint | `/lab/commons-consolidation-20261209`, `0d6cb28e05059074cc448e6f93e7192ce3cef1fe`; preserve unrelated assets there |
| Assigned isolated review | `work/host-return-20261210`, same base; this kit is uncommitted |
| Exact current Live runtime/Web | CT108 `/opt/commons-live/releases/d9c1c929ff77cd421ed6e8838a155636c1329ef2`; supervisor preflight only, worker did not open it |
| Stale host release | `168c49864698f0fe8e0020d39d1c4170a4245d10`; never select as migration target |
| Current shared DB/captures | Host `/bank/commons/live`, CT bind `/var/lib/commons-live`; preserve in place with fenced ownership transition |
| Private recovery | `/bank/commons/history/host-return-20261210`; never open/import in worker or Git; archival checkpoint is not current rollback state |
| World host / Caddy / retained CT | `10.64.0.4` / `10.64.0.202` / `10.64.0.214` |
| Stream network identity | **Unknown** until supervisor reserves a distinct unused LAN IPv4; native host process, isolated network namespace |
| Host packages | Streaming executables absent in supplied preflight; Node `24.22.1`, dbus-run-session present; [version/provenance ledger](packages.json) |
| Resources at preflight | 4.8 GiB RAM available, no swap; 33 GiB available on each reported dataset. Snapshot only, recheck before work; no parallel heavy jobs |
| Atlas CODEX-01/capability registry | Work order supplied; full registry absent from assigned source. Prior receipt references Atlas `54eb602`; supervisor must supply/resolve current policy |

World is TCP 43124 on host, reachable only from Caddy .202 with existing proxy key
and resident identity. Existing public and internal origins stay unchanged.
Sunshine uses TCP 47984/47989/47990/48010 and UDP 47998–48000/48002/48010
inside the stream namespace; only `10.64.0.0/24` may initiate connections. These
are the existing source firewall's ports, **Proposed** until actual listeners and
client traffic are verified for the pinned package. UDP/TCP external WAN forward
must remain absent, UPnP disabled. Management Caddy connects to the namespace IP
47990, retains certificate pin and LAN restriction; do not use insecure TLS.
DNS is UDP/TCP 53 to the existing resolver .1; HTTPS 443 from kiosk to Caddy.
Audio uses local PipeWire/Pulse sockets, Wayland a private runtime socket.

## Staging without production access

The supervisor must first export a **sanitized** bundle into this workspace.
No private archives, DBs, captures, env files, browser profiles or Sunshine state.
Copy full exact `runtime/` and `web/` trees byte-for-byte from the pinned live
release, including lock-pinned ws, immutable assets and compressed exports. Copy
the exact existing cover to `art/garden-cover.png`. Retain original release
`REVISION` and `SHA256SUMS` as `metadata/REVISION` and `metadata/SHA256SUMS`.
Retain additional safe provenance under `metadata/`. If original manifests cover
omitted config, record those omissions and hashes privately; never silently
regenerate original evidence. Do not build from consolidated HEAD.

The supervisor verifies original manifests and source provenance, then supplies
`release.json` with `release` set to the full live revision and `files` mapping
**every other bundle file's relative path to its SHA256**. Pin the SHA256 of
`release.json` independently of the bundle. This pin is the trust anchor; a
self-asserted revision is not proof of live provenance. The worker has no real
bundle or live artifact hashes and cannot certify actual deployed bytes.

```sh
python3 deploy/host-return/migration.py stage \
  --bundle .review/supervisor-sanitized-live \
  --destination .review/host-return-stage \
  --manifest-sha256 SUPERVISOR_VERIFIED_MANIFEST_SHA256 \
  --stream-ip SUPERVISOR_RESERVED_UNUSED_LAN_IP \
  --input-name 'EXACT OBSERVED VIRTUAL DEVICE NAME'
```

Repeat `--input-name` for each required virtual keyboard/mouse/gamepad name.
No wildcard names. A rerun with identical bytes succeeds; changed source,
configuration, pin or existing destination fails without overwrite. Symlinks,
special files and unmanifested files fail. The stage is assembled in a temporary
sibling and renamed only after validation. All I/O is confined to this assigned
workspace. The output's `stage_sha256` binds the entire staged file inventory,
including native templates; retain it in the supervisor's review evidence.
The builder does not validate binary compatibility or original SHA256SUMS
semantics; that is an independent supervisor gate. Newly rendered `config/`
belongs beside the release, never inside the original runtime/Web trees.

Use a sanitized copy of `evidence.example.json` after recording actual findings
privately. Example addresses/names in tests are synthetic, never allocations.
Do not flip gates just to obtain a plan. Every true gate needs independent,
dated evidence bound to the actual stage, package versions and machine.

```sh
python3 deploy/host-return/migration.py plan prepare --evidence .review/evidence.json
python3 deploy/host-return/migration.py plan cutover --evidence .review/evidence.json
python3 deploy/host-return/migration.py plan rollback --evidence .review/evidence.json
```

JSON plans contain target machine, ordered actions, occasional argv and
verification boundaries. They are review artifacts, **not executable scripts**.
They intentionally cannot execute a live cutover or rollback. The supervisor
translates the reviewed plan to its authorized operator environment. Do not pipe
the output into a command executor. Any failure stops: retain fences, diagnose,
and choose an explicit recovery path; never automatically start the other writer.

## Native configuration and scoped TV authentication

`commons-live` has write access only to existing `/bank/commons/live`, no stream
identity or input groups. Preserve the current private env, proxy key, founder
bindings and flags, changing only necessary paths/bind address using the example.
Confirm all defaults against the current exact Live env privately. World remains
unprivileged with proxy-only and resident gating enabled. This is not a schema
or world feature release. The retired `commons.service` must remain disabled.

`commons-stream` has a locked account, private home and runtime directory,
`render`, `video` (actual host group names must be checked), and the narrow
`commons-stream-input` group. Never add it to `input`. It runs Sway, Sunshine,
PipeWire/Pulse, WirePlumber and sandboxed Chromium in one cgroup with no process
capabilities. The namespace provisioning unit alone needs supervisor privileges.
Use existing AMD nodes, not a copied DRM driver or a software encoder fallback.
Check package post-install hooks/file capabilities: remove/reject privileged
Sunshine capability requirements rather than disabling `NoNewPrivileges`.

Install session helpers to `/usr/local/libexec/` as root-owned mode 0755; configs
to `/etc/commons-stream/`, namespace helper likewise mode 0755, units in the
normal system unit directory. Keep private pairing/config home readable only by
the stream account and administrators. Merge config examples into existing
private files; do not replace private Sunshine config with the example.

The network helper proposes a macvlan on `vmbr0`, an independently reserved LAN
address and a default route via .1. This is **Proposed**, not a verified host
topology: check bridge/macvlan support, switching/MAC policy, duplicate addresses,
firewall enforcement and Moonlight discovery/unicast first. Macvlan parent/child
host communication is limited; no world traffic depends on that path: Chromium
reaches Caddy, which reaches world at .4. If topology fails, stop and revise
the isolated identity design; never replace it with blanket host-IP trust.
Namespace restart validates its marker/address/route/link type/firewall presence;
partial creation stops for supervisor reconciliation, never deletes interfaces.
Supervisors must also compare full installed firewall contents for drift.

No other unprivileged account may enter or source traffic from this namespace.
Bind the dedicated hosts/resolver files into the display service. Confirm normal
TLS resolution of `commons.rsk.al` to .202; no literal Chromium resolver quotes,
self-mapping to GameCube/CT, `--no-sandbox` or ignored certificate errors.
Sunshine/Moonlight target is the namespace address, not host .4. Clients may need
an address update while retaining the exact paired identity. Existing CT remains
the fallback target with only one copy of that identity actively advertised.

Inside the existing internal LAN-only Caddy route, replace the prior CT108 /32
TV matcher with the namespace /32 **AND** `/tv/*`. Preserve route ordering and
header stripping, the existing shared private proxy key and ordinary Authelia
resident checks. Only TV routes carry `X-Commons-TV: 1`. Opaque cookies and
backend peer/key/origin validation stay in exact Live code. A session is required
for world/assets/WebSocket beyond launcher assets. Public /tv requests must not
gain the marker. Change **both** world upstreams and Sunshine upstream; validate
the complete Caddy configuration before maintenance/reload. Do not install the
fragment as an additional public site or relax existing public authentication.

Apply `host-firewall.nft` additively in the host namespace and
`stream-firewall.nft` inside the new stream namespace. Never use the LXC
`flush ruleset` example on GameCube. Inspect existing nft/Proxmox policies before
merging; a later accept cannot override another chain's drop. Preserve unrelated
services and rules; removal/rollback must target only recorded new objects.

Input rules use exact observed device names plus `/devices/virtual/input/`
ancestry; `GROUP:=`/`MODE:=` prevent a later vendor rule overriding access.
Review Sunshine's packaged rules and existing ACLs too. Apply only to the new
virtual nodes and uinput; no wildcard physical input permission. Verify Sway
actually receives hotplug keyboard/mouse/controller events, disconnection clears
held input, and a representative physical device remains unreadable by the
stream user. Render/video membership must not confer physical input ACLs.
Do not remove CT hotplug assets until these checks pass. Inventory exact obsolete
helper/rule names first, then disable separately with retained originals; no
container-wide device policy changes and no deletion in this work order.

## Fence, current-state preservation and rollback

The generated plans stop the source display/browser and world, fence **both**
world writers plus legacy/manual writers, and verify inactive/MainPID zero and
no open production DB/media writers. Mask the source writer for reboot safety.
The existing [snapshot helper](../live-snapshot.sh) checks only the named local
service, so it does **not** establish a CT fence; independently check the CT
and all host writers before calling it. Fence linked capture writers too.

After fencing, privately snapshot the **current** SQLite with its backup API
and captures into a new checkpoint, check integrity, foreign keys, hashes,
table IDs/counts and audit watermark, and restore to an isolated private directory.
Retain original state/WAL and avoid manual WAL deletion. Record actor, source and
destination, stage/release, UTC transition time and coverage boundary in the
existing operational ledger. No synthetic world event or invented historical
event. The worker never opens real state or alters the schema.

The existing shared host tree stays `/bank/commons/live`; no production data
transfer or restore from an old archive is necessary. Record current per-path
owners and actual CT UID/GID mapping, fence access, reject links/special files,
then change only the verified tree's ownership to the destination user. Never
assume `100000 + uid` without checking idmaps. Review mount/permissions so each
destination sees this same current tree and no unrelated history. Snapshot before
ownership changes; verify pre-start hashes and integrity again after transition.

Rollback repeats this procedure in reverse: stop/fence the **host**, snapshot
the latest state including post-cutover writes/captures, synchronize the latest
private pairing state while both displays are stopped, restore CT mapped
ownership, exact Live pointer and existing bind mapping, then start only CT's
world and restore its prior scoped Caddy/TV and Sunshine routes. Never restore
the December 10 DB snapshot over new writes. Keep host writer masked and CT
shared services running. The old GameCube release remains a historical artifact,
not the rollback runtime. No automatic fallback on a failed start/auth check.

## Supervisor verification checklist

- **Blocked** until provenance, exact Sunshine artifact hash, all licenses,
  package transaction, resource headroom and Atlas registry are reviewed. Measure
  one real stream's CPU/RAM and leave capacity for unrelated host services.
- **Blocked** until a real sanitized live bundle is independently pinned and
  full runtime/Web/art/original-manifest hashes match before/after staging.
- **Proposed**: exercise preparation and rollback on disposable state/ports;
  verify physical CT/host fences separately, startup/reboot fencing and ownership
  transitions. Inject a failure after each fence/checkpoint/ownership/start step;
  confirm no second writer and no historical DB restoration. Rehearse existing
  snapshot helper on target filesystem (runner `cp -a` preservation is Blocked).
- **Unknown**: AMD VAAPI H.264 and HEVC on this host stack, real Sway capture,
  PipeWire/Pulse monitor/audio, actual Chromium page and authenticated WebSocket,
  controller hotplug/reconnect and physical input denial. Hardware existence and
  prior CT checks are not native-host acceptance.
- **Unknown**: namespace IP allocation/topology. Prove stream process emits only
  the reserved /32; ordinary host and CT accounts cannot use it; source-spoofed
  header requests still fail. Verify LAN reachability and off-LAN TCP/UDP denial.
- **Proposed** auth matrix: launcher from namespace succeeds; player/session and
  world socket require opaque cookie; no-cookie world fails; wrong Origin fails;
  forged Remote-User/proxy/TV headers from host .4, CT .214 and normal LAN fail;
  namespace non-TV route still uses Authelia; four authorized residents pass
  HTTP and WS through both origins; outsider denied; public /tv never bypasses;
  direct host world blocked; Sunshine pinned TLS and DNS pass. Use real browser
  plus protocol clients. Keep proxy keys/session cookies out of shared evidence.
- **Unknown**: actual existing paired Apple TV/Moonlight client target update,
  1080p stream in each supported hardware codec, controller movement/look/menu,
  audio, disconnect/reconnect, phone pairing and return/switch flow. Record exact
  client/controller/device. If unavailable, explicitly keep physical acceptance
  pending and do not mark migration fully Verified.
- **Proposed**: compare CT108 non-3D unit/socket/mount inventory before/after,
  keep CT onboot and reachable, retain rollback release/configs and private
  checkpoints. No Matrix installation. Disable only obsolete named hotplug hooks
  after native input acceptance. Supervisor independently accepts before cutover.

Run offline checks: `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s
deploy/host-return -p 'test_*.py' -v`. Test fixtures contain no live content.
