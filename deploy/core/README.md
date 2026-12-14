# CT108 Commons Core candidate runbook

**Preparation only. Do not execute installation steps in this worker.**
Authority: [owning spec](../../docs/COMMONS-CORE.md), ATLAS-CODEX-01.
Supervisor/Debug performs a separately reviewed cutover. Nothing here authorizes
changes to CT108, CT102/Caddy, CT137, Proxmox, mounts, host state or credentials.
Existing `/bank/commons/live`, production DB, Garden, display and current
Copyparty are untouched. Templates contain unresolved tokens intentionally.

## 1. Supervisor preflight gates

1. Independently accept the existing world migration and host-return cutover;
   preserve its receipt and rollback. CT108 is still live in the supplied evidence.
2. Approve the permanent Matrix identity domain, DNS ownership and endpoint names.
   Changing `server_name` later requires identity migration; do not test with a
   real proposed domain. Use `core.invalid` in a disposable environment.
3. Confirm four account-to-person/runtime bindings and recovery custodians. Approve
   Lounge/Workshop membership and room-admin rights. Suggested: James/Stephen
   room moderators; Debug/Skye ordinary members. All four homeserver accounts
   non-admin; a separate human-operated provisioning admin is optional and private.
4. Verify LAN/VPN reachability from each actual client, TLS CA installation (the
   existing sovereign CA is not automatically trusted by phones/SDKs), and trusted
   Caddy-to-CT108 network. No `curl -k`, TLS bypass or interactive Authelia challenge
   on client APIs/WebDAV. Do not publish WAN routes as a workaround.
5. Approve independent mounts: host `/bank/commons/matrix` → CT108
   `/var/lib/commons-matrix`; host `/bank/commons/shared` → `/srv/commons-shared`.
   Do not mount all `/bank`, other volumes, home directories or the existing live
   path. Confirm unprivileged UID/GID mapping and root-private backup destination.
6. Require a dedicated dataset/project/filesystem with a **5 GiB hard shared-data
   quota**, plus measured inode and snapshot reserve. Copyparty `vmaxb` is advisory.
   Prove hard enforcement under concurrent streaming uploads and WebDAV overwrite.
   Do not start when a mount is absent or quota evidence is missing. Backups and
   snapshots live outside the served tree, never as browsable `.snapshots`.
7. Measure available RAM/disk after cutover on the stated 4 CPU/4 GiB/16 GiB root/
   512 MiB swap CT. Reserve separate capacity for Postgres, Matrix media, WAL,
   index, journal and backups; shared 5 GiB is not a Matrix DB/media quota. Suggested
   bounded resources in templates need load/low-space testing. Storage growth or
   insufficient headroom is a stop condition, not a reason to alter the live world.

`python3 deploy/core/check-preflight.py deploy/core/release-evidence.json` checks
record completeness only; it intentionally reports Blocked. It never installs or
grants permission. Even a complete synthetic record does not prove real gates.
Retain reviewer identity, timestamp and evidence refs privately for each gate.

## 2. Acquire and pin outside this worker

In a supervisor-approved disposable Debian 13 amd64 staging machine, inspect the
official release links in `release-evidence.json`. Never install `latest`. If CT
architecture differs, stop and choose supported artifacts explicitly. Stage:

- Matrix.org stable `trixie main`, scoped with
  `signed-by=/usr/share/keyrings/matrix-org-archive-keyring.gpg`; no global apt key.
  Official documentation gives fingerprint
  `AAF9AE843A7584B5A3E4CD2BCF45A512DE2DA058`. Download the key as inert data,
  inspect `gpg --show-keys --with-fingerprint`, and independently authenticate it
  against a second trusted channel. Do not trust a key solely because it was
  downloaded beside a package. Stop if the fingerprint or release metadata differs.
- Record verified InRelease signing identity, repository URL/suite/architecture,
  exact `matrix-synapse-py3` Debian version and SHA256 from authenticated Packages;
  hash the `.deb` and dependencies. Do the same for Debian `postgresql-17`, client,
  Python and required runtime packages. Apt packages rely on signed repository
  metadata, not an assumed individual `.deb` signature. No `trusted=yes`, unsigned
  repo, prerelease channel or unattended release tracking.
