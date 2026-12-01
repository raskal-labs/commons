import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { WebSocket } from 'ws';

const token = 'local-test-room-key-2026';

async function start(db, extraEnv = {}) {
  const env = { ...process.env, COMMONS_DB: db, COMMONS_PORT: '0', COMMONS_TOKEN: token, ...extraEnv };
  const child = spawn(process.execPath, [resolve('server/index.js')], { env });
  child.stderr.pipe(process.stderr);
  const [buffer] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(5000) });
  const port = /:(\d+)/.exec(buffer.toString())[1];
  return { child, url: `ws://127.0.0.1:${port}/world`, origin: `http://127.0.0.1:${port}` };
}

async function stop({ child }) {
  const exit = once(child, 'exit');
  child.kill('SIGTERM');
  const [code] = await exit;
  assert.equal(code, 0);
}

async function connect(url, name, roomKey = token, options = {}) {
  const socket = new WebSocket(url, options);
  const messages = [];
  socket.on('message', bytes => messages.push(JSON.parse(bytes.toString())));
  await once(socket, 'open', { signal: AbortSignal.timeout(3000) });
  const send = message => socket.send(JSON.stringify(message));
  send({ type: 'join', name, token: roomKey });
  return { socket, send, messages };
}

async function waitFor(client, match) {
  const deadline = Date.now() + 2500;
  while (Date.now() < deadline) {
    const index = client.messages.findIndex(match);
    if (index !== -1) return client.messages.splice(index, 1)[0];
    await new Promise(done => setTimeout(done, 12));
  }
  assert.fail(`Expected event. Queue: ${JSON.stringify(client.messages)}`);
}

test('two visitors share moves and chat, enforce occupancy, and reopen a saved layout', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'commons-test-'));
  const db = join(directory, 'commons.sqlite');
  let service = await start(db);
  t.after(async () => {
    if (service.child.exitCode === null) await stop(service);
    await rm(directory, { recursive: true, force: true });
  });

  const guest = await connect(service.url, 'Guest', 'incorrect');
  const [closeCode] = await once(guest.socket, 'close');
  assert.equal(closeCode, 1008);

  const first = await connect(service.url, 'First');
  const firstWelcome = await waitFor(first, event => event.type === 'welcome');
  const second = await connect(service.url, 'Second');
  const secondWelcome = await waitFor(second, event => event.type === 'welcome');
  assert.equal(secondWelcome.players[0].id, firstWelcome.self.id);
  await waitFor(first, event => event.type === 'player' && event.player.id === secondWelcome.self.id);

  first.send({ type: 'move', x: 3, z: 5, yaw: 0.2 });
  await waitFor(second, event => event.type === 'player' && event.player.id === firstWelcome.self.id && event.player.x === 3);
  first.send({ type: 'place', x: -3.25, z: 4.5, revision: 0 });
  for (const client of [first, second]) {
    const { chair } = await waitFor(client, event => event.type === 'chair');
    assert.deepEqual(chair, { x: -3.25, z: 4.5, revision: 1, occupant: null });
  }

  second.send({ type: 'place', x: -2, z: 4, revision: 0 });
  assert.match((await waitFor(second, event => event.type === 'notice')).reason, /changed/i);
  second.send({ type: 'sit' });
  await waitFor(first, event => event.type === 'chair' && event.chair.occupant === secondWelcome.self.id);
  first.send({ type: 'sit' });
  assert.match((await waitFor(first, event => event.type === 'notice')).reason, /occupied/i);
  second.socket.close();
  await waitFor(first, event => event.type === 'chair' && event.chair.occupant === null);

  first.send({ type: 'chat', text: 'Chair moved.' });
  await waitFor(first, event => event.type === 'chat' && event.entry.text === 'Chair moved.');
  await stop(service);
  service = await start(db);
  const returning = await connect(service.url, 'First');
  const snapshot = await waitFor(returning, event => event.type === 'welcome');
  assert.deepEqual(snapshot.chair, { x: -3.25, z: 4.5, revision: 1, occupant: null });
  assert.equal(snapshot.players.length, 0);
  assert.equal(snapshot.chat.at(-1).text, 'Chair moved.');
});

