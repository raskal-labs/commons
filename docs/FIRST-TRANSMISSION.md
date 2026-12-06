# First transmission and optical interface — 2026-12-05

Design decisions for the foundation implementation. The earlier disposable runtime is recorded in the [December 5 receipt](work/receipts/20261205-COM-first-transmission.md). Canonical deployment and preservation checks are in the [Live operator guide](work/20261206-COMMONS-LIVE.md). This specification supersedes earlier introductory quest/pedestal, automatic lens-raising, and generic naming assumptions. Keep historical receipts intact. See [equipment](CAMERA-KIT.md), [controls](CONTROL-PRESETS.md), [execution](EXECUTION-PLAN.md).

## Arrival and transmission

- Start new characters in Founding Hall; retain saved poses for returning characters. Matched visual review with Stephen continues independently of the authorized Live cutover. Grand Atrium is a separate registered room in the received Garden package; its eventual role is Unknown. Do not depend on future rooms.
- Selected game source (December 5): `Shield-17-Gemstone-4-upright.glb`, private asset family `resonance/shield-17`, SHA-256 `5c767ec308f3525089fb0b7605b35110b0357b8d4deb832439c1017081ee19d6`. User confirmed Gemstone 4 is the parent and Photo-fit v2 the child; preserve `Stephens-Shield-photo-fit-v2-upright.glb` as the photograph-fitted reference. Both contain 17 planar facets, 36 triangles; Gemstone 4 has lower roughness, clearcoat and baked crimson emissive texture at ~19% of the reference file size. Both are nominal 28 mm high; set an authored world scale while retaining source geometry. Neither exports true material transmission. Verify visual fit in Godot, adapt glow and partial translucency separately, and apply the Safe Passage rune without overwriting the original. Exact asset availability and headless integration Verified. Rendered approval remains Proposed. Stone colour controls pulse hue; use Raidho + Algiz bind rune (modern Safe Passage design).
- Stephen's existing travel concepts/animations take precedence; check his latest handoff. Otherwise reuse compatible Resonance assets/shaders/effects, then implement missing portions using its motion studies as reference. No claim that a designed effect already exists.
- Interact with physical stone without optical equipment; validate route, reach, permissions and arrival safety. Proposed confirmation affordance and stone placement remain subject to joint review. Retain a development route selector only in isolated review.
- Traveller's world fades to black except stone. A spatial energy pulse illuminates actual surfaces it crosses in stone hue, not a flat overlay. On contact traveller becomes luminous in that hue. Subsequent pulses dissolve traveller to particles. Commit authoritative room transition once, at occlusion; arrive at destination stone still glowing, cease glow and restore room lighting. Other residents see traveller/stone effects, not a global blackout. Tunable timing, no repetitive flashes; reduced-motion alternative (gentle fade, no pulses). Safe cancellation before commit, no duplicate transitions, reconnect after commit resolves authoritative destination; abort/failure restores controls and view.

## First Garden arrival and gifts

The first successful Garden arrival after Hall transmission is the durable, per-character eligibility event. Present system gift offer only after arrival animation/transmission and control recovery. Never auto-grant on login, before arrival or midway through transmission. No time limit, no joint attendance, no prerequisite checklist. Offer is resumable after dismissal/disconnect; acknowledge separately from grant. Reuse trusted event completion + protected inventory transaction from lane B contract; one entitlement, owned ID and acquisition event per character/type, stable identifiers independent of display name. No real grants in synthetic fixtures. Existing owners retain ownership, no duplicate grants or historical firsts. No prop, scan, photo or lock-on required. Drone is a later separate gift from Debug, explicitly excluded from this foundation run and reserved for the subsequent run. Preserve existing work and designs; no new drone grant, unlock, acquisition prompt, pairing sequence or accessible unfinished drone menu in this run. Exact later trigger remains Proposed, not simultaneous and no signal mechanic prerequisite. Existing isolated drone fixtures may remain for regression coverage.