- Download Element and Copyparty only into disposable staging. Authenticate
  signatures/checksums using separately trusted signing material; if no verifiable
  publisher signature exists, record that gap and require supervisor review of a
  pinned source/build and its provenance. A locally calculated hash alone does not
  authenticate upstream. Review archive paths, symlinks, exact licences/notices,
  optional bundled assets and dependency closure before extraction.
- Vendor the Rust SDK closure and produce a reviewed Cargo.lock with checksums,
  MSRV/toolchain pin and transitive notices. `Cargo.toml` is only a candidate; no
  lock was generated and no compile is claimed. Review every candidate version
  against security advisories. Build later using `cargo build --offline --locked`
  from the approved vendor tree, not network resolution in the worker.

Fill exact artifact versions, SHA256s, provenance and licence evidence in a new
reviewed evidence revision. Preserve old evidence. Test the exact candidate stack
in disposable CT/storage; do not claim Debian/SDK compatibility from docs alone.

## 3. Idempotent installation sequence (Debug only, after gates)

This is a state-aware manual procedure, not a paste-and-run installer. Before
each step record existing state; repeated execution verifies and skips identical
state. Any conflicting owner, path, version, mount or content stops the procedure.
Never repair a mismatch by deleting data, resetting keys or overwriting a config.

1. Fence access. Capture private pre-change configs, firewall/registry hashes,
   package manifest and a restorable CT checkpoint after the separate cutover.
   Inspect service/port/cluster/user-name collisions. Do not touch existing
   Copyparty or disable another service. Prevent package postinst auto-start in
   the disposable install rehearsal, and use a reviewed scoped service mask for
   first real install. Never replace a global host policy without preserving it.
2. Verify repository/key metadata, then install **exact** reviewed Debian package
   revisions, e.g. `apt-get install matrix-synapse-py3=EXACT postgresql-17=EXACT`.
   Include exact dependency closure in the release manifest and simulate apt first.
   Retain reviewed apt preferences for those versions; repeat with identical
   versions is a no-op. No blind upgrade/downgrade. Do not enable the service yet.
3. Create dedicated `matrix-synapse` (package), `commons-files`, `commons-element`
   system identities with no login and no membership granting access to the live
   world. Verify existing users' attributes before reuse. Mount the approved
   datasets with correct mapped ownership and mode 0700; create mountpoint
   sentinels/conditions. Matrix subdirs: `postgres`, `media`, `keys`; no shared
   credential directory or shared access to Matrix storage.
4. Provision a **new dedicated** PostgreSQL 17 cluster with data under
   `/var/lib/commons-matrix/postgres` and UTF8/C locale. Review Debian auto-created
   cluster behavior in staging; do not repoint or reuse a cluster that contains
   unrelated data. Configure `postgresql.conf.fragment` and an exact app-only
   SCRAM pg_hba rule plus local admin peer. Use `templates/postgres.sql` only
   after checking role/database absence. On rerun query role attributes, DB owner,
   encoding and locale and skip unchanged creation. Stop on any discrepancy.
   Set the DB password using `psql` interactive `\password commons_synapse`;
   put the same secret in the private Synapse config. Never pass it in argv/logs.
   Apply `commons-postgresql-override.conf` only to the new dedicated cluster;
   missing persistence must also prevent PostgreSQL from starting on bare root.
5. Generate Synapse keys **once** using the pinned package's generator in an empty
   private staging directory with the accepted domain. Preserve its signing key;
   never regenerate on repeat/restart. Use `homeserver.yaml.in` as the single
   canonical config; retain package-generated config privately for provenance but
   don't load its default SQLite/listeners. Replace tokens privately with proper
   YAML quoting, independent strong DB/macaroons/form/registration secrets; no
   credentials in Git. Validate no `__TOKEN__` remains. Config/registration secret:
   root:matrix-synapse 0640; private directories 0750 or tighter. Do not print them.
