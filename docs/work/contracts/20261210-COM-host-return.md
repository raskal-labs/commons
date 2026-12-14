# Host return preparation preflight · 10 December Pacific

The [work-order JSON](20261210-COM-host-return.json) is authoritative.
**In Progress** for independent supervisor acceptance; no live cutover authorized
to the worker. The [operator kit](../../../deploy/host-return/README.md) owns
native configuration and the state/identity preservation sequence.

Research preflight: **Adapt** existing `deploy/lxc` templates, **Reference**
`rollback-tv.py` for idle/fence/current-state preservation, **Adopt** the existing
`live-snapshot.sh` interface without importing upstream code, and **Build** a
small offline stdlib Python stage/plan tool. Existing source and the supplied
sanitized supervisor preflight suffice for this bounded preparation. No package,
framework, addon or new world mechanic is introduced. No network acquisition.

Candidate versions/origins are in [packages.json](../../../deploy/host-return/packages.json).
References for supervisor provenance review: official Sunshine project
`https://github.com/LizardByte/Sunshine`, Debian packages
`https://packages.debian.org/trixie/sway`, `https://packages.debian.org/trixie/pipewire`,
and Chromium security repository from the supplied preflight. These URLs were
not browsed and do not establish host compatibility or licensing. Exact Sunshine
artifact SHA256, all pinned package licenses/notices and full dependency review
remain **Blocked** until supervisor verification; no third-party source imported.

Rejected approach: extending the failed CT108 input-device bridge or trusting
all traffic from host .4. Proposed scoped alternative is a native unprivileged
stream process with a dedicated network namespace and independently reserved
LAN address. New privileged provisioning is an operator plan only; no namespace
is created by the worker. This reuses existing backend proxy/key/origin and TV
cookie authority without changing code or public authentication. Network topology
and real host input need independent rehearsal before any route changes.

Compatibility risks: native package provenance/capabilities, namespace/macvlan
topology, host resource budget, actual DRM group ownership, vendor udev/ACL rules,
matching private certificate/pair state, copied Chromium profile compatibility,
real audio/capture/input and both HTTP/WebSocket auth boundaries. **Unknown**
until measured on the target. Full Atlas registry was not supplied in assigned
source; the supervisor must reconcile it before integration. No claim of physical
client acceptance from documentation. CT108 remains available for inventoried
non-3D shared services; Matrix is excluded.