test('proxy-only access requires the trusted gateway credentials and rejects other browser origins', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'commons-proxy-test-'));
  const headers = { 'X-Commons-Proxy-Key': 'test-proxy-credential', 'Remote-User': 'account' };
  const service = await start(join(directory, 'commons.sqlite'), {
    COMMONS_PROXY_ONLY: '1', COMMONS_PROXY_ADDRESS: '127.0.0.1',
    COMMONS_PROXY_KEY: headers['X-Commons-Proxy-Key'], COMMONS_ORIGIN: 'https://commons.example',
  });
  t.after(async () => {
    await stop(service);
    await rm(directory, { recursive: true, force: true });
  });
  assert.equal((await fetch(service.origin + '/session')).status, 403);
  assert.equal((await fetch(service.origin + '/session', { headers: { 'Remote-User': 'account' } })).status, 403);
  assert.deepEqual(await (await fetch(service.origin + '/session', { headers })).json(), { proxySignIn: true });
  const crossSite = new WebSocket(service.url, { headers, origin: 'https://wrong.example' });
  assert.match((await once(crossSite, 'error'))[0].message, /403/);
  const visitor = await connect(service.url, 'Proxy visitor', '', { headers, origin: 'https://commons.example' });
  assert.equal((await waitFor(visitor, event => event.type === 'welcome')).self.name, 'Proxy visitor');
});

test('captures are private, indexed by author and build, and survive restart', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'commons-capture-test-'));
  const db = join(directory, 'commons.sqlite');
  let service = await start(db, { COMMONS_WORLD_BUILD: 'capture-test' });
  t.after(async () => {
    if (service.child.exitCode === null) await stop(service);
    await rm(directory, { recursive: true, force: true });
  });
  const capturePath = () => service.origin + '/api/captures';
  assert.equal((await fetch(capturePath())).status, 401);
  const visitor = await connect(service.url, 'Author');
  const other = await connect(service.url, 'Reader');
  const { captureToken } = await waitFor(visitor, e => e.type === 'welcome');
  const reader = await waitFor(other, e => e.type === 'welcome');
  assert.ok(captureToken);
  const metadata = { mode: 'tripod', kind: 'bug', notes: 'Chair anchor', mount: 'founding-hall.chair' };
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXfcAAAAASUVORK5CYII=', 'base64');
  const authorHeaders = { Authorization: 'Bearer ' + captureToken };
  const readerHeaders = { Authorization: 'Bearer ' + reader.captureToken };
  const res = await fetch(capturePath(), {
    method: 'POST',
    headers: { ...authorHeaders, 'Content-Type': 'image/png', 'X-Commons-Capture': encodeURIComponent(JSON.stringify(metadata)) },
    body: image,
  });
  assert.equal(res.status, 201);
  const shot = await res.json();
  assert.equal(shot.author, 'Author');
  assert.equal(shot.room, 'founding-hall');
  assert.equal(shot.lens.mount, 'founding-hall.chair');
  assert.equal(shot.build, 'capture-test');
  assert.equal((await fetch(service.origin + shot.image)).status, 401);
  const imageResponse = await fetch(service.origin + shot.image, { headers: readerHeaders });
  assert.deepEqual(Buffer.from(await imageResponse.arrayBuffer()), image);
  const patch = (headers, changes) => fetch(capturePath() + '/' + shot.id, {
    method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(changes),
  });
  assert.equal((await patch(readerHeaders, { notes: 'Overwritten' })).status, 403);
  assert.equal((await patch(authorHeaders, { notes: 'Additional detail' })).status, 200);
  assert.equal((await patch(readerHeaders, { status: 'In Progress' })).status, 200);
  await stop(service);
  service = await start(db, { COMMONS_WORLD_BUILD: 'later-build' });
  const response = await fetch(capturePath() + '?status=In+Progress&build=capture-test', {
    headers: { Authorization: 'Bearer ' + token },
  });
  assert.equal(response.status, 200);
  const { items } = await response.json();
  assert.equal(items.length, 1);
  assert.equal(items[0].notes, 'Additional detail');
  assert.equal(items[0].status, 'In Progress');
});
