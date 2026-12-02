# Commons 0.2 · Founding Hall

A Godot hall for meeting, walking around, chatting, and rearranging one shared chair. The scene and chair are editable in Godot. A Node service synchronizes visitors and owns the chair position, occupancy, revision, and chat.

## How we build Commons

**One stone, one step.** Set a stone where it feels right, then settle by the pool. The next step can wait.

## Project documents

Start with the [documentation index](docs/README.md), [current state](docs/CURRENT-STATE.md) and [execution plan](docs/EXECUTION-PLAN.md). This README describes the default-branch prototype. Live and review builds carry separate revisions. [Commons Space](https://chatgpt.com/space/page_6b0eb2a160a88191bccfd5b2d2960383)

## Run locally

Use Node 22.16 or newer. If `public/index.html` is absent, install Godot 4.7.2 and its matching web export templates, then run `npm run build:web` to generate the web build.

```sh
npm ci
COMMONS_TOKEN="$(openssl rand -hex 24)"
printf 'Room key %s\n' "$COMMONS_TOKEN"
export COMMONS_TOKEN
npm start
```

Open <http://127.0.0.1:43120>. Enter a display name and the printed room key. Open a second tab or browser profile to see both visitors. The default standalone server binds to loopback.

Use WASD, arrow keys, or the on-screen controls to walk. Drag inside the hall to look. Use **Move chair**, then click or tap an open floor tile. Both clients will receive the server's saved update. Use **Sit** and **Stand** to try the chair. Only one visitor can occupy it at a time. **Chat** opens the text drawer and focuses the message field in the browser.

## Edit or rebuild

Open `client/project.godot` in Godot 4.7.2. The native editor play session connects to the local server at `ws://127.0.0.1:43120/world` by default. Set `COMMONS_WS_URL` to change the native endpoint. In the browser, both the assets and WebSocket use the page origin.

Install the matching Godot export templates, then run `npm run build:web`. The Web preset uses Compatibility rendering with threads disabled. To verify multiplayer and database behavior, run `npm test`.

## Server and persistence

The default database is `data/commons.sqlite`. The chair position and revision, plus the latest 500 chat messages, persist in SQLite. Connected visitors and the chair occupant live in memory and reset on restart. Back up the database with SQLite's backup API or stop the service before copying the database and its accompanying files.

The included systemd unit and Caddy example show the GameCube deployment. Caddy performs sign-in through Authelia and forwards a private proxy key and authenticated user header. Configure a root-readable `/etc/commons.env` with `COMMONS_HOST`, `COMMONS_PORT`, `COMMONS_TOKEN`, `COMMONS_PROXY_ONLY=1`, `COMMONS_PROXY_ADDRESS`, `COMMONS_ORIGIN`, and `COMMONS_PROXY_KEY`. Keep the matching Caddy config readable only by administrators and Caddy. In proxy-only mode, the service refuses HTTP and WebSocket requests without the expected proxy address, proxy key and authenticated user. The hall still lets visitors choose the names shown in world.

This milestone includes one editable chair and one shared room. AI participants, voice, and a general-purpose room editor are outside this build.

## Camera and capture inbox

In the browser, join the hall and select **Photo**. The shutter saves a JPEG with a 1280-pixel long edge by default. Choose **High quality PNG** for a 1920-pixel long edge. A capture includes the room, world build, layout revision, server timestamp, in-world display name, camera pose, category, and optional note. With the deployed gateway, all signed-in Commons collaborators can see captures.

- **Player view** uses the active player viewpoint. **Selfie** includes the player's avatar.
- **Debug camera** is a separate visual viewpoint. Use the usual look and movement controls and the Raise and Lower buttons. The player stays in place.
- **Fix camera here** locks the lens at the current player or debug viewpoint. Walk back into the frame, let others get into place, use **Check framing**, and select **Save shot**. **Mount on chair** follows the movable chair's position.

The inbox lives at `/captures`. Filter by author, build, type, view, or status. Authors can add notes after the shot. Collaborators can move items from **Mentioned** to **In Progress** or **Verified**. Bug, idea, lore and photo categories use the same inbox. It does not publish selected captures, create issues, or send notifications. For standalone use, enter the local room key when opening the inbox.

The JSON API is `GET /api/captures` and `GET /api/captures/{id}`. Each record links to its protected image. Use the query parameters `kind`, `mode`, `status`, `author`, `build` and `offset` when consuming the inbox from an authorized developer tool. The API can also accept an image from a compatible renderer via `POST /api/captures`. Send JPEG or PNG bytes (8 MiB max), with a matching Content-Type and a URI-encoded JSON `X-Commons-Capture` header containing `mode`, `kind`, and optional `notes`, `position`, `rotationRadians`, or `mount`. Hosted access uses the Commons authentication gateway. On loopback, the developer can use the room key as a Bearer credential; an active local visitor uses the scoped capture token returned on join.

Set `COMMONS_WORLD_BUILD` to the deployed Git revision. The capture index is in the Commons SQLite database. Back it up with the adjacent `captures/<room>/<UTC date>/` tree. The GameCube service stores both under `/var/lib/commons`. Camera controls currently run in the Godot web client.

## Returning characters

The hall currently presents one character per signed-in account. The first visit creates a character with a name and an assigned coat and skin palette. The browser lobby remembers the name. The same authenticated account can continue the character on another device. Local web testing uses a browser-specific key alongside the room key. Private browsing or clearing web storage may reset that local association.

The stored character ID is independent of the connected visitor ID. Name, appearance, and last standing position and facing persist in SQLite. Rejoining from a second tab continues the character there. Seats are released when the session ends. If the saved position is obstructed the hall uses its entry spawn.

Character records support separate slots per owner. The hall opens slot zero.

Change the lobby’s display name, avatar or colour palette before entering. The next visit uses the saved choices. The Bridge Officer and Flight Pilot use the same hall movement and camera controls as the Court Visitor. The avatar sets the standing eye height, and the first-person view uses matching hands and sleeves. External photo views render the full avatar.

### Provisional residents

Commons creates private provisional records for Steve and James. Set `COMMONS_STEVE_ACCOUNT` and `COMMONS_JAMES_ACCOUNT` in the service environment to their exact directory usernames when ready to bind them through the existing trusted sign-in gateway. Steve gets the taller Bridge Officer and James gets the shorter Flight Pilot. A binding preserves an existing character’s identity, position and chosen name. It replaces the previous generic outfit once, then leaves later player edits intact. A lobby name cannot claim a binding. Use distinct authenticated sign-ins for additional participants, human or AI. Commons does not create directory credentials or grant access.

Persistent character IDs are returned to the owning session. Peers see the current display name and appearance with a session ID. New captures use the display name for attribution and a separate private owner reference. Older captures keep their historical attribution.

Editable Godot scenes are under `client/assets/avatars/`. The catalog maps the stable model IDs to those scenes and to the portable GLBs in `assets/avatars/`. The GLBs are for Gallery import and preserve the original outfit colours. After editing the scenes, regenerate them with `godot --headless --path client --script ../tools/export-avatar-assets.gd` from the repository root.
