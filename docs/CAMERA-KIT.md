# Camera kit and inventory

**Status** Proposed

Commons currently exposes **Photo** after joining the browser build. There is no inventory screen or binding in the reviewed code. [Camera branch](https://github.com/raskal-labs/commons/blob/feature/capture-inbox/README.md#camera-and-capture-inbox) · [Scope](SCOPE.md)

## Inventory

| Input | Open Inventory | Close or go back |
|---|---|---|
| Keyboard and mouse | **I** or the visible bag button | **I**, **Esc**, or Close |
| Touch | Tap the bag icon with an **Inventory** label | Tap Close or Back |
| Gamepad | West face button while exploring | East face button |
 
Expose Inventory through the options menu as a second route. The object radial stays scoped to the object under the finger or reticle. Opening inventory moves focus into the panel and clears held gameplay inputs. Typing in Chat or a note takes priority over shortcuts. Return focus to the opener or game canvas on close. Keep the touch bag clear of the circle pad, chat and camera controls. Use an actual label or accessible name, with device glyphs once verified.

Start with a short list of owned items and a tool action. Selecting the kit can open its controls immediately. Keep **Photo** as a shortcut once the kit is available. Give James and Steve one kit each in the isolated preview so they can try the interaction. Use capability ownership on the named character. Defer grids, capacity, crafting, equipment slots, trading and a physical pickup sequence until there is a use for them.

## One kit, two pieces

The visor is a small, flip-down smoked-glass eyepiece worn on one side. Give it a brass hinge, a dark green housing and a narrow frame indicator. It frames the resident's own view and receives the drone feed. When carried, the lens folds against the housing. Use the same hardware details on both player models, with an attachment that can accommodate their different shapes.

The drone is a palm-sized, flattened oval with one lens in a recessed swivel, an off-centre brass seam and a small status light. Give it a charcoal shell and a warm ceramic lens surround that will read against the hall's dark surfaces. A brief tilt toward the resident when called and a small hover shift when it takes over framing can give it the feel of a companion you send ahead to look. Use the silhouette and materials to identify it at room scale. Give the player a steady camera horizon. Keep the visor overlay light, with a short source label, framing marks and a shutter pulse. Let framing marks be hidden.

| Camera action | What you see and control | Existing capture mode |
|---|---|---|
| **Visor** | Frame from your own eyes. You can still walk and look while framing. | Player view |
| **Launch drone** | Look through its lens. Move and look as usual to pilot it, with separate altitude controls. Your avatar stays where it was, including when seated. | Debug camera |
| **Selfie** | The drone moves to a framing position facing you. Capture uses the resident's avatar when available. | Selfie |
| **Hold here** | Lock the lens pose where the drone is. Return to your own eyes, then walk into the shot or check framing before taking it. Preserve the existing chair mount as an optional action. | Tripod / mounted |

During drone piloting, give touch a visible **Up**, **Down**, shutter and **Return to visor**. On gamepad, use the left stick to fly, right stick to aim, shoulders for altitude, south face for the shutter, north face for camera actions, and east face to return to the visor. On keyboard and mouse, keep the existing flight and look controls and visible altitude and shutter buttons in the first pass. If keyboard shortcuts are added, bind them only in the camera context and keep them out of text fields. Return to visor leaves a stationary lens so the resident can enter the shot. **Recall** ends the remote view and docks the drone. Leaving the room, disconnecting, or losing device access clears the active camera state. Keep piloting local to the first prototype and reuse existing bounds in Founding Hall. Test that both the initial spawn and travel stay within the room. Suspend avatar movement, world actions and selection hotkeys while piloting.

## Capture, privacy and persistence

Keep separate player and lens poses. Preserve the existing capture mode values and include room, build, layout revision and optional mount identity where supported. The current capture inbox is shared with signed-in collaborators. Preserve its existing access rules and label the existing save path **Send to capture inbox** so the destination is clear. Default to an on-device review of the unsent frame. Add a durable private library only when private storage and access checks exist. Make notes optional and keep the journal's access policy separate from shared developer reports. Manual shutter only.

Persist ownership against the character once inventory capability checks are available. Keep the visor and drone as one item with views and actions. Drone pose, piloting and hover state are session state. Use an owner-only local drone first so photos and flight can be evaluated before adding replicated drone presence. If shared presence proves useful, add a visible pose and status indicator without sharing a camera feed. Keep staff/debug freecam access a separate capability if unrestricted inspection is needed later.

## Codex handoff

1. Use the reconciled Godot camera and character branch in a disposable preview. Read [Controls](CONTROL-PRESETS.md). Keep current Photo and capture API behavior accessible in the existing preview while prototyping inventory, and gate grants with server-checked character ownership before relying on inventory for access.
2. Add one inventory entry and the visor-to-drone transition around the existing Godot finder camera. Use simple original meshes for the visor and drone, with attachment and lens origins that can later take exported art. Reuse the existing modes, shutter, capture inbox and browser text controls.
3. Prove one complete pass on keyboard and touch and then gamepad. Open Inventory, select the kit, use the visor, launch, fly above the table, lock the shot, return to the resident, walk into frame, review and explicitly send. Check that piloting stays available while seated, transitions never move the avatar, input stays out of typing, and exiting or disconnecting clears flight. Verify the existing player, selfie, and mounted modes. Record actual browser and device coverage. Leave deployment and shared drone presence for a later decision.
