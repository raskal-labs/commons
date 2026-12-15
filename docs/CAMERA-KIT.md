# Commons views, inventory and camera equipment

## December 15, 2026 — core suspension candidate

**In Progress** for independent acceptance: [core interface order/receipt](work/receipts/20261215-COM-core-interface-graphics.md) supersedes optical, inventory and camera/gallery activation requirements for the standalone core. Lens/boot/optical HUD, scanner/compendium, navigation projection and camera/gallery UI are disabled across all input paths. Existing ownership, items, discovery and capture data remain intact; no grant, destructive migration or historical asset replacement. Innate interaction/lock/strafe may operate independently without optical projection. Reusable optical work remains separately scoped; this is not a production release.


## December 15 owner optical decisions — staged module

Latest owner work order supersedes conflicting earlier optical presentation: frameless asymmetric luminous pink/teal transparent glass with a thin illuminated edge, no housing/notch in the optical view; uppercase Pocket and monochrome yellow projection/previews; active acquisition circle, passive eligible labels, locked actual-geometry contour and separate surface scan, Compendium-only wireframe reconstruction, no third-person augmentation, no floor trail/minimap. Preserve pinned original wearable GLBs, sockets, identity and ownership. The reusable host-injected addon is staged separately; [owning module design and remaining work](../scouter-os/docs/DESIGN.md), [receipt](work/receipts/20261215-COM-scouter-os-module.md). No production integration or rendered acceptance is implied.

**2026-12-05 amendment:** [First transmission and optical interface](FIRST-TRANSMISSION.md) governs naming (James Scouter, Stephen Visor), first Garden arrival gift, boot, visibility, lens state and updated controls. Apply this over earlier mockups.

Proposed runtime. This spec owns equipment shape, behaviour and presentation. [Player colour](PLAYER-COLOUR.md) owns editable accents. [Current state](CURRENT-STATE.md) records the capture functionality already present. Follow the [execution plan](EXECUTION-PLAN.md) for integration.

**Status** Proposed

