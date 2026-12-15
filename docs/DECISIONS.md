# Commons decisions and open questions

## December 15, 2026 — core menus, feature suspension and per-device preferences

The authorized ATLAS-CODEX-01 schema-3 core order supersedes conflicting optical activation/menu requirements for standalone Commons. Suspend optical UI/actions without removing ownership/storage or reverting history; retain ordinary chat, menus, pairing and server-owned travel/progression. Adapt only the isolated graphics prototype, using existing native APIs and the existing local preferences record; TV player selection no longer selects audio/motion preferences. Preserve current coherent controls/navigation, explicitly tag innate locks, and do not import the optical candidate wholesale. [Preflight](work/contracts/20261215-COM-core-interface-graphics.md), [receipt](work/receipts/20261215-COM-core-interface-graphics.md), [reconciliation](work/20261215-COM-core-interface-reconciliation.md). **In Progress** for independent acceptance, no release authorization.

## 2026-12-15 — staged native public client and dual delivery

ATLAS-CODEX-01 authorizes a candidate where GameCube stays the single authoritative world and release origin, serving both the existing authenticated browser export and a versioned standalone Linux Godot package. Native rendering is local; public authorization code + S256 uses only an external sign-in browser. Stable issuer+subject bindings resolve to the existing four resident accounts/character IDs. The candidate uses ephemeral bounded scoped sessions and operator-pinned signed manifests, with independent client rollback and no client-driven database restore. [Owning spec](NATIVE-DELIVERY.md) and [operator checklist](../deploy/native/README.md) define the boundaries. Production acceptance is not granted: actual OIDC registration/mappings, central revocation policy, native/browser/network/physical checks, template provenance and core-interface/graphics reconciliation remain gates. No live infrastructure or account change is implied.

The [execution plan](EXECUTION-PLAN.md) owns task status. [Current state](CURRENT-STATE.md) owns implementation and verification evidence.

## Settled direction

- Keep the project private to James and Stephen, with Debug and Skye as intended participants under distinct scoped identities. One stone, one step.
- Continue Godot plus the Node/WebSocket/SQLite world service. Preserve both authored hall layouts and Stephen’s Three.js court. The next garden iteration is the convergence point into one repository and workshop. The earlier environment remains a recoverable reference after acceptance. [Architecture](ENGINE-ARCHITECTURE.md)
- Preserve a single canonical Live history. Begin evidence-backed milestones, committed-mutation audit and recoverable checkpoints now. The richer timeline, Draft/Offline/History experience and shared authoring remain deferred. [Event logging](EVENT-LOGGING.md)
- Basic notes, photos, reports and capsules ship with the Scouter/Visor and drone. The final milestone is a shared 3D guestbook with optional entry and explicit sign-out prompts. [Entry lifecycle](ENTRIES-CAPSULES-GUESTBOOK.md)
- James defaults pink and Stephen teal. Players can edit their accent. The active lens and background glass can carry it while holographic text and controls stay yellow. James’s raised and lowered scouter stays monocular. Stephen has the two-eye visor. [Colour](PLAYER-COLOUR.md) · [Camera equipment](CAMERA-KIT.md)
- Capsules are physical consumables until successful deployment, then become recipient-visible light orbs. Read occurs in place. James selected proposed defaults of 7 days after all intended recipients read, 30 days maximum from deployment, and 100 active worldwide. The oldest active item retires at capacity. Placed-capsule collection and permanent persistence from the older concept are deferred. [Capsule spec](CAPSULE-EQUIPMENT.md)
- Host administration can use James’s existing root account. The workshop uses four named, individually keyed LLDAP-mapped users with scoped access to `/bank` work areas. Proxmox comes first. Incus on Dolphin is future work. [Workshop](development/WORKSHOP.md)

## For James and Stephen to settle