6. Review installed package service paths before installing the override; its
   `/opt/venvs/matrix-synapse/bin/python` is package-layout dependent. Set exact
   dependencies on the dedicated PG cluster unit. Validate with that Python:
   `python -m synapse.config -c /etc/commons-core/homeserver.yaml` (not system
   Python if the package has a venv). Review supported options/warnings at the
   pinned version; unknown ignored YAML options are a failure. No metrics,
   federation listener, URL previews, push gateway, TURN or external key servers.
7. Stage the verified Copyparty artifact at the immutable `/opt/commons-core/
   copyparty/` release path. Build a **minimal dedicated read-only runtime root**
   at `/var/lib/commons-files-root` from reviewed Debian Python runtime files,
   required libraries, minimal UID/NSS data and empty bind destinations. Do not
   copy the host `/etc`, home, bank or private files. The service template binds
   only its config/code and its shared/index directories into that root. Verify
   the chroot Python resolves runtime libraries, UID and tmp correctly; failure
   blocks startup. No package manager or shell needed inside this runtime root.
   `ProtectSystem` alone would still allow broad reads; the minimal root is
   required. Reject symlinks/special files/nested mounts in the shared tree at
   intake and disallow external local writers; Copyparty's xdev/xvol flags are
   supplementary, not a security boundary. Do not enable FTP/SFTP/SMB/zeroconf.
8. Render `copyparty.conf.in` privately (root:commons-files 0640), using independent
   long random **distinct** passwords. `usernames` enforces the name/password pair;
   no `*`, IdP headers or anonymous permissions. rwmd permits overwrite, move and
   delete for all four; confirm this with owners and restore snapshots first.
   `daw` allows in-place WebDAV overwrite. Keep index under `/var/lib/commons-
   copyparty`, unserved and backed up. Validate option names using exact release
   help and isolated startup; no syntax compatibility has been demonstrated here.
9. Extract the exact Element static release into `/srv/commons-element/RELEASE`,
   verify its manifest and no escaping symlinks, render `config.json`, root-own
   files read-only to `commons-element`. Atomically select `current` only if the
   target manifest is approved. A repeat with identical hash is a no-op. Start
   the static candidate service behind CT102; there are no credentials in this
   tree. Python static serving is a minimal private candidate; capacity/test
   behavior must pass the four-client check before adoption.
10. Prepare a Caddy diff in the **infra repository by its owner**, using the
    registry candidate and template. Keep the existing TLS issuer profile and
    existing routes; merge client discovery into the identity-domain site once.
    The standalone template cannot replace that site. No server discovery record,
    federation/key/admin route or blanket auth exception. Discovery JSON contains
    only the Matrix base URL, Content-Type JSON and CORS `*`. Preserve Matrix
    Authorization and WebDAV Basic auth; strip untrusted identity headers.
    Only modern authenticated media under `/_matrix/client/v1/media` is routed;
    legacy `/_matrix/media/*` is denied. Test the pinned clients against this
    restriction. Resolve `__APPROVED_TLS_SNIPPET__` to the actual reviewed infra
    snippet; never fall through to an unintended public/default ACME issuer.
11. Supervisor sets scoped network policy: only CT102 `10.64.0.202` may connect to
    CT108 TCP 8008/3924/8088; PostgreSQL loopback only; no 8448 listener. CT102
    accepts these domains only from reviewed private LAN/VPN CIDRs (do not assume
    a broad network number is a trusted-client list). If proxy/load-balancer
    chains exist, separately review client-IP handling; don't trust client-supplied
    forwarded headers. Deny Matrix outbound federation with app policy plus an
    applicable process/network egress rule; do not firewall the whole live CT.
    Allow no arbitrary egress from the file/static services. Prove actual rules in
    disposable rehearsal; no nftables host replacement is supplied here.
12. Compare effective configs, mounts, quota, service ownership and pinned bytes.
    Run all acceptance checks below. `/etc/commons-core/APPROVED` is an explicit
    supervisor-created operational gate after review, not a worker-created file
    or a substitute for a receipt. Remove initial service mask only at authorized
    start. Enable units only after the isolated and local authenticated checks.
    Record effective units and private hashes; never repeat key/account creation
    automatically. No unit for an inference agent is included.

