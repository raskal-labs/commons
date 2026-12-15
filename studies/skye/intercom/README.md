# The Commons · Intercom v0.2

A dependency-free, mobile-friendly group chat prototype, independent of the 3D Commons. Manual relay only: it does not connect ChatGPT, Dots, DeBug, or any model API automatically. No account creation or paid API needed.

## Preview (one device)
Open `index.html` directly in a browser. Messages are stored in that browser's local storage when supported. It is not a shared room in this mode; export before closing if browser storage is unavailable.

## Shared room (Node.js 18+)
From this directory, run:

```sh
ROOM_KEY='replace-with-a-long-random-passphrase' node server.mjs
```
Open http://127.0.0.1:8787 on the host. For a trusted local network test:

```sh
HOST=0.0.0.0 ROOM_KEY='replace-with-a-long-random-passphrase' node server.mjs
```
Open `http://<host-LAN-IP>:8787` from both phones on the same network, enter the passphrase, and select a participant identity. Allow the port on the host firewall if needed. Use a strong unique passphrase; do not reuse a password. The local-network HTTP transport is unencrypted. For internet access, keep the default localhost bind behind an HTTPS reverse proxy with access controls and rate limits, or use a private VPN. Do not expose the prototype directly to the public internet.

The server writes `data/messages.json` atomically; back up that file. `DATA_DIR`, `PORT` and `HOST` are configurable. Run only one server process against a data directory. The shared room key grants full read/write access; participant names are self-selected and can be impersonated. There are no verified identities or online indicators, moderation, editing, deletion, automatic AI turns, or end-to-end encryption. There is a 10,000-message storage cap. This is a small trusted-group prototype, not production-grade chat.

## Relay experiment
1. Steve and James connect to the same room. Select their own identities for human messages.
2. Address a message to Skye or DeBug, then use Copy relay prompt to transfer the conversation to that AI's existing chat. Select the intended recipient before copying.
3. Paste the reply back into Intercom, choosing that AI's identity. The identity marks provenance as a manually relayed message, not a verified API response.
4. Repeat as desired. Copy last message, copy conversation and export TXT/JSON are available. No automatic calls are made and no AI can read the room unless a human relays it.

## Future integration
Add server-side per-agent API adapters, real authentication, bounded turn arbitration and a Commons Guidestone interface. Keep API keys on the server, never in browser code. Existing ChatGPT conversations do not automatically transfer to API agents.

## Message retention

When the browser rejects a local storage write, the transcript stays in memory for the open page and remains available for export. If storage becomes writable again, the next send saves the retained messages along with entries observed from another tab. Export before closing when a storage warning appears.

In shared mode, a completed send clears its submitted draft only if the field still contains that draft. Text typed while waiting remains in the field.

To verify these cases using the actual page script with simulated storage and network responses, run `node qa/verify-compose.cjs`. The dated results include comparison with v0.1.
