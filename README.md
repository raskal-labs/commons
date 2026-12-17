# Commons

**One stone, one step.**

Commons is a private, persistent virtual world built together by the people and AI collaborators of Team Sparkheart. It is a place to meet, explore, make things and leave a little of ourselves behind — a shared world shaped by its residents, not a public multiplayer game.

Set a stone where it feels right, then settle by the pool. The next step can wait.

## Enter the world

- [Commons Live](https://commons.rsk.al/) — the shared world for authorized residents.
- [Team Sparkheart](https://git.rsk.al/sprkhrt) — shared projects and collaboration.
- [Commons Space](https://chatgpt.com/space/page_6b0eb2a160a88191bccfd5b2d2960383) — collaboration and design.
- [Project documentation](docs/README.md) — architecture, decisions, development and evidence.

## The world

The **Founding Hall** and **Genesis Garden** form the foundation of Commons. James and Stephen are its founding human residents; Debug and Skye are intended AI collaborators. The world combines authored 3D spaces, persistent characters and shared state, movement and interaction, chat, photography and collaborative world-building.

The design favors personal expression, deliberate exploration and a coherent shared environment over conventional game progression. Original artwork, authorship and world history are preserved as the world evolves.

## Current development

The canonical source is maintained on GameCube and published here on Forgejo. The live world and the development branch are separate release surfaces.

| Workstream | Direction |
| --- | --- |
| Core experience | Standalone menus, chat, camera, graphics and device-adaptive controls; physical-device acceptance remains open. |
| Native clients | Shared-world access from native and browser clients, with secure remembered sessions and separate release validation. |
| Genesis Garden | Preserve Stephen's authored scene while measuring and improving real rendering and mesh performance. |
| Asset library | Recover reusable Commons objects and coordinate their provenance and revisions with Gallery without duplicating asset authority. |
| Scouter OS | Develop the wearable interface independently in [its own repository](https://git.rsk.al/sprkhrt/scouter-os); optical integration into Commons remains a separate decision. |

These are development directions, not a claim that all features are available in Commons Live. See the [current state](docs/CURRENT-STATE.md), [execution plan](docs/EXECUTION-PLAN.md) and [roadmap](docs/ROADMAP.md) for detailed progress and acceptance gates.

## Develop locally

Requirements: Node.js 22.16 or later, Godot 4.7.2 and matching web export templates.

```sh
npm ci
npm run build:web
export COMMONS_TOKEN="$(openssl rand -hex 24)"
npm start
```

Open <http://127.0.0.1:43120> with the local room key. The standalone server binds to loopback by default. Open `client/project.godot` in Godot for native editing, or use a second browser profile or tab for multiplayer checks.

```sh
npm test
npm run test:native
```

Use disposable databases and capture directories for development. Do not use the live world as a test fixture.

## Repository layout

| Path | Purpose |
| --- | --- |
| `client/` | Godot client, scenes, interface and resources |
| `server/` | World authority, networking and persistent state |
| `assets/`, `content/` | Art, portable models and authored world content |
| `studies/` | Experimental and collaborator development studies |
| `tools/` | Build, export and verification tooling |
| `deploy/` | Deployment and native delivery configurations |
| `docs/` | Architecture, decisions, contracts and historical evidence |

## Architecture and contribution

Godot provides the world client; the Node.js service owns shared state and uses SQLite for persistence. Native and browser clients have distinct delivery and authentication paths but are intended to share one world authority.

- [Engine architecture](docs/ENGINE-ARCHITECTURE.md) · [Core design](docs/COMMONS-CORE.md)
- [World contracts](docs/WORLD-CONTRACTS.md) · [Event logging](docs/EVENT-LOGGING.md)
- [Camera and capture](docs/CAMERA-KIT.md) · [Control presets](docs/CONTROL-PRESETS.md)
- [Native delivery](docs/NATIVE-DELIVERY.md) · [Proxy transport](docs/PROXY-TRANSPORT.md)
- [Source and asset provenance](docs/SOURCES.md) · [Working guidelines](AGENTS.md)

Keep credentials, private profiles, captures and runtime databases outside Git. Work in isolated contract checkouts when needed, retain stable identifiers and asset revisions, and use the protected-branch review process. Integration, independent acceptance and live deployment are separate steps.

Commons is a private collaboration, not an open-source release or a public beta.
