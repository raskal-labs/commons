# Working on Commons

- Read [engine and architecture decision](docs/ENGINE-ARCHITECTURE.md) before implementation; it supersedes inconsistent earlier renderer sequencing.
- Start with [scope](docs/SCOPE.md), [design decisions](docs/DECISIONS.md), [roadmap and tasks](docs/ROADMAP.md), and [the Atlas project profile](PROJECT.yaml). Keep the README's “One stone, one step” principle.
- Read the [founding avatar and profile handoff](docs/CODEX-HANDOFF.md#founding-player-avatars--2026-12-01) before reconciling the character branch or registering avatar assets in Gallery.
- Identify the target before changing code. The repository contains Godot Founding Hall. The live checkout was last observed detached at `e5094a5`; actual running build revision must be checked. Stephen’s Three.js 0.3.1 release is a separate reference with two rooms. Check the actual deployment and branch before runtime work.
- Follow the canonical execution queue in docs/ROADMAP.md. Preserve Steve’s active garden environment and integrate its revisions incrementally. Host root is authorized for current administration; workshop accounts are separate and scoped.
- Build and verify the smallest slice that someone can experience. Use `npm ci`, `npm test`, and `npm run build:web` for the Godot web project. Use the matching Godot export templates. Test prototypes and migrations with a disposable database. Record the physical device and browser when it was actually used.
- Preserve stable room and object IDs, authored layout data, exact asset revisions, and capture provenance when importing or changing room data. Keep authoring sources recoverable. Respect the reference artwork and documented credits.
- The live database, capture images, credentials, and private journals stay outside Git. Keep experimental draft work separate from published room revisions. Preserve private material and scope what AI accounts or generation services receive.
- Use the repo to record material decisions and evidence. Use the project status labels Mentioned, Proposed, In Progress, Verified, Blocked, and Unknown. In Atlas-facing updates, record the time the work happened and the source that supports it.