**Naming:** James = Scouter (monocular pink); Stephen = Visor (full-width teal). Use correct name in every recipient-specific UI, dialogue, tooltip, item name, event, update, tutorial, accessibility label and control hint. For shared human-facing references use Scouter/Visor or optical equipment. Never present Stephen's item as a Scouter, nor James's as a Visor. Internal stable IDs/slot names and historical records need not be renamed. Debug and Skye have explicitly eligible neutral equipment in the synthetic world. Other accounts do not inherit a founder identity or entitlement. Neutral design remains provisional.

### Draft authored copy (Proposed wording; giver attribution follows existing lore)
| Context | James | Stephen |
|---|---|---|
| System title | Transmission complete | Transmission complete |
| System flavour | The Scouter you built with Deb is ready. | James has left you a gift. Your Visor is ready. |
| Action | Receive Scouter | Receive Visor |
| Acquisition title | Got a Scouter! | Got a Visor! |
| Receipt flavour | Built with Deb for the mission. Steve has questions. | A gift from James. For the mission, apparently. |
| Item description | A single-eye optical interface built with Deb for staying in touch and documenting Commons. James made a second unit for Steve. More capabilities in development. | A full-width optical interface, a gift from James. Steve suspects it's for keeping tabs. Skye has no proof. Deb won't say. More capabilities in development. |
| OS label | rsk scouter os v0.01 | rsk visor os v0.01 |

Keep prior flavour lines where compatible; no invented messages from another resident, no actual surveillance. Display hardware revision separately from OS version; both use shared capabilities, recipient-specific art and fanfare. On confirmed grant auto-equip, temporarily enter first person, lower lens, boot with recipient-specific OS label, ASCII-style Raskal Labs branding and prompt, then reusable holographic acquisition receipt. Maintain position/seat, restore prior camera view on close while leaving lens lowered. No working terminal or disabled future feature clutter. The boot hints at extensibility with `Awaiting compatible peripheral`. It provides no peripheral action or delivery promise. Equipment audio can be muted from Options.

Boot copy (recipient-specific first line; preserve case and order):

```text
rsk scouter os v0.01    # James; Stephen sees: rsk visor os v0.01
raskal labs
INITIALISING…
Optical interface ....... OK
Communications .......... OK
Camera .................. OK
Awaiting compatible peripheral
> _
```

Render only the applicable first line, without the explanatory comment. The remaining diagnostics are proposed presentation copy; do not misrepresent unavailable capabilities as working.

## Optical layer and controls

Physical world is clean with lens raised: no persistent digital menus, chat, notifications, guiding arrows, projected trails, waypoints or beacons; physical objects and interactions remain visible. With lens lowered, shared yellow digital interface and optional chat overlay/notifications/guidance. Guidance display only when active and authorised, no route cancelled on raising. Future guidance implementation deferred. Settings/accessibility, exit and essential pre-equipment inventory/communication remain reachable via minimal fallback without permanent HUD. Mobile move/look control visibility: always (default), lowered-only, hidden (touch regions remain usable). Input hints configurable; necessary accessibility prompts exempt. Across devices, separate equipped state, lens position, HUD visibility/focus and optional first-person optical tint. Physical colour and local tint independently configurable, including clear lens and zero tint. Third-person shows worn lens and digital UI, no forced optical wash. Never include HUD/tint in saved captures.

