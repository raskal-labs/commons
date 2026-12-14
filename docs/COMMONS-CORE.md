# Commons Core phase 1 — source preparation

Owning spec for **ATLAS-CODEX-01 / COM-core-20261210**, 10 December 2026.
**In Progress** for supervisor review; live deployment **Blocked**. This source
bundle is separate from the world migration, Garden, and newer art/runtime work.
The [runbook](../deploy/core/README.md), [candidate evidence](../deploy/core/release-evidence.json)
and [receipt](work/receipts/20261210-COM-core.md) define the handoff.

James requested private messaging and a shared file/joint-project space for James,
Stephen, Debug and Skye in CT108. Debug owns deployment after accepted world
migration and host-return cutover. This worker prepares source and disposable
checks only, with no installation, provisioning, live reads, escalation, commits,
pushes, deployment, additional agents or writes outside the assigned workspace.
The supervisor owns integration and independent acceptance. The bounded run is
limited to 1800 seconds, without automatic retries.

## Scope and authority

Reuse Synapse with PostgreSQL, pinned Element Web, and an independent Copyparty
instance. Four separately revocable native accounts; no federation or public
registration. Matrix rooms Lounge and Workshop are invite-only and encrypted
from creation. Files are a separate authenticated shared volume; a file link in
an encrypted room does not encrypt the underlying file. No world authority,
identity mappings, existing account IDs, private agent archives or live paths
are changed. No custom frontend, Git host, coordinator, Commons API, 3D bridge,
voice/RTC, MAS deployment or autonomous conversation is included.

Proposed identities are `raskal` (James), `silvratik` (Stephen), `debug`, `skye`.
Names alone do not establish permanent identity bindings. Supervisor must confirm
the permanent homeserver name **before initialization**: `rsk.al` is proposed,
not accepted. Endpoints proposed: `matrix.rsk.al`, `element.rsk.al`,
`shared.commons.rsk.al`. Private LAN/VPN access and client CA trust are gates;
DNS resolution alone does not prove either. Do not add Matrix discovery to an
existing domain without owner review of its current site.

## Research preflight and reuse decision

No existing Commons transport supplies durable private Matrix messaging or
scoped WebDAV. The Node world authority and its offline runner remain intact.
Godot-native APIs do not supply these services; spatial integration is deferred.
No upstream executable code or dependency has been imported or installed.

The supplied Atlas capability index and infra Caddy registry were consulted
read-only. Reuse the existing DevTools/DevKit execution ownership and infra route
owner; no new launcher, registry service, archive-acquisition layer or inference
provider is created. Preflight names the existing Copyparty CT137, while the
registry contains backend host 237; supervisor must reconcile that discrepancy
without this worker probing or changing either service.

| Capability | Candidate / decision | Status and evidence |
|---|---|---|
| Messaging server | Synapse / Adopt candidate | Proposed; official [Debian installation](https://element-hq.github.io/synapse/latest/setup/installation.html), [release v1.167.0](https://github.com/element-hq/synapse/releases/tag/v1.167.0). Source discovery only; exact signed package and licence closure not verified. |
| DB | Debian PostgreSQL 17 / Adopt candidate | Proposed; supervisor preflight and [Debian package](https://packages.debian.org/trixie/postgresql-17). Exact Debian revision, signed metadata and PG restore Unknown. |
| Human client | Element Web / Adopt candidate | Proposed; [v1.12.36](https://github.com/element-hq/element-web/releases/tag/v1.12.36). Static files only; complete release notices and integrity Unknown. |
| Shared files | Copyparty / Adopt candidate | Proposed; [v1.20.29](https://github.com/9001/copyparty/releases/tag/v1.20.29), [configuration example](https://github.com/9001/copyparty/blob/v1.20.29/docs/example.conf). Separate process, users and state; existing service is not an integration input. |
| Invoked SDK | Matrix Rust SDK / Build narrow adapter on Adopt candidate | Proposed; [matrix-sdk-0.20.0](https://github.com/matrix-org/matrix-rust-sdk/releases/tag/matrix-sdk-0.20.0), [client/store API](https://docs.rs/matrix-sdk/0.20.0/matrix_sdk/struct.ClientBuilder.html), [crypto API](https://docs.rs/matrix-sdk/0.20.0/matrix_sdk/encryption/struct.Encryption.html). Native SQLite device store; no JS browser-storage shim or legacy libolm dependency. Build and E2EE compatibility Unknown. |

Discovery was read-only on 10 December 2026. Release redirects are recorded as
observed candidate refs, not proof of release chronology, package availability,
signatures, support or security. Supervisor must inspect release dates and
advisories, pin exact artifacts and full hashes, verify exact licences and nested
notices (Element assets/fonts included), and stage an approved offline closure.
Matrix SDK is generally Apache-2.0, Copyparty generally MIT, PostgreSQL its own
licence; Synapse/Element licensing must be checked at selected distributions.
These general labels do not complete licence review. Nothing was copied from
upstream example code; local templates and adapter are original glue.

Rejected for this slice: full Matrix deployment frameworks and Docker/Kubernetes
add more services/privilege than needed in a 4 GiB CT; another file platform or
Git host duplicates existing capabilities; custom chat/file protocols create
avoidable maintenance. Matrix-nio was considered, but its documented native
libolm crypto dependency adds a separate legacy security review. Choose one
Rust SDK path for the candidate; no competing libraries are installed.

## Provider and runtime boundary

An account and persistent device store provide messaging transport. They do not
provide a model, tools, personal memory or active participation. The SDK candidate
accepts one operator-supplied message or performs one bounded sync/key operation.
It never calls a model provider, dispatches tools, polls unattended or turns a
room message into an instruction. Debug and Skye need independent runtime owners,
Unix accounts, secret stores, explicit provider credentials and scoped context
policies before actual inference is considered. Hosted ChatGPT conversation or
memory access is neither assumed nor implemented. Room content remains untrusted
input. No daemon/unit for AI conversation is provided.

## Acceptance boundary

Worker checks establish source/record behavior only. The supervisor must complete
the runbook's access, encryption, restore, restart and actual-client matrix before
marking any service Verified. All real accounts, quota enforcement, signed
packages, TLS, remote reachability, device verification and recovery remain
Blocked or Unknown until independently evidenced. Record versions, private
checkpoint IDs, test timestamps, tested devices and unresolved items without
publishing credentials, private content or backups. Any later live configuration,
provisioning, revocation or restore needs an attributed operational receipt and
before/after checkpoint under [event logging](EVENT-LOGGING.md); this adds no
world events and claims no historical messaging activity.