- Choose what to keep from each Founding Hall layout and what the garden handover needs to preserve. Set the guestbook location and look in the accepted two-room build.
- Agree the shared publication boundary for ordinary props, structural/lore-sensitive content and restores. Start the reversible stone slice in review while that decision is open.
- Agree author removal/redaction and restore rules for aged recipient-only captures and capsules, including how authorization should work after an account change.
- Choose an initial source and quantity for empty capsules, tune hand reach, throw range, drone drop height and movement feel with play, and settle whether changing an accent recolours existing orbs.
- Compare replacement avatar sketches in Stephen’s room lighting. Keep Stephen taller and James bearded. Retain hand and equipment fit, resolve desired proportions and avoid uncanny faces.
- Confirm what Skye and Debug may see and do and where their scoped keys will live. Live access and personal context require distinct arrangements.
- Decide how Skye’s placard, Quartz Chamber, richer Draft/History experiences and Matrix fit if those deferred ideas return. [Original handoff](archive/2026-12-01-reconciliation-handoff.md)

## Inferred dependencies

- A room now carries presence, chat, seat claims, capture provenance and drones. Use one room transition/reconnect contract across them and update visibility before streaming the next room.
- Bindings drive glyphs, camera actions, chat focus and capsule throw. Use one action resolver and clear held inputs before changing modes or accepting device disconnect.
- Profile identity is already split from connection identity on the review branch. Verify both that founder binding preserves character IDs and that public room presence cannot leak account IDs or recipient addresses.
- Capsule custody, inventory, retirement and historic attachments need one transaction with monotonic server time policy and deterministic conflict handling. Define what a restored snapshot can re-project before enabling retirement history.
- Audit implementation must inventory existing write paths, including startup/schema seeds, character edits and saved poses, chair placement, chat retention, captures and file cleanup. Treat blob writes and DB rows as a recoverable pair. Test old schema fixtures so migration can resume safely.
- Distinguish semantic, source and browser-build revisions in every room image, asset receipt and restore. A matching web file hash establishes artifact identity. Exact source provenance needs a separate receipt.

## 2026-12-02 — C002 portable contract boundary

Proposed v001 [portable contracts](WORLD-CONTRACTS.md) preserve opaque stable IDs and exact asset revision types, define Godot room-local transforms and separate authored defaults from mutable overrides. Standalone validators reject unsupported versions and client authority claims. The legacy protocol and database remain active without migration. Production identity allocation, room datums/inventory, v1 transport activation and editing/AI permissions remain unresolved; C002 does not settle participant publication rights.


## 2026-12-02 — Review startup coverage begins at explicit adoption

