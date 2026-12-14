# Working on Commons

- Start at the [documentation index](docs/README.md) and check [current state](docs/CURRENT-STATE.md) before selecting a branch. [EXECUTION-PLAN.md](docs/EXECUTION-PLAN.md) is the canonical task queue. Use the [handoff](docs/CODEX-HANDOFF.md) for the review branch and avatar asset paths.
- Preserve Stephen’s active garden and the live GameCube checkout. In new review checkouts use disposable SQLite and capture directories. Use Node 22.16 or later, the Godot version in the README with matching export templates, and the repository’s tests and build.
- Preserve stable IDs, authorship, exact asset revisions and manifests. Secure private profiles, live database, captures, credentials and logs outside Git. See [event logging](docs/EVENT-LOGGING.md) for audited mutations and restorable checkpoints.
- Finish the smallest playable slice. Record commit, tested environment, actual devices and any remaining blockers. Use Mentioned, Proposed, In Progress, Verified, Blocked and Unknown for task status. Update the owning spec and [decisions](docs/DECISIONS.md) when requirements change.

- Before implementing conventional mechanics, review [upstream reuse policy and candidate register](docs/UPSTREAM-REUSE.md). Include a proportional research preflight and rationale in new contracts; verify licenses and pinned versions, prototype in isolation, and preserve existing authority and offline runner boundaries. Never install unapproved dependencies or claim compatibility from upstream docs alone.

- Canonical development checkout: /lab/commons on main. Shared offline toolchain: /lab/commons-toolchain. Create isolated worktrees only for bounded active contracts, then reconcile, preserve unique work and retire after independent acceptance. Preserve historical commits and unique material in a verified recoverable archive before retiring obsolete local branches; do not use old worktree paths as dependencies. See docs/work/20261214-COM-canonical-checkout.md.
