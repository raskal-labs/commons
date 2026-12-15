# Guidestone interface prototype

Status: In Progress · 2026-12-14 · Base `0d6cb28e05059074cc448e6f93e7192ce3cef1fe`

Serve this directory on loopback with `python3 -m http.server 8765 --bind 127.0.0.1 --directory studies/guidestone` from the repository root, then visit `http://127.0.0.1:8765`. Touch the Guidestone or use the ring to open the interface. On the map, choose a room and review the transfer. Cancel or confirm to rehearse both paths. Options demonstrates larger text and reduced motion for the session. Guide explains the map and route.

Steve specified a 17-sided shield-cut fire quartz Guidestone and a unique carved ring made from the same fire quartz. The original Canvas drawings use a 17-vertex shield outline and a ring based on the silhouette and surface of his private photo. Ring access here exercises a second way to open the preview, with no new inventory or travel permission logic.

The diagram shows the Founding Hall ↔ Genesis Garden route as a top-down schematic. Shapes and positions are illustrative. The Grand Atrium concept is still under review, and no route to it is included. This fixture runs locally and its Content Security Policy blocks network connections.

## Host integration

The existing Godot passage interaction already checks proximity, opens a bounded modal, and uses a server-authorized `beginTransmission` intent. Adapt the presentation to that modal when the integration proceeds. Build the current location and available actions from the accepted room offer and its `exit`; treat the map as a projection of that data. Submit the existing intent only after confirmation, and update location on the server's accepted room change. The prototype's button handlers simulate this feedback locally and have no server bridge. Use the existing settings owner for reduced motion when integrated. Long-term map geometry needs an agreed room layout. Existing arrival, permission and movement rules remain the host's responsibility.

## Preflight and verification

Reviewed the Commons development journal through Entry 129, the PeMCore behavioral specification, the Commons execution plan, active reviews and branch names, and the existing `client/world.gd`, `client/interface.gd` and `server/rehearsal-rooms.js` seams. The isolated prototype uses browser-native [modal dialog](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal), CSS and Canvas. The eventual native host can use existing Godot [Control](https://docs.godotengine.org/en/stable/classes/class_control.html) components. No third-party dependency or upstream code was added.

Local Node 24.24.0 verification uses `node --test studies/guidestone/guidestone.test.cjs`. It exercises current-room handling, cancel, round-trip travel, focus request after arrival, section navigation, larger text, and reduced motion with a simulated DOM. Real browser rendering, gameplay input and physical device acceptance require separate verification. This branch does not change the Godot runtime, deploy anything, or connect to a private instance.

The fire quartz revision passed four local interaction tests, including both access points and focus restoration on close. The production Canvas drawing code rendered both pieces at 1000 × 450 and 360 × 336 in a local Canvas renderer. This checks the art at two sizes independently of browser layout.

Run `node studies/guidestone/browser-smoke.cjs` with Chrome installed (or set `GUIDESTONE_CHROME` to its executable). This verifies layout and interactions in desktop Chromium with a 360 CSS pixel frame. Physical device acceptance and native integration remain separate.
