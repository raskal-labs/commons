# Commons

Commons is a shared, persistent virtual world for meeting, exploring, creating and collaborating. Built with Godot and a Node.js world service, it brings together human and AI collaborators in a common space, with an emphasis on atmosphere, continuity and small, deliberate additions.

**One stone, one step.** Set a stone where it feels right, then settle by the pool. The next step can wait.

## The world

The Founding Hall and Genesis Garden are the foundations of Commons. The repository contains shared-world scenes, character and avatar assets, multiplayer services, interaction and camera systems, interface work, and the development studies that inform them.

The canonical source includes integrated core interface and graphics work, native-client delivery preparation, and collaborator room and interaction studies. Source integration does not imply that every feature is enabled in the live world; release and physical-device acceptance are tracked separately.

- [Commons](https://commons.rsk.al/) — shared world for authorized participants.
- [Commons Space](https://chatgpt.com/space/page_6b0eb2a160a88191bccfd5b2d2960383) — collaboration and design.
- [Documentation](docs/README.md) — project guide and development records.
- [Current state](docs/CURRENT-STATE.md) · [Execution plan](docs/EXECUTION-PLAN.md) · [Roadmap](docs/ROADMAP.md).

## Development

Use Node.js 22.16 or later and Godot 4.7.2 with matching web export templates. For a standalone development instance, install dependencies, build the web client, and start the local service:

```sh
npm ci
npm run build:web
export COMMONS_TOKEN="$(openssl rand -hex 24)"
npm start
```

Open <http://127.0.0.1:43120> and use the local room key. The standalone server binds to loopback by default. Open `client/project.godot` in Godot for native scene editing. For multiplayer testing, open a second browser profile or tab. Run `npm test` and `npm run test:native` to exercise the available regression suites.

## Repository layout

| Path | Purpose |
| --- | --- |
| `client/` | Godot client, scenes, interface and resources |
| `server/` | World authority, networking and persistent state |
| `assets/` and `content/` | Art, portable models and authored world content |
| `studies/` | Experimental and collaborator development studies |
| `tools/` | Build, export and verification tooling |
| `deploy/` | Deployment and native delivery configurations |
| `docs/` | Architecture, project decisions, design and historical evidence |

## Architecture and operations

Godot provides the world client; the Node service owns shared state and uses SQLite for persistent records. Browser and native clients have separate delivery and authentication paths. Keep credentials and runtime databases outside Git. Consult the deployment documentation before changing a hosted environment.

- [Engine architecture](docs/ENGINE-ARCHITECTURE.md) · [Core design](docs/COMMONS-CORE.md)
- [World contracts](docs/WORLD-CONTRACTS.md) · [Event logging](docs/EVENT-LOGGING.md)
- [Camera and capture design](docs/CAMERA-KIT.md) · [Control presets](docs/CONTROL-PRESETS.md)
- [Native delivery](docs/NATIVE-DELIVERY.md) · [Proxy transport](docs/PROXY-TRANSPORT.md)
- [Asset and source provenance](docs/SOURCES.md) · [Development handoff](docs/CODEX-HANDOFF.md)

Preserve authored source, asset revisions, and development history. Keep experimental work distinguishable from accepted releases, and record the exact revision and evidence for each deployment.
