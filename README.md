# Commons 0.2 · Founding Hall

A Godot hall for meeting, walking around, chatting, and rearranging one shared chair. The scene and chair are editable in Godot. A Node service synchronizes visitors and owns the chair position, occupancy, revision, and chat.

## How we build Commons

**One stone, one step.** Set a stone where it feels right, then settle by the pool. The next step can wait.

## Project documents

- [Engine and architecture decision](docs/ENGINE-ARCHITECTURE.md)
- [Scope and design](docs/SCOPE.md)
- [Draft roadmap and tasks](docs/ROADMAP.md)
- [Design decisions and open questions](docs/DECISIONS.md)
- [Codex handoff and infrastructure review](docs/CODEX-HANDOFF.md)
- [Contributor guidance](AGENTS.md) and [Atlas project profile](PROJECT.yaml)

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
