# Workshop and deployment

## Live Founding Hall

[Current state](../CURRENT-STATE.md) identifies the verified GameCube checkout, service and artifact. [README](../../README.md) describes standalone development and the checked-in systemd/Caddy examples. Use a separate directory, database, asset namespace and port for rehearsals. Keep the SQLite backup and pinned web export together with an event watermark and commit or equivalent independent proof; verify restoration on disposable storage. [Event logging and checkpoints](../EVENT-LOGGING.md)

## Proposed shared workshop

Use an unprivileged Fedora 44 Minimal Proxmox LXC called `commons-workshop` on GameCube. `pct` and existing containers were visible in the reconciliation, but this workshop was absent from the inventory. Confirm the template, storage, network, build prerequisites and the intended resources. Use native systemd for the Godot build tooling and Node service. Use Podman/Quadlet when a real OCI dependency earns it and rootless compatibility is proven.

| Identity | Workshop account |
|---|---|
| James | `raskal` |
| Stephen | `silvratik` |
| Debug | `debug` |
| Skye | `skye` |

Verify matching LLDAP subjects and game-account bindings individually. Use per-user SSH public keys, homes and worktrees, with a shared project group and scoped directories. Record key revocation and console recovery before turning off workshop password/root login. Keep the workstation path phone-friendly through GitHub for text/docs, and provide a repeatable build path for Godot and bulk assets. James’s host-root authorization covers current administration. Participant access belongs inside the workshop with the agreed scope and their own credentials.

Use `/bank/commons/workshop` for staged assets, drafts and rehearsal state. Keep production secrets, live data and root-private `/bank/commons/history` outside participant storage. Verify bind-mount UID/GID/ACL mapping and backup coverage, then prove an isolated restore. Use a reachable private network or VPN for SSH. Track workshop, storage and identity in [COM-workshop, COM-storage and COM-identity](../EXECUTION-PLAN.md#p1--independent-preparation-lanes-start-together).

## Dolphin

Dolphin and Incus are future planning. Build workshop provisioning so the image, data, ACLs and configuration can be recreated, verified and migrated independently. Plan UID/GID and mount mapping, networking, data transfer, backup/restore and a tested cutover when Dolphin is ready. The next garden import and a combined Godot review can proceed on GameCube.