## 4. Admin-only provisioning and rooms

Native Matrix auth initially; no SSO integration or assumed LLDAP mapping.
Use the pinned package's `register_new_matrix_user --help` and local shared-secret
provisioning route from CT108 only (never proxy `/_synapse/admin/*`). Use interactive
password entry; provision four ordinary non-admin users with the approved local
names. Query admin user state first on repeat; if present, verify identity and skip.
Do not reset passwords or generate new device sessions as an idempotency shortcut.
Keep registration secret root-private, with access limited to Synapse/admin owner;
no worker or AI runtime gets it. Public `/register` must reject unprivileged
creation with registration disabled, even though admin provisioning is possible.

Create Lounge and Workshop once, record exact room IDs privately. Use private
visibility, `m.room.join_rules=invite`, `m.room.history_visibility=joined`,
`m.room.guest_access=forbidden`, `m.room.encryption.algorithm=m.megolm.v1.aes-sha2`
at creation, and `creation_content: {"m.federate": false}`. Use no public aliases
or room-directory publication. Invite exactly four approved identities. Review
power levels so only human moderators can invite, change state or permissions;
Debug/Skye must not invite an outsider or disable a boundary. Never trust UI hiding
as server authorization. Repeat queries compare room state and IDs, not new rooms.

For revocation: remove room membership/ban if appropriate, deactivate the Matrix
account and invalidate every token/device using reviewed admin procedures; stop
that identity's invoked runtime. Test old password and bearer token denial.
Remove/rotate only the corresponding Copyparty credential and restart its instance,
then test old cookie/session/Basic credentials fail. If old sessions survive,
deployment is blocked until a supported scoped invalidation is proved. Other
three identities must continue to work. Revocation cannot erase previously read
messages/files or keys. Rotate future room sessions and restore permissions first.

## 5. SDK fixture and runtime boundary

`sdk-client/` is uncompiled candidate source against Matrix Rust SDK 0.20.0, not an
installed dependency or working agent claim. Two independent OS users/private dirs
are mandatory: `/var/lib/commons-agents/debug` and `/var/lib/commons-agents/skye`,
0700 each; no shared device, access token, crypto SQLite or store passphrase.
Run one operation at a time under `umask 077`, with a supervisor-reviewed job file,
fixed actor/homeserver/user/room and no symlinks. Private files are `store-passphrase`,
one-use `initial-password`, `session.json`, `sdk-store/`, `recovery-passphrase` and
encrypted `room-keys.txt`. Mode 0600, backups never on Copyparty. A process lock or
operator fencing is required; the candidate is not a concurrent daemon.

In a disposable HTTPS Matrix environment using `core.invalid`, generate synthetic
accounts only; copy `fixtures/sdk-job.example.json` per identity and replace the
room ID/private path. Pin and compile offline after acquisition approval. Candidate
operations: `PRIVATE_JOB.json sync`, `send` (body on stdin), `export`, `import`.
The entire invocation is bounded at 90 seconds and HTTP retry count is zero.
Capture exit status and sentinel counts without logging plaintext/tokens. It
rejects HTTP, mismatched actor/account, unencrypted rooms and sending to unverified
devices. A missing session with an existing store requires explicit recovery.

Encryption/recovery acceptance fixture (all **Unknown** until executed):

1. Human test Element client creates encrypted room and invites both SDK users.
   Use a separately reviewed upstream SDK verification example/tool to accept
   invites and perform SAS/cross-signing: the narrow candidate deliberately has
   no verification UI or auto-trust. Verify actual fingerprints out of band.
   Initial sync may be needed to discover devices/keys; invoke manually. Record
   exact device IDs privately. Never bypass verification to make send pass.
2. Send unique synthetic sentinel A from each SDK to Element and the other SDK;
   use `expected_fixture_body` in each private fixture job for receive matching.
   Verify raw homeserver timeline event is `m.room.encrypted` with no body leak.
   A send success alone does not demonstrate recipient decryption. Include a new
   unverified device and assert fail-closed send, then verify and retest manually.
