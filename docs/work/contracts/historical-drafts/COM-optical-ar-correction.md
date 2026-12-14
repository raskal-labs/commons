# Draft: Optical equipment as primary AR interface

**Work ID:** COM-optical-ar-correction
**Project / owner:** Commons
**Prospective supervisor:** Debug
**Created:** 2026-12-11 Pacific / 2026-12-12 UTC
**Status:** Proposed
**Origin and related work:** FIRST-TRANSMISSION.md; CONTROL-PRESETS.md; 20261208-EMBODIMENT-MATRIX.md; client/interface.gd, world.gd, first_person_hands.gd; Dec 9 consolidation receipt; 585ae4c live; user feedback Dec 11 Pacific.

**Governing design:** [Scouter OS v0.1 accepted baseline](../../20261212-SCOUTER-OS-v0.1.md). Where earlier descriptions differ, use the accepted baseline; scope and release gates remain in force.


## Proposed work

- Need / expected benefit: Immediate corrective priority; December 11 playtest reports forward arms/no Scouter despite James owning and acknowledging it, lowered and saved in Genesis; source hides review_digital and tap toggles menu independently of hinge. Existing deployed gameplay pack 0d6cb28, launcher 585ae4c.
- Scope: First reproduce actual signed-in iPhone/desktop build, verify live welcome, actual exported scenes and camera/hands, distinguish cache from renderer/state bug. Preserve item ID and progression. Use direct swipe down raised→lowered+compact nonmodal root, swipe up→raise and clear AR. Touch taps on the optical tab do not change lens state; while lowered they toggle the nonmodal vertical launcher. Back from subpanel returns to root without raising. Retain explicit keyboard/gamepad and mouse equivalents. Add brief reversible boot/hinge transition (not repeat acquisition), yellow holographic projection with pink James/teal Stephen player accent, configurable lens tint, spatially anchored context actions for existing chair/passage and eligible interactables, discreet status/nearby-player cues only for already-authorized data. Keep full-screen panels on demand, movement/look available with root, touch zones not swallowed. Design contextual projection fixtures and compare actual screenshots raised/lowered at mobile/desktop and third person.
- Exclusions and authority: No grant/reset, new target lock/scan capability, new progression, invented telemetry, radar through walls, camera/drone expansion, or founder asset replacement. Do not silently decide final HUD layout; mockups before visual acceptance. Respect reduced motion/audio, privacy/capture exclusion and menu focus. Review conflict with v2 raised menu/chat spec: direct primary lens activation supersedes root interaction, explicit chat accessibility while raised needs owner confirmation; no hidden lower-lens action.
- Expected deliverables and acceptance: Reproduce reported defect, record client revision and authoritative state without private tokens, fix and test both founder variants, saved lowered/raised reconnect, Hall/Garden, gesture/keyboard/gamepad, first/third person, focus/modal/capture, physical iPhone. Demonstrate clear visually different active AR even when tint zero; no unsupported information. Record actual render evidence and rollback-ready source/export; independent acceptance before live promotion.

## AR interaction and view requirements — December 11 Pacific amendment

Owner requirements: thick yellow outlines on interactable objects; when close enough show their available actions; a compass-like facing-direction display; menu access without inhibiting movement; access to deeper menus; optional configurable views including passive chat monitoring. This is the corrective baseline, not the later target-lock feature.

### Three interface levels

1. Raised: natural world, minimal direct lens gesture tab. Swipe down lowers; swipe up raises and removes AR. A touch tap does not change lens state. Do not hide lens activation inside settings or a menu.
2. Lowered / active: nonmodal HUD with visible yellow object silhouettes, proximity actions, compass and collapsed-by-default vertical six-application launcher. Walking, looking, physical interactions and controller inputs continue while the launcher and passive views are present. Only actual interactive regions consume their relevant input; blank areas pass through to world controls. Back from a subpanel returns here with lens still lowered.
3. Deep panels: Inventory, Chat, Camera where available, Settings and future authorized functions; separate reading/typing/editing from passive monitoring. Deep panels may capture appropriate input while actively editing, never inadvertently leave held movement or buttons stuck. Closing restores world focus.

### Projection and instrumentation