The current browser build exposes **Photo** after joining. It has player-view, selfie, debug flight and tripod capture modes. Inventory, independent equipment slots, third-person play and visible camera equipment are proposed here. [Camera branch](https://github.com/raskal-labs/commons/blob/feature/capture-inbox/README.md#camera-and-capture-inbox) · [Scope](SCOPE.md)

## Play views and controls

**First Person** is the first-run default. It fits precise reach and placement in the Founding Hall, especially when two people are near the table or chair. Keep **Third Person** one menu action away and remember the last play view separately from equipment and the Classic/Modern control preset. A new player should be able to find **View** in Options on every input. Also expose a touch View toggle in that menu and offer a keyboard shortcut through the existing binding system when available. Keep gamepad face buttons for their current proposed actions. Reconsider the default after a visit in both rooms.

| View | Movement and look | Actions and return |
|---|---|---|
| **First Person** | Move relative to the view. Drag, right circle pad or right stick looks from the avatar's eyes. | Gamepad uses the centre reticle. Touch uses the visible object under the finger. |
| **Third Person** | Use the same movement inputs. Look orbits a close camera above and behind the avatar. The avatar turns with movement. Orbiting alone leaves the avatar's heading and position steady. | Keep tap and reticle targeting. Check reach and obstruction from the avatar before acting, so an offset camera cannot interact around corners. |
| **Visor framing** | Use the avatar's eye view and the usual walking and look controls. Entering from Third Person temporarily switches to the eye view. | Viewfinder, photo zoom and manual shutter. Back restores the previous play view. |
| **Drone feed** | Route movement and look to the drone. The avatar holds position and heading in a visible piloting pose, with a seated variant. | Use dedicated altitude, shutter and return controls. Back restores the previous play view and the equipped drone resumes following. Use **Hold here** to leave the lens parked for a shot. |
| **Selfie or fixed camera** | Selfie frames from in front. A locked drone pose lets the resident walk into the shot in their chosen play view. | **Check framing** temporarily previews the lens. Back returns to play. Keep the existing chair mount as an option. |

Give Third Person a collision-aware boom that shortens quickly near walls and eases back as clearance returns. Keep a stable horizon, avoid camera bob on the first pass and settle the framing lower when seated. Fade the local body or gear only when the camera is too close, and preserve its visibility to others. In First Person, keep head and visor meshes clear of the local eye camera. Switching views preserves ground position, seat, and basic viewing direction. Capture always uses the explicitly selected lens. The orbit camera remains a gameplay view for the first pass.

## Inventory and two equipment slots

| Input | Open Inventory | Close or go back |
|---|---|---|
| Keyboard and mouse | **I** or the visible bag button | **I**, **Esc**, or Close |
| Touch | Tap the bag icon with an **Inventory** label | Tap Close or Back |
| Gamepad | West face button while exploring | East face button |

Expose Inventory in Options too. The object radial stays scoped to the object under the finger or reticle. Opening Inventory transfers focus and clears held inputs. Chat, notes and modal controls take priority over shortcuts. Return focus to the opener or game canvas on close.

Give each named character distinct **Visor** and **Drone** slots. Each accepts compatible owned items and can be changed or unequipped independently. Grant starter items through the first-arrival offer and later independent drone event; synthetic preview grants remain isolated. Keep authoring data portable with stable item definitions, owned item IDs and slot assignments on the character. The server checks ownership and slot compatibility and persists equipped IDs through reconnect. Keep a simple two-row equipment panel and owned alternatives list.

### Inventory and Equipment presentation

Use the same holographic UI as the visor and Chat. Inventory and Equipment share a translucent coloured glass panel with warm transparent yellow outlines, selection, and controls. Tint the glass from the equipped visor's resolved player accent, which defaults to pink for James and teal for Stephen. Use neutral smoked glass with the same yellow controls while no visor is equipped. Keep the world softly visible behind the panel and keep item text readable. Only the panel glass carries this tint. The 3D item preview uses neutral light so its material colours remain accurate.

Use one compact layout for the owned items and the two equipped slots. Keep item descriptions to a few short sentences. Show the version and modular development status as item metadata. Applying a visor swap updates the tint after the server confirms it and keeps the current panel and focus in place.

| Equipped item | Enables | What other players see |
|---|---|---|
| **Visor** | Open first-person framing, take and review photos, and receive the feed of the equipped drone. Works on its own for eye-level photos. | The earpiece stays fitted while equipped. The lens flips above the brow in ordinary play and lowers for framing or the drone feed. |
| **Drone** | Follows while equipped. The paired scouter/visor controls flight, selfies, fixed framing and the shutter. | Other players see the physical drone throughout its in-room states, including while the owner looks through its camera. Stowing returns it to Inventory. |

**Recall** brings the equipped drone back to follow. **Stow** ends room presence and clears only the equipped slot. If a visor is removed during flight, exit the feed, restore the prior play view and resume follow. Swapping drones clears the old drone's session presence before the new one appears. Leaving the room or disconnecting clears the old room presence. The equipped drone finds a safe follow position on next entry. Replicate equipment appearance, the piloting pose and the drone's in-room pose and state. Camera feed and unsent image previews stay local to the owner. Drone piloting suspends world editing and object manipulation.

## Protected equipment

Mark both characters' starter visors and drones as key equipment on their owned item records. The character can stow an item or swap it for another compatible owned item. Its protected copy remains in that character's inventory across reconnects and normal inventory or world resets.

Offer **Equip**, **Stow** and **Inspect** where relevant. The server rejects removal through any ordinary item action, including Drop, Delete, Discard, Sell, Trade, Transfer and consume or salvage paths if those are added. Applying a loadout or emptying a slot changes only the equipment reference. It leaves ownership intact. The in-room drone is a session representation of the owned item. Recall changes its flight state to Follow. Stow, disconnect, flight cleanup and room exit can clear that representation while preserving the owned copy. Keep grants idempotent by character and starter item. Verify direct API requests and stale inventory actions as well as the panel.

## Starter art direction

### Character art direction

Use Stephen’s Stonehenge Court as the environment reference and move the founder avatars toward believable human proportions and materials. Keep faces deliberately simplified. The current Flight Pilot and Bridge Officer are useful baselines for identity and gameplay. Compare against Stephen’s next garden revision when it is available. [Stonehenge Court 0.3.1](https://chatgpt.com/library?file_id=libfile_77db5fffe4848191a62b1e9c78e06757&account_id=personal) · [Current avatar render](https://github.com/raskal-labs/commons/blob/69e501bf66940bd061c069ad677cd0262cfc548a/assets/avatars/preview.jpg)

- Start with natural shoulder, elbow, hand and boot proportions, softer transitions at joints, and enough cloth folds and seams to show how each garment is made. Preserve the height difference, recognizable outfits, James’s short full beard and each character’s equipment silhouette.
- Give cloth, leather and metal distinct roughness and restrained texture. Use simple, readable eyes, broad facial planes and matte skin. Keep detailed skin, wet-looking eyes and close-up facial animation outside this pass.
- Compare the current models and one refinement pass at gameplay distance under the actual hall and garden lights. Check standing beside the pool, sitting on a bench and a typical selfie. Check close views for simplified eyes and natural posture. Keep first-person hands and sleeves consistent with the revised bodies and verify seat, eye-height and visor fit. Save the comparison for James and Stephen before choosing the final level of detail.

### Camera equipment

Use sparse, space-age visor hardware that reads alongside the simple low-poly Founding Hall props. Model a thin satin-metal frame, compact temple housing, integrated audio earpiece, discreet hinge and a single transparent coloured lens per visor. Use a few clean curves or planes. The eyes should remain visible through the worn lens. Give the rim a subtle specular edge so tinted glass reads under warm lighting. Avoid visible propellers and strong emissive effects. Both drones share the same recessed swivel lens and hinge detail. A brief turn toward the resident when flight control begins gives the little device character.

| Character | Scouter/Visor | Drone |
|---|---|---|
| **James** | Scouter with a single-eye gently tapered transparent pink lens, slim satin-metal temple mount and a small integrated in-ear bud. Keep the other eye completely clear and retain James’s short full beard in all character art and worn poses. | Short rounded lozenge in muted teal and charcoal. Offset brass seam and one warm amber status light. |
| **Stephen** | Visor with a full continuous transparent teal lens spanning both eyes from temple to temple. Use a slim brow edge, open lower face, a slight wrap and a low-profile audio pad over one ear. | Wider, low faceted shell with clipped corners, a slate base and a pale ceramic top plate. Warm amber status light. |

![James’s rounded teal and Stephen’s wide ceramic-topped camera drones](mockups/camera-drones.webp)

The variants share the same capabilities and collision envelope. Make them identifiable by silhouette and material as well as colour. Fit a head/temple socket on each provisional avatar. Keep the visor as a swappable accessory on that socket. The temple support and audio piece stay fixed on the head. Only the lens assembly rotates on its hinge. Use the same rigid lens mesh for both hinge positions. James's pink scouter stays over one side of his face in both positions. In the raised pose it sits above the same eyebrow and never crosses the centre of the brow. Stephen's full teal visor stays full-width in both positions. Derive the worn pose from equipment and explicit lens state. The lens lowers on first acquisition, digital shortcuts, framing or drone feed, and stays lowered after those modes close. Ordinary play respects the resident’s choice; HUD inactivity never raises the physical lens. Unequipped optical equipment is absent. Use the same visible poses in Third Person, for remote players and in selfies. Replicate raised or lowered as a simple equipment state and animate the hinge locally on each client. Reconnect, recovery and returning to play resolve the pose from current state. Check hair, brow and ear clearance through the hinge motion on both heads, including when seated. Model each drone with a body and lens pivot. Keep shutter feedback subtle and allow framing marks to be hidden.

### Modular attachment

Reserve one flush, capped accessory receiver at the outside temple on each visor. Use the same keyed attachment dimensions and forward axis for both and give the model a named anchor such as `accessory_mount`. Leave room for a compact flashlight or scanner pod without covering the eye line or obstructing the hinge. Show the empty cap on the equipped, inventory and overworld versions. The first pass only needs the art and attachment point.

### Inventory item descriptions

Display **Version 0.1** and **Modular upgrades in active development** on both item cards. Use distinct flavour text.

**James’s Scouter**

> James and Deb built two for staying in touch and documenting the mission. James gave Steve the teal one.

**Stephen’s Visor**

> A gift from James. Steve suspects it’s for keeping tabs. Skye has no proof. Deb won’t say.

Treat the suspicion as flavour text. The equipment mechanics described here use the established room chat and manual camera actions.

**Camera drone** (shared description for both variants)

> Deb’s glitchy optical-interface-controlled prototype. Untapped potential. May give a painful shock on contact. Deb calls it a bug.

Deb developed the drones independently. The electrical shock is item lore for this pass.

### Visor model uses

| Context | Model and placement |
|---|---|
| **Worn** | Fit the pink lens to one eye on James and the full teal lens across both eyes on Stephen. Use a small simplified mesh or share the base geometry if it reads clearly at that scale. Keep the silhouette, tint, hinge and fitted audio piece. Support raised and lowered poses on the character models. |
| **Inventory and Equipment** | Use the full mesh in a neutral, close preview with the hinge and lens legible. Frame the item by moving the preview camera. Preserve its world scale in the source asset. |
| **Overworld** | Use the full mesh on a shelf, pedestal or case as an authored display or a character's first acquisition. This scene prop is separate from the owned item. If it grants equipment, enforce per-character eligibility and prevent duplicate grants. Acquired key equipment never spawns a drop prop. |

Start from one source mesh and material set per visor variant. Give it a hinge pivot and predictable temple and resting transforms. Derive a lighter worn version only if the full mesh is too bulky, clips the avatar or has excessive detail at room scale. The mockup heads illustrate fit. Fit the final geometry to the actual avatars.

![Visors worn down and up, in inventory and in the world](mockups/visor-model-uses.webp)

## Key item pickup and upgrade presentation

Build one reusable holographic receipt for key items. Feed it an item model, title, recipient-specific flavour and fanfare, timestamp, and short control hints. The first Scouter/Visor and first drone have authored variants. This foundation run implements only the Scouter/Visor acquisition; retain the drone specification for the subsequent run. Later updates to either item use the same layout and can supply their own fanfare and a one-line explanation of the change. Use **Got a scouter!**, **Got a visor!**, and **Got a camera drone!** as working titles. Keep these strings in content so the final item titles can change.

### First Scouter/Visor receipt

1. Play a short character-specific fanfare. Provide distinct James and Stephen placeholder cues. If audio is muted or the browser blocks playback, continue with the same visual sequence.
2. After the confirmed grant, auto-equip the Scouter/Visor into its equipment slot. Temporarily switch to First Person, lower the lens and bring in the recipient's current accent tint under the shared yellow HUD. Remember the prior play view and leave the player at the same position and seat.
3. Reveal **Got {item title}!** in the top third, with the event's date and time below it. Store UTC time and display it in the player's local timezone.
4. Use the corresponding durable acquisition event as the source for the future Live world timeline. The event is committed with the grant before the presentation starts. At this beat it can be surfaced through the timeline reader when that exists.
5. Fade in a rotating yellow hologram of the 3D item in the middle third. Use the equipment mesh in an isolated presentation scene, with the mounted earpiece visible on the Scouter/Visor. Give the projection see-through surfaces, a slightly fuzzy yellow edge, and brief, subtle scanline offsets. Keep the silhouette clear. The glitch affects the projected item only. Keep the date, text and controls steady, and keep the visor’s accent wash separate behind the projection. With reduced motion, use a static three-quarter view and omit the animated glitches.
6. Reveal a bottom-third glass panel with one short flavour line, a Camera/Chat hint, and **Continue**. Use the currently active input scheme for prompts. Keep the panel inside safe areas and let it scroll in a small landscape viewport. Continue clears the temporary receipt and restores the saved play view while keeping the lens lowered. Respect the resident’s chosen optical tint.

| Recipient | First Scouter/Visor flavour | First drone flavour |
|---|---|---|
| James | Built with Deb for the mission. Steve has questions. | Deb built it. Best to keep your hands off the casing. |
| Stephen | A gift from James. For the mission, apparently. | Deb built it. She says the shock is a bug. |

For the Scouter/Visor hint, use **Camera → Take photo** and **Chat**. For the first drone, reuse the fanfare, reveal and log sequence with its own model, title and flavour. The Scouter/Visor is already equipped and supplies the optional tint. Equip the drone to its own slot and let it enter Follow when the receipt closes. Use **Camera → Fly drone** and **Selfie** as the quick hints. Keep Free Drone mode an explicit player action. In the authored introduction, present the Scouter/Visor before the drone and show one receipt at a time.

For updates, apply the confirmed item revision in place, preserve ownership and slot selections, and show **{item title} updated!** with the version and change summary. If the visor is stowed, the update receipt can use preview tint without equipping it. Keep gameplay input isolated during any receipt. Clear held input on open and close. Allow Continue or Back to dismiss once the title is visible. Provide an accessible textual summary of the item and time.

### Durable event and recovery

Use the existing world event mechanism if available. If the Live timeline reader is still pending, write an append-only server event through a small persistence adapter the future reader can consume. Store a stable event ID, event kind, recipient character ID, owned item ID, item definition and version, world and room IDs, and server UTC timestamp. Link to the live world revision when available. Write the grant or update and event atomically. Deduplicate first receipt by character and item, and updates by owned item and resulting version. Store receipt acknowledgement separately from ownership and the Live event. Reconnecting or dismissing a receipt can finish the presentation without repeating the grant, award sound on an already acknowledged receipt, or timeline entry.

![Scouter/Visor and drone pickup popup mockups](mockups/key-item-pickups.webp)

The two panels illustrate James's scouter and Stephen's drone. Use each recipient's own equipment and tint in game. Titles, date, flavour and prompts in the mockup are illustrative.

## Open Camera and select a mode

| Input | Open Camera | Open Chat |
|---|---|---|
| Touch | Tap the visible **Camera** button with the visor icon in the upper utility strip | Tap the adjacent **Chat** button |
| Keyboard and mouse | Click **Camera** or press **P** while the game has focus | Click **Chat** or press **T** while the game has focus |
| Gamepad | RB tap toggles the digital layer; hold RB for camera radial (Options fallback). | LB tap opens Chat; hold LB for communication radial. |

Show a compact holographic menu with text labels. Select **Take photo** for visor framing, **Fly drone** for manual freecam, or **Selfie** for the drone's automatic front-facing framing. Require the visor for the first action and both equipped items for the other two. Explain any missing equipment in the menu. Preserve the separate existing Photo entry point while transitioning. A tap on a world object, the world radial and the shutter keep their own actions. The shutter takes a shot only after a mode is active.

Once flying, show **Hold here** to park the lens, **Recall** to bring the drone back into Follow, and **Back** to return to the saved play view. In Selfie, use the automatic composition and the shutter. To fly manually from that position, explicitly select **Fly drone**. Make mode names and Back visible and focusable on all inputs.

## Visor photo HUD

Activating **Take Photo** lowers the equipped visor and opens a small holographic HUD while walking and looking remain active. Use a transparent yellow HUD on both visors. Take the sparse optical brackets and small readout ticks from the feel of DBZ scouters, and the grouping and thin translucent control surfaces from the Resonance projected menus. Use four light corner marks, a compact **− / zoom value / +** strip and a manual shutter. Keep the reticle free of targeting marks unrelated to taking photos. [Resonance 3.8 projected menus](https://chatgpt.com/library?file_id=libfile_336ec5dbce4c81918567f881c7e08d67&account_id=personal) Keep touch hit areas comfortably larger than their graphics and clear of the movement pad and system gesture areas. Touches on the controls must not move the camera. Other touch and movement inputs follow the usual gameplay path. For gamepad, use LT/RT for zoom during optical framing and altitude in Drone view. Bumpers retain interface access. Use Back to exit the photo mode and restore the prior play view.

Composite the display in this order.

1. Live world render.
2. Faint glass-colour wash. James defaults pink and Stephen defaults teal. Resolve the equipped lens from the player's saved accent and keep the scene readable.
3. Shared translucent yellow viewfinder, zoom controls and shutter above the glass wash. Keep outlines and glyphs crisp in both bright and dark areas without heavy bloom.

Start at **1×** with bounded zoom-in and zoom-out steps. Change the centred capture bounds shown by the viewfinder while preserving the gameplay camera's field of view and sensitivity. At higher zoom, the brackets move closer together. Preserve the selected photo aspect ratio and keep all four bracket corners within the usable scene area. On shutter, use the lens pose and exact bounds at that instant to produce or render the corresponding clean photo. Keep **all** visor tint, framing marks, gameplay UI and shutter feedback out of the resulting image and its review preview. Preserve authored world colours. Verify clean output at 1× and at maximum zoom in both a phone portrait viewport and desktop.

![James and Stephen visor HUDs beside the resulting clean photo](mockups/visor-photo-hud.webp)

The mockups describe visual placement and layering. Use the written zoom and crop behaviour for implementation.

## Drone follow, piloting and recovery

In ordinary First Person and Third Person play, the equipped drone follows the resident. Switching play views leaves its follow state and in-world representation intact. Keep the same replicated room instance through Follow, Pilot, Selfie, Hold here, Recall and recovery. Other players in the room can see its body whenever they have a clear view, regardless of the owner's camera or the drone's active state. Any local camera treatment needed to keep the body clear of its own lens applies only to the owner. **Hold here** remains an explicit camera action that parks the drone while the resident walks into the shot.

| State | Drone | Avatar |
|---|---|---|
| **Follow** | Hover at a target offset behind and to the side of the avatar, around shoulder height. Start around 1.3 world units away. Keep a steady distance in open space and ease to a closer safe offset in tight spots. | Normal play. |
| **Pilot** | Switch to the drone's lens and hand flight input to the drone at its current position. | Anchored at the current position and heading. Use a quiet piloting pose, such as one hand near the visor, with a seated version that keeps the seat claim. End the pose when piloting ends. |
| **Hold here** | Park in place and retain the lens pose for a deliberate shot. **Recall** resumes follow. If the resident moves out of operating range, end the hold, show a brief status and resume follow. | Return to the selected play view and ordinary movement so the resident can walk into the frame. |

Use swept collision for the drone body and check nearby safe offsets around the avatar when the ideal follow point is blocked. Glide around a doorway or corner when a clear path exists. Avoid hovering in front of the wearer's eyes or resting inside the avatar, furniture or walls. If the drone remains stuck or drifts too far behind, pulse its status light and warp the same visible instance to a tested clear follow position near the avatar. Until a safe destination is found, keep the body visible at its last safe room pose and retry as the avatar moves. Keep one session drone per owner. During piloting, resolve ordinary collisions in place. If a recovery becomes necessary, exit the feed to the saved play view, then recover the drone. Avoid teleporting the player's live viewpoint.

Give flight a tunable room-defined radius around the avatar. Start with **8 world units in Founding Hall** and adjust after testing useful shots. Also constrain the drone to room bounds, floor/ceiling clearance and solid geometry. Keep outward motion from crossing the range boundary while allowing inward or sideways motion. Show **Range limit** when the drone approaches the boundary or an input is blocked. Ordinary flight can round a corner within the room. A lost drone should be recoverable with Recall. Use the same limits for owner prediction and shared pose validation. Keep captures and ordinary flight within the current room in the first pass.

## Drone flight controls and HUD

Use three translation axes and free yaw and pitch with a level horizon. Forward, back and strafe use the drone's horizontal heading. Looking steeply up or down leaves flight on the horizontal plane unless the player also holds an altitude control. Give the pilot dedicated momentary rise and descend input. A persistent flight-mode toggle would make the same stick mean two different things and is unnecessary with available controls.

| Input | Horizontal flight | Yaw and pitch | Rise / descend | Shot controls |
|---|---|---|---|---|
| Keyboard and mouse | WASD or arrow keys | Usual look gesture | Hold **Space / C** while the flight view has focus | Visible zoom, shutter, Hold here and Back |
| Touch | Left circle pad. Push left or right to strafe. | Drag or optional right circle pad | Press and hold **Ascend ↑ / Descend ↓** on the drone HUD | Visible zoom, shutter, Hold here and Back |
| Gamepad | Left stick | Right stick | Hold **RT / LT** | D-pad Up / Down zoom, south face shutter, north face camera actions, east face Back |

On touch, the altitude controls are real on-screen buttons shown throughout manual flight. Stack them on the right above the zoom and shutter strip. Use the same transparent yellow holographic styling as the rest of the HUD, full-size touch hit areas and visible pressed feedback. Keep the rest of the right-side look area clear. Press and hold to climb or descend continuously. Release to stop changing altitude and hold the current height. A short press can make a small adjustment. Put horizontal forward/back and strafe on the same left pad so the pilot can slide parallel to a wall or reframe without turning the lens. Manual altitude remains available while moving on the left pad. With two thumbs, pressing altitude competes with looking on the right, so keep the controls close enough to alternate comfortably. Ordinary Selfie and Visor framing hide the flight controls.

Let the drone turn all the way around and look near zenith or nadir. Keep roll level so the controls stay readable and the horizon steady. Respect analog stick magnitude and cap combined translation speed. Reserve touch controls by pointer and clear held directions on release, cancellation, focus loss or mode change. Menus take priority over flight bindings.

Use the same translucent yellow viewfinder, zoom and shutter over a faint tint derived from the equipped visor. Label the feed **Drone** and add a small altitude cue with contextual range and recovery messages. Keep the label and flight feedback clear even when framing marks are hidden. The HUD sits above the tint. Captures use only the world render at the selected lens and crop.

## Holographic room chat

Use one room chat across play, visor framing and drone view. Render it as a transparent glass projection with thin yellow edges, readable text, subtle short transitions and a compact message log. Use the Resonance grouping and DBZ-style projected readout already used for the visor HUD. Anchor it above the visible keyboard and keep it away from the viewfinder centre when space allows. With optical equipment lowered show the chat overlay; hide it when raised. Provide minimal on-demand essential chat fallback when unequipped.

Reuse the browser chat bridge and its real text input. Open and focus the input directly from a touch on **Chat** to bring up the normal iOS or Android keyboard. Keep the composer and **Send** reachable above the keyboard, including in landscape and after rotation. Respect keyboard IME composition so an Enter used to confirm a candidate never sends it. Native builds should use the platform text field and soft keyboard support. Keep the Chat panel available with a hardware keyboard and expose accessible names and focus order.

While chat owns input, clear held movement, look, shutter and altitude controls. If opened in freecam, keep the drone hovering and the avatar in its piloting pose. Closing chat returns to the same camera context and requires fresh gameplay input. Do not show the chat projection or keyboard in captured images. Chat remains a room conversation. The drone is a presentation context for the same messages.

## Capture and privacy

Keep player pose separate from lens pose. Retain existing capture values `player`, `selfie`, `debug` and `tripod` and map the new equipment UI onto them. Include room, build, layout revision and optional mount identity where supported. Review unsent frames locally and label the existing shared upload **Send to capture inbox**. A durable private library needs its own storage and access checks. Use manual shutter actions.

## Codex handoff

1. Use the reconciled Godot camera and character branch in a disposable preview. Read [Controls](CONTROL-PRESETS.md). Preserve the existing browser Photo route while adding character equipment and server checks.
2. Implement the First Person/Third Person preference and verify view changes while walking, facing a wall and seated. Prove matching touch and gamepad interactions, including a target the orbit camera can see but the avatar cannot reach.
3. Prototype the two starter variants with simple Godot meshes or imported GLBs. Add and exercise both slots independently. Test both accounts observing each other's visor changes, following drone and seated/standing piloting poses. With a second client, verify the same drone remains visible while the owner toggles First Person and Third Person, enters free flight, opens a menu, takes a selfie, parks, recalls and recovers. Clear old equipment visuals and room presence on swap, stow, reconnect and room exit. Verify that a swap or stow retains ownership, protected removal requests fail, and a scripted overworld grant cannot duplicate the item. Check both worn lens shapes and transparency. Verify that the capped modular mount clears the hinge motion, each audio piece stays fitted as the lens flips, and the raised and lowered poses appear from a second client. Verify both short visor descriptions, the shared drone description and the visor version and modular development labels. Check Inventory and Equipment with the default accents, a user-selected accent and neutral glass, including swapping the visor without losing focus.
4. Reuse the finder camera and capture bridge. Verify visor-only photos, drone follow and Recall without a visor, and piloting with both equipped. Prove that a seated player can launch, align a shot, hold it, return to their selected play view, then review and send. Check input focus on keyboard, touch and gamepad. Verify movement and look while taking photos, crop alignment at each zoom setting, glass tint changes when switching visors while the HUD stays yellow, and clean output with identical colours for the same scene and crop across both visors. Record the actual hardware and browser coverage. Keep deployment separate.
5. On physical iOS and Android where available, verify that Camera and Chat can be found from play, that flight buttons appear only in manual flight, and that strafe preserves camera heading. Hold altitude, release it, cancel the touch, and then open Chat while piloting. Verify system keyboard focus, visible composer, Send, IME composition, landscape and return to the same view with neutral controls. Check that neither chat nor flight controls appear in the photo.
6. Test normal follow through a doorway and around furniture, a blocked follow point and safe recovery, no clear recovery position, room travel, floor and ceiling clearance, radius edge, Recall during Hold, and an invalid piloted pose. Verify that two clients see the piloting pose and that the avatar stays seated or grounded throughout flight. Confirm that sudden recovery exits the feed before moving the drone and that the Drone HUD and tint stay out of captures.
7. Test both first receipts in order for both residents. Check each variant's placeholder cue and copy, auto-equip, timestamp, Continue, reduced motion, blocked audio and restoration of the original play view. Simulate a lost response after the grant and reconnect mid-reveal. Confirm one owned item and one timeline event, then update the same item twice with the same version and confirm one update event. On two clients verify the lens stays monocular for James throughout the flip and both avatars show the current lens position in Photo, Drone, Follow and after returning to play.

### C006-A rehearsal gate

The opt-in room rehearsal hides the capture controls and disables the capture HTTP API for the whole rehearsal. The existing Hall inbox has no per-visit authorization for reads or writes in flight. The normal Hall capture controls and clean output path remain available under their existing mode.

## December 6 embodiment source review

The [embodiment contract](work/contracts/20261206-COM-embodiment-interface.json) implements a bounded refinement using the existing founder scenes and asset revisions. Local third person animates from realised horizontal movement (including blocking), rather than a constant zero speed. Peer gait follows actual interpolation displacement. Walk weight and seat transitions ease into/out of the existing poses. First-person hands remain relaxed at the lower outer sides of the current aspect, with subtle walking swing and a contextual raise; authored model bytes, camera height, room content and capture authority are unchanged. Mobile FOV is 76° versus desktop 70°. Native transform/path checks are **Verified** only within the [receipt](work/receipts/20261206-COM-embodiment-interface.md); rendered outfit fit, seating and real-device framing remain **Unknown**.

## December 7 Pacific · v2 runtime seam

**In Progress** for independent review: [runtime asset interface v2](work/20261208-EMBODIMENT-ASSET-INTERFACE.md) defines the stable founder, body/hand, eye/socket and independent wearable state callback. A preserves current lower relaxed first-person framing and realised-speed gait; B owns final model files. Optional wearable scenes own geometry and hinge animation for `off`, `raised`, `lowered`; absent scenes use the exact checkpoint fallback. No new camera, drone, scanner or target-lock capability is enabled. [V2 receipt](work/receipts/20261208-COM-embodiment-interface-v2.md).


## December 12 Scouter OS camera/record checkpoint

[Accepted v0.1](work/20261212-SCOUTER-OS-v0.1.md) governs this isolated candidate over older radial descriptions. Direct Camera/P and the Camera application use the existing capture bridge/HTTP authority; gameplay release remains false. The explicit disposable synthetic room can opt into a viewfinder. The capture copies the actual active player/third-person camera pose, excludes first-person hands and target-outline layers, and renders a separate clean world viewport. This path is implemented; actual pixels remain Unknown on this socket/display-denied runner.

Shutter now creates a local preview. Save explicitly uploads; Retake and Discard explicitly dispose of unsaved bytes. Close/raise/Back protect the preview and note; disconnect retains local review while disabling reuse under another visit. Failed save retries identical bytes and one request UUID. Existing capture lens metadata holds an immutable request fingerprint/hash so a lost response can return the same authorized record without a schema migration or independent photo store. Gallery offers My photos (ownership filter, not privacy) and the existing shared inbox; inline image reads carry the current authorized visit token, never a credential in a URL.

The explicitly synthetic Scanner tool permits movement/look. Records opens a detailed Compendium panel; server-confirmed identification and an explicitly attached owned saved photo are separate steps. Only verified file-backed association completes the fixture assignment; client selection, shutter and scan intent do not. No real specimen metadata or placement, new drone capability or general quest engine. [Receipt](work/receipts/20261212-COM-scouter-os-v01-implementation.md).
