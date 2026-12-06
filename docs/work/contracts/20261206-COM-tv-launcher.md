# Commons TV launcher

**In Progress**. Authorized December 6: executable single player-selection page for James/raskal and Stephen/silvratik, Controller, Settings, Enter World and return/switch, one canonical world with existing character IDs and persistence. No TV authentication prompt. Phone authenticates independently as the same resident; existing one-minute companion challenge remains necessary to target the active world session. Before-game Controller explains the working post-entry path accurately.

## Identity and trust

Only CT108 source at the exact internal HTTPS origin may reach `/tv/` without Authelia. Caddy strips incoming identity, TV marker and proxy credentials first. It asserts a TV marker only on that source+path matcher, through the existing keyed peer transport. The server independently checks peer, credential, marker and Host. POST `/tv/player` requires exact internal Origin, JSON and the literal choice `james` or `stephen`; incoming Remote-User has no authority here. A random 256-bit opaque server-held session maps only those two existing subjects. Cookie: Secure, HttpOnly, SameSite Strict, Path `/tv/`, 12h expiry. Session/upgrade paths require it; launcher/art alone do not. Rotation closes only the old TV session sockets and revokes its phone. Server restart invalidates TV sessions, without modifying profiles.

Normal internal browsers, public origin, four-resident gate and same-account phone ownership retain Authelia. A TV cookie cannot authorize ordinary `/session`, `/world`, `/controller` or public traffic. Missing/wrong WS Origin fails closed. Duplicate assertion headers fail closed. TV entry refuses an already active player rather than evicting another browser. Public entry retains the existing single-character continuation policy.

Tradeoff: Sunshine pairing is the human trust boundary. Anyone controlling the paired stream can choose either human resident and perform their authorized actions. Host/CT108 administrators and processes on the dedicated CT source remain trusted; source IP plus existing private proxy credential is not process attestation. Do not put untrusted browser workloads in CT108. This is intentional shared-TV access, not an authentication method for other browsers. No public unauthenticated route, account directory selector, manual player token, TLS bypass or DB migration.

## UI and art

Native HTML buttons, visible focus, arrows/Enter, Gamepad API D-pad/stick + south button. F10 or held Back/View returns; in-world Options includes Return to launcher. Disconnect unloads the world client; authoritative departure saves existing scoped pose. Motion/audio match the actual runtime options and persist per player on this TV. In-world edits propagate back. Graphics remains the existing automatic browser setting, accurately described. No speculative preset or volume toggle.

Artwork is an environment-only render of exact pack `cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b`, authored by Stephen, mounted by the existing digest-verifying presentation adapter. Camera, scene, renderer and engine are retained in `assets/tv/render.json`; image hashes accompany the receipt. No image generation or external character art. Landscape 1920×1080, portrait 1200×1800, cover 600×900, icon 256×256. Cover configured via supported Sunshine `image-path`; landscape used by launcher, source sizes retained. No Moonlight banner API is claimed.

## Reuse preflight

**Verified**: existing Node HTTP/crypto, ws 8.23.1 (ISC), audited profiles, Godot 4.7.2 and the exact live Garden pack. Build using native browser buttons/Fetch/Gamepad API, Godot camera rendering, existing companion and Caddy matchers/forward_auth. No dependency or upstream code import. Frameworks and alternate gamepad stacks add unjustified surface. Reference: [Sunshine image-path PNG contract](https://docs.lizardbyte.dev/projects/sunshine/v2025.118.151840/md_docs_2api.html), [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API), [Caddy matchers](https://caddyserver.com/docs/caddyfile/matchers). Checked 2026-12-06. Actual browser and deployed acceptance, not upstream claims, determine Verified scope.

Foundation lineage reviewed through `5e13500`, including `77efb17` transport receipt. Adopt duplicate identity rejection and mandatory exact WS Origins; keep deployed keyed CT topology. Unix-socket isolation assumes a common dedicated UID/filesystem boundary not established between CT102 and CT108; do not adopt that transport or unrelated features.