- Use an actual thick luminous yellow silhouette of eligible interactable geometry, not a bounding rectangle or mere label. Distinguish discovery range from action range; show outlines for visible eligible objects within a reasonable configurable/tuned discovery radius; nearer objects expose only currently valid actions (e.g. Sit, Stand, Travel). Prompt anchors follow actual world entities and respect occlusion, screen bounds and overlap; no x-ray visibility, no claiming an unavailable seat is usable, no action without authoritative validation. Outline and prompt states must update on movement, occupancy, eligibility and lens changes. Choose practical screen-space width and performance limits in graphical review rather than imposing arbitrary fixed distances. Multiple outlines are discovery, not target lock.
- Add a compact heading strip with N/E/S/W, intermediate headings and optional degrees. Derive heading from the actual camera/player-facing orientation and documented room/world axes; label local heading if global orientation is not defined. No invented north alignment; verify turning, wraparound and first/third person.
- Quick-access buttons use the existing Pocket glyph mapping and yellow optical presentation; player accent remains pink/teal. Keep launcher access available without modal blocking and adapt to mobile safe areas, projector and desktop.
- Configurable passive views: chat monitor (off / recent messages / compact feed), compass visibility, and other genuinely supported indicators. Passive chat does not focus keyboard, capture gameplay input, or send messages; explicit Chat opens composer. Persist preferences per authenticated character/device as appropriate, define defaults and reset, do not expose private messages. Propose defaults: outlines/actions, compass and quick access on; passive chat optional/off until selected. No fictional battery or equipment readings.
- User-facing design is minimal by default, but AR remains visibly functional with tint at zero. Rendered comparison and real controls acceptance must demonstrate nonblocking menu access, outlines and prompts, compass rotation and chat monitoring while walking/looking. Test close/far and occlusion, two nearby interactables, unavailable actions, resize, touch/gamepad/keyboard, raised/low lens, capture exclusion, and low-end WebGL performance. Preserve clean photographs and gameplay ownership; no target lock, scanning or combat in this slice.

## Navigation, attention and chat — design refinement for readiness review

Owner feedback: actionable chat notifications open the relevant conversation; Reply explicitly activates appropriate device input. Consider Back and Close individually rather than using both everywhere.

Proposed navigation semantics (review before implementation):
- Back returns one level within the current application, Close exits to active AR, Raise deactivates AR, Minimize collapses an explicitly supported application into its passive view. Do not conflate these or automatically raise the lens when closing a panel.
- Active AR has Raise and quick access, no redundant Back/Close. Top-level application panels have Close; nested panels have Back and direct Close when they lead to different destinations. Persistent reachable controls on deeper scrollable panels. Context prompts disappear as eligibility changes rather than requiring dismissal; confirmation dialogs use explicit Confirm/Cancel. Chat monitor has dismiss/hide, expanded chat has Close and Minimize, nested conversations Back only when a real parent exists. Camera review Back returns to camera; Close exits, preserving saved captures. Do not discard unsent/uncommitted user work silently.
- Physical Back/Escape/B dismisses active keyboard/composer focus first, then steps back through actual nested panels or closes the top-level application; at the AR root no implicit raise. Explicit optical control handles Raise. Map equivalent touch/gamepad/keyboard/phone actions; preserve safe areas, focus restoration, and held-input clearing. Test repeat navigation and close at every depth.
- Chat arrival notification is nonmodal, fades without acknowledgement, opens the relevant authorized conversation on tap/selection. Reading does not automatically activate keyboard; explicit Reply opens native mobile input, physical desktop keyboard, paired-phone text input for projector/TV where available (fallback only if verified). Passive monitoring, expanded reading, composing and closed are presentation states of the existing chat authority, not separate inboxes. Raised unread indicator and sounds remain optional proposal; no persistent raised digital chat overlay by default.
- Keep default AR to compass, object outlines/context actions and quick access. Chat monitor optional; player labels contextual; room arrival title temporary; warnings only for actionable connection issues. Presence/history/OS info on demand, coordinates developer-only. No new presets, waypoint subsystem or generic instrumentation in this corrective slice unless separately approved; avoid ornamental repeated scans and fabricated telemetry. Reuse one application/presentation model rather than duplicate data or menus.

## Preparation before delegation

- Re-read AGENTS.md, UPSTREAM-REUSE.md and owning specs; use existing pinned dependencies and artifacts. Record proportional upstream research and reuse/license rationale before new mechanics; prefer existing implementation.
- Reconcile current main/live revision, overlapping worktrees and any new feedback. Use disposable state; no production changes or dispatch under this draft.
- Prepare deterministic fixtures and checks first; stop on missing authority, input, or incompatible base. Record actual evidence, not inferred acceptance.

## Readiness review — 2026-12-11 Pacific

Reviewed by Debug against current source/live observations and documented receipts. Still needed as bounded candidate work, subject to the dependencies and unresolved acceptance above. Review scope, authority, branch/base and budget again before preparing an ATLAS-CODEX-01 v1 work order. No run submitted.