- Tap RB when raised: lower lens and show HUD; gameplay continues, no modal. Tap RB when lowered: raise and hide digital layer (close modal safely first). Hold RB: lower if needed, camera radial; hold LB: lower if needed, communication radial. Tap LB opens/toggles chat and lowers if needed. Lower immediately on press when needed; classify tap vs hold once, avoid second toggle after hold. Closing menus/radial/camera leaves lens lowered; no auto-raising on inactivity. Optional HUD fade without physical hinge changes (timing Proposed). Camera/drone actions lower lens, ordinary play respects chosen state; stow clears representation. Replicate worn pose only, not private UI.
- Controller west face inventory, south interact, north contextual object actions, east back, R3 perspective; L3 unassigned. LT reserved for future lock-on, RT unassigned now (future assignable quick action/pose/item). In camera/flight modes contextual LT/RT zoom or descend/ascend; camera radial and communication bumpers retain roles. Placement rotation needs a separate context binding; do not let bumper input accidentally place/rotate. Proposed use D-pad left/right in explicit placement mode. Keep accessibility alternatives and Classic parity.
- Keyboard: G proposed lens toggle; P camera access (hold camera radial); T chat (hold communication radial); I inventory, E interact, V view; Q object radial proposed, RMB future lock-on, F future quick action; existing drag/look preserved, resolve conflict before assigning RMB. Touch: small persistent lens toggle above right drag/pad; menu buttons ONLY with lens lowered, tap/hold Chat and Camera, direct object tap/long press. Options and recovery accessible independently. Radials start neutral, release confirms only selected valid wedge, cancel safely; hold threshold tune in play (~400ms Proposed). No unimplemented actions in release radial. Use common action resolver and Pocket glyph/text fallback. Hardware/device validation outstanding.
- Detect, scan and lock-on are deferred. No arbitrary ordinary scenery as lock-on targets; later explicit capabilities, distinct detection/scan/target tracking. Reserve bindings without implementing. Future releases are versioned OS updates with acquisition/update audit, no fixed promise of dates.
- Ambient Garden sound not found in received Review 11 package; optional later sound pass (spatial pool, wind, birds, surface footsteps), no invented implemented audio.

## Acceptance
Check in an isolated world before promotion: Hall spawn, validated Shield 17 warp, destination effect complete before recipient-specific offer, repeated/reconnect/mid-warp cases, idempotent accept and boot, clear lens/tint, both variants and peer-visible hinge state, no HUD when raised across all devices, touch preferences and recovery access, tap/hold vs modal focus, clean capture, reduced motion/audio-off, no drone gift or unfinished drone actions, no future features or private reveal content exported. Verify fitted asset and Stephen's authored effects first; use explicit placeholder only in isolated review if missing. Record the exact revision, evidence and remaining presentation and device checks.

## Optional phone controller

In the private review, choose **Options → Pair phone** in the active game and open `/controller` on the same authenticated origin and account. A single-use code expires after one minute and travels in the WebSocket payload. The companion uses the active player's identity, has recent room chat and can submit chat through the same authority. An owned raised lens disables pairing. Pairing or chat can use the pre-equipment communication fallback. The game can explicitly disconnect the phone. A game replacement, disconnect, room change, transmission or raised lens ends the binding. Reconnect requires a fresh code. The review controller sends bounded, sequenced snapshots of move/look sticks, A/B/X/R3, LB/RB and both triggers to the active game. Trigger values are reserved in ordinary play. Local gameplay input takes priority and the phone must return to neutral before taking over. Missing snapshots time out in 250 ms. Phone chat stays independent of movement arbitration. See the [integration receipt](work/receipts/20261205-COM-genesis-integration.md).

## Canonical Live and arrival history

Live binds James and Stephen to the exact Authelia subjects raskal and silvratik. They receive Scouter and Visor respectively. Debug and Skye use their own existing sign-ins and the neutral Optical equipment variant. Preserve incumbent character IDs, appearances, authored captures and ownership wherever the database establishes them. Retain browser-owned profiles under their original keys until a separate identity reconciliation can establish ownership.

The Live stream records the first successful authoritative Genesis Garden arrival per character once, in the arrival transaction, as an internal event. The recorded first is scoped to this canonical Live Garden and begins after adoption. Earlier Hall and garden history remains Unknown where the source lacks evidence. Migration and all rehearsals award zero Live firsts. Equipment receipt is a separately committed, idempotent action with its own item ID. [Live operator guide](work/20261206-COMMONS-LIVE.md)
