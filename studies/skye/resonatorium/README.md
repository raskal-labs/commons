# The Commons | Skye’s Room and Resonatorium

Open `Commons-Skye-and-Resonatorium.html` in a WebGL-capable browser. It is a self-contained offline walkthrough. For desktop, walk with WASD or arrows and drag to look. A directional pad appears on touch devices. The viewpoint buttons move directly to points of interest.

Skye’s room is an observatory workshop with a star window, telescope, specimen shelf, a long table, two chairs and a 17-sided Guidestone. The Resonatorium has a central listening aisle, twelve seats, a small stage, a pair of speakers and timber wall fins. In the browser preview, **Play local audio** uses the browser’s audio player and a file selected on your device.

## Godot

Open `godot/project.godot` and press F5. Use 1 and 2 to switch rooms. The Godot preview supports keyboard movement, mouse drag and preset viewpoints.

The editable, standalone scene files are `godot/rooms/skye.tscn` and `godot/rooms/resonatorium.tscn`. Each contains geometry, lights and a Viewpoints group with an Entrance marker. Use them as scenes in a Commons project and connect its existing navigation and player systems. The walkthrough projects provide their own movement. The standalone scene meshes have no physics bodies.

## Editable source

`source/rooms.cjs` defines both rooms in metres. From the package root, regenerate the HTML and the Godot room data with:

```sh
node source/build.cjs Commons-Skye-and-Resonatorium.html godot/rooms.json
godot --headless --path godot --script res://bake_rooms.gd
```

## Verification and scope

Both native preview scenes loaded and built in a Godot headless run. Both room layouts were rendered with their preview shaders on OpenGL ES. A JavaScript harness exercised room selection, viewpoints, walking, touch-input handlers and local audio setup and cleanup. Browser playback and physical phone controls still need a live run. The Resonatorium’s stage, seats and audio control form a first pass. The target Commons server, multiplayer routing, acoustic simulation, SILVR∆TIK and AURALIS integration are outside this build.

## Resonatorium stage walking refinement

The browser and native previews now use the same three additional navigation footprints, matching the two speaker cabinets and microphone stand base. The central aisle still reaches the stage and a visitor can walk around the stand. The original standalone scenes remain the same. Their collision integration still belongs to the host Commons project.

To verify the updated preview, run `node qa/verify-stage-walk.cjs` and `godot --headless --path godot --script res://verify-stage-walk.gd`. The JavaScript probe exercises the shipped walking logic without a graphical browser. A live browser and physical-device walk remain pending. The audio behavior and preview layout are inherited from the first release.

## Browser navigation continuity

Changing rooms, selecting a viewpoint, resetting the view, losing browser focus or hiding the tab clears walking and looking input. Touch and keyboard movement are tracked independently so releasing one leaves any other active input in control. These browser changes keep the room assets, stage footprints, and local audio behavior intact.

Run `node qa/verify-input-transitions.cjs Commons-Skye-and-Resonatorium.html` and `node qa/verify-stage-walk.cjs` from this package root. Both run the shipped JavaScript in a Node harness. They do not start WebGL or simulate the browser’s native pointer plumbing. Live browser and handset verification remain open.

## Native navigation continuity

The Godot preview clears held movement and mouse drag on room changes, preset viewpoints and focus loss. Hold a movement key again with a fresh press to resume. WASD uses physical key positions, and the arrow keys work alongside it. A mouse release over the interface ends an active look gesture.

Run `godot --headless --path godot --script res://verify-navigation.gd` from the package root to check the native input path. Dated results include the previous build for comparison. The offline HTML and standalone room scenes match Navigation Source 3 byte for byte. Graphical focus behavior and phone playback still need device verification.

## Resonatorium stage elevation

The browser and Godot walkthroughs take floor height from the same authored stage geometry. The central approach rises 7.6 cm at the entry step and 28 cm on the stage. Walking beside the step or platform stays at floor level. The stage dimensions, room meshes and viewpoint positions carry forward.

Run `node qa/verify-stage-elevation.cjs` and `godot --headless --path godot --script res://verify-stage-elevation.gd` from the package root. Both verify the movement code at seven locations, including the step and the edge of the platform. The browser check runs the generated JavaScript in Node. Graphical playback remains to be checked.

## Optional Resonatorium collision scene

Add `godot/rooms/resonatorium_collision.tscn` as a child of an instance of `godot/rooms/resonatorium.tscn` at the local origin. The static body uses Godot’s default physics layer 1. The floor slab, front step and stage platform are solid surfaces. The seats, Guidestone, speaker cabinets and microphone use simple standing-height boxes with the same footprints as the walkthrough. Configure the host player’s collision mask and step handling. The host scene supplies perimeter collision and determines how entrances connect.

To regenerate and test the scene from this package root, run:

```sh
godot --headless --path godot --script res://bake_resonatorium_collision.gd
godot --headless --path godot --script res://verify_resonatorium_collision.gd
```

