# Commons views, inventory and camera equipment

**Status** Proposed

The current browser build exposes **Photo** after joining. It has player-view, selfie, debug flight and tripod capture modes. Inventory, independent equipment slots, third-person play and visible camera equipment are proposed here. [Camera branch](https://github.com/raskal-labs/commons/blob/feature/capture-inbox/README.md#camera-and-capture-inbox) · [Scope](SCOPE.md)

## Play views and controls

**First Person** is the first-run default. It fits precise reach and placement in the Founding Hall, especially when two people are near the table or chair. Keep **Third Person** one menu action away and remember the last play view separately from equipment and the Classic/Modern control preset. A new player should be able to find **View** in Options on every input. Also expose a touch View toggle in that menu and offer a keyboard shortcut through the existing binding system when available. Keep gamepad face buttons for their current proposed actions. Reconsider the default after a visit in both rooms.

| View | Movement and look | Actions and return |
|---|---|---|
| **First Person** | Move relative to the view. Drag, right circle pad or right stick looks from the avatar's eyes. | Gamepad uses the centre reticle. Touch uses the visible object under the finger. |
| **Third Person** | Use the same movement inputs. Look orbits a close camera above and behind the avatar. The avatar turns with movement. Orbiting alone leaves the avatar's heading and position steady. | Keep tap and reticle targeting. Check reach and obstruction from the avatar before acting, so an offset camera cannot interact around corners. |
| **Visor framing** | Use the avatar's eye view and the usual walking and look controls. Entering from Third Person temporarily switches to the eye view. | Viewfinder, photo zoom and manual shutter. Back restores the previous play view. |
| **Drone feed** | Route movement and look to the drone. The avatar stays still, including when seated. | Use dedicated altitude, shutter and return controls. Show the drone source throughout. Back restores the previous play view. **Recall** explicitly docks the drone. |
| **Selfie or fixed camera** | Selfie frames from in front. A locked drone pose lets the resident walk into the shot in their chosen play view. | **Check framing** temporarily previews the lens. Back returns to play. Keep the existing chair mount as an option. |

Give Third Person a collision-aware boom that shortens quickly near walls and eases back as clearance returns. Keep a stable horizon, avoid camera bob on the first pass and settle the framing lower when seated. Fade the local body or gear only when the camera is too close, and preserve its visibility to others. In First Person, keep head and visor meshes clear of the local eye camera. Switching views preserves ground position, seat, and basic viewing direction. Capture always uses the explicitly selected lens. The orbit camera remains a gameplay view for the first pass.

## Inventory and two equipment slots

| Input | Open Inventory | Close or go back |
|---|---|---|
| Keyboard and mouse | **I** or the visible bag button | **I**, **Esc**, or Close |
| Touch | Tap the bag icon with an **Inventory** label | Tap Close or Back |
| Gamepad | West face button while exploring | East face button |

Expose Inventory in Options too. The object radial stays scoped to the object under the finger or reticle. Opening Inventory transfers focus and clears held inputs. Chat, notes and modal controls take priority over shortcuts. Return focus to the opener or game canvas on close.

Give each named character distinct **Visor** and **Drone** slots. Each accepts compatible owned items and can be changed or unequipped independently. Issue James and Steve their own starting pair in the preview. Keep authoring data portable with stable item definitions, owned item IDs and slot assignments on the character. The server checks ownership and slot compatibility and persists equipped IDs through reconnect. Keep a simple two-row equipment panel and owned alternatives list.

| Equipped item | Enables | What other players see |
|---|---|---|
| **Visor** | Open first-person framing, take and review photos, and receive the feed of the equipped drone. Works on its own for eye-level photos. | Eyepiece folded at the temple in ordinary play and lowered while framing or using the drone feed. |
| **Drone** | Deploy to a nearby hover or recall from the equipment action. With a visor equipped, pilot remotely, frame selfies, hold a viewpoint and shoot from it. | Docked at the upper back when stowed. A visible drone hovers or moves in the room once launched. |

Return to play leaves the device holding its pose. Recall docks it. If a visor is unequipped during flight, stop piloting and return to play with the drone holding an allowed pose. Recall a drone before swapping or unequipping it. Leaving the room, disconnecting or losing drone access clears deployed state. Replicate equipment appearance and the drone's in-room pose and state. Camera feed and unsent image previews stay local to the owner. Start with bounded room flight and blocking walls. Keep drone piloting separate from world editing, object manipulation, and any future unrestricted staff camera.

## Protected equipment

Mark both characters' starter visors and drones as key equipment on their owned item records. The character can stow an item or swap it for another compatible owned item. Its protected copy remains in that character's inventory across reconnects and normal inventory or world resets.

Offer **Equip**, **Stow** and **Inspect** where relevant. The server rejects removal through any ordinary item action, including Drop, Delete, Discard, Sell, Trade, Transfer and consume or salvage paths if those are added. Applying a loadout or emptying a slot changes only the equipment reference. It leaves ownership intact. Drone launch is a session representation of the owned item. Recall, disconnect, flight cleanup and room exit clear that representation without removing the owned copy. Keep grants idempotent by character and starter item. Verify direct API requests and stale inventory actions as well as the panel.

## Starter art direction

Match the current low-poly, matte Founding Hall props and character palette. Use a few broad planes, shallow bevels, flat colours and a small glass face. Avoid visible propellers and strong emissive effects. Both drones share the same recessed swivel lens, hinge detail and upper-back docking silhouette. A brief turn toward the resident on launch gives the little device character.

| Character | Visor | Drone |
|---|---|---|
| **James** | Compact, rounded one-eye smoked lens. Muted teal housing with a small warm brass hinge. | Short rounded lozenge in muted teal and charcoal. Offset brass seam and one warm amber status light. |
| **Steve** | Broad, shallow rectangular smoked lens. Slate housing, a pale ceramic brow and warm brass pivot. | Wider, low faceted shell with clipped corners, a slate base and a pale ceramic top plate. Warm amber status light. |

The variants share the same capabilities and collision envelope. Make them identifiable by silhouette and material as well as colour. Use head/temple and upper-back attachments that fit each provisional avatar. Check folds and docked clearance while seated. Model each visor with one hinge pivot, each drone with a body and lens pivot, and include regular, folded/docked and deployed states in the review. Keep shutter feedback subtle and allow framing marks to be hidden.

### Visor model uses

| Context | Model and placement |
|---|---|
| **Worn** | Fit the visor to the avatar's temple and one eye. Use a small simplified mesh or share the base geometry if it reads clearly at that scale. Keep the lens silhouette, accent and hinge. Support folded and lowered poses. |
| **Inventory and Equipment** | Use the full mesh in a neutral, close preview with the hinge and lens legible. Frame the item by moving the preview camera. Preserve its world scale in the source asset. |
| **Overworld** | Use the full mesh on a shelf, pedestal or case as an authored display or a character's first acquisition. This scene prop is separate from the owned item. If it grants equipment, enforce per-character eligibility and prevent duplicate grants. Acquired key equipment never spawns a drop prop. |

Start from one source mesh and material set per visor variant. Give it a hinge pivot and predictable temple and resting transforms. Derive a lighter worn version only if the full mesh is too bulky, clips the avatar or has excessive detail at room scale. The mockup heads illustrate fit. Fit the final geometry to the actual avatars.

![Worn, inventory and overworld visor mockups](mockups/visor-model-uses.webp)

## Visor photo HUD

Activating **Take Photo** lowers the equipped visor and opens a small holographic HUD while walking and looking remain active. Use four lightweight corner marks for the viewfinder, a small **− / zoom value / +** control and a manual shutter. Keep touch hit areas comfortably larger than their graphics and clear of the movement pad and system gesture areas. Touches on the controls must not move the camera. Other touch and movement inputs follow the usual gameplay path. For gamepad, use shoulder buttons for zoom only while visor framing is active. Keep flight altitude on the shoulders in Drone view. Use Back to exit the photo mode and restore the prior play view.

Composite the display in this order.

1. Live world render.
2. Subtle visor-specific tint. James uses muted teal and Steve uses cool slate blue. Use the equipped item's tint setting when variants change. Keep it subtle enough to retain scene contrast.
3. Holographic viewfinder, zoom controls and shutter. Composite these above the tint so their contrast and colours stay clear.

Start at **1×** with bounded zoom-in and zoom-out steps. Change the centred capture bounds shown by the viewfinder while preserving the gameplay camera's field of view and sensitivity. At higher zoom, the brackets move closer together. Preserve the selected photo aspect ratio and keep all four bracket corners within the usable scene area. On shutter, use the lens pose and exact bounds at that instant to produce or render the corresponding clean photo. Keep **all** visor tint, framing marks, gameplay UI and shutter feedback out of the resulting image and its review preview. Preserve authored world colours. Verify clean output at 1× and at maximum zoom in both a phone portrait viewport and desktop.

![James and Steve visor HUDs beside the resulting clean photo](mockups/visor-photo-hud.webp)

The mockups describe visual placement and layering. Use the written zoom and crop behaviour for implementation.

## Camera input, capture and privacy

Touch drone view has visible **Up**, **Down**, shutter and **Return to play**. Gamepad uses left stick for flight, right stick for aim, shoulders for altitude, south face for the shutter, north face for camera actions and east face for return. Keyboard and mouse can use existing movement and look with visible altitude and shutter controls in the first pass. Keep a camera label and contextual prompts wherever gameplay bindings are redirected. Clear held inputs when entering or exiting a camera mode.

Keep player pose separate from lens pose. Retain existing capture values `player`, `selfie`, `debug` and `tripod` and map the new equipment UI onto them. Include room, build, layout revision and optional mount identity where supported. Review unsent frames locally and label the existing shared upload **Send to capture inbox**. A durable private library needs its own storage and access checks. Use manual shutter actions.

## Codex handoff

1. Use the reconciled Godot camera and character branch in a disposable preview. Read [Controls](CONTROL-PRESETS.md). Preserve the existing browser Photo route while adding character equipment and server checks.
2. Implement the First Person/Third Person preference and verify view changes while walking, facing a wall and seated. Prove matching touch and gamepad interactions, including a target the orbit camera can see but the avatar cannot reach.
3. Prototype the two starter variants with simple Godot meshes or imported GLBs. Add and exercise both slots independently. Test both player accounts observing each other's visor changes and docked/deployed drone. Clear equipment visuals and deployed state correctly on swap, recall, reconnect and room exit. Verify that a swap or stow retains ownership, protected removal requests fail, and a scripted overworld grant cannot duplicate the item.
4. Reuse the finder camera and capture bridge. Verify visor-only photos, drone deployment and recall without a visor, and piloting with both equipped. Prove that a seated player can launch, align a shot, hold it, return to their selected play view, then review and send. Check input focus on keyboard, touch and gamepad. Verify movement and look while taking photos, crop alignment at each zoom setting, tint changes when switching visors, and clean output with identical colours for the same scene and crop across both visors. Record the actual hardware and browser coverage. Keep deployment separate.