3. Stop both processes; repeat sync with unchanged dirs and assert same device IDs
   and successful decryption of sentinel B. Test separate directories cannot read
   each other's session or keys at OS level. Broken/missing key/passphrase/session
   must fail without silently replacing a device or falling back to cleartext.
4. Export room keys with independent strong recovery passphrases. Archive session,
   SQLite stores and encrypted exports while processes are stopped, keep export
   passphrases in a different private secret store. Restore a **copy** to a new
   isolated directory under the same identity with original store key; confirm
   old ciphertext decrypts. Wrong passphrase/corrupt export must fail.
5. Also test fresh-device recovery from encrypted key export: provision a new
   synthetic session for the same account in a fresh isolated directory, import,
   then fetch historical sentinel by event ID with a reviewed SDK event/decrypt
   probe (initial sync is not a complete history reader). Confirm actual historical
   decryption. Do not clone a device into two concurrent runners. Client-side room
   key exports are distinct from Element secret-storage/cross-signing recovery;
   demonstrate human Element recovery separately. The candidate does not implement
   account-wide secret storage or server-side encrypted key-backup management.

Never store production recovery material in a test job. Failure of the SDK build,
verification or recovery fixture blocks declaring four-party encrypted messaging
operational. Humans may review transport separately but that does not accept the
SDK participation criterion. No provider credentials, model runtime, hosted
ChatGPT memory, autonomous loop, tools or personal archive integration is supplied.

## 6. Access and operational acceptance matrix

Execute on disposable fixtures first, then separately authorized real endpoints.
Preserve status codes, sanitized assertions, release hash, timestamp, environment,
account role and actual browser/OS/device. No real device tested in this worker.

| Test | James | Stephen | Debug | Skye | outsider / anonymous |
|---|---|---|---|---|---|
| Password login / authorized sync | allow | allow | allow | allow | deny invalid creds/token; anonymous sync 401 |
| Lounge/Workshop invited joined history | decrypt | decrypt | decrypt SDK | decrypt SDK | cannot join/read/send/media |
| Public registration / admin API | deny | deny | deny | deny | deny |
| Invite/change ACL as ordinary member | according to approved moderator role | same | deny | deny | deny |
| File browser login, list shared | allow | allow | allow | allow | no listing or bytes |
| File unique PUT + GET SHA256 match | allow | allow | allow | allow | deny upload/download |
| Authenticated WebDAV PROPFIND/GET/PUT/MOVE/DELETE | allow | allow | allow | allow | 401/403/404, never success/data |
| Read another volume, traversal, symlink fixture | deny | deny | deny | deny | deny |
| Revoke one identity, old cookie/token and Basic | deny target; others retain access | same | same | same | deny |

CLI: use `curl --netrc-file PRIVATE_NETRC --fail-with-body` with mode-0600 netrc,
`--upload-file SYNTHETIC_FILE https://SHARED/shared/unique.bin`, authenticated GET
and `-X PROPFIND -H 'Depth: 1'`. Hash downloaded bytes. Never embed passwords in a
URL/argv or paste token-bearing responses into Git. A legitimate WebDAV 207 is
expected only for authenticated PROPFIND; parse multistatus and test denied child
resources, not status alone. Test incorrect name/correct other-user password too.

Test outsider/anonymous GET against **known existing** filenames, thumbnail,
archive, search/index and media URLs as well as directory listings. Test encoded
`..`, absolute paths, `/bank`, private DB, other volume paths, archive extraction
and safe symlink sentinels pointing outside shared. No bytes or listings from the
sentinel may escape. Verify process mount view contains no live/private host data.
Use throwaway sentinels, never real private paths as probes. For Matrix, test
outsider local account without invitations as well as an invalid bearer token;
an invited member's media must require authorized access. Verify no room-directory
or profile leak. Confirm Matrix Authorization is preserved through the edge.