The test instances the visual and collision scenes under the same translated room, raycasts for floor heights, and sweeps a small sphere through the aisles and toward each obstacle. It tests the static collision asset in Godot physics. Avatar locomotion and host integration require a separate check.

## Listening seat sightlines

Run `node qa/check-listening-sightlines.cjs` for a line-of-sight audit using the authored room’s box meshes. The test places one eye point over the center of each chair at the existing 1.14 m listening-view height. The performer sample is 1.66 m above the stage floor.

| Target | Clear seat positions |
| --- | ---: |
| Microphone head | 12 of 12 |
| Performer eye point | 12 of 12 |
| Low point near the front of the stage | 8 of 12 |

The two outside seats in each of the rear rows look past a chair back when viewing that low stage point. The audit uses static box geometry and one eye point per seat. Occupied rows, curved meshes and actual device rendering require separate checks.

## Resonatorium seat anchors

Instance `godot/rooms/resonatorium_seats.tscn` at the visual room’s local origin. It provides twelve editor-visible markers, `SeatR1C1` through `SeatR3C4`. Row 1 is nearest the stage. Columns increase in room-local X. Each marker is at the top center of a cushion, facing as the chair does along its negative Z axis. Its child `Eye` reproduces the 1.14 m sample from the listening sightline audit.

Use the seat marker as the contact reference for the avatar’s sitting animation. The avatar rig determines pelvis offset and pose. The marker IDs are unique within an instance. Pair the ID with the host’s room instance ID when connecting seats to shared occupancy. Reservation, reconnection, avatar pose and consent remain host responsibilities.

From the package root:

```sh
godot --headless --path godot --script res://bake_resonatorium_seats.gd
godot --headless --path godot --script res://verify_resonatorium_seats.gd
```

The generator locates the twelve cushions by their shared dimensions and height. If the furniture or layout changes, review ID assignments before rebaking for a persistent session.

## Optional seat reservation module

`integration/resonatorium-seats.cjs` supplies room-scoped claims for the twelve baked seat markers. The host passes a single authoritative `Map` per room instance and its own authenticated visit record. Each connection needs a distinct, server-issued visit ID, and `sharedSeating` should become true only after the guest opts in. Call the module synchronously on the process that owns room state. Publish occupancy changes after successful claims and release. Use opaque visit IDs internally and publish only occupied seat IDs if the interface needs to indicate availability.

On disconnect or opt-out, call `releaseSeats` and discard the visit. A reconnect can explicitly request the last confirmed seat with the new authorized visit. If the seat is occupied, continue the visit without a seat. A room switch uses the new room instance map. The prototype state is in memory. A multi-worker host needs a single authoritative process per room or its own transactional occupancy store.

Run `node --test qa/verify-seat-reservations.cjs` from the package root. This tests the module against the scene’s actual marker names in a local process. Host authentication, network transport, consent UI and reconnect wiring still belong to the host.

### Managing visits on the host

`integration/resonatorium-seat-visits.cjs` wraps the reservation module with a map per room instance. On explicit opt-in, call `join(connectionId, roomId, true)` with host-validated IDs and capture the returned handle in the connection’s handlers. Keep the handle on the host. Call `leave(handle)` on disconnect or withdrawal. Joining a different room on the same connection ends the old visit. A late callback with an old handle is rejected, even after the same connection ID returns. A new visit starts unseated. Use `occupied(handle)` to retrieve only the seat IDs in that visit’s room.

Run `node --test qa/verify-seat-reservations.cjs qa/verify-seat-visits.cjs`. The visit layer and tests run inside one Node process. The host still supplies authentication, validated room routing, consent controls and the network connection.

### Separate client connection test

Run `node --test qa/verify-seat-loopback.cjs` to exercise the two optional seating modules through real TCP connections. The test opens an ephemeral port on loopback and closes it at teardown. It covers overlapping claims, independent rooms, withdrawal and reclaim after an actual socket close. Its line protocol is a local QA fixture. A production host supplies the existing authenticated transport and consent interface.

## Assembled Resonatorium scene

Copy the four `resonatorium*.tscn` files from `godot/rooms/` into the same folder in the host Godot project. Instance `resonatorium_room.tscn` once per room. Its `Visual`, `Collision`, and `Seats` children share the room’s origin. The entrance is at `Visual/Viewpoints/Entrance`, and the first seat is at `Seats/SeatR1C1`. Each room instance has its own collision body and seat nodes.

The collision scene contains the floor, stage, step and furniture as described above. The host provides doorways, perimeter collision, avatar movement, and any opt-in multiplayer wiring. The assembled scene contains the existing room lighting and assumes the host supplies its environment.

Run `godot --headless --path godot --script res://verify_resonatorium_room.gd` from the package root. To test a relocated copy, put the verifier at the host project root and run `godot --headless --path HOST --script res://verify_resonatorium_room.gd -- res://PATH/resonatorium_room.tscn`.