C003-E uses a separate opt-in and a stable system UUID bound to the existing authenticated review scope. A versioned startup ledger points to the events committed with each actual startup change. Adoption preserves the previous stream and records unknown earlier startup coverage. Current code requires the same startup opt-in to reopen a stamped database. This keeps ordinary unadopted startup compatible and prevents accidental uninstrumented startup against an adopted review database. Production adoption requires approved C004 pre/post checkpoints. [Event logging](EVENT-LOGGING.md#c003-e-startup-and-system-audit)

## C004 checkpoint publication — 2026-12-02

Use an operator-fenced SQLite backup and private file inventory for the first checkpoint format. Require an independently retained manifest hash for verification and recovery. Publish to an exclusively claimed fresh directory and preserve original event identity. The historical file copy and the disposable writable continuation rehearsal have distinct lifetimes. Real rollback requires a separately authorized attributed revision that carries intervening history forward. [Operator guide](work/C004-operator.md)


## Capsule addressing and preservation amendment — 2026-12-02

User-selected design: four distinct modes: address One player, Selected players, All players, or Nobody (general discovery), tag players independently, choose Silent / Alert / Alert + location per addressee/tag, with enhanced beacon before a future map, and allow voted permanent capsules under a bounded cap. See [capsule specification](CAPSULE-EQUIPMENT.md#addressing-discovery-and-preservation--2026-12-02). Proposed for resident review, not final decisions: silent defaults; overlapping roles use strongest selected mode; general expiry 30 days; enhanced beacon ends on read/dismissal; 10 permanent slots within 100 total; strict majority for general and All players capsules and unanimous author/addressee consent for One/Selected preservation; AI eligibility and demotion rules unresolved. No runtime change.

Address mode clarification (2026-12-02): All players is a distinct broadcast intent, not a manually selected list that happens to include everyone. Proposed operational semantics: resolve its eligible roster at deployment including offline participants; freeze required readers, allow per-player notification overrides, do not retroactively address new members. Future-resident access and voting policy remain proposed.

### 2026-12-02 — C005 review profile and entry boundary

C005 uses provisional sRGB pink `#ef78ad` for James, teal `#39b8ae` for Stephen, and an unset preference for other accounts. A later founder binding preserves any existing accent and outfit. The room and layout key defines both pose compatibility and first accepted entry dedupe. Review entry events stay internal. [Player colour](PLAYER-COLOUR.md) · [Event logging](EVENT-LOGGING.md#c005-profiles-and-room-entry)

### 2026-12-02 — C006-A room rehearsal

Use native Godot room subtrees and the existing authenticated Node session. Keep the rehearsal in the existing audited stream with C005 room-scoped poses and visit markers. Gate fixture chat and chair actions and gate the capture API across the rehearsal until requests can be authorized to a specific visit. Stephen's authored room intake depends on a verified source revision and dependencies. [C006-A contract](work/contracts/C006-A-COM-room-lifecycle.md)

## Runic travel stone — 2026-12-02 (Vancouver)

Mentioned: James recalls Stephen wanting a stone bearing a rune, reminiscent of Resonance, involved in warping and room switching. Treat as a design lead pending Stephen's confirmation, not an agreed mechanic or asset. Preserve the C006 room selector as a development/test affordance. Keep authoritative room transition intent independent of the presentation/interaction trigger, so an eventual in-world runic stone or portal can reuse it with server-validated access, destination and interaction conditions. Do not implement or invent its rune, appearance, travel rules or placement yet. Revisit with Stephen during garden convergence; do not conflate it with the proposed Guidestone or existing stone editing fixture without confirmation.

### 2026-12-03 — disposable Garden routing

A synthetic authenticated session can opt into a separate loopback-only Garden room for review while Stephen's visual acceptance is pending. The existing route confirmation stands in for the runic interaction. The room has transient chat and seats, audited walking poses, and a distinct capture scope checked against the active room visit at commit. The canonical Garden route and runic object need joint approval. [Fixture receipt](work/receipts/20261203-A-B2B-fixture.md)

## 2026-12-05 — First transmission and optical layer

See [first transmission](FIRST-TRANSMISSION.md) for user-selected fitted Shield 17, safe-passage rune, Stephen-first asset reuse, post-transmission first Garden arrival gift, James Scouter / Stephen Visor naming, recipient-specific rsk scouter/visor os v0.01 with raskal labs branding, clean physical view, manual lens position and bumper controls. Draft authored copy and reversible input defaults remain Proposed. Detect, scan, lock-on and the exact later drone trigger remain deferred. Canonical Garden visual acceptance and fitted asset identity remain outstanding. Supersedes the December 2 travel-object design lead where incompatible.

- Run boundary: introduce only Scouter/Visor and its basic interface; hint at future peripheral support in the boot. Preserve drone work, but reserve the gift and new drone implementation for the subsequent run.

### December 5 disposable review boundary

Use the existing imported Garden fixture to verify the first-transmission flow while joint visual acceptance remains outstanding. The review world uses a visibly labeled primitive stone and synthetic founder identities. The exact fitted Shield 17 source and resident authorization remain separate gates. [Review contract](work/contracts/20261205-COM-first-transmission.md)

- Shield 17 intake: both related source models registered. Select Gemstone 4 for runtime art (same facet count, lighter file, clearer polish and emissive texture), photo-fit v2 for reference. User confirmed Gemstone 4 is the parent and photo-fit v2 is its child. No runtime import yet. General non-founder optical fallback remains Proposed; current two synthetic founder tests do not exercise it and the review server returns no offer for unmapped accounts. Add a neutral variant and eligible non-founder tests before extending resident access.


### December 5 finalisation and host boundary

The selected Gemstone 4 parent is mounted with unchanged source bytes and a review world transform. Keep the Photo-fit v2 child as a separate visual reference. Debug and Skye receive neutral optical equipment only when explicitly eligible. The paired phone review implements chat through the active player and leaves controller input for a separately verified increment. The canonical Garden, real grants and migration remain blocked pending review. GameCube packaging and exact commands live in the [operator guide](work/20261205-GAMECUBE.md). The receipt describes which tests passed and which acceptance remains open. [Finalisation receipt](work/receipts/20261205-COM-finalisation.md)

## 2026-12-05 · Genesis Garden Server Export 1 review integration

Use Stephen’s delivered Compatibility scene as the pinned Genesis Garden presentation within Commons. Preserve the earlier PR2 fixture and the Forward+ authored source separately. In the disposable world, register `genesis-garden` at `server-export-1-compatibility`. Reuse Commons movement bounds, seats, room visits, captures, and Safe Passage authority. Godot runs the authored scenery, lighting, reflection and koi with Commons owning camera and input. James’s production authorization depends on the release gates, including Stephen’s acceptance and a real preservation migration. [Source register](SOURCES.md) · [Operator guide](work/20261205-GAMECUBE.md)

## 2026-12-06 · trusted streaming player selection

James requests no TV login and selectable James/raskal and Stephen/silvratik on one functional launcher page. Sunshine pairing is the human trust boundary; a trusted stream controller may act as either human. Restrict that exception to CT108 source plus `/tv/` on the exact internal HTTPS origin, with a server-held opaque session and two literal choices. Public and ordinary internal requests retain Authelia and the four-resident gate. Incoming identity cannot choose the TV account. Selection is browser scoped, preserves existing IDs, and refuses to evict an unrelated active browser. The dedicated CT/admin principal is trusted; this is not process attestation. [Contract](work/contracts/20261206-COM-tv-launcher.md).

Art must be real clean views of Stephen's exact authored live Compatibility pack, with no text or characters. Landscape is the launcher banner; Sunshine's supported `image-path` selects the PNG cover. Retain portrait and square sources without inventing a Moonlight banner API. Only real runtime settings are exposed. The physical virtual-input boundary remains Blocked separately from deployed UI/art.

## 2026-12-06 · consolidated embodiment and optical interface review

James's [ATLAS-CODEX-01 work order](work/contracts/20261206-COM-embodiment-interface.json) calls for one isolated, uncommitted source pass. Optical ownership selects shared yellow/player-accent presentation even while physically raised; opening ordinary menus preserves the hinge choice. Explicit lens/chat/bumper actions keep their existing physical semantics and grants remain server-owned. Default touch is two circular pads, with relative drag look/tap and optional saved arrows. Use 44px button targets and readable Pocket text rather than shrinking the base's 34px targets/13px text further. Keep CSS logical size, DPR, render scale and modestly wider mobile FOV separate.

Use accepted local Pocket 1.7 bytes and frozen map, not concurrent glyph/font candidates. Unknown controller layouts receive positional text. Reference the actual Resonance player hologram construction in original native drawing; no license for code reuse was established. Keep original avatar revisions; animate actual movement and smooth transitions. [Matrix and device gaps](work/20261206-EMBODIMENT-MATRIX.md). Source checks do not confer integration, deployment, physical iPhone acceptance or Stephen's Garden approval. Debug independently reviews and owns those next steps.

## 2026-12-07 Pacific · embodiment interface v2 review

**In Progress** for supervisor acceptance, authorized `ATLAS-CODEX-01` work order on `bc167a8`: replace the default right pad/Act strip with unobstructed world drag and same-object release taps, preserving alternate circles/arrows. Holds remain inert for single-action walking targets. The post-receipt optical tab owns tap/up/down gestures; root menu taps can close it, while modal swipes cannot move the lens. Shared chat preserves raised/lowered state across touch, keyboard and gamepad. Independent wearable art gets a socket plus explicit state callback instead of runtime assumptions about its dimensions/pivot. No final assets, new dependencies, server progression or live systems change. [Matrix](work/20261208-EMBODIMENT-MATRIX.md) · [receipt](work/receipts/20261208-COM-embodiment-interface-v2.md).

## 2026-12-08 · Garden traversal follows measured completed detail

James authorized walking wherever Genesis Garden is reasonably finished. In the isolated candidate, use the exact current Compatibility scene's detailed paving/moss coverage and physical obstacles to compile one connected shared navigation mask. The 89 m standalone radius and the old ±7 m authority are not evidence of current finished terrain. The broad distant floor can support narrow seams beside detail, but does not authorize opening its backdrop. Without graphical evidence, keep unsupported gaps and disconnected patches closed and document them for joint review.

Preserve Stephen's scenery and the existing room/art revision and saved-pose key. Add a separate navigation revision/SHA offer so prediction and authority must agree; new clients refuse a mismatch. Keep 3.6 m/s speed, seat/stand and travel authority, and existing safe-spawn revalidation. This is a candidate decision **In Progress** for independent Debug acceptance, with no live promotion. [Owning Garden spec](GENESIS-GARDEN-REVIEW.md#december-8--measured-genesis-traversal-candidate) · [contract](work/contracts/20261208-COM-genesis-walkable-expansion.md).

## 2026-12-12 Pacific · Scouter OS v0.1

James accepted the [consolidated baseline](work/20261212-SCOUTER-OS-v0.1.md): swipe lens, vertical nonmodal launcher, contextual tool shortcuts, local input restrictions for detailed panels, innate and optical targeting, directional indicator, Camera/Gallery and Scanner/Compendium, four input profiles including adaptive companion. Earlier conflicting design is superseded. [Readiness audit](work/20261212-COM-contract-audit.md); no physical acceptance or deployment implied.


## 2026-12-12 Pacific · isolated Scouter OS implementation choices

**In Progress** for Debug's independent acceptance; [implementation receipt](work/receipts/20261212-COM-scouter-os-v01-implementation.md). Build the accepted OS on native Godot controls, the existing geometry query and pinned navigation, with no dependency adoption or asset replacement. Launcher is separate from modal input ownership; conventional editor/preview protection uses explicit disposition. Remove the demonstrable coupling that raised both first-person arms for every panel; the original signed-in visual report is not independently reproduced here.

Use inherited room-scoped target identities and a separate depth-tested silhouette layer excluded from clean capture. Store only observed target positions for occlusion guidance; innate lock provenance survives raising while optical selection/lock clears. Candidate ranges are discovery 12m, lock 3m, release 3.6m and 250ms LOS tolerance, chosen to exercise select-vs-reach and brief interruption in fixtures. Q is provisional; no physical trigger/target binding is decided.

The first rehearsal specimen is an explicitly synthetic authored block behind strict disposable Genesis scope. Existing audit events project its single per-resident assignment; existing capture records/files supply photo authority and retry identity. Camera release stays false globally. The fixture's server visibility check uses actual navigation and authoritative horizontal facing; it is not production full 3D visibility acceptance. Keep real Shield Stone metadata/placement, rendered clean-image/outline review, physical devices and integration/release gated. Extend paired semantic commands on the existing session/sequence; main-display actions are explicit, while independent second-screen app browsing remains Proposed.

## 2026-12-13 UTC · Scouter corrective experience and local audio

Following James's physical gameplay feedback, the [visual acceptance atlas](work/visual-reference/scouter-os/README.md) captures the latest owner direction. Dedicated lens/OS controls supersede mandatory swipe, contextual Scan replaces the Scanner app, Compendium is an app, and the red passage stone is the first proposed real discovery. Shared projection-only hologram mask, vibrant glass, near-coplanar parallax, first-use guidance and transparent-object silhouettes require actual device acceptance. [Sound-event seam](work/20261213-COM-sound-events.md) is implemented in source, with remaining hooks explicitly reserved. Neither this document nor illustrative mockups authorizes release.

## 2026-12-15 · reusable Scouter OS and latest optical direction

Owner-authorized ATLAS-CODEX-01 v3 stages a standalone Godot addon with versioned, injected host capabilities/data/apps/menus/settings/input/targets/navigation/equipment/persistence boundaries. Host retains authority and durable state; native game lock is separate. Latest frameless pink/teal and yellow-projection decisions supersede conflicting old guide choices; geometry surface scan is separate from Compendium wire reconstruction, with no third-person augmentation or floor route. Preserve original model/asset pins and Sol A/B unique work. Standalone design at `/lab/scouter-os/docs/DESIGN.md` and [receipt](work/receipts/20261215-COM-scouter-os-module.md). Implementation is **In Progress** for independent supervisor acceptance, with rendered/device acceptance unresolved; canonical repository created separately; no production integration or release.