Network/TLS: trusted `/.well-known/matrix/client` on identity domain returns exact
base URL, JSON and CORS; Element config matches. `/_matrix/client/versions` 200
without proxy login/redirect; unauthenticated `/v3/sync` 401; public registration
denied; `/_synapse/admin/*`, `/_matrix/federation/*`, `/_matrix/key/*` denied at
edge; no 8448 listener; direct backend forbidden from clients other than CT102.
Test outside private CIDRs is denied even with a valid account, then test remote
VPN clients with real CA trust. Inspect effective federation whitelist and attempt
a disposable remote join/send, with no outgoing federation observed. Check
network policy on restart. Do not probe external real homeservers.

Quota: upload over hard quota using parallel streaming PUTs and browser resumable
uploads; assert bounded disk use, explicit failure, clean partials and intact prior
data. Test overwrite, many small files/inodes, index growth, root/Matrix low-space,
restart while upload is incomplete and a missing mount. Shared service must not
start on bare mountpoint. Restart CT/services in disposable environment: same
accounts, DB rows, room IDs, device IDs and file hashes, no world-service impact.

## 7. Private backup, restore and rollback

Before/after each accepted mutation record operator, UTC, exact pinned release,
config hashes (private for secret-bearing files), DB schema/PG major, mounts/quota,
room/device IDs privately, checkpoint ID and any history coverage gap. Backups
are encrypted, access restricted and held on an independent storage target; keys
live separately. Owners must choose recovery custodians, retention, off-host target,
RPO/RTO and deletion/redaction policy before opening writes. Suggested daily backup
and pre-change snapshot require owner confirmation; no automatic deletion policy.

Consistent checkpoint procedure (repeatable with a **new** immutable ID each time):

1. Fence ingress/writes for these services; stop SDKs, Synapse and Copyparty. Keep
   PostgreSQL running for a logical `pg_dump --format=custom commons_synapse` with
   a matching PG17 client. Record `pg_dump` version and DB encoding/locale; archive
   required role attributes privately (`pg_dumpall --globals-only` only on the
   dedicated cluster, because role secrets are sensitive). A filesystem PG backup
   is valid only with PostgreSQL stopped or a proper PG backup/PITR procedure;
   never blind-copy a running data directory or omit WAL.
2. While writers remain stopped, snapshot/copy the shared dataset, Copyparty index
   and config; copy Matrix media, signing key, config and all secrets, exact Element
   release/config, service/edge diffs and manifests. Capture every SDK private store,
   session and encrypted key export separately by identity. Storage snapshot alone
   is not an independent backup. Hash manifest/files, encrypt archive and transfer
   to approved off-host private target; verify decrypted hashes on an isolated copy.
3. Restore to fresh disposable destinations with no production DNS/network access.
   Create dedicated PG17 role/DB with same locale/owner, `pg_restore --exit-on-error
   --no-owner --role=commons_synapse` using a suitable restore admin, then grant only
   required app access. Never restore into existing production DB. Restore matching
   media/config/signing key, file index, ownership, quota and separate SDK stores.
   Use archived binaries/dependency closure and trusted test certificates.
4. Verify DB consistency and expected synthetic rows, files/hashes, room IDs/history,
   media authorization and actual E2EE historical decryption, client login and all
   denial tests. Restart twice; verify no key/device regeneration. Record actual
   recovery time, byte counts, backup hash and isolated target. Database restore
   alone cannot recover encrypted messages without client keys. Server signing
   keys and account/device crypto keys serve different purposes; preserve both.

Rollback before opening writes: restore scoped Caddy/registry diffs and units to
their pre-change content, disable only new candidate services, retain private
candidate data/checkpoints. Do not uninstall common dependencies or delete mounts,
users, datasets or the existing live system. Repeated rollback verifies hashes and
already-stopped state, then skips; conflicts stop for supervisor resolution.

Rollback after writes or a Synapse schema upgrade: fence these services, take a
new checkpoint of current data/history, then restore the **matching** previous
release/config and consistent DB/media/client state from an accepted checkpoint
into fresh destinations. A binary downgrade against an upgraded DB is unsafe.
Keep all post-checkpoint messages/files separately, record lost interval and
reconcile authorization before reopening; do not silently erase participant work.
CT108 world migration rollback remains owned by its separate receipt. Fail closed
if auth/TLS/domain/keys/quota evidence is missing. No live rollback is performed here.
