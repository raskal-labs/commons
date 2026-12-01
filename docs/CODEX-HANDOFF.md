# Commons reconciliation handoff

**Proposed · for James and Steve to review**

Start with [scope](SCOPE.md), [decisions](DECISIONS.md), [roadmap](ROADMAP.md), and [AGENTS.md](../AGENTS.md). This handoff records James’s request to prepare a unified Godot build. It updates the earlier renderer experiment for this specific branch. The existing releases and the shared live world remain distinct sources of evidence.

## Architecture direction — 2026-12-01

Read [Engine and architecture decision](ENGINE-ARCHITECTURE.md) first. It supersedes inconsistent earlier Three.js-first sequencing. Continue Godot + Node/WebSocket/SQLite; consolidate the two rooms. Commons is for James, Steve, Debug and Skye only, with no public beta or external players. Follow the canonical [execution queue](ROADMAP.md#execution-order-and-outstanding-tasks-2026-12-01). Integrate the founder-avatar descendant of camera/character work and modern-controls with current main before implementation. Preserve the existing isolated rehearsal and production safeguards.

## Prompt to hand Codex

> Prepare a private Godot rehearsal branch for Commons that brings Founding Hall and Stephen’s Stonehenge Court into one project. Preserve the two source builds, source assets, stable IDs, and the known live deployment. Carry forward the existing camera and the founding avatars listed below, and scaffold notes, inventory capability checks, manifests, object state, and provenance using disposable fixtures. Create and test an isolated build. Leave new behaviours dormant by default and keep the current live service and its data outside the branch's verification. Read this handoff and deliver the report and review build together.
>
> In parallel, prepare a project-scoped asset inventory and Gallery registration plan, look for an existing Skye placard before proposing a model, and document a least-privilege workspace for James, Steve, Debug, and Skye. Review the infrastructure plan and flag specific decisions. Run production, access, Gallery, and public-facing changes only as authorised in a follow-up. Work in small reviewable steps.

## Verify the starting material

| Source | Reference and purpose |
|---|---|
| Godot Founding Hall | [Private repo](https://github.com/raskal-labs/commons). The last verified GameCube deployment was `0e3b281`, the [camera and inbox branch](https://github.com/raskal-labs/commons/tree/feature/capture-inbox). Recheck the active revision and default branch before working. |
| Stephen’s design and runtime | [Commons.zip, Three.js 0.3.1](https://chatgpt.com/library?file_id=libfile_77db5fffe4848191a62b1e9c78e06757&account_id=personal). Includes both rooms, the solo HTML, the assembled Blender scene, GLBs, authoring scripts, placements, and the licensed survey references. Verify the bundled checksums and retain the exact archive. |
| Spatial and object data | [Commons object registry](https://chatgpt.com/library?file_id=libfile_86ac459f4fcc8191a8c179fed6adc0fb&account_id=personal). Match exact asset revisions and preserve Stonehenge piece names, placements, existing seat IDs and the cutting ID. |
| Conversation concept | [Commons discussion capsule](https://chatgpt.com/library?file_id=libfile_a480c4bb572081919fec6e864f952786&account_id=personal). Use for broad Matrix intent. Keep individual identity sources and private memory outside shared or AI-generation inputs. |
| Review with Steve | [Illustrated proposal](https://chatgpt.com/library?file_id=libfile_2d8be8b75e9c81919d83a0c18605a2d3&account_id=personal). Discussion material. Check feedback before treating design proposals as approved. |

## Founding player avatars — 2026-12-01

**Verified in the review build.** Use [`feature/founder-avatars` at `dd4dd72`](https://github.com/raskal-labs/commons/tree/dd4dd7215d299a0a8026e4c8883e0efca9b467d9) as the avatar and character baseline when reconciling the unified build. It descends from `feature/character-persistence` at `e5094a5`, which already includes the camera work. Carry its avatar and profile changes forward together.

All paths are relative to the game repository root at that commit.

| Resident | Model ID | Editable body and first-person scenes under `client/assets/avatars/` | Gallery-ready exports under `assets/avatars/` |
|---|---|---|---|
| Steve, taller Bridge Officer | `bridge-officer` | `bridge-officer.tscn`, `bridge-officer-hands.tscn` | `bridge-officer.glb`, `bridge-officer-hands.glb` |
| James, shorter Flight Pilot | `flight-pilot` | `flight-pilot.tscn`, `flight-pilot-hands.tscn` | `flight-pilot.glb`, `flight-pilot-hands.glb` |

- `client/assets/avatars/catalog.json` is the model catalog. It records stable IDs, revision 1, eye heights, scale, paired scene and export paths, and source notes. `assets/avatars/preview.jpg` shows both finished avatars. The original references are `IMG_5436.jpeg` through `IMG_5439.jpeg` in the private Commons conversation.
- Preserve `client/avatar.gd`, `client/avatar_catalog.gd`, `client/first_person_hands.gd`, and the wiring in `client/world.gd`, `client/interface.gd` and `client/capture.gd`. The first-person camera uses the hands and sleeves. Selfie, debug and external tripod views render the full model.
- For the next Codex pass, register the four portable GLBs in the **Commons** Asset Gallery project, under **Avatars**. Use the stable model IDs and revision from the catalog, link each first-person asset to its body model, and check existing entries and hashes before creating records. Keep the editable sources in Git. Regenerate the GLBs with `godot --headless --path client --script ../tools/export-avatar-assets.gd` after editing the source scenes.
- Profile persistence and provisional bindings live in `server/characters.js` and `server/index.js`. The lobby exposes an editable display name, avatar, and palette. An authenticated owner currently opens slot zero. AI and human players use the same profile schema with separate authenticated identities. Keep directory usernames and stable character IDs out of peer-visible presence.
- GameCube activation is pending. The review branch includes provisional defaults. To link them during deployment, set `COMMONS_STEVE_ACCOUNT` and `COMMONS_JAMES_ACCOUNT` to the exact existing Authelia directory usernames in the service environment. A first binding preserves the existing character ID, pose, and chosen name. Use disposable SQLite for rehearsal.
- Five server tests passed. A local Chromium build verified both lobby selections, two-player presence, first-person rendering, and selfie upload. Physical-phone testing and Gallery registration are pending.

## Consolidation work

1. **Inventory and reference.** Compare the archives, deploy revision, and current repo. Map which renderer, layout, behaviour, and provenance each file represents. Record intended equivalents and unresolved choices. Both versions of Founding Hall are valuable reference points. Keep them as named references until James and Steve choose the combined hall’s authored layout. Do not replace either source.
2. **One project, two rooms.** Bring the existing hall and Stephen’s court into a single reviewable Godot project. Use the actual court assets and positions. Keep the full and compact sets, metre scale, Altar Stone datum, route, and four seat anchors. Preserve room IDs and map legacy aliases once. Write a short report on atmosphere, collision and touch navigation parity. A difference in materials, shadows, reflections, or layout becomes an explicit review item. Keep the current GameCube release untouched.
3. **Scaffold portable contracts.** Version room and asset manifests. Give catalog assets, immutable revisions, placed instances, actors, and sessions distinct identities. Keep authoring transforms, asset derivation, scene attachments, collision, affordance anchors and render quality as distinct fields. Map old IDs without silently equating objects from different hall layouts. Keep essential Godot choices in an adapter that consumes the shared model.
4. **State and provenance.** Start with SQLite and an isolated fixture. Keep authored room defaults in the manifest, only committed mutable overrides in the database, and transient visitor pose and occupancy in memory. For one committed edit, record actor, timestamp, previous and new values, and the resulting revision atomically. Demonstrate restoring a fixture. Preserve existing capture metadata and image references. Add table/API coverage for a text-only entry, optional image, read-back, and the future device entitlement. Keep participant and camera poses distinct. Do not run a migration against the live database during this pass.
5. **Camera, notes, and editing.** Reuse the existing player, selfie, debug and tripod cameras in the isolated build. Test both rooms under development controls. Scaffold the annotation lifecycle, a private capture destination, inventory capability checks, and one edit/checkpoint transaction. The device, authoring UI, visibility effects and publishing controls stay unavailable in ordinary play. Acceptance tests use explicit fixtures and temporary development switches. Matrix gets an identity-link and message adapter contract with fake credentials and fixtures. Keep world movement and object state on Commons. Treat Matrix as a future conversation surface.
6. **Render and package.** Preserve canonical asset scale, pivots, materials, sources and licences. Separate close-up model detail, visibility batching, and optional camera effects. Preserve collision and interaction anchors across visual variants. Compare matched cameras before proposing aggressive optimisation or expensive post-processing. Use a clean isolated web export, a native smoke check, and a visible side-by-side room review. Record actual browser/device coverage.

### Dormant scaffold acceptance

- Both rooms can be opened in a local or explicitly requested private review build. Match the court against the supplied view with the same camera before claiming visual parity.
- A disposable fixture records and restores one permitted placement change. An image entry and a text-only entry round-trip with stable IDs and provenance.
- Default play and hosted routes expose the existing surfaces only. New capabilities, room authoring, inventory gates, fixture data and external integrations do not change what existing visitors encounter.
- Deliver a branch or review checkout, a source-to-target asset and room map, verification results, known differences, and explicit decisions required before adoption.

## Skye’s placard and the Quartz Chamber

Stephen’s archive contains the Founding Hall plaque. It does not establish whether a separate Skye placard already exists. Search the approved Commons sources and Gallery by title, provenance and thumbnail first. Ask Steve or Skye for the intended artwork, inscription and credit if ambiguous. Reuse a verified original. If absent, make an editable source and a small textured GLB with a clear pivot and replaceable face in the review branch. Use an uninscribed placeholder if no inscription has been supplied. No placement or lore approval is implied by having the file.

The **Quartz Chamber** is a good independent contribution as a standalone room study. Locate James’s chosen SILVRATIK or Resonance source before importing. Keep its own room ID, assets, lighting and link status. Build a small walkable study with one focal crystal or shaft of light. Draft the way it might connect after exploring Stephen’s two rooms together. Keep the court, its assigned landmarks, and the proposed Atrium threshold available as Steve’s reference work.

## Gallery and file organisation

- Use `assets/source/` for editable/source references, `assets/runtime/` for approved game exports, and `rooms/` for placements and render profiles. Choose exact directories after inspecting the repo. Keep import notes, generated outputs, textures and licence records identifiable. Keep large authored binaries recoverable through Gallery or an approved project volume, with checksums and revision references in Git.
- Proposed Gallery title **Commons**. Check for an existing project before creating an entry. Organise assets under Founding Hall, Stonehenge Court, Shared, and approved studies. Register model/texture bundles with stable IDs, exact versions, attribution, source/export links, tags, and whether they are reference, candidate, or in use. Avoid creating a duplicate record for every room instance. Retain project-level links to existing Gallery assets.
- Prepare a dry-run inventory including hashes, duplicates, provenance gaps, and file sizes. After approval, register one representative asset first and verify authorised retrieval, visibility, and revision pinning. Apply the verified procedure to the rest. Keep private notes, captures, identities and credentials out of Gallery and Git.

## Access and resource plan for review

**Start with the phone workflow.** Commons is a private repository owned by the GitHub user `raskal-labs`. Steve can accept a collaborator invitation with his own account, then browse and make text edits in the GitHub browser. Godot builds and large asset uploads belong in separate browser workflows. Verify the mobile experience before choosing a heavier editing interface. Server deployment should require a separate explicit action; repository editing must not automatically give access to production secrets or publish the live world.

| Principal | Proposed capability | Isolation |
|---|---|---|
| James | Resident author, drafts and publish under agreed rules, host administration separately | Human browser identity, personal GitHub identity and separate admin path |
| Steve | Same Commons authoring capability as James, including his own drafts and normal review | Own GitHub collaborator and independent LLDAP/Authelia account. Scope file access to Commons. |
| Debug | Named automation identity for permitted repo edits, build and review | Distinct revocable project credential and limited tools. |
| Skye | Steve’s ChatGPT assistant. Proposed access to edit within Commons for Steve, with attributed changes. | Verify which tools Steve can authorise from his ChatGPT setup. Scope any connection or handoff to Commons. |

- Use existing **Authelia and LLDAP** for human browser sign-in, with a Commons access group and explicit service permissions. Use a separate service credential for each AI once its operating environment is agreed. Do not share Steve’s login, personal API tokens, recovery codes, or root access. No credential values belong in the handoff, repo, Gallery or chat. Use a password manager or approved secrets handoff. Four individual workshop Linux accounts and SSH public-key access are required; see canonical identities below.
- Default to **GitHub for source and approvals, Gallery for authorised assets, and a small project-scoped browser workspace on GameCube for shared files**. Give the workspace its own writable area, separate from live SQLite, personal datasets, host configuration, service credentials, and backup administration. Connection from Steve’s phone needs a tested private route. Plan LAN and WireGuard first. Review the access method independently if he needs off-LAN access with no VPN.
- Keep the existing service for now. Use one unprivileged Fedora 44 Proxmox LXC as the Commons workshop, with scoped /bank bind mounts. Podman is for justified application workloads, not a substitute for the selected workshop boundary. Verify network and mount boundaries, CPU/RAM/storage limits, patching and restore behaviour. If agents will execute genuinely untrusted workloads, explicitly evaluate a disposable VM instead.
- Inventory disk, CPU and RAM first. Keep the small web and room service available. Start heavyweight builds or generation workers on demand and stop those workers after inactivity where useful. Prioritise reusable asset blobs, compact exports, versioned storage, a quota for captures/cache, and a tested backup covering SQLite plus linked images. Keep one restartable review build and immutable release snapshots. Avoid host sleep until James confirms which other services can disappear and a separate always-on wake path has been tested from Steve’s phone.
- Codex should implement the scoped workshop plan, verify permissions and obtain participant authorization for key enrolment. Review and report before registering assets in Gallery, migrating production data, changing host power policy or exposing services externally. For each proposal show exact path or service scope, a rollback, account validation, and how Steve can perform the basic workflow from his phone.

## Questions for James and Steve before rollout

- Which Founding Hall layout should lead the combined project? Which of Stephen’s court details are fixed for the first pass?
- Which room and asset changes can either resident publish? Which decisions should be shared?
- What should be on Skye’s placard, and where, if anywhere, should it appear?
- Is meeting in the world on demand sufficient? Which files should Steve be able to upload or edit directly on GameCube?
- What repository or file tools can Steve authorise Skye to use from his ChatGPT setup?
- What does a device look like when you find it, and who should hand it to you? Start with a pocket field journal with an inset quartz viewfinder, a shutter and a pencil clip. Treat name, material, and handoff as open design choices.

## Shared workshop infrastructure — 2026-12-01

Use Fedora 44 Minimal in a dedicated unprivileged system container named commons-workshop. Proxmox LXC is the immediate provider on GameCube; Incus on Fedora Dolphin is the long-term provider. Proxmox is not part of Dolphin's target architecture. Verify actual Proxmox host access, template availability, storage, resource headroom and network configuration before provisioning; do not assume the current Debian guest is the hypervisor.

First integrate founder avatars (including camera and character work) and modern controls into main in an isolated worktree, preserving documentation and testing the combined web build. Local and remote branch refs were synchronized at main 4ec0a40, camera 0e3b281, character e5094a5; live checkout remains detached at e5094a5. Do not switch or restart live deployment as part of integration.

Workshop: independent participant identities (James, Steve, Debug, Skye), project-scoped permissions, individual worktrees, shared assets/staging, isolated draft world and development database. AI access requires scoped credentials and agreed capabilities, not unrestricted host shell or shared human credentials. Keep live world separate. Use existing identity gateway where appropriate.

Prefer native systemd services inside the LXC for Godot build tooling, Node and SQLite. Audit any Docker/Compose usage: use native services for simple workloads, Podman for justified OCI workloads, Quadlet for persistent container services. No Docker daemon, privileged nesting, or broad host mounts by default. Rootless nested Podman is conditional on verified compatibility; otherwise use native services or separately isolated host-managed containers. Pin dependencies and document actual Fedora compatibility.

Version-control provisioning, package versions, service definitions, permission model, network/storage requirements and backup/restore procedures. Separate persistent project data from OS; migration to Incus may require rebuilding and transferring data with UID/GID mapping, ACL, network and mount adjustments rather than direct import. Verify restore before cutover. Keep Dolphin migration as a future planning note. Workshop setup is the intended next implementation task; verify host access and participant authorization. Production changes and new external access grants remain separate approval gates.

## Host access and persistent storage clarification — 2026-12-01

James authorizes using his existing root account for current GameCube host administration, Git synchronization and workshop setup. This supersedes earlier host-side non-root execution preferences for this task; it does not grant participants or AI agents unrestricted host root access. Do not copy host root credentials into the workshop. Inside commons-workshop establish four individual identities with appropriate least-privilege permissions and separate credentials. Keep the container unprivileged.

Use /bank on GameCube for persistent Commons workshop data, including assets for now. Inspect existing paths and ownership first; propose a dedicated Commons subtree (e.g. /bank/commons/workshop) rather than exposing all of /bank. Bind-mount only required subdirectories into the LXC, with read-only asset mounts where practical and writable staging/state mounts where required. Keep live and workshop databases separate; do not mount the live database writable into the workshop. Account for unprivileged LXC UID/GID mappings and ACLs without recursively changing unrelated ownership. Document mount mappings, backup coverage (bind mounts may be excluded from container backups), consistent SQLite backups, and Incus migration. Gallery remains the longer-term asset integration; /bank is the immediate storage location. Existing production deployment remains unchanged unless separately authorized.

## Canonical workshop identities and SSH — 2026-12-01

Use exact Linux usernames raskal (James), silvratik (Steve), debug (Debug), skye (Skye), matching existing LLDAP identities and corresponding game accounts. These names supersede earlier display-name-only account descriptions. Verify LLDAP mappings and preserve stable game actor IDs; do not assume LDAP and Linux numeric IDs coincide. Each participant needs independent SSH public-key access to the workshop. Reuse verified existing public keys where available; otherwise generate keys in each participant's own trusted environment and enroll only public keys. Never commit, share or copy private keys into the repo or reuse host root keys as participant credentials. AI access must use separately scoped credentials and approved access paths. Disable password and direct root SSH login in the workshop after verifying individual access and recovery via host console. Restrict SSH to approved private network/VPN paths; do not expose publicly by default. Use individual home directories, a shared project group and narrowly scoped ACLs; no blanket sudo. Test each authorized login and cross-user isolation, and document key rotation/revocation and identity mapping. Missing public keys or unverified identities are blockers for the corresponding account's access, not reasons to invent credentials.

## Concurrent garden development — 2026-12-01

Steve (silvratik) is actively updating the garden in the old infrastructure. Treat that environment as an active authoring source, not a frozen archive. Do not overwrite, retire or interrupt it during Godot consolidation. Before import, coordinate with Steve to identify the authoritative source, current revision, garden room/asset IDs, layout, scripts, textures, dependencies and any mutable state. Preserve a dated, checksummed baseline and attribution. Build a repeatable incremental import into an isolated Godot review branch, retaining stable IDs, transforms, scale, collision and interaction anchors; distinguish authored assets/layout from live state and resolve conflicts explicitly rather than overwriting newer work. Review visual and interaction parity with Steve. Allow subsequent garden revisions to be imported without duplicating assets or losing Godot-side edits. Agree on final handover/cutover only when Steve is ready; no forced freeze. Include this dependency in branch integration, room consolidation and future migration planning. Exact source location, current revision and import format remain Unknown until inspected.

## Garden convergence clarification — 2026-12-01

Import Steve's next garden iteration as the intended convergence milestone. Preserve and verify that revision in the unified Godot project, then continue development together from the shared repository and workshop. The old infrastructure remains available until the import is accepted and Steve is ready; retain it as a recoverable reference afterward. Incremental import tooling is useful for transition and future asset ingestion, but indefinite parallel development or repeated legacy synchronization is not the plan. Coordinate the next revision and acceptance with Steve; do not assume it is already delivered.
