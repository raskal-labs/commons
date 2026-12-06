import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { lstatSync, realpathSync, statSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';

const [artifact, scratch, build = 'transmission-review'] = process.argv.slice(2);
if (!artifact || !scratch) throw new Error('Usage: node tools/review-transmission.js WEB_EXPORT PRIVATE_TMP_DIRECTORY [BUILD_ID]');
const web = realpathSync(artifact);
const data = resolve(scratch);
if (!data.startsWith('/tmp/') || realpathSync(data) !== data || statSync(data).mode & 0o077 ||
    !lstatSync(join(web, 'index.pck'), { throwIfNoEntry: false })?.isFile()) {
  throw new Error('Pass the review Web export and a private directory created with mktemp -d under /tmp.');
}
const address = '127.0.0.1';
const key = randomUUID();
const upstreamOrigin = 'http://127.0.0.1';
const backend = spawn(process.execPath, [fileURLToPath(new URL('../server/index.js', import.meta.url))], {
  env: {
    COMMONS_HOST: address, COMMONS_PORT: '0', COMMONS_DB: join(data, 'world.sqlite'),
    COMMONS_WEB_ROOT: web, COMMONS_WORLD_BUILD: build, COMMONS_TOKEN: randomUUID(),
    COMMONS_PROXY_ONLY: '1', COMMONS_PROXY_ADDRESS: address, COMMONS_PROXY_KEY: key,
    COMMONS_ORIGIN: upstreamOrigin,
    COMMONS_AUDITED_CHAIR_PREVIEW: '1', COMMONS_AUDITED_STARTUP: '1',
    COMMONS_STARTUP_SYSTEM_ACTOR_ID: 'b1ed8608-f58d-4408-88f7-ac3fc5ed9d33',
    COMMONS_PREVIEW_WORLD_ID: 'commons-transmission-review', COMMONS_PREVIEW_ENVIRONMENT_ID: 'loopback',
    COMMONS_PREVIEW_STREAM_ID: 'private-review', COMMONS_PREVIEW_ROOM_ID: 'founding-hall',
    COMMONS_PREVIEW_LAYOUT_REVISION: 'fixture-v1', COMMONS_PREVIEW_CHAIR_ID: 'fixture-hall-chair',
    COMMONS_REVIEW_PROFILES: '1', COMMONS_REVIEW_ROOM_REHEARSAL: '1',
    COMMONS_REVIEW_GARDEN_FIXTURE: '1', COMMONS_REVIEW_TRANSMISSION: '1', COMMONS_COMPANION: '1',
    COMMONS_REVIEW_GENESIS: process.env.COMMONS_REVIEW_GENESIS ?? '1',
    COMMONS_JAMES_ACCOUNT: 'review-james', COMMONS_STEVE_ACCOUNT: 'review-stephen',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
});
backend.once('exit', code => process.exit(code ?? 1));
process.once('SIGTERM', () => backend.kill('SIGTERM'));
process.once('SIGINT', () => backend.kill('SIGTERM'));
const [output] = await once(backend.stdout, 'data', { signal: AbortSignal.timeout(5000) });
const port = Number(/127\.0\.0\.1:(\d+)/.exec(output)?.[1]);
if (!port) {
  backend.kill('SIGTERM');
  throw new Error('The review server did not bind loopback.');
}

for (const [name, account] of [['James', 'review-james'], ['Stephen', 'review-stephen'], ['Debug', 'review-debug'], ['Skye', 'review-skye']]) {
  const adapter = { 'x-commons-proxy-key': key, 'remote-user': account };
  const relay = createServer((incoming, res) => {
    if (!sameOrigin(incoming)) return res.writeHead(403).end();
    const headers = { ...incoming.headers, ...adapter, host: address + ':' + port, origin: upstreamOrigin };
    const forward = request({ host: address, port, method: incoming.method, path: incoming.url, headers },
      result => {
        res.writeHead(result.statusCode, result.headers);
        result.pipe(res);
      });
    forward.on('error', () => res.destroy());
    incoming.pipe(forward);
  });
  function sameOrigin(incoming) {
    const host = address + ':' + relay.address().port;
    return incoming.headers.host === host && (!incoming.headers.origin || incoming.headers.origin === 'http://' + host);
  }
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 16384 });
  relay.on('upgrade', (incoming, socket, head) => {
    if (!sameOrigin(incoming) || !['/world', '/controller/socket'].includes(incoming.url)) return socket.destroy();
    const upstream = new WebSocket('ws://' + address + ':' + port + incoming.url, { headers: adapter, origin: upstreamOrigin });
    upstream.once('error', () => socket.destroy());
    socket.once('close', () => upstream.close());
    upstream.once('open', () => {
      if (socket.destroyed) return upstream.close();
      sockets.handleUpgrade(incoming, socket, head, client => {
        client.on('message', (bytes, binary) => {
          if (upstream.readyState === WebSocket.OPEN) upstream.send(bytes, { binary });
        });
        upstream.on('message', (bytes, binary) => {
          if (client.readyState === WebSocket.OPEN) client.send(bytes, { binary });
        });
        upstream.on('close', (code, reason) => {
          if (code === 1006) client.terminate();
          else client.close(code, reason);
        });
        client.once('error', () => upstream.terminate());
      });
    });
  });
  relay.listen(0, address);
  await once(relay, 'listening');
  console.log(name + ' http://' + address + ':' + relay.address().port + '/');
}
