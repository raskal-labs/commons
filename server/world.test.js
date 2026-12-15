import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { chmod, cp, mkdir, mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { roomSpawn } from './room-spawns.js';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { backup, DatabaseSync } from 'node:sqlite';
import { WebSocket } from 'ws';
import { characters, ownerKey } from './characters.js';
import { auditedChair, previewChairConfig } from './preview-chair.js';
import { auditStartup } from './startup-audit.js';
import { createCheckpoint, recoverCheckpoint, verifyCheckpoint } from './checkpoint.js';
import { companion } from './companion.js';
import { createServer } from 'node:http';
import { DOMAIN_SCHEMA, LEGACY_CAPTURES, LEGACY_TRANSMISSION_SCHEMA } from './startup-schema.js';

const token = 'local-test-room-key-2026';

async function start(db, extraEnv = {}, root = '.') {
  const env = { ...process.env, COMMONS_DB: db, COMMONS_PORT: '0', COMMONS_TOKEN: token, ...extraEnv };
  const child = spawn(process.execPath, [resolve(root, 'server/index.js')], { env });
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

async function connect(url, name, roomKey = token, options = {}, fields = {}) {
  const socket = new WebSocket(url, options);
  const messages = [];
  socket.on('message', bytes => messages.push(JSON.parse(bytes.toString())));
  await once(socket, 'open', { signal: AbortSignal.timeout(3000) });
  const send = message => socket.send(JSON.stringify(message));
  send({ type: 'join', name, token: roomKey, ...fields });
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
  assert.equal(firstWelcome.chairPreview, undefined);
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
  const saved = new DatabaseSync(db, { readOnly: true });
  try {
    assert.equal(saved.prepare("SELECT name FROM sqlite_master WHERE name = 'audit_events'").get(), undefined);
  } finally {
    saved.close();
  }
});

test('pinned Pocket web font retains authenticated static GET/HEAD and missing-file boundaries', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'commons-font-static-'));
  const web = join(directory, 'web');
  await mkdir(web);
  const font = await readFile(new URL('../client/assets/pocket/v1.7/PocketTextReview-Regular.woff', import.meta.url));
  const filename = 'PocketTextReview-Regular.woff';
  await writeFile(join(web, filename), font);
  const headers = { 'X-Commons-Proxy-Key': 'synthetic-font-proxy-key', 'Remote-User': 'font-review' };
  const service = await start(join(directory, 'world.sqlite'), {
    COMMONS_WEB_ROOT: web, COMMONS_PROXY_ONLY: '1', COMMONS_PROXY_ADDRESS: '127.0.0.1',
    COMMONS_PROXY_KEY: headers['X-Commons-Proxy-Key'], COMMONS_ORIGIN: 'https://commons.example',
  });
  t.after(async () => { await stop(service); await rm(directory, {recursive:true,force:true}); });
  assert.equal((await fetch(service.origin + '/' + filename)).status, 403);
  const get = await fetch(service.origin + '/' + filename, {headers});
  assert.equal(get.status, 200);
  assert.equal(get.headers.get('content-type'), 'font/woff');
  assert.equal(get.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(Buffer.from(await get.arrayBuffer()), font);
  const head = await fetch(service.origin + '/' + filename, {headers, method:'HEAD'});
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('content-length'), String(font.length));
  assert.equal((await head.arrayBuffer()).byteLength, 0);
  assert.equal((await fetch(service.origin + '/missing.woff', {headers})).status, 404);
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
  const profile = (await waitFor(visitor, event => event.type === 'welcome')).self;
  assert.equal(profile.name, 'Proxy visitor');
  const state = await (await fetch(service.origin + '/session', { headers })).json();
  assert.equal(state.profile.characterId, profile.characterId);
  const anotherAccount = { ...headers, 'Remote-User': 'second-account' };
  const other = await connect(service.url, 'Proxy visitor', '', { headers: anotherAccount, origin: 'https://commons.example' });
  assert.notEqual((await waitFor(other, event => event.type === 'welcome')).self.characterId, profile.characterId);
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

test('the browser character returns after restart and sessions stay separate', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'commons-character-test-'));
  const db = join(directory, 'commons.sqlite');
  const key = 'b'.repeat(64);
  let service = await start(db);
  t.after(async () => {
    if (service.child.exitCode === null) await stop(service);
    await rm(directory, { recursive: true, force: true });
  });
  async function joinWithKey(name, playerKey, options = {}) {
    const socket = new WebSocket(service.url, options);
    const messages = [];
    socket.on('message', bytes => messages.push(JSON.parse(bytes.toString())));
    await once(socket, 'open', {signal: AbortSignal.timeout(3000)});
    const send = message => socket.send(JSON.stringify(message));
    send({type: 'join', name, token, playerKey});
    return {socket, send, messages};
  }
  const one = await joinWithKey('Field visitor', key);
  const first = (await waitFor(one, event => event.type === 'welcome')).self;
  assert.ok(first.characterId);
  assert.equal(first.model, 'court-visitor');
  one.send({type: 'move', x: 3.2, z: 4.3, yaw: 0.8});
  await waitFor(one, event => event.type === 'player' && event.player.x === 3.2);
  const movedToAnotherTab = once(one.socket, 'close');
  const duplicate = await joinWithKey('', key);
  const second = (await waitFor(duplicate, event => event.type === 'welcome')).self;
  assert.equal((await movedToAnotherTab)[0], 4001);
  assert.equal(second.characterId, first.characterId);
  assert.notEqual(second.id, first.id);
  assert.equal(second.x, 3.2);
  assert.equal(second.z, 4.3);
  assert.equal(second.yaw, 0.8);
  assert.equal(second.palette, first.palette);
  const other = await joinWithKey('Field visitor', 'c'.repeat(64));
  assert.notEqual((await waitFor(other, event => event.type === 'welcome')).self.characterId, first.characterId);
  await stop(service);
  service = await start(db);
  const anonymous = await (await fetch(service.origin + '/session')).json();
  assert.equal(anonymous.profile, undefined);
  const session = await (await fetch(service.origin + '/session', {headers: {'X-Commons-Player-Key': key}})).json();
  assert.equal(session.profile.name, 'Field visitor');
  assert.equal(session.profile.characterId, first.characterId);
  const returning = await joinWithKey('', key);
  const restored = (await waitFor(returning, e => e.type === 'welcome')).self;
  assert.equal(restored.characterId, first.characterId);
  assert.equal(restored.x, 3.2);
  assert.equal(restored.seated, false);
});

test('provisional residents keep separate editable characters and private sign-in values', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'commons-founders-'));
  const db = join(directory, 'commons.sqlite');
  const origin = 'https://commons.example';
  const headers = user => ({ 'X-Commons-Proxy-Key': 'test-proxy-credential', 'Remote-User': user });
  const env = {
    COMMONS_PROXY_ONLY: '1', COMMONS_PROXY_ADDRESS: '127.0.0.1',
    COMMONS_PROXY_KEY: 'test-proxy-credential', COMMONS_ORIGIN: origin,
    COMMONS_STEVE_ACCOUNT: 'private-steve-login', COMMONS_JAMES_ACCOUNT: 'private-james-login',
  };
  let service = await start(db, env);
  t.after(async () => {
    if (service.child.exitCode === null) await stop(service);
    await rm(directory, { recursive: true, force: true });
  });
  const session = async user => (await fetch(service.origin + '/session', { headers: headers(user) })).json();
  const steve = (await session('private-steve-login')).profile;
  const james = (await session('private-james-login')).profile;
  assert.equal(steve.model, 'bridge-officer');
  assert.equal(james.model, 'flight-pilot');
  assert.equal(james.palette, -1);
  assert.notEqual(james.characterId, steve.characterId);
  assert.equal((await session('unbound')).profile, undefined);
  const other = await connect(service.url, 'James', '', { headers: headers('unbound'), origin });
  const otherWelcome = await waitFor(other, event => event.type === 'welcome');
  assert.equal(otherWelcome.self.model, 'court-visitor');

  const owner = new WebSocket(service.url, { headers: headers('private-james-login'), origin });
  const messages = [];
  owner.on('message', payload => messages.push(JSON.parse(payload)));
  await once(owner, 'open', { signal: AbortSignal.timeout(3000) });
  owner.send(JSON.stringify({ type: 'join', name: 'Pilot', model: 'bridge-officer', palette: 3 }));
  const changed = (await waitFor({ messages }, event => event.type === 'welcome')).self;
  assert.equal(changed.name, 'Pilot');
  assert.equal(changed.model, 'bridge-officer');
  assert.equal(changed.palette, 3);
  assert.equal(changed.characterId, james.characterId);
  const { player } = await waitFor(other, event => event.type === 'player' && event.player.name === 'Pilot');
  assert.equal(player.characterId, undefined);
  assert.equal(JSON.stringify(player).includes('private-james-login'), false);
  assert.equal((await (await fetch(service.origin + '/api/captures', {
    headers: headers('private-james-login'),
  })).json()).author, 'Pilot');

  await stop(service);
  service = await start(db, env);
  assert.deepEqual((await session('private-james-login')).profile, {
    name: 'Pilot', model: 'bridge-officer', palette: 3, characterId: james.characterId,
  });
  assert.deepEqual((await session('private-steve-login')).profile, steve);

  const invalid = new WebSocket(service.url, { headers: headers('private-steve-login'), origin });
  await once(invalid, 'open', { signal: AbortSignal.timeout(3000) });
  invalid.send(JSON.stringify({ type: 'join', model: 'toString', palette: 1 }));
  assert.equal((await once(invalid, 'close'))[0], 1008);
});

const previewOrigin = 'https://preview.example';
const previewKey = 'disposable-test-proxy-key';
const previewEnv = {
  COMMONS_PROXY_ONLY: '1', COMMONS_PROXY_ADDRESS: '127.0.0.1',
  COMMONS_PROXY_KEY: previewKey, COMMONS_ORIGIN: previewOrigin,
  COMMONS_AUDITED_CHAIR_PREVIEW: '1', COMMONS_PREVIEW_WORLD_ID: 'review-world',
  COMMONS_PREVIEW_ENVIRONMENT_ID: 'review-env', COMMONS_PREVIEW_STREAM_ID: 'review-stream',
  COMMONS_PREVIEW_ROOM_ID: 'hall', COMMONS_PREVIEW_LAYOUT_REVISION: 'layout-1',
  COMMONS_PREVIEW_CHAIR_ID: 'hall-chair',
};
const previewOptions = account => ({
  origin: previewOrigin,
  headers: { 'X-Commons-Proxy-Key': previewKey, 'Remote-User': account },
});
const previewTarget = { roomId: 'hall', roomRevision: 'layout-1', placementId: 'hall-chair' };
const previewMove = { type: 'place', ...previewTarget, requestId: 'move-1', revision: 4, x: 3, z: 4 };
const msg = (client, type) => waitFor(client, event => event.type === type);

async function previewFixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'commons-preview-chair-'));
  const path = join(directory, 'preview.sqlite');
  const db = new DatabaseSync(path);
  let service;
  t.after(async () => {
    if (service?.child.exitCode === null) await stop(service);
    db.close();
    await rm(directory, { recursive: true, force: true });
  });
  db.exec(`CREATE TABLE chair (id INTEGER PRIMARY KEY CHECK (id = 1),
    x REAL NOT NULL, z REAL NOT NULL, revision INTEGER NOT NULL);
    INSERT INTO chair VALUES (1, -3, 4, 4);`);
  const restart = async (root, env = {}) => {
    if (service?.child.exitCode === null) await stop(service);
    service = await start(path, { ...previewEnv, ...env }, root);
    return service;
  };
  return {
    db, path, restart,
    state: () => ({ ...db.prepare('SELECT x, z, revision FROM chair').get() }),
    events: () => db.prepare('SELECT * FROM audit_events ORDER BY stream_seq').all(),
    chairEvents: () => db.prepare("SELECT * FROM audit_events WHERE type = 'placement.updated' ORDER BY stream_seq").all(),
  };
}

async function previewPeers(service) {
  const first = await connect(service.url, 'Test mover', '', previewOptions('private-first-account'));
  const welcome = await msg(first, 'welcome');
  const second = await connect(service.url, 'Test peer', '', previewOptions('private-second-account'));
  assert.deepEqual((await msg(second, 'welcome')).chairPreview, previewTarget);
  assert.deepEqual(welcome.chairPreview, previewTarget);
  return { first, second, welcome };
}

async function assertNoChairBroadcast(first, second) {
  // A peer-visible move follows the attempted action on both ordered sockets.
  first.send({ type: 'move', x: -2, z: 5, yaw: 1.25 });
  for (const client of [first, second]) {
    await waitFor(client, event => event.type === 'player' && event.player.yaw === 1.25);
    assert.equal(client.messages.some(event => event.type === 'chair'), false);
  }
  assert.equal(second.messages.some(event => event.type === 'chairAck'), false);
}

test('authenticated preview publishes a committed chair and privately acknowledges durable replay', async t => {
  const fixture = await previewFixture(t);
  const service = await fixture.restart();
  const unauthenticated = new WebSocket(service.url, {
    origin: previewOrigin, headers: { 'Remote-User': 'private-first-account' },
  });
  assert.match((await once(unauthenticated, 'error'))[0].message, /403/);
  const { first, second, welcome } = await previewPeers(service);
  assert.deepEqual(welcome.chair, { x: -3, z: 4, revision: 4, occupant: null });
  first.send({ ...previewMove, actorId: 'spoofed', account: 'private-second-account' });
  assert.deepEqual(await msg(first, 'chairAck'), {
    type: 'chairAck', requestId: 'move-1', status: 'committed', revision: 5,
  });
  for (const client of [first, second]) {
    assert.deepEqual(await msg(client, 'chair'), {
      type: 'chair', chair: { x: 3, z: 4, revision: 5, occupant: null },
    });
  }
  const [event] = fixture.chairEvents();
  assert.equal(fixture.chairEvents().length, 1);
  assert.equal(event.actor_id, fixture.db.prepare('SELECT actor_id FROM preview_chair_actors WHERE account = ?')
    .get('private-first-account').actor_id);
  assert.match(event.actor_id, /^[a-f0-9-]{36}$/);
  assert.doesNotMatch(JSON.stringify(event), /private-first-account|private-second-account|Test mover|spoofed/);
  assert.deepEqual([event.world_id, event.environment_id, event.stream_id, event.type, event.class, event.visibility],
    ['review-world', 'review-env', 'review-stream', 'placement.updated', 'mutation', 'internal']);
  const payload = JSON.parse(event.payload);
  assert.deepEqual(payload.before.transform.position, [-3, 0, 4]);
  assert.equal(payload.before.revision, 4);
  assert.deepEqual(payload.after.transform.position, [3, 0, 4]);
  assert.equal(payload.after.revision, fixture.state().revision);
  first.send(previewMove);
  assert.equal((await msg(first, 'chairAck')).status, 'replayed');
  await assertNoChairBroadcast(first, second);
  assert.equal(fixture.chairEvents().length, 1);
  second.send({ ...previewMove, revision: 5, x: -4 });
  assert.equal((await msg(second, 'chairAck')).status, 'committed');
  assert.equal(fixture.chairEvents().length, 2);

  const resumed = await previewPeers(await fixture.restart());
  assert.deepEqual(resumed.welcome.chair, { x: -4, z: 4, revision: 6, occupant: null });
  resumed.first.send(previewMove);
  assert.deepEqual(await msg(resumed.first, 'chairAck'), {
    type: 'chairAck', requestId: 'move-1', status: 'replayed', revision: 5,
  });
  resumed.first.send({ ...previewMove, x: 3.001 });
  assert.equal((await msg(resumed.first, 'chairAck')).status, 'idempotency_conflict');
  await assertNoChairBroadcast(resumed.first, resumed.second);
  assert.deepEqual(fixture.state(), { x: -4, z: 4, revision: 6 });
  assert.equal(fixture.chairEvents().length, 2);
});

test('preview rejects invalid actions and rolls back chair state when event insertion fails', async t => {
  const fixture = await previewFixture(t);
  const { first, second } = await previewPeers(await fixture.restart());
  for (const [change, status] of [
    [{ requestId: undefined }, 'invalid'],
    [{ requestId: 'x'.repeat(129) }, 'invalid'],
    [{ x: '3' }, 'invalid'],
    [{ x: 6.401 }, 'invalid'],
    [{ x: 1, z: 1 }, 'invalid'],
    [{ roomId: 'elsewhere' }, 'invalid'],
    [{ roomRevision: 'old-layout' }, 'invalid'],
    [{ placementId: 'another-chair' }, 'invalid'],
    [{ revision: 3 }, 'stale_revision'],
    [{ x: -3 }, 'no_change'],
  ]) {
    first.send({ ...previewMove, ...change });
    assert.equal((await msg(first, 'chairAck')).status, status);
  }
  await assertNoChairBroadcast(first, second);

  second.send({ type: 'sit' });
  for (const client of [first, second]) assert.ok((await msg(client, 'chair')).chair.occupant);
  first.send(previewMove);
  assert.equal((await msg(first, 'chairAck')).status, 'occupied');
  await assertNoChairBroadcast(first, second);
  second.send({ type: 'stand' });
  for (const client of [first, second]) assert.equal((await msg(client, 'chair')).chair.occupant, null);

  fixture.db.exec(`CREATE TRIGGER test_audit_failure BEFORE INSERT ON audit_events
    BEGIN SELECT RAISE(ABORT, 'Injected write failure'); END;`);
  first.send(previewMove);
  assert.equal((await msg(first, 'chairAck')).status, 'save_failed');
  await assertNoChairBroadcast(first, second);
  assert.equal(fixture.chairEvents().length, 0);
  assert.deepEqual(fixture.state(), { x: -3, z: 4, revision: 4 });

  fixture.db.exec('DROP TRIGGER test_audit_failure');
  first.send(previewMove);
  assert.equal((await msg(first, 'chairAck')).status, 'committed');
  assert.equal((await msg(second, 'chair')).chair.revision, 5);
  assert.equal(fixture.chairEvents().length, 1);
});

const auditSubject = 'synthetic-audit-subject';
const peerSubject = 'synthetic-peer-subject';
const playerKey = 'e'.repeat(64);
const joinPreview = (service, name, fields, subject = auditSubject) =>
  connect(service.url, name, token, previewOptions(subject), { playerKey, ...fields });
const savedCharacter = ({ db }) =>
  db.prepare('SELECT * FROM characters WHERE owner = ?').get('account:' + auditSubject);

async function movePlayer(client, pose) {
  client.send({ type: 'move', ...pose });
  await waitFor(client, e => e.type === 'player' && e.player.x === pose.x &&
    e.player.z === pose.z && e.player.yaw === pose.yaw);
}

async function leave(client, peer, self) {
  client.socket.close();
  await waitFor(peer, e => e.type === 'left' && e.id === self.id);
}

test('preview audits actual character edits and pose checkpoints in the chair stream', async t => {
  const fixture = await previewFixture(t);
  const service = await fixture.restart();
  const peer = await joinPreview(service, 'Synthetic peer', {}, peerSubject);
  await msg(peer, 'welcome');
  const first = await joinPreview(service, 'Initial synthetic name',
    { model: 'flight-pilot', palette: 2, actorId: 'forged-actor', requestId: 'forged-request' });
  const { self, captureToken } = await msg(first, 'welcome');
  assert.equal(captureToken, undefined);
  const observed = await waitFor(peer, e => e.type === 'player' && e.player.id === self.id);
  assert.deepEqual(Object.keys(observed.player).sort(), ['id', 'model', 'name', 'palette', 'seated', 'x', 'yaw', 'z']);
  const actor = fixture.db.prepare('SELECT actor_id FROM preview_chair_actors WHERE account = ?').get(auditSubject).actor_id;
  const target = { roomId: 'hall', roomRevision: 'layout-1', characterId: self.characterId };
  assert.deepEqual(JSON.parse(fixture.events()[1].payload), {
    ...target, appearance: { model: 'flight-pilot', palette: 2 },
  });
  first.send(previewMove);
  assert.equal((await msg(first, 'chairAck')).status, 'committed');

  // Seat-only activity leaves the durable pose untouched.
  first.send({ type: 'sit' });
  await waitFor(peer, e => e.type === 'chair' && e.chair.occupant === self.id);
  first.send({ type: 'stand' });
  await waitFor(peer, e => e.type === 'chair' && e.chair.occupant === null);
  await leave(first, peer, self);
  assert.equal(fixture.events().length, 3);
  assert.equal(savedCharacter(fixture).x, null);

  const renamed = await joinPreview(service, 'Updated synthetic name');
  const renamedSelf = (await msg(renamed, 'welcome')).self;
  assert.equal(renamedSelf.characterId, self.characterId);
  assert.equal(savedCharacter(fixture).name, 'Updated synthetic name');
  assert.deepEqual(JSON.parse(fixture.events()[3].payload), { ...target, changedFields: ['name'] });

  const edited = await joinPreview(service, '', { model: 'bridge-officer', palette: 3 });
  const editedSelf = (await msg(edited, 'welcome')).self;
  assert.deepEqual(JSON.parse(fixture.events()[4].payload), {
    ...target, changedFields: ['model', 'palette'],
    appearance: { before: { model: 'flight-pilot', palette: 2 }, after: { model: 'bridge-officer', palette: 3 } },
  });
  const departure = { x: -4, z: 5, yaw: 1.5 };
  await movePlayer(edited, departure);
  assert.equal(savedCharacter(fixture).x, null);
  await leave(edited, peer, editedSelf);
  assert.deepEqual(JSON.parse(fixture.events()[5].payload), {
    ...target, before: { x: null, z: null, yaw: null }, after: departure,
  });

  const restarted = await fixture.restart();
  const same = await joinPreview(restarted, 'Updated synthetic name', { model: 'bridge-officer', palette: 3 });
  const resumed = (await msg(same, 'welcome')).self;
  assert.equal(resumed.characterId, self.characterId);
  assert.deepEqual({ x: resumed.x, z: resumed.z, yaw: resumed.yaw }, departure);
  await movePlayer(same, departure);
  await stop(restarted);
  const events = fixture.events();
  assert.deepEqual(events.map(e => [e.stream_seq, e.type]), [
    [1, 'character.created'], [2, 'character.created'], [3, 'placement.updated'],
    [4, 'character.updated'], [5, 'character.updated'], [6, 'character.pose_saved'],
  ]);
  for (const event of events.slice(1)) {
    assert.equal(event.actor_id, actor);
    assert.equal(event.actor_kind, 'participant');
    assert.equal(event.visibility, 'internal');
    assert.equal(event.class, 'mutation');
    assert.equal(event.schema_version, 1);
    assert.equal(event.occurred_at, new Date(event.occurred_at).toISOString());
    assert.equal(event.recorded_at, new Date(event.recorded_at).toISOString());
    assert.match(event.transaction_id, /^[a-f0-9-]{36}$/);
    if (event.type !== 'placement.updated') {
      assert.match(event.request_id, /^[a-f0-9-]{36}$/);
      assert.equal(event.correlation_id, event.request_id);
    }
  }
  assert.equal(new Set(events.map(e => e.request_id)).size, events.length);
  for (const value of [JSON.stringify(events), JSON.stringify([observed, ...peer.messages])]) {
    assert.doesNotMatch(value, /synthetic-(audit|peer)-subject|account:|forged-|captureToken/);
    for (const secret of [playerKey, token, previewKey]) assert.equal(value.includes(secret), false);
  }
  assert.doesNotMatch(JSON.stringify([observed, ...peer.messages]), /characterId|actor_id|transaction_id|request_id|fingerprint/);
  assert.doesNotMatch(JSON.stringify(events), /Initial synthetic name|Updated synthetic name|Synthetic peer/);
});

test('preview audit failures roll back character creation, name, appearance and departure pose', async t => {
  const fixture = await previewFixture(t);
  const service = await fixture.restart();
  const peer = await joinPreview(service, 'Observer', {}, peerSubject);
  await msg(peer, 'welcome');
  const inject = () => fixture.db.exec(`CREATE TRIGGER test_character_failure BEFORE INSERT ON audit_events
    WHEN NEW.type LIKE 'character.%' BEGIN SELECT RAISE(ABORT, 'Synthetic audit failure'); END;`);
  const recover = () => fixture.db.exec('DROP TRIGGER test_character_failure');
  const rejectedJoin = async (name, fields) => {
    const client = await joinPreview(service, name, fields);
    assert.equal((await once(client.socket, 'close', { signal: AbortSignal.timeout(3000) }))[0], 1011);
    assert.deepEqual(client.messages, []);
  };

  inject();
  await rejectedJoin('Rejected synthetic creation');
  assert.equal(savedCharacter(fixture), undefined);
  assert.equal(fixture.events().length, 1);
  recover();

  const first = await joinPreview(service, 'Unchanged original', { model: 'court-visitor', palette: 0 });
  const { self } = await msg(first, 'welcome');
  await waitFor(peer, e => e.type === 'player' && e.player.id === self.id);
  const before = savedCharacter(fixture);
  const eventsBefore = fixture.events();
  inject();
  await rejectedJoin('Rejected synthetic rename');
  await rejectedJoin('', { model: 'flight-pilot', palette: 3 });
  assert.deepEqual(savedCharacter(fixture), before);
  assert.equal(first.socket.readyState, WebSocket.OPEN);

  await movePlayer(first, { x: -5, z: 4, yaw: 1 });
  await leave(first, peer, self);
  assert.deepEqual(savedCharacter(fixture), before);
  assert.deepEqual(fixture.events(), eventsBefore);
  assert.equal(peer.messages.some(e => e.type === 'player' && e.player.id !== self.id &&
    e.player.name !== 'Observer'), false);

  recover();
  const retry = await joinPreview(service, 'Accepted synthetic rename', { model: 'flight-pilot', palette: 3 });
  const resumed = (await msg(retry, 'welcome')).self;
  assert.equal(resumed.characterId, self.characterId);
  assert.equal(savedCharacter(fixture).name, 'Accepted synthetic rename');
  assert.equal(savedCharacter(fixture).model, 'flight-pilot');
  assert.deepEqual(JSON.parse(fixture.events().at(-1).payload).changedFields, ['name', 'model', 'palette']);
  const lastPose = { x: -5, z: 4, yaw: 1 };
  await movePlayer(retry, lastPose);
  await stop(service);
  assert.deepEqual(JSON.parse(fixture.events().at(-1).payload).after, lastPose);
});

test('preview checkpoints motion at the existing periodic cadence and suppresses identical saves', async t => {
  const fixture = await previewFixture(t);
  const service = await fixture.restart();
  const first = await joinPreview(service, 'Periodic synthetic participant');
  await msg(first, 'welcome');
  t.after(() => first.socket.terminate());
  const inject = () => fixture.db.exec(`CREATE TRIGGER test_pose_failure BEFORE INSERT ON audit_events
    WHEN NEW.type = 'character.pose_saved' BEGIN SELECT RAISE(ABORT, 'Synthetic pose failure'); END;`);
  inject();
  await new Promise(resolve => setTimeout(resolve, 10100));
  await movePlayer(first, { x: -3, z: 5, yaw: 0.5 });
  assert.equal(savedCharacter(fixture).x, null);
  assert.equal(fixture.events().length, 1);

  fixture.db.exec('DROP TRIGGER test_pose_failure');
  const pose = { x: -4, z: 5, yaw: 0.5 };
  await movePlayer(first, pose);
  assert.deepEqual(JSON.parse(fixture.events().at(-1).payload).after, pose);
  assert.equal(savedCharacter(fixture).x, pose.x);
  const events = fixture.events();
  await movePlayer(first, pose);
  await stop(service);
  assert.deepEqual(fixture.events(), events);

  const restarted = await fixture.restart();
  const resumed = await joinPreview(restarted, '');
  await msg(resumed, 'welcome');
  inject();
  await movePlayer(resumed, { x: -5, z: 5, yaw: 0.5 });
  await stop(restarted);
  assert.equal(savedCharacter(fixture).x, pose.x);
  assert.deepEqual(fixture.events(), events);
});

test('upgrade retains C003-B audit rows, scope, actor, character and chair state', async t => {
  const fixture = await previewFixture(t);
  const pose = { x: -5, z: 5, yaw: 0.75 };
  const name = 'Preexisting synthetic character';
  const baseline = process.env.COMMONS_TEST_C003_B_ROOT;
  if (baseline) {
    const priorService = await fixture.restart(baseline);
    const prior = await joinPreview(priorService, name, { model: 'flight-pilot', palette: 2 });
    await msg(prior, 'welcome');
    prior.send(previewMove);
    assert.equal((await msg(prior, 'chairAck')).status, 'committed');
    await movePlayer(prior, pose);
    await stop(priorService);
  } else {
    // Use the unchanged C003-B chair path and legacy profile writers to build the prior state.
    const config = previewChairConfig({ ...previewEnv, COMMONS_DB: fixture.path }, true);
    const chair = auditedChair(fixture.db, config, fixture.db.prepare('SELECT x, z, revision FROM chair'));
    const owner = ownerKey(auditSubject);
    const profiles = characters(fixture.db);
    const { id } = profiles.open(owner, undefined, name, { model: 'flight-pilot', palette: 2 });
    profiles.save(id, pose);
    assert.equal(chair.place(previewMove, chair.actorFor(auditSubject), null).ack.status, 'committed');
  }
  const priorEvents = fixture.events();
  assert.deepEqual(priorEvents.map(e => e.type), ['placement.updated']);
  const before = savedCharacter(fixture);
  const readScope = fixture.db.prepare('SELECT config FROM preview_chair_scope WHERE id = 1');
  const scopeBefore = readScope.get().config;
  const readBindings = fixture.db.prepare('SELECT * FROM provisional_players ORDER BY id');
  const bindingsBefore = readBindings.all();
  const auditSchema = fixture.db.prepare("SELECT sql FROM sqlite_master WHERE tbl_name = 'audit_events' ORDER BY name");
  const schemaBefore = auditSchema.all();
  const service = await fixture.restart();
  const client = await joinPreview(service, '');
  const { self, chair } = await msg(client, 'welcome');
  assert.equal(self.characterId, before.id);
  assert.equal(self.name, name);
  assert.deepEqual({ x: self.x, z: self.z, yaw: self.yaw }, pose);
  assert.deepEqual(chair, { x: 3, z: 4, revision: 5, occupant: null });
  assert.deepEqual(savedCharacter(fixture), before);
  assert.deepEqual(fixture.events(), priorEvents);
  assert.equal(readScope.get().config, scopeBefore);
  assert.deepEqual(readBindings.all(), bindingsBefore);
  assert.deepEqual(auditSchema.all(), schemaBefore);
  client.send(previewMove);
  assert.equal((await msg(client, 'chairAck')).status, 'replayed');
  const edited = await joinPreview(service, '', { model: 'bridge-officer', palette: 1 });
  assert.equal((await msg(edited, 'welcome')).self.characterId, before.id);
  const [prior, next] = fixture.events();
  assert.deepEqual(prior, priorEvents[0]);
  assert.equal(next.actor_id, prior.actor_id);
  assert.equal(next.stream_seq, prior.stream_seq + 1);
  assert.equal(next.type, 'character.updated');
  assert.equal(fixture.db.prepare('PRAGMA quick_check').get().quick_check, 'ok');

  const legacy = await fixture.restart(undefined, { COMMONS_AUDITED_CHAIR_PREVIEW: '0' });
  const off = await joinPreview(legacy, 'Legacy synthetic rename');
  assert.equal((await msg(off, 'welcome')).self.characterId, before.id);
  const legacyPose = { x: -6, z: 5, yaw: 0.8 };
  await movePlayer(off, legacyPose);
  await stop(legacy);
  assert.equal(savedCharacter(fixture).name, 'Legacy synthetic rename');
  assert.equal(savedCharacter(fixture).x, legacyPose.x);
  assert.deepEqual(fixture.events(), [prior, next]);
});

test('preview commits chat and all retention batches before broadcast', async t => {
  const fixture = await previewFixture(t);
  const service = await fixture.restart();
  const { first, second } = await previewPeers(service);
  const { db } = fixture;
  db.exec(`WITH RECURSIVE ids(id) AS (VALUES (1) UNION ALL SELECT id+1 FROM ids WHERE id < 705)
    INSERT INTO chat SELECT id, 'Baseline', 'Synthetic old message', 'previous' FROM ids`);
  const chatState = () => db.prepare('SELECT COUNT(*) AS count, MIN(id) AS first, MAX(id) AS last FROM chat').get();
  const before = chatState();
  const prior = fixture.events();

  first.send({ type: 'chat', text: '   ' });
  first.send({ type: 'chat', text: 42 });
  await movePlayer(first, { x: -4, z: 5, yaw: 0.5 });
  assert.deepEqual(chatState(), before);
  assert.deepEqual(fixture.events(), prior);

  db.exec(`CREATE TRIGGER test_chat_failure BEFORE INSERT ON audit_events
    WHEN NEW.type = 'chat.retention_deleted' AND NEW.ordinal = 2 BEGIN SELECT RAISE(ABORT, 'test failure'); END`);
  first.send({ type: 'chat', text: 'Synthetic rolled-back message' });
  assert.equal((await msg(first, 'notice')).reason, 'Could not save your message.');
  await movePlayer(first, { x: -4, z: 5, yaw: 0.6 });
  await waitFor(second, e => e.type === 'player' && e.player.yaw === 0.6);
  assert.equal([first, second].flatMap(client => client.messages).some(e => e.type === 'chat'), false);
  assert.deepEqual(chatState(), before);
  assert.deepEqual(fixture.events(), prior);

  db.exec('DROP TRIGGER test_chat_failure');
  first.send({ type: 'chat', text: 'Synthetic committed message', actorId: 'untrusted' });
  const { entry } = await msg(second, 'chat');
  assert.deepEqual(entry, { name: 'Test mover', text: 'Synthetic committed message', time: entry.time });
  assert.deepEqual({ ...chatState() }, { count: 500, first: 207, last: 706 });
  const events = fixture.events().slice(prior.length);
  const actor = db.prepare('SELECT actor_id FROM preview_chair_actors WHERE account = ?').get('private-first-account');
  const room = { roomId: 'hall', roomRevision: 'layout-1' };
  assert.equal(events.length, 4);
  assert.deepEqual(events.map(e => e.type), ['chat.created', ...Array(3).fill('chat.retention_deleted')]);
  assert.deepEqual(JSON.parse(events[0].payload), { ...room, rowId: '706' });
  assert.deepEqual(events.slice(1).map(e => JSON.parse(e.payload)), [100, 100, 6].map((count, batch) => ({
    ...room, count, rowIds: Array.from({ length: count }, (_, i) => String(batch * 100 + i + 1)),
  })));
  for (const [ordinal, event] of events.entries()) {
    assert.equal(event.ordinal, ordinal);
    assert.equal(event.stream_seq, prior.length + ordinal + 1);
    assert.equal(event.actor_id, actor.actor_id);
    assert.equal(event.transaction_id, events[0].transaction_id);
    assert.equal(event.request_id, events[0].correlation_id);
    assert.equal(event.visibility, 'internal');
  }
  assert.doesNotMatch(JSON.stringify(events), /Synthetic|Test mover|private-first-account|untrusted/);
  const returning = await joinPreview(await fixture.restart(), '', {}, 'private-first-account');
  assert.deepEqual((await msg(returning, 'welcome')).chat.at(-1), entry);
});

test('preview audits capture metadata with file verification, rollback and existing access rules', async t => {
  const fixture = await previewFixture(t);
  let service = await fixture.restart();
  const { db } = fixture;
  const client = await joinPreview(service, 'Synthetic capture author');
  const { captureToken } = await msg(client, 'welcome');
  client.send(previewMove);
  assert.equal((await msg(client, 'chairAck')).status, 'committed');

  const captureRoot = join(dirname(fixture.path), 'captures');
  const api = '/api/captures';
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
  const request = (subject, suffix = '', options = {}) => fetch(service.origin + api + suffix, {
    ...options, headers: { ...previewOptions(subject).headers, ...options.headers },
  });
  const upload = (subject, headers = {}) => request(subject, '', {
    method: 'POST', body: png, headers: {
      'Content-Type': 'image/png',
      'X-Commons-Capture': encodeURIComponent(JSON.stringify({
        mode: 'tripod', kind: 'bug', notes: 'Synthetic private note', position: [9, 8, 7],
        author: 'untrusted', actorId: 'untrusted', revision: 1000,
      })),
      ...headers,
    },
  });
  const patch = (subject, id, changes) => request(subject, '/' + id, { method: 'PATCH', body: JSON.stringify(changes) });
  const rows = () => db.prepare('SELECT * FROM captures').all();
  const before = fixture.events();

  assert.equal((await upload(auditSubject, {
    'X-Commons-Proxy-Key': 'incorrect', Authorization: 'Bearer ' + captureToken,
  })).status, 403);
  assert.equal((await upload('other-upload-subject', { Origin: 'https://other.example' })).status, 403);
  assert.equal((await upload('bad-media-subject', { 'Content-Type': 'image/jpeg' })).status, 415);
  await writeFile(captureRoot, 'Synthetic file blocking directory creation');
  assert.equal((await upload('file-failure-subject')).status, 500);
  assert.equal(await readFile(captureRoot, 'utf8'), 'Synthetic file blocking directory creation');
  await rm(captureRoot);
  db.exec(`CREATE TRIGGER test_capture_failure BEFORE INSERT ON audit_events
    WHEN NEW.type LIKE 'capture.%' BEGIN SELECT RAISE(ABORT, 'test failure'); END`);
  assert.equal((await upload('row-failure-subject')).status, 500);
  assert.equal((await readdir(captureRoot, { recursive: true, withFileTypes: true })).some(e => !e.isDirectory()), false);
  assert.deepEqual(rows(), []);
  assert.deepEqual(fixture.events(), before);

  db.exec('DROP TRIGGER test_capture_failure');
  const response = await upload(auditSubject);
  assert.equal(response.status, 201);
  const item = await response.json();
  const sha256 = createHash('sha256').update(png).digest('hex');
  const [stored] = rows();
  assert.deepEqual(await readFile(join(captureRoot, stored.asset)), png);
  assert.equal(item.revision, 5);
  assert.equal(item.canEditNotes, true);
  assert.equal(item.notes, 'Synthetic private note');
  const peerItem = await (await request(peerSubject, '/' + item.id)).json();
  assert.deepEqual(peerItem, { ...item, canEditNotes: false });
  assert.deepEqual((await (await request(peerSubject)).json()).items, [peerItem]);
  for (const record of [item, peerItem]) {
    assert.deepEqual(Object.keys(record).sort(),
      ['id', 'created', 'room', 'build', 'revision', 'author', 'mode', 'kind', 'status', 'notes',
        'canEditNotes', 'lens', 'image'].sort());
  }
  assert.equal((await request(peerSubject, '/' + item.id + '/image', { method: 'HEAD' })).status, 200);
  assert.deepEqual(Buffer.from(await (await request(peerSubject, '/' + item.id + '/image')).arrayBuffer()), png);
  assert.equal((await patch(peerSubject, item.id, { notes: 'Denied', status: 'Verified' })).status, 403);
  assert.equal((await patch(auditSubject, item.id, { status: 'invalid' })).status, 400);
  assert.equal((await patch(auditSubject, item.id, { notes: ' Synthetic private note ', status: 'Mentioned' })).status, 200);
  assert.equal((await patch(auditSubject, item.id, {})).status, 200);
  assert.equal(fixture.events().length, before.length + 1);
  db.exec(`CREATE TRIGGER test_capture_patch_failure BEFORE INSERT ON audit_events
    WHEN NEW.type = 'capture.updated' BEGIN SELECT RAISE(ABORT, 'test failure'); END`);
  assert.equal((await patch(auditSubject, item.id, { notes: 'Rolled back', status: 'Verified' })).status, 500);
  assert.deepEqual(rows(), [stored]);
  assert.equal(fixture.events().length, before.length + 1);
  db.exec('DROP TRIGGER test_capture_patch_failure');

  assert.equal((await patch(auditSubject, item.id, { notes: 'Synthetic edited note' })).status, 200);
  assert.equal((await patch(peerSubject, item.id, { status: 'Verified' })).status, 200);
  assert.equal((await patch(peerSubject, item.id, { status: 'Verified' })).status, 200);
  client.send({ type: 'chat', text: 'Synthetic interleaved message' });
  await msg(client, 'chat');

  const events = fixture.events();
  const actorFor = subject => db.prepare('SELECT actor_id FROM preview_chair_actors WHERE account = ?').get(subject).actor_id;
  assert.equal(events[0].actor_id, actorFor(auditSubject));
  assert.deepEqual(events.map(e => e.type), [
    'character.created', 'placement.updated', 'capture.created', 'capture.updated', 'capture.updated', 'chat.created',
  ]);
  assert.deepEqual(events.map(e => e.stream_seq), [1, 2, 3, 4, 5, 6]);
  const captureEvents = events.slice(2, 5);
  assert.deepEqual(captureEvents.map(e => e.actor_id), [actorFor(auditSubject), actorFor(auditSubject), actorFor(peerSubject)]);
  const target = { roomId: 'hall', roomRevision: 'layout-1', captureId: item.id };
  assert.deepEqual(captureEvents.map(e => JSON.parse(e.payload)), [
    { ...target, mode: 'tripod', kind: 'bug', status: 'Mentioned', chairRevision: 5, byteCount: png.length, sha256 },
    { ...target, noteChanged: true },
    { ...target, noteChanged: false, status: { before: 'Mentioned', after: 'Verified' } },
  ]);
  assert.doesNotMatch(JSON.stringify(captureEvents), /Synthetic|untrusted|synthetic-audit-subject|synthetic-peer-subject|\.png|lens|author/);

  service = await fixture.restart();
  const restored = await (await request(auditSubject, '/' + item.id)).json();
  assert.deepEqual(restored, { ...item, notes: 'Synthetic edited note', status: 'Verified' });
  assert.deepEqual(Buffer.from(await (await request(auditSubject, '/' + item.id + '/image')).arrayBuffer()), png);
  assert.deepEqual(fixture.events(), events);

  service = await fixture.restart(undefined, { COMMONS_AUDITED_CHAIR_PREVIEW: '0' });
  const off = await joinPreview(service, '');
  assert.equal((await msg(off, 'welcome')).chairPreview, undefined);
  assert.equal((await patch(auditSubject, item.id, { notes: 'Legacy synthetic edit' })).status, 200);
  assert.equal((await upload(auditSubject)).status, 201);
  off.send({ type: 'chat', text: 'Legacy synthetic message' });
  assert.equal((await msg(off, 'chat')).entry.text, 'Legacy synthetic message');
  assert.deepEqual(fixture.events(), events);
});

const systemActor = 'd22443b9-7fe8-421a-9ee6-7981732736d1';
const startupEnv = {
  COMMONS_AUDITED_STARTUP: '1',
  COMMONS_STARTUP_SYSTEM_ACTOR_ID: systemActor,
};

async function startupFailure(path, overrides, reason) {
  const child = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, ...previewEnv, ...startupEnv, COMMONS_DB: path, COMMONS_TOKEN: token,
      COMMONS_PORT: '0', ...overrides },
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', data => { stdout += data; });
  child.stderr.on('data', data => { stderr += data; });
  try {
    const [code] = await once(child, 'close', { signal: AbortSignal.timeout(5000) });
    assert.equal(code, 1, stderr);
    assert.equal(stdout, '');
    assert.match(stderr, reason);
  } finally {
    if (child.exitCode === null) child.kill('SIGKILL');
  }
}

async function operatorReport(path) {
  const child = spawn(process.execPath, ['server/startup-report.js'], {
    env: { ...process.env, ...previewEnv, ...startupEnv, COMMONS_DB: path },
  });
  let stdout = '';
  child.stdout.on('data', data => { stdout += data; });
  const [code] = await once(child, 'close', { signal: AbortSignal.timeout(5000) });
  return { code, ...JSON.parse(stdout) };
}

test('fresh audited startup records actual DDL and founder seeds, followed by participant events', async t => {
  const fixture = await previewFixture(t);
  const { db, path } = fixture;
  db.exec('DROP TABLE chair'); // Start with an empty SQLite catalog.
  const founder = { COMMONS_STEVE_ACCOUNT: 'synthetic-founder-subject' };
  const service = await fixture.restart(undefined, { ...startupEnv, ...founder });
  const startup = fixture.events();
  assert.deepEqual(startup.map(e => e.type), [
    'startup.coverage_started', ...Array(6).fill('startup.schema_created'), 'startup.chair_seeded',
    'startup.alias_seeded', 'startup.founder_created', 'startup.founder_bound', 'startup.alias_seeded',
  ]);
  assert.equal(startup[0].class, 'coverage');
  assert.deepEqual(JSON.parse(startup[0].payload), { version: 1, baseline: 'fresh', priorStartupCoverage: 'none' });
  assert.ok(startup.every(e => e.actor_kind === 'system' && e.actor_id === systemActor && e.visibility === 'internal' &&
    e.transaction_id === startup[0].transaction_id));
  assert.doesNotMatch(JSON.stringify(startup), /synthetic-founder-subject|"Steve"|"James"|account:|owner/);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM preview_chair_actors").get().count, 0);
  const founderId = db.prepare('SELECT id FROM characters').get().id;
  assert.equal(JSON.parse(startup.find(e => e.type === 'startup.founder_bound').payload).characterId, founderId);
  const first = await joinPreview(service, '', {}, founder.COMMONS_STEVE_ACCOUNT);
  assert.equal((await msg(first, 'welcome')).self.characterId, founderId);
  first.send({ type: 'chat', text: 'Synthetic startup continuity' });
  await msg(first, 'chat');
  const after = fixture.events();
  assert.deepEqual(after.slice(0, -1), startup);
  assert.equal(after.at(-1).type, 'chat.created');
  assert.equal(after.at(-1).stream_seq, startup.length + 1);
  assert.notEqual(after.at(-1).actor_id, systemActor);
  await fixture.restart(undefined, { ...startupEnv, ...founder });
  assert.deepEqual(fixture.events(), after);
  const report = await operatorReport(path);
  assert.equal(report.code, 0);
  assert.deepEqual(report.ledger, { firstVersion: 1, lastVersion: 1, runs: 1, coverageStartsAt: 1, consistent: true });
  assert.equal(report.stream.watermark, 13);
  assert.doesNotMatch(JSON.stringify(report), /synthetic-founder-subject|account:|owner/);
});

async function verifyStartupBackup(db, path, suffix, verify) {
  const destination = path + '.' + suffix + '.sqlite';
  await backup(db, destination);
  const snapshot = new DatabaseSync(destination, { readOnly: true });
  try {
    assert.equal(snapshot.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    return verify(snapshot);
  } finally {
    snapshot.close();
  }
}

test('C003-D review adoption preserves original rows, IDs, fingerprints and bindings', async t => {
  const fixture = await previewFixture(t);
  const { db, path } = fixture;
  const founder = { COMMONS_STEVE_ACCOUNT: 'synthetic-prior-founder' };
  const prior = await fixture.restart(process.env.COMMONS_TEST_C003_D_ROOT, founder);
  const player = await joinPreview(prior, 'Synthetic baseline participant');
  const welcome = await msg(player, 'welcome');
  player.send(previewMove);
  assert.equal((await msg(player, 'chairAck')).status, 'committed');
  player.send({ type: 'chat', text: 'Synthetic baseline chat' });
  await msg(player, 'chat');
  const upload = await fetch(prior.origin + '/api/captures', {
    method: 'POST', body: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]), headers: {
      ...previewOptions(auditSubject).headers, 'Content-Type': 'image/png',
      'X-Commons-Capture': encodeURIComponent(JSON.stringify({ mode: 'player', kind: 'photo' })),
    },
  });
  assert.equal(upload.status, 201);
  await upload.json();
  const pose = { x: -5, z: 5, yaw: 0.75 };
  await movePlayer(player, pose);
  await stop(prior);

  const tables = ['chair', 'chat', 'characters', 'provisional_players', 'captures', 'preview_chair_scope', 'preview_chair_actors'];
  const rows = handle => tables.map(table => handle.prepare('SELECT * FROM ' + table + ' ORDER BY 1').all());
  const events = handle => handle.prepare('SELECT * FROM audit_events ORDER BY stream_seq').all();
  const schema = handle => handle.prepare("SELECT name, sql FROM sqlite_schema WHERE name <> 'startup_migrations' ORDER BY name").all();
  const before = await verifyStartupBackup(db, path, 'pre-adoption', snapshot => {
    assert.equal(snapshot.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'startup_migrations'").get(), undefined);
    assert.equal(snapshot.prepare('PRAGMA user_version').get().user_version, 0);
    return { rows: rows(snapshot), events: events(snapshot), schema: schema(snapshot) };
  });
  assert.deepEqual(before.events.map(e => e.type),
    ['character.created', 'placement.updated', 'chat.created', 'capture.created', 'character.pose_saved']);
  assert.equal(before.rows[2].length, 2);
  assert.equal(before.rows[3].length, 2);
  assert.equal(before.rows[4].length, 1);

  const upgraded = await fixture.restart(undefined, { ...startupEnv, ...founder });
  const returning = await joinPreview(upgraded, '');
  assert.equal((await msg(returning, 'welcome')).self.characterId, welcome.self.characterId);
  returning.send(previewMove);
  assert.equal((await msg(returning, 'chairAck')).status, 'replayed');
  await stop(upgraded);

  await verifyStartupBackup(db, path, 'post-adoption', snapshot => {
    assert.equal(snapshot.prepare('PRAGMA user_version').get().user_version, 0);
    assert.deepEqual(rows(snapshot), before.rows);
    assert.deepEqual(schema(snapshot), before.schema);
    assert.deepEqual(events(snapshot).slice(0, -1), before.events);
    const coverage = events(snapshot).at(-1);
    assert.equal(coverage.stream_seq, 6);
    assert.equal(coverage.type, 'startup.coverage_started');
    assert.deepEqual(JSON.parse(coverage.payload), { version: 1, baseline: 'legacy_adoption', priorStartupCoverage: 'unknown' });
    assert.deepEqual({ ...snapshot.prepare('SELECT run, version, first_seq, last_seq FROM startup_migrations').get() },
      { run: 1, version: 1, first_seq: 6, last_seq: 6 });
  });

  // Configure a formerly unbound alias. Preserve the returning participant's UUID, pose and name.
  const bound = await fixture.restart(undefined, { ...startupEnv, ...founder, COMMONS_JAMES_ACCOUNT: auditSubject });
  const saved = savedCharacter(fixture);
  assert.equal(saved.id, welcome.self.characterId);
  assert.equal(saved.model, 'flight-pilot');
  assert.equal(saved.palette, -1);
  assert.equal(saved.name, 'Synthetic baseline participant');
  assert.deepEqual({ x: saved.x, z: saved.z, yaw: saved.yaw }, pose);
  assert.deepEqual(fixture.events().slice(6).map(e => [e.stream_seq, e.type]), [
    [7, 'startup.founder_appearance_replaced'], [8, 'startup.founder_bound'],
  ]);
  assert.equal((await operatorReport(path)).ledger.runs, 2);
  await stop(bound);
  const committed = fixture.events();
  await startupFailure(path, { ...founder, COMMONS_JAMES_ACCOUNT: 'different-synthetic-subject' }, /already bound/);
  assert.deepEqual(fixture.events(), committed);
});

test('legacy capture ALTER preserves old rows and author fallback in consistent pre/post backups', async t => {
  const fixture = await previewFixture(t);
  const { db, path } = fixture;
  db.exec(LEGACY_CAPTURES);
  db.exec(`INSERT INTO captures VALUES ('9ca8e006-7b97-444d-a978-ef8e0211f823', '2026-01-01', 'hall', 'synthetic', 4,
    'old-capture-subject', 'player', 'photo', 'Mentioned', 'old synthetic note', '{}', 'legacy.png')`);
  const before = await verifyStartupBackup(db, path, 'pre-alter', snapshot => {
    assert.equal(snapshot.prepare('PRAGMA table_info(captures)').all().length, 12);
    assert.equal(snapshot.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'audit_events'").get(), undefined);
    return snapshot.prepare('SELECT * FROM captures').all();
  });
  const service = await fixture.restart(undefined, startupEnv);
  const response = await fetch(service.origin + '/api/captures/9ca8e006-7b97-444d-a978-ef8e0211f823', { headers: previewOptions('old-capture-subject').headers });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).canEditNotes, true);
  await stop(service);
  await verifyStartupBackup(db, path, 'post-alter', snapshot => {
    assert.equal(snapshot.prepare('PRAGMA table_info(captures)').all().at(-1).name, 'author_id');
    const [{ author_id, ...record }] = snapshot.prepare('SELECT * FROM captures').all();
    assert.equal(author_id, null);
    assert.deepEqual(record, { ...before[0] });
    const types = snapshot.prepare('SELECT type FROM audit_events ORDER BY stream_seq').all().map(row => row.type);
    assert.equal(types.length, 8);
    assert.equal(types.filter(type => type === 'startup.capture_author_added').length, 1);
    assert.ok(!types.includes('capture.created'));
    assert.deepEqual({ ...snapshot.prepare('SELECT version, first_seq, last_seq FROM startup_migrations').get() },
      { version: 1, first_seq: 1, last_seq: 8 });
  });
});

test('required startup rejects scope, system actor, version and schema mismatches before listening', async t => {
  const fixture = await previewFixture(t);
  const { db, path } = fixture;
  await startupFailure(path, { COMMONS_STARTUP_SYSTEM_ACTOR_ID: 'account:synthetic' }, /system UUID/);
  await startupFailure(path, { COMMONS_AUDITED_CHAIR_PREVIEW: '0' }, /authenticated review mode/);
  const service = await fixture.restart(undefined, startupEnv);
  await stop(service);
  await startupFailure(path, { COMMONS_PREVIEW_WORLD_ID: 'different-world' }, /scope does not match/);
  await startupFailure(path, { COMMONS_STARTUP_SYSTEM_ACTOR_ID: '020d24c3-2254-486e-98e7-6269fdc4cc26' }, /system actor binding/);
  await startupFailure(path, { COMMONS_AUDITED_STARTUP: '0' }, /requires audited startup/);
  db.exec('PRAGMA user_version = 2');
  await startupFailure(path, {}, /Unsupported startup schema/);
  assert.equal((await operatorReport(path)).userVersion, 2);
  db.exec('PRAGMA user_version = 0');
  db.exec('UPDATE startup_migrations SET version = 2');
  await startupFailure(path, {}, /migration history/);
  const newer = await operatorReport(path);
  assert.equal(newer.code, 1);
  assert.equal(newer.ledger.lastVersion, 2);
  db.exec('UPDATE startup_migrations SET version = 1');
  db.exec('ALTER TABLE chat ADD COLUMN unexpected TEXT');
  await startupFailure(path, {}, /Unsupported startup schema/);
  const altered = await operatorReport(path);
  assert.equal(altered.code, 1);
  assert.equal(altered.schema.chat, 'incompatible');
  db.exec('ALTER TABLE chat DROP COLUMN unexpected; DELETE FROM chair');
  const missing = await operatorReport(path);
  assert.equal(missing.code, 1);
  assert.equal(missing.chairSeedPresent, false);
  assert.equal(missing.schema.chat, 'known');
  await startupFailure(path, {}, /seed or binding state/);
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM chair').get().count, 0);
  db.exec('DROP TABLE startup_migrations');
  await startupFailure(path, {}, /events exist without their migration ledger/);
});

test('startup rolls back actual DDL and founder writes on audit or seed failure', async t => {
  const fixture = await previewFixture(t);
  const { db, path } = fixture;
  const prior = await fixture.restart();
  await stop(prior);
  db.exec('DROP TABLE captures');
  db.exec(LEGACY_CAPTURES);
  const config = previewChairConfig({ ...previewEnv, COMMONS_DB: path }, true);
  db.exec(`CREATE TEMP TRIGGER test_startup_audit_failure BEFORE INSERT ON main.audit_events
    WHEN NEW.type = 'startup.capture_author_added' BEGIN SELECT RAISE(ABORT, 'Synthetic startup audit failure'); END;`);
  assert.throws(() => auditStartup(db, config, systemActor), /Synthetic startup audit failure/);
  db.exec('DROP TRIGGER temp.test_startup_audit_failure');
  const assertRolledBack = () => {
    assert.equal(db.prepare('PRAGMA table_info(captures)').all().length, 12);
    assert.equal(db.prepare("SELECT 1 FROM sqlite_schema WHERE name IN ('startup_migrations', 'captures_created')").get(), undefined);
    assert.deepEqual(fixture.events(), []);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM characters').get().count, 0);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM provisional_players WHERE owner IS NOT NULL').get().count, 0);
  };
  assertRolledBack();
  await startupFailure(path, {
    COMMONS_STEVE_ACCOUNT: 'same-synthetic-account', COMMONS_JAMES_ACCOUNT: 'same-synthetic-account',
  }, /UNIQUE constraint failed: provisional_players.owner/);
  assertRolledBack();
  const off = await fixture.restart();
  await stop(off);
  assert.equal(db.prepare('PRAGMA table_info(captures)').all().length, 13);
  assert.equal(db.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'startup_migrations'").get(), undefined);
  assert.deepEqual(fixture.events(), []);
});

const checkpointSha = bytes => createHash('sha256').update(bytes).digest('hex');
const checkpointAsset = 'client/chair.tscn';

async function checkpointFixture(t, { baseline, savePose = false, keepEvidence = false, startup = startupEnv } = {}) {
  const fixture = await previewFixture(t);
  const trackedRoot = resolve('server/..');
  const room = JSON.parse(await readFile('server/fixtures/contracts/room-v1.json', 'utf8'));
  const env = {
    ...previewEnv, ...startup,
    COMMONS_PREVIEW_WORLD_ID: room.worldId, COMMONS_PREVIEW_ROOM_ID: room.roomId,
    COMMONS_PREVIEW_LAYOUT_REVISION: room.revision,
    COMMONS_PREVIEW_CHAIR_ID: room.placements[0].placementId,
  };
  // Keep an idle connection open so shutdown leaves committed frames in WAL.
  fixture.db.exec('PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0');
  fixture.db.prepare('SELECT * FROM chair').get();
  const service = await fixture.restart(baseline, env);
  const client = await joinPreview(service, 'Synthetic checkpoint author');
  const welcome = await msg(client, 'welcome');
  client.send({ ...previewMove, ...welcome.chairPreview });
  assert.equal((await msg(client, 'chairAck')).status, 'committed');
  client.send({ type: 'chat', text: 'Synthetic checkpoint chat' });
  await msg(client, 'chat');
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
  const upload = await fetch(service.origin + '/api/captures', {
    method: 'POST', body: png, headers: {
      ...previewOptions(auditSubject).headers, 'Content-Type': 'image/png',
      'X-Commons-Capture': encodeURIComponent(JSON.stringify({ mode: 'player', kind: 'photo' })),
    },
  });
  assert.equal(upload.status, 201);
  await upload.json();
  if (savePose) {
    client.send({ type: 'move', x: 4, z: 5, yaw: 0.75 });
    await waitFor(client, e => e.type === 'player' && e.player.x === 4);
  }
  await stop(service);
  const root = await mkdtemp(join(tmpdir(), 'commons-c004-'));
  const keep = keepEvidence || (process.env.COMMONS_TEST_KEEP_C004 === '1' &&
    t.name === 'C004 recovers two exact copies and continues only on a disposable working copy');
  if (!keep) t.after(() => rm(root, { recursive: true, force: true }));
  const rows = handle => ['chair', 'characters', 'captures', 'chat', 'preview_chair_actors',
    'preview_chair_scope', 'provisional_players', 'startup_migrations', 'audit_events']
    .map(table => handle.prepare('SELECT * FROM ' + table + ' ORDER BY 1').all());
  const spec = {
    id: 'synthetic-c004',
    scope: previewChairConfig({ ...env, COMMONS_DB: fixture.path }, true),
    systemActor,
    source: { revision: process.env.COMMONS_TEST_C004_SOURCE ?? null, build: null, release: null },
    watermark: fixture.events().length,
    room,
  };
  const destination = join(root, 'checkpoint');
  const options = { database: fixture.path, assetRoot: trackedRoot, destination, spec, offline: true };
  const capture = fixture.db.prepare('SELECT * FROM captures').get();
  return { fixture, png, capture, options, spec, root, env, rows, keep,
    media: join(dirname(fixture.path), 'captures', capture.asset),
    create: overrides => createCheckpoint({ ...options, ...overrides }) };
}

test('C004 recovers two exact copies and continues only on a disposable working copy', async t => {
  const f = await checkpointFixture(t);
  assert.ok((await stat(f.options.database + '-wal')).size > 0);
  const sourceDb = await readFile(f.options.database);
  const sourceWal = await readFile(f.options.database + '-wal');
  const sourceRows = f.rows(f.fixture.db);
  const sourceEvents = f.fixture.events();
  const { manifest, manifestSha256 } = await f.create();
  const checkpoint = f.options.destination;
  const historical = join(f.root, 'historical');
  const second = join(f.root, 'second');
  await recoverCheckpoint(checkpoint, manifestSha256, historical);
  await recoverCheckpoint(checkpoint, manifestSha256, second);
  const specPath = join(f.root, 'spec.json');
  await writeFile(specPath, JSON.stringify(f.spec), { mode: 0o600 });
  const cli = (...args) => JSON.parse(execFileSync(process.execPath, ['server/checkpoint-cli.js', ...args]));
  const cliCheckpoint = join(f.root, 'cli-checkpoint');
  const cliSeal = cli('capture', '--offline', f.options.database, f.options.assetRoot, cliCheckpoint, specPath).manifestSha256;
  assert.equal(cli('verify', cliCheckpoint, cliSeal).stream.watermark, f.spec.watermark);
  const cliRecovery = join(f.root, 'cli-recovery');
  assert.equal(cli('recover', cliCheckpoint, cliSeal, cliRecovery).manifestSha256, cliSeal);
  assert.deepEqual(cli('compare', cliCheckpoint, cliSeal, cliRecovery, cliSeal), {
    identicalSeal: true, sameScope: true, sameEventPrefix: true, sameMaterializedState: true, sameAuthoredPins: true,
  });
  for (const copy of [checkpoint, historical, second]) {
    const verified = await verifyCheckpoint(copy, manifestSha256);
    assert.deepEqual(verified.manifest, manifest);
    const db = new DatabaseSync(join(copy, 'sealed/world.sqlite'), { readOnly: true });
    try {
      assert.deepEqual(f.rows(db), sourceRows);
    } finally {
      db.close();
    }
    assert.deepEqual(await readFile(join(copy, 'sealed/captures', f.capture.asset)), f.png);
    for (const asset of f.spec.room.assets) {
      assert.deepEqual(await readFile(join(copy, 'sealed/assets', asset.path)), await readFile(asset.path));
    }
  }
  assert.equal((await stat(join(historical, 'sealed/world.sqlite'))).mode & 0o777, 0o400);
  const work = join(f.root, 'work');
  await cp(join(second, 'sealed'), work, { recursive: true });
  const workDb = join(work, 'world.sqlite');
  await chmod(workDb, 0o600);
  const resumed = await start(workDb, f.env);
  try {
    const client = await joinPreview(resumed, '');
    const welcome = await msg(client, 'welcome');
    client.send({ ...previewMove, ...welcome.chairPreview, requestId: 'continued',
      x: 4, revision: manifest.state.chair.revision });
    assert.equal((await msg(client, 'chairAck')).status, 'committed');
  } finally {
    await stop(resumed);
  }
  const db = new DatabaseSync(workDb, { readOnly: true });
  try {
    const rows = db.prepare('SELECT * FROM audit_events ORDER BY stream_seq').all();
    assert.deepEqual(rows.slice(0, f.spec.watermark), sourceEvents);
    assert.equal(rows.length, f.spec.watermark + 1);
    assert.equal(rows.at(-1).stream_seq, f.spec.watermark + 1);
    assert.equal(rows.at(-1).type, 'placement.updated');
  } finally {
    db.close();
  }
  assert.deepEqual(await readFile(f.options.database), sourceDb);
  assert.deepEqual(await readFile(f.options.database + '-wal'), sourceWal);
  assert.deepEqual(await readFile(f.media), f.png);
  await verifyCheckpoint(checkpoint, manifestSha256);
  await verifyCheckpoint(historical, manifestSha256);
  await verifyCheckpoint(second, manifestSha256);
  if (f.keep) t.diagnostic(JSON.stringify({ root: f.root, manifestSha256,
    files: manifest.files.filter(entry => entry.path === 'world.sqlite' || entry.path === 'assets/' + checkpointAsset),
    stream: manifest.stream, watermarkAfter: f.spec.watermark + 1 }));
});

test('C004 refuses stale scope, bad references, schema drift and interrupted staging', async t => {
  const f = await checkpointFixture(t);
  const { spec, destination, database } = f.options;
  const capture = f.create;
  const before = await readFile(database);
  await assert.rejects(capture({ offline: false }), /offline/);
  await assert.rejects(capture({ spec: { ...spec, watermark: spec.watermark - 1 } }), /watermark/);
  await assert.rejects(capture({ spec: { ...spec, scope: { ...spec.scope, streamId: 'other' } } }), /SQLite/);
  await assert.rejects(capture({ spec: { ...spec, room: { ...spec.room,
    assets: [{ ...spec.room.assets[0], path: '../unsafe' }, ...spec.room.assets.slice(1)] } } }), /path/i);
  const [first, second, ...remaining] = spec.room.assets;
  await assert.rejects(capture({ spec: { ...spec, room: { ...spec.room,
    assets: [first, { ...second, path: first.path }, ...remaining] } } }), /Conflicting asset paths/);
  await writeFile(f.media + '.stage', f.png);
  await assert.rejects(capture(), /orphan or staged/);
  await rm(f.media + '.stage');
  await writeFile(f.media + '.orphan', f.png);
  await assert.rejects(capture(), /orphan or staged/);
  await rm(f.media + '.orphan');
  await rm(f.media);
  await assert.rejects(capture(), /missing/);
  await symlink(resolve(checkpointAsset), f.media);
  await assert.rejects(capture(), /file type/);
  await rm(f.media);
  await writeFile(f.media, Buffer.alloc(f.png.length));
  await assert.rejects(capture(), /bytes do not match/);
  await writeFile(f.media, f.png);
  // Missing asset is encountered after the SQLite backup and capture staging.
  const emptyAssetRoot = join(f.root, 'empty-assets');
  await mkdir(emptyAssetRoot);
  await assert.rejects(capture({ assetRoot: emptyAssetRoot }), /Missing/);
  assert.deepEqual(await readdir(f.root), ['empty-assets']);
  assert.deepEqual(await readFile(database), before);
  assert.deepEqual(await readFile(f.media), f.png);
  f.fixture.db.exec('PRAGMA user_version = 42');
  await assert.rejects(capture(), /incompatible SQLite/);
  f.fixture.db.exec('PRAGMA user_version = 0');
  await mkdir(destination);
  await assert.rejects(capture(), /already exists/);
  assert.deepEqual(await readdir(destination), []);
});

test('C004 verification rejects untrusted manifests, tampered payload and existing recovery targets', async t => {
  const f = await checkpointFixture(t);
  const { manifest, manifestSha256 } = await f.create();
  const target = f.options.destination;
  const manifestPath = join(target, 'sealed/manifest.json');
  const original = await readFile(manifestPath);
  await assert.rejects(verifyCheckpoint(target, '0'.repeat(64)), /seal mismatch/);
  await assert.rejects(recoverCheckpoint(target, manifestSha256, target), /already exists/);
  const changed = structuredClone(manifest);
  changed.files[0].path = '../outside';
  const bytes = Buffer.from(JSON.stringify(changed, null, 2) + '\n');
  await writeFile(manifestPath, bytes);
  await assert.rejects(verifyCheckpoint(target, checkpointSha(bytes)), /metadata differs/);
  await writeFile(manifestPath, original);
  const asset = join(target, 'sealed/assets', checkpointAsset);
  await rm(asset);
  await symlink(resolve(checkpointAsset), asset);
  await assert.rejects(verifyCheckpoint(target, manifestSha256), /file type/);
  await rm(asset);
  await writeFile(asset, 'changed');
  await assert.rejects(verifyCheckpoint(target, manifestSha256), /bytes do not match/);
  await cp(checkpointAsset, asset);
  await writeFile(join(target, 'sealed/extra'), 'extra');
  await assert.rejects(verifyCheckpoint(target, manifestSha256), /inventory/);
  await rm(join(target, 'sealed/extra'));
  await verifyCheckpoint(target, manifestSha256);
  const databasePath = join(target, 'sealed/world.sqlite');
  const databaseBytes = await readFile(databasePath);
  await writeFile(databasePath, Buffer.concat([databaseBytes, Buffer.from('extra')]));
  await assert.rejects(verifyCheckpoint(target, manifestSha256), /Database hash/);
  await writeFile(databasePath, databaseBytes);
  const output = join(f.root, 'exclusive');
  const attempts = await Promise.allSettled([
    recoverCheckpoint(target, manifestSha256, output),
    recoverCheckpoint(target, manifestSha256, output),
  ]);
  assert.deepEqual(attempts.map(attempt => attempt.status).sort(), ['fulfilled', 'rejected']);
  await verifyCheckpoint(output, manifestSha256);
  const incomplete = join(f.root, 'interrupted');
  await mkdir(incomplete);
  assert.throws(() => verifyCheckpoint(incomplete, manifestSha256), /Incomplete/);
  await assert.rejects(recoverCheckpoint(target, manifestSha256, incomplete), /already exists/);
});

test('C004 keeps pre-audit bytes with an explicit provenance gap and handles clean WAL shutdown', async t => {
  const f = await checkpointFixture(t);
  const oldId = '308ee138-73b1-43af-82c5-e357ed191c94';
  const oldAsset = f.capture.asset.replace(f.capture.id, oldId);
  const columns = Object.keys(f.capture);
  const legacy = { ...f.capture, id: oldId, asset: oldAsset, author_id: null };
  f.fixture.db.prepare(`INSERT INTO captures (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`)
    .run(...Object.values(legacy));
  await writeFile(join(dirname(f.options.database), 'captures', oldAsset), f.png);
  // Create a clean standalone WAL-mode source with no sidecars.
  const cleanRoot = join(f.root, 'clean-source');
  await mkdir(cleanRoot);
  const clean = join(cleanRoot, 'db.sqlite');
  await backup(f.fixture.db, clean);
  const db = new DatabaseSync(clean);
  db.exec('PRAGMA journal_mode = WAL');
  db.close();
  await cp(join(dirname(f.options.database), 'captures'), join(cleanRoot, 'captures'), { recursive: true });
  const output = join(f.root, 'output');
  await mkdir(output);
  const { manifest, manifestSha256 } = await f.create({ database: clean, destination: join(output, 'saved') });
  assert.equal(manifest.coverage.captures, 'unknown-prior-provenance');
  assert.equal(manifest.coverage.recovery, 'bounded-historical-copy');
  assert.ok(manifest.files.some(entry => entry.path === 'captures/' + oldAsset));
  assert.deepEqual((await readdir(cleanRoot)).sort(), ['captures', 'db.sqlite']);
  await verifyCheckpoint(join(f.root, 'output', 'saved'), manifestSha256);
});

const profileEnv = { ...startupEnv, COMMONS_REVIEW_PROFILES: '1' };
const accentEdit = accent => ({ type: 'profileAccent', accent });
const eventCount = (fixture, type) => fixture.events().filter(event => event.type === type).length;

test('C005 authenticated profiles initialize founders, edit live, and preserve the active owner and spawn', async t => {
  const f = await previewFixture(t);
  const james = 'synthetic-pink-founder';
  const steve = 'synthetic-teal-founder';
  const env = { ...profileEnv, COMMONS_JAMES_ACCOUNT: james, COMMONS_STEVE_ACCOUNT: steve };
  let service = await f.restart(undefined, env);
  const session = async account => (await fetch(service.origin + '/session', {
    headers: previewOptions(account).headers,
  })).json();
  assert.equal((await fetch(service.origin + '/session')).status, 403);
  const unsigned = new WebSocket(service.url, { origin: previewOrigin });
  assert.match((await once(unsigned, 'error'))[0].message, /403/);
  assert.equal((await session(james)).profile.accent, '#ef78ad');
  assert.equal((await session(steve)).profile.accent, '#39b8ae');
  const founder = await connect(service.url, '', '', previewOptions(james));
  const { self: initial, profileAccent } = await msg(founder, 'welcome');
  assert.equal(profileAccent, 1);
  assert.equal(initial.model, 'flight-pilot');
  const resident = await joinPreview(service, 'Synthetic resident');
  const { self: other } = await msg(resident, 'welcome');
  assert.equal(other.accent, null);
  const edit = async (client, command, status) => {
    client.send(command);
    const ack = await msg(client, 'profileAccentAck');
    assert.equal(ack.status, status);
    return ack;
  };
  await edit(resident, accentEdit('#224466'), 'committed');
  await edit(resident, accentEdit('#224466'), 'unchanged');
  await edit(resident, accentEdit('#ABCDEF'), 'invalid');
  await edit(resident, accentEdit('red'), 'invalid');
  await edit(resident, accentEdit('#abcdef\n'), 'invalid');
  await edit(resident, { ...accentEdit('#112233'), characterId: initial.characterId }, 'invalid');
  assert.equal((await session(james)).profile.accent, initial.accent);
  await edit(founder, accentEdit('#fedcba'), 'committed');
  const replicated = await waitFor(resident, e => e.type === 'player' && e.player.accent === '#fedcba');
  assert.deepEqual(Object.keys(replicated.player).sort(), ['accent', 'id', 'model', 'name', 'palette', 'seated', 'x', 'yaw', 'z']);
  assert.equal(eventCount(f, 'character.accent_updated'), 2);
  assert.doesNotMatch(JSON.stringify(f.events()), /synthetic-pink-founder|synthetic-teal-founder|Synthetic resident|account:/);

  f.db.exec(`CREATE TRIGGER fail_accent BEFORE INSERT ON audit_events
    WHEN NEW.type = 'character.accent_updated' BEGIN SELECT RAISE(ABORT, 'synthetic failure'); END;`);
  await edit(founder, accentEdit('#abcabc'), 'save_failed');
  assert.equal((await session(james)).profile.accent, '#fedcba');
  assert.equal(eventCount(f, 'character.accent_updated'), 2);
  assert.ok(!resident.messages.some(e => e.player?.accent === '#abcabc'));
  f.db.exec('DROP TRIGGER fail_accent');

  founder.send({ type: 'move', x: 3, z: 5, yaw: 0.25 });
  await waitFor(resident, e => e.type === 'player' && e.player.id === initial.id && e.player.x === 3);
  const replaced = once(founder.socket, 'close');
  const replacement = await connect(service.url, 'Synthetic rename', '', previewOptions(james), {
    model: 'bridge-officer', palette: 1, x: -6, z: -6,
  });
  const { self: continued } = await msg(replacement, 'welcome');
  assert.equal((await replaced)[0], 4001);
  assert.deepEqual([continued.characterId, continued.accent, continued.x, continued.z, continued.yaw],
    [initial.characterId, '#fedcba', 3, 5, 0.25]);
  assert.equal(continued.model, 'bridge-officer');
  assert.equal(continued.name, 'Synthetic rename');
  assert.equal(eventCount(f, 'character.room_entered'), 2);
  service = await f.restart(undefined, env);
  const stableEvents = f.events();
  const returning = await connect(service.url, '', '', previewOptions(james));
  const { self: resumed } = await msg(returning, 'welcome');
  for (const key of ['characterId', 'accent', 'x', 'z', 'yaw', 'name', 'model', 'palette']) {
    assert.equal(resumed[key], continued[key]);
  }
  assert.equal((await session(auditSubject)).profile.accent, '#224466');
  assert.deepEqual(f.events(), stableEvents);
  assert.equal(eventCount(f, 'character.room_entered'), 2);
  await stop(service);
  await startupFailure(f.path, {}, /Unsupported startup schema/);
  f.db.exec('PRAGMA user_version = 3');
  await startupFailure(f.path, profileEnv, /Unsupported startup schema/);
});

test('C005 room visits and scoped spawn checkpoints are isolated and fail atomically', async t => {
  const f = await previewFixture(t);
  const service = await f.restart(undefined, profileEnv);
  const spoof = await connect(service.url, 'Synthetic spoof', '', previewOptions('spoof'), { roomId: 'other-room' });
  assert.equal((await once(spoof.socket, 'close'))[0], 1008);
  f.db.exec(`CREATE TRIGGER fail_entry BEFORE INSERT ON audit_events
    WHEN NEW.type = 'character.room_entered' BEGIN SELECT RAISE(ABORT, 'synthetic failure'); END;`);
  const failed = await joinPreview(service, 'Synthetic failed visit');
  assert.equal((await once(failed.socket, 'close'))[0], 1011);
  assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM characters').get().n, 0);
  assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM room_spawns').get().n, 0);
  assert.equal(eventCount(f, 'character.created'), 0);
  f.db.exec('DROP TRIGGER fail_entry');
  const client = await joinPreview(service, 'Synthetic hall visit');
  const { self } = await msg(client, 'welcome');
  await stop(service);

  const scope = previewChairConfig({ ...previewEnv, COMMONS_DB: f.path }, true);
  const log = auditStartup(f.db, scope, systemActor, true);
  const actor = f.db.prepare('SELECT actor_id FROM preview_chair_actors WHERE account = ?').get(auditSubject).actor_id;
  const owner = ownerKey(auditSubject);
  const hall = characters(f.db, log, scope, true, true);
  const otherRoom = characters(f.db, log, { ...scope, roomId: 'synthetic-room' }, true, true);
  const otherLayout = characters(f.db, log, { ...scope, roomRevision: 'synthetic-layout' }, true, true);
  const existing = hall.find(owner);
  for (const room of [otherRoom, otherLayout]) {
    assert.equal(room.spawn(self.characterId), undefined);
    room.open(owner, existing, existing.name, null, actor);
    room.save(self.characterId, { x: -5, z: -5, yaw: 1 }, owner, actor);
    assert.equal(room.spawn(self.characterId).x, -5);
  }
  assert.equal(hall.spawn(self.characterId).x, null);
  assert.equal(eventCount(f, 'character.room_entered'), 3);
  hall.save(self.characterId, { x: 0, z: 0, yaw: 2 }, owner, actor);
  assert.deepEqual(roomSpawn(otherRoom.spawn(self.characterId), p => p.x === -5, []), { x: -5, z: -5, yaw: 1 });
  const restarted = await f.restart(undefined, profileEnv);
  const returning = await joinPreview(restarted, 'Synthetic hall visit');
  const { self: fallback } = await msg(returning, 'welcome');
  assert.deepEqual([fallback.x, fallback.z, fallback.yaw], [-1.1, 5.7, 0]);
  assert.equal(eventCount(f, 'character.room_entered'), 3);
});

test('C005 upgrades an archived C004 database and retains sealed pre/post checkpoints', async t => {
  const baseline = process.env.COMMONS_TEST_C004_ROOT;
  const keepEvidence = process.env.COMMONS_TEST_KEEP_C005 === '1';
  const f = await checkpointFixture(t, { baseline, savePose: true, keepEvidence });
  const oldCheckpoint = baseline ?
    await import(pathToFileURL(join(baseline, 'server/checkpoint.js')).href) : { createCheckpoint };
  const pre = await oldCheckpoint.createCheckpoint({
    ...f.options, spec: { ...f.spec, source: { ...f.spec.source, revision: baseline ? '3e134a1c275e9715f56fa38edcc66106cafb9293' : null } },
  });
  await verifyCheckpoint(f.options.destination, pre.manifestSha256);
  const existing = f.fixture.db.prepare('SELECT * FROM characters').get();
  assert.equal(existing.x, 4, 'Run C005 migration acceptance with the archived C004 root');
  const prior = f.fixture.events();
  const setup = { ...f.env, ...profileEnv, COMMONS_JAMES_ACCOUNT: auditSubject };

  f.fixture.db.exec(`CREATE TEMP TRIGGER fail_profile_migration BEFORE INSERT ON main.audit_events
    WHEN NEW.type = 'startup.hall_poses_adopted' BEGIN SELECT RAISE(ABORT, 'synthetic migration failure'); END;`);
  assert.throws(() => auditStartup(f.fixture.db, f.spec.scope, systemActor, true), /synthetic migration failure/);
  f.fixture.db.exec('DROP TRIGGER temp.fail_profile_migration');
  assert.equal(f.fixture.db.prepare('PRAGMA user_version').get().user_version, 0);
  assert.equal(f.fixture.db.prepare("SELECT name FROM sqlite_schema WHERE name IN ('player_accents', 'room_spawns')").get(), undefined);
  assert.deepEqual(f.fixture.events(), prior);

  const service = await f.fixture.restart(undefined, setup);
  const client = await joinPreview(service, existing.name);
  const { self } = await msg(client, 'welcome');
  assert.deepEqual([self.characterId, self.x, self.z, self.yaw, self.model, self.palette, self.accent],
    [existing.id, 4, 5, 0.75, existing.model, existing.palette, '#ef78ad']);
  client.send(accentEdit('#102030'));
  assert.equal((await msg(client, 'profileAccentAck')).status, 'committed');
  await stop(service);
  assert.deepEqual(f.fixture.events().slice(0, prior.length), prior);
  assert.deepEqual(f.fixture.db.prepare('SELECT * FROM characters').get(), existing);
  assert.deepEqual(f.fixture.db.prepare('SELECT version FROM startup_migrations ORDER BY run').all().map(row => row.version), [1, 2]);
  assert.equal(f.fixture.db.prepare('PRAGMA user_version').get().user_version, 2);
  const postPath = join(f.root, 'post-checkpoint');
  const post = await f.create({ destination: postPath, spec: { ...f.spec, id: 'synthetic-c005-post',
    watermark: f.fixture.events().length, source: { ...f.spec.source,
      revision: process.env.COMMONS_TEST_C005_SOURCE ?? null } } });
  const readManifest = async path => JSON.parse(await readFile(join(path, 'sealed/manifest.json'), 'utf8'));
  const oldManifest = await readManifest(f.options.destination);
  const newManifest = await readManifest(postPath);
  for (const table of ['chair', 'characters', 'chat', 'captures', 'preview_chair_actors']) {
    assert.equal(newManifest.state.tables[table], oldManifest.state.tables[table]);
  }
  assert.deepEqual(newManifest.schema, { sqliteUserVersion: 2, startupLedgerVersion: 2 });
  const recovered = join(f.root, 'post-recovered');
  await recoverCheckpoint(postPath, post.manifestSha256, recovered);
  await verifyCheckpoint(recovered, post.manifestSha256);
  await verifyCheckpoint(f.options.destination, pre.manifestSha256);
  if (keepEvidence) {
    t.diagnostic(JSON.stringify({ root: f.root, pre: pre.manifestSha256, post: post.manifestSha256 }));
  }
});

test('C005 founder binding preserves prior choices, and unscoped migration leaves pose provenance unset', async t => {
  const f = await previewFixture(t);
  let service = await f.restart(undefined, { COMMONS_AUDITED_CHAIR_PREVIEW: '0' });
  const legacy = await joinPreview(service, 'Synthetic existing profile');
  const { self: original, profileAccent } = await msg(legacy, 'welcome');
  assert.equal(profileAccent, undefined);
  assert.equal(original.accent, undefined);
  legacy.send({ type: 'move', x: 3, z: 3, yaw: 1 });
  await waitFor(legacy, e => e.type === 'player' && e.player.x === 3);
  await stop(service);
  service = await f.restart(undefined, profileEnv);
  const first = await joinPreview(service, 'Synthetic existing profile');
  const { self } = await msg(first, 'welcome');
  assert.equal(self.characterId, original.characterId);
  assert.equal(self.accent, null);
  assert.equal(self.z, 5.7);
  assert.equal(f.db.prepare('SELECT z FROM characters WHERE id = ?').get(self.characterId).z, 3);
  assert.equal(eventCount(f, 'startup.hall_poses_adopted'), 0);
  first.send(accentEdit('#887766'));
  assert.equal((await msg(first, 'profileAccentAck')).status, 'committed');
  first.send({ type: 'move', x: 4, z: 4, yaw: 0.8 });
  await waitFor(first, e => e.type === 'player' && e.player.x === 4);
  service = await f.restart(undefined, { ...profileEnv, COMMONS_JAMES_ACCOUNT: auditSubject });
  const bound = await joinPreview(service, 'Synthetic existing profile');
  const { self: current } = await msg(bound, 'welcome');
  assert.deepEqual([current.characterId, current.model, current.palette, current.accent, current.x, current.z, current.yaw],
    [self.characterId, self.model, self.palette, '#887766', 4, 4, 0.8]);
  assert.equal(eventCount(f, 'startup.founder_accent_initialized'), 0);
  assert.equal(eventCount(f, 'character.room_entered'), 1);
});

const rehearsalEnv = { ...profileEnv, COMMONS_REVIEW_ROOM_REHEARSAL: '1' };
const roomIntent = ({ room }) => ({ type: 'changeRoom', visit: room.visit,
  roomId: room.exit.roomId, roomRevision: room.exit.roomRevision });
const inRoom = (client, { room }, message) => client.send({ ...message, visit: room.visit });

test('C006-A authenticated room visits isolate snapshots, actions and peers on the same socket', async t => {
  const f = await previewFixture(t);
  const service = await f.restart(undefined, rehearsalEnv);
  const unsigned = new WebSocket(service.url, { origin: previewOrigin });
  assert.match((await once(unsigned, 'error'))[0].message, /403/);
  const first = await connect(service.url, 'First', '', previewOptions('rehearsal-first'));
  const hall = await msg(first, 'welcome');
  const second = await connect(service.url, 'Second', '', previewOptions('rehearsal-second'));
  const secondHall = await msg(second, 'welcome');
  assert.equal(hall.room.scene, 'res://hall-room.tscn');
  assert.deepEqual(secondHall.players.map(player => player.id), [hall.self.id]);
  inRoom(first, hall, { type: 'chat', text: 'Hall only' });
  assert.equal((await msg(second, 'chat')).entry.text, 'Hall only');
  inRoom(first, hall, previewMove);
  assert.equal((await msg(first, 'chairAck')).status, 'committed');
  assert.equal((await msg(second, 'chair')).chair.revision, 5);
  inRoom(first, hall, { type: 'move', x: -2, z: 5, yaw: 1 });
  await waitFor(second, event => event.type === 'player' && event.player.x === -2);
  inRoom(first, hall, { type: 'sit' });
  assert.equal((await msg(second, 'chair')).chair.occupant, hall.self.id);

  const enter = roomIntent(hall);
  for (const invalid of [
    { ...enter, roomId: 'unknown' }, { ...enter, roomRevision: 'old' },
    { ...enter, x: 500 }, { ...enter, visit: undefined },
  ]) {
    first.send(invalid);
    await msg(first, 'roomChangeRejected');
  }
  const before = f.events();
  const beforeSpawns = f.db.prepare('SELECT * FROM room_spawns').all();
  f.db.exec(`CREATE TRIGGER fail_room_change BEFORE INSERT ON audit_events
    WHEN NEW.type = 'character.room_changed' BEGIN SELECT RAISE(ABORT, 'rehearsal failure'); END;`);
  first.send(enter);
  assert.match((await msg(first, 'roomChangeRejected')).reason, /Could not/);
  assert.deepEqual(f.events(), before);
  assert.deepEqual(f.db.prepare('SELECT * FROM room_spawns').all(), beforeSpawns);
  assert.equal(second.messages.some(event => event.type === 'left'), false);
  f.db.exec('DROP TRIGGER fail_room_change');

  first.send(enter);
  const fixture = await msg(first, 'roomChanged');
  assert.equal(fixture.room.scene, 'res://c006-a-test-room.tscn');
  assert.equal(fixture.self.characterId, hall.self.characterId);
  assert.equal(fixture.self.id, hall.self.id);
  assert.deepEqual([fixture.self.x, fixture.self.z, fixture.self.yaw, fixture.self.seated], [0, 2, 0, false]);
  assert.deepEqual([fixture.chair, fixture.chairPreview, fixture.chat, fixture.players], [null, undefined, [], []]);
  assert.equal((await msg(second, 'chair')).chair.occupant, null);
  assert.equal((await msg(second, 'left')).id, hall.self.id);
  first.messages.length = 0;
  first.send(enter);
  assert.match((await msg(first, 'roomChangeRejected')).reason, /ended/);
  for (const action of [{ type: 'move', x: 2, z: 2, yaw: 0 }, previewMove,
    { type: 'sit' }, { type: 'stand' }, { type: 'chat', text: 'Old visit' }]) {
    inRoom(first, hall, action);
    assert.match((await msg(first, 'notice')).reason, /ended/);
  }
  for (const action of [previewMove, { type: 'sit' }, { type: 'stand' }, { type: 'chat', text: 'Gated' }]) {
    inRoom(first, fixture, action);
    assert.match((await msg(first, 'notice')).reason, /disabled/);
  }
  for (const method of ['GET', 'POST', 'PATCH', 'HEAD']) {
    const response = await fetch(service.origin + '/api/captures', {
      method, headers: previewOptions('rehearsal-first').headers,
    });
    assert.equal(response.status, 403);
  }
  inRoom(second, secondHall, { type: 'chat', text: 'Invisible from fixture' });
  await msg(second, 'chat');
  inRoom(second, secondHall, { type: 'sit' });
  await msg(second, 'chair');
  inRoom(first, fixture, accentEdit('#345678'));
  assert.equal((await msg(first, 'profileAccentAck')).status, 'committed');
  assert.equal(first.messages.some(event => ['chair', 'chat', 'left'].includes(event.type) ||
    (event.type === 'player' && event.player.id !== fixture.self.id)), false);

  second.send(roomIntent(secondHall));
  const secondFixture = await msg(second, 'roomChanged');
  assert.deepEqual(secondFixture.players.map(player => player.id), [fixture.self.id]);
  await waitFor(first, event => event.type === 'player' && event.player.id === secondFixture.self.id);
  second.messages.length = 0;
  inRoom(first, fixture, { type: 'move', x: 7, z: 2, yaw: 0 });
  inRoom(first, fixture, { type: 'move', x: 2, z: -2, yaw: 0.5 });
  const moved = await waitFor(second, event => event.type === 'player' && event.player.id === fixture.self.id);
  assert.deepEqual([moved.player.x, moved.player.z, moved.player.yaw], [2, -2, 0.5]);
  first.send(roomIntent(fixture));
  const returned = await msg(first, 'roomChanged');
  assert.deepEqual([returned.self.x, returned.self.z, returned.self.yaw], [-2, 5, 1]);
  assert.equal(returned.self.accent, '#345678');
  assert.equal(returned.players.length, 0);
  assert.deepEqual(returned.chat.map(entry => entry.text), ['Hall only', 'Invisible from fixture']);
  await msg(second, 'left');
  inRoom(first, hall, { type: 'sit' });
  assert.match((await msg(first, 'notice')).reason, /ended/);

  first.send(roomIntent(returned));
  const revisited = await msg(first, 'roomChanged');
  assert.deepEqual([revisited.self.x, revisited.self.z, revisited.self.yaw], [2, -2, 0.5]);
  const closed = once(first.socket, 'close');
  const replacement = await connect(service.url, 'First', '', previewOptions('rehearsal-first'));
  const rejoined = await msg(replacement, 'welcome');
  assert.equal((await closed)[0], 4001);
  assert.equal((await msg(second, 'left')).id, hall.self.id);
  assert.equal(rejoined.self.characterId, hall.self.characterId);
  assert.equal(rejoined.room.roomId, hall.room.roomId);
  assert.deepEqual([rejoined.self.x, rejoined.self.z], [-2, 5]);
  replacement.send(roomIntent(revisited));
  await msg(replacement, 'roomChangeRejected');
  assert.equal(eventCount(f, 'character.room_entered'), 4);
  assert.equal(eventCount(f, 'character.room_changed'), 4);
  assert.deepEqual(f.events().slice(0, before.length), before);
  assert.equal(f.db.prepare('PRAGMA user_version').get().user_version, 2);
  assert.deepEqual(f.db.prepare('SELECT version FROM startup_migrations ORDER BY run').all().map(row => row.version), [2]);
  const restarted = await f.restart(undefined, profileEnv);
  const compatible = await connect(restarted.url, 'First', '', previewOptions('rehearsal-first'));
  const normal = await msg(compatible, 'welcome');
  assert.equal(normal.room, undefined);
  assert.equal(normal.self.characterId, hall.self.characterId);
  compatible.send({ type: 'chat', text: 'Normal mode' });
  assert.equal((await msg(compatible, 'chat')).entry.text, 'Normal mode');
  assert.equal((await fetch(restarted.origin + '/api/captures', {
    headers: previewOptions('rehearsal-first').headers,
  })).status, 200);
});

test('C006-A preserves earlier seals and recovers the appended single-stream rehearsal', async t => {
  const baseline = process.env.COMMONS_TEST_C005_ROOT;
  const f = await checkpointFixture(t, { baseline, startup: profileEnv });
  const oldCheckpoint = baseline ?
    await import(pathToFileURL(join(baseline, 'server/checkpoint.js')).href) : { createCheckpoint };
  const before = await oldCheckpoint.createCheckpoint(f.options);
  const prefix = f.fixture.events();
  const service = await f.fixture.restart(undefined, { ...f.env, ...rehearsalEnv });
  const client = await joinPreview(service, 'Synthetic checkpoint author');
  client.send(roomIntent(await msg(client, 'welcome')));
  client.send(roomIntent(await msg(client, 'roomChanged')));
  await msg(client, 'roomChanged');
  await stop(service);
  assert.deepEqual(f.fixture.events().slice(0, prefix.length), prefix);
  await verifyCheckpoint(f.options.destination, before.manifestSha256);
  const postPath = join(f.root, 'rehearsal-checkpoint');
  const post = await f.create({ destination: postPath, spec: { ...f.spec, id: 'synthetic-c006-a',
    watermark: f.fixture.events().length } });
  const recovered = join(f.root, 'rehearsal-recovered');
  await recoverCheckpoint(postPath, post.manifestSha256, recovered);
  await verifyCheckpoint(recovered, post.manifestSha256);
});

test('C006-A Godot scene and session harness', {
  skip: !process.env.COMMONS_TEST_GODOT && 'Set COMMONS_TEST_GODOT to the pinned Godot executable for the native rehearsal',
}, async t => {
  const f = await previewFixture(t);
  const service = await f.restart(undefined, rehearsalEnv);
  const output = execFileSync(process.env.COMMONS_TEST_GODOT, [
    '--headless', '--path', 'client', '--script', resolve('tools/rehearse-c006-a.gd'),
    '--', service.url, previewKey,
  ], { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] });
  assert.match(output, /C006-A native rehearsal passed/);
  t.diagnostic(output.trim());
  assert.equal(eventCount(f, 'character.room_changed'), 2);
});

test('provisional Garden scopes movement, paired seats, chat and captures through checkpoint recovery', async t => {
  const f = await checkpointFixture(t, { startup: profileEnv });
  const env = { ...f.env, ...rehearsalEnv, COMMONS_REVIEW_GARDEN_FIXTURE: '1',
    COMMONS_WEB_ROOT: process.env.COMMONS_WEB_ROOT ?? f.root };
  const service = await f.fixture.restart(undefined, env);
  if (process.env.COMMONS_TEST_GODOT) {
    const output = execFileSync(process.env.COMMONS_TEST_GODOT, [
      '--headless', '--path', 'client', '--script', resolve('tools/rehearse-c006-a.gd'),
      '--', service.url, previewKey, 'garden',
    ], { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] });
    assert.match(output, /Garden fixture native rehearsal passed/);
    t.diagnostic(output.trim());
  }
  const a = await connect(service.url, 'First', '', previewOptions('garden-a'));
  const hallA = await msg(a, 'welcome');
  const b = await connect(service.url, 'Second', '', previewOptions('garden-b'));
  const hallB = await msg(b, 'welcome');
  a.send(roomIntent(hallA));
  const gardenA = await msg(a, 'roomChanged');
  assert.equal(gardenA.room.roomId, 'c006-b2b-garden-review-only');
  assert.equal(gardenA.self.characterId, hallA.self.characterId);
  assert.deepEqual(gardenA.players, []);
  await msg(b, 'left');
  inRoom(a, gardenA, { type: 'chat', text: 'Garden-only chat' });
  await msg(a, 'chat');
  assert.equal(b.messages.some(event => event.type === 'chat'), false);
  b.send(roomIntent(hallB));
  const gardenB = await msg(b, 'roomChanged');
  assert.deepEqual(gardenB.chat.map(entry => entry.text), ['Garden-only chat']);
  assert.deepEqual(gardenB.players.map(player => player.id), [hallA.self.id]);

  for (const invalid of [{ x: 0, z: 0 }, { x: 7, z: 5.42 }, { x: .93, z: 3 }]) {
    inRoom(a, gardenA, { type: 'move', ...invalid, yaw: 0 });
    assert.equal((await msg(a, 'poseCorrection')).self.z, 5.42);
  }
  const walk = async (client, state, x, z) => {
    inRoom(client, state, { type: 'move', x, z, yaw: 0 });
    const { player } = await waitFor(client, event =>
      event.type === 'player' && event.player.id === state.self.id && event.player.x === x && event.player.z === z);
    assert.ok(Number.isFinite(player.groundY));
  };
  for (const [client, state] of [[a, gardenA], [b, gardenB]]) {
    await walk(client, state, .6, 4.8);
    await walk(client, state, .2, 4.3);
    inRoom(client, state, { type: 'move', x: .2, z: 3.7, yaw: 0 });
    assert.equal((await msg(client, 'poseCorrection')).self.z, 4.3);
    inRoom(client, state, { type: 'sit' });
  }
  const seated = async (client, state) => (await waitFor(client,
    event => event.type === 'player' && event.player.id === state.self.id && event.player.seated)).player;
  const seats = [(await seated(a, gardenA)).seatId, (await seated(b, gardenB)).seatId];
  assert.deepEqual(seats.sort(), ['southeast/left', 'southeast/right']);
  inRoom(a, gardenA, { type: 'stand' });
  await waitFor(a, event => event.type === 'player' && event.player.id === gardenA.self.id &&
    !event.player.seated && event.player.z === 4.3);

  const headers = { ...previewOptions('garden-a').headers, Authorization: 'Bearer ' + gardenA.captureToken };
  const url = service.origin + '/api/captures';
  const shot = await fetch(url, { method: 'POST', body: f.png, headers: { ...headers,
    'Content-Type': 'image/png',
    'X-Commons-Capture': encodeURIComponent(JSON.stringify({ mode: 'player', kind: 'photo' })),
  } });
  assert.equal(shot.status, 201);
  const record = await shot.json();
  assert.equal(record.room, gardenA.room.roomId);
  const listing = await fetch(url, { headers });
  assert.deepEqual((await listing.json()).items.map(item => item.id), [record.id]);
  assert.equal((await fetch(url, { headers: { ...headers, ...previewOptions('garden-b').headers } })).status, 403);
  const media = await fetch(service.origin + record.image, { headers });
  assert.deepEqual(Buffer.from(await media.arrayBuffer()), f.png);

  a.send(roomIntent(gardenA));
  const returnA = await msg(a, 'roomChanged');
  await msg(b, 'left');
  assert.equal(returnA.room.roomId, hallA.room.roomId);
  assert.ok(!returnA.chat.some(item => item.text === 'Garden-only chat'));
  assert.equal((await fetch(url, { headers })).status, 403);
  inRoom(a, gardenA, { type: 'sit' });
  assert.match((await msg(a, 'notice')).reason, /ended/);
  b.send(roomIntent(gardenB));
  await msg(b, 'roomChanged');
  await stop(service);

  const destination = join(f.root, 'garden-checkpoint');
  const post = await f.create({ destination, spec: { ...f.spec, id: 'synthetic-garden-review',
    watermark: f.fixture.events().length,
    room: { ...f.spec.room, assets: [...f.spec.room.assets, ...await Promise.all([
      'client/garden-fixture/garden-room.tscn', 'client/garden-fixture/garden-ground.json',
      'client/garden-fixture/assembly.gd', 'client/garden/assets/layout.json',
      'client/garden/assets/henge-layout.json', 'client/garden/assets/instances.json',
      'client/garden/assets/court.glb', 'client/garden/assets/stonehenge.glb',
      'client/garden/assets/ivy.glb', 'client/garden/assets/moss.glb',
      'client/garden/assets/planting-0.glb', 'client/garden/assets/planting-1.glb',
      'client/garden/assets/planting-2.glb', 'client/garden/assets/planting-3.glb',
      'client/garden/assets/evening.webp', 'client/garden/pool_water.gdshader',
      'client/garden-inspection/manifest.json',
    ].map(async (path, index) => ({
      assetId: 'garden-fixture-input-' + index, revision: 'stephen-pr2-fixture-1', path,
      sha256: checkpointSha(await readFile(path)),
      provenance: { source: 'Commons pinned PR2 and diagnostic inputs',
        sourceRevision: 'e971176740cece0495b55619b3795d57d9429c65', author: null, licence: null },
      dependencies: [], pivot: [0, 0, 0], anchors: [],
    }))) ] },
  } });
  const recovered = join(f.root, 'garden-recovered');
  await recoverCheckpoint(destination, post.manifestSha256, recovered);
  await verifyCheckpoint(recovered, post.manifestSha256);
  const restored = new DatabaseSync(join(recovered, 'sealed/world.sqlite'), { readOnly: true });
  try {
    const pose = restored.prepare('SELECT x, z FROM room_spawns WHERE room_id = ? AND character_id = ?')
      .get(gardenA.room.roomId, hallA.self.characterId);
    assert.deepEqual([pose.x, pose.z], [.2, 4.3]);
    const saved = restored.prepare('SELECT asset FROM captures WHERE id = ?').get(record.id);
    assert.deepEqual(await readFile(join(recovered, 'sealed/captures', saved.asset)), f.png);
  } finally {
    restored.close();
  }
});

test('private transmission validates passage and recovers a protected optical receipt', async t => {
  const directory = await mkdtemp(join('/tmp', 'commons-transmission-test-'));
  const sourceDirectory = join(directory, 'source');
  await mkdir(sourceDirectory);
  const path = join(sourceDirectory, 'review.sqlite');
  const env = { ...previewEnv, ...rehearsalEnv, COMMONS_REVIEW_GARDEN_FIXTURE: '1',
    COMMONS_OPTICAL_ENABLED: '1', COMMONS_REVIEW_TRANSMISSION: '1', COMMONS_WEB_ROOT: directory,
    COMMONS_PREVIEW_WORLD_ID: 'commons-transmission-review',
    COMMONS_JAMES_ACCOUNT: 'review-james', COMMONS_STEVE_ACCOUNT: 'review-stephen' };
  let service = await start(path, env);
  const db = new DatabaseSync(path);
  t.after(async () => {
    if (service.child.exitCode === null) await stop(service);
    db.close();
    await rm(directory, { recursive: true, force: true });
  });
  const joinAs = account => connect(service.url, account, '', previewOptions(account));
  const james = await joinAs('review-james');
  const stephen = await joinAs('review-stephen');
  const hall = await msg(james, 'welcome');
  const hallPeer = await msg(stephen, 'welcome');
  assert.equal(hall.room.title, 'Founding Hall');
  assert.deepEqual(hall.optical, { name: 'Scouter', offer: false });
  assert.deepEqual(hallPeer.optical, { name: 'Visor', offer: false });
  inRoom(james, hall, { type: 'receiveOptical' });
  await msg(james, 'notice');
  james.send(roomIntent(hall));
  await msg(james, 'roomChangeRejected');
  const move = async (x, z) => {
    inRoom(james, hall, { type: 'move', x, z, yaw: 0 });
    await waitFor(james, event => event.type === 'player' && event.player.x === x);
  };
  for (const x of [-1.7, -2.3, -2.9]) await move(x, 5.7);
  const begin = () => inRoom(james, hall, { type: 'beginTransmission' });
  begin();
  assert.match((await msg(james, 'roomChangeRejected')).reason, /near/);
  for (const x of [-2.3, -1.7, -1.1, -.5, 0]) await move(x, 5.7);
  begin();
  const { passage: early } = await msg(james, 'passageStarted');
  assert.equal((await msg(stephen, 'passageEffect')).id, hall.self.id);
  james.send({ ...roomIntent(hall), passage: early });
  await msg(james, 'roomChangeRejected');
  begin();
  const { passage: cancelled } = await msg(james, 'passageStarted');
  inRoom(james, hall, { type: 'cancelTransmission' });
  james.send({ ...roomIntent(hall), passage: cancelled });
  await msg(james, 'roomChangeRejected');
  const events = type => db.prepare('SELECT * FROM audit_events WHERE type = ?').all(type);
  assert.equal(events('transmission.arrived').length, 0);
  begin();
  const { passage: rolledBack } = await msg(james, 'passageStarted');
  await new Promise(done => setTimeout(done, 1850));
  db.exec(`CREATE TRIGGER reject_review_passage BEFORE INSERT ON audit_events
    WHEN NEW.type = 'character.room_changed' BEGIN SELECT RAISE(ABORT, 'test travel rollback'); END`);
  james.send({ ...roomIntent(hall), passage: rolledBack });
  await msg(james, 'roomChangeRejected');
  assert.equal(db.prepare('SELECT count(*) AS n FROM review_transmission').get().n, 0);
  assert.equal(events('transmission.arrived').length, 0);
  db.exec('DROP TRIGGER reject_review_passage');
  begin();
  const { passage } = await msg(james, 'passageStarted');
  const { passage: peerPassage } = await (async () => {
    inRoom(stephen, hallPeer, { type: 'beginTransmission' });
    return msg(stephen, 'passageStarted');
  })();
  await new Promise(done => setTimeout(done, 1850));
  james.send({ ...roomIntent(hall), passage });
  const garden = await msg(james, 'roomChanged');
  assert.equal(garden.optical.offer, false);
  assert.equal(garden.self.z, 5.42);
  await msg(stephen, 'left');
  // Leaving before the authority commit invalidates the prepared passage.
  stephen.socket.close();
  await once(stephen.socket, 'close');
  const other = await joinAs('review-stephen');
  const resumedHall = await msg(other, 'welcome');
  assert.equal(resumedHall.room.title, 'Founding Hall');
  other.send({ ...roomIntent(resumedHall), passage: peerPassage });
  await msg(other, 'roomChangeRejected');

  inRoom(james, garden, { type: 'transmissionPresented' });
  await msg(james, 'notice');
  inRoom(james, garden, { type: 'receiveOptical' });
  await msg(james, 'notice');
  james.socket.close();
  await once(james.socket, 'close');
  const reconnect = await joinAs('review-james');
  const resumed = await msg(reconnect, 'welcome');
  assert.equal(resumed.self.characterId, hall.self.characterId);
  assert.equal(resumed.room.roomId, garden.room.roomId);
  assert.equal(resumed.optical.offer, false);
  await new Promise(done => setTimeout(done, 950));
  inRoom(reconnect, resumed, { type: 'transmissionPresented' });
  assert.equal((await msg(reconnect, 'opticalState')).state.offer, true);

  db.exec(`CREATE TRIGGER reject_review_grant BEFORE INSERT ON audit_events
    WHEN NEW.type = 'equipment.acquired' BEGIN SELECT RAISE(ABORT, 'test rollback'); END`);
  inRoom(reconnect, resumed, { type: 'receiveOptical' });
  assert.match((await msg(reconnect, 'notice')).reason, /save/);
  assert.equal(db.prepare('SELECT item_id FROM review_transmission').get().item_id, null);
  db.exec('DROP TRIGGER reject_review_grant');
  inRoom(reconnect, resumed, { type: 'receiveOptical' });
  inRoom(reconnect, resumed, { type: 'receiveOptical' });
  const grant = (await msg(reconnect, 'opticalState')).state;
  assert.equal(grant.name, 'Scouter');
  assert.equal(grant.lowered, true);
  assert.equal(grant.pendingOfferAck, true);
  assert.equal(grant.pendingReceipt, true);
  assert.deepEqual((await msg(reconnect, 'opticalState')).state, grant);
  assert.equal(events('equipment.acquired').length, 1);
  assert.equal(JSON.parse(events('equipment.acquired')[0].payload).protected, true);
  assert.equal(other.messages.some(event => event.type === 'opticalState'), false);
  inRoom(other, resumedHall, { type: 'ackOptical', itemId: grant.itemId });
  await msg(other, 'notice');
  inRoom(reconnect, resumed, { type: 'ackOpticalOffer', itemId: grant.itemId });
  assert.equal((await msg(reconnect, 'opticalState')).state.pendingOfferAck, false);

  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
  const shot = await fetch(service.origin + '/api/captures', {
    method: 'POST', body: png, headers: {
      ...previewOptions('review-james').headers, Authorization: 'Bearer ' + resumed.captureToken,
      'Content-Type': 'image/png',
      'X-Commons-Capture': encodeURIComponent(JSON.stringify({ mode: 'player', kind: 'photo' })),
    },
  });
  assert.equal(shot.status, 201);
  await stop(service);
  // Rehearse recovery of a sealed pre-neutral-variant review world.
  db.exec(`BEGIN;
    ALTER TABLE review_transmission RENAME TO transmission_new;
    ${LEGACY_TRANSMISSION_SCHEMA}
    INSERT INTO review_transmission SELECT * FROM transmission_new;
    DROP TABLE transmission_new;
    COMMIT;`);
  const room = JSON.parse(await readFile('server/fixtures/contracts/room-v1.json', 'utf8'));
  room.worldId = env.COMMONS_PREVIEW_WORLD_ID;
  room.roomId = env.COMMONS_PREVIEW_ROOM_ID;
  room.revision = env.COMMONS_PREVIEW_LAYOUT_REVISION;
  room.placements[0].placementId = env.COMMONS_PREVIEW_CHAIR_ID;
  const scope = previewChairConfig({ ...env, COMMONS_DB: path }, true);
  const checkpoint = join(directory, 'checkpoint');
  const seal = await createCheckpoint({ database: path, assetRoot: resolve('.'), destination: checkpoint,
    offline: true, spec: {
      id: 'synthetic-transmission', scope, systemActor, room,
      source: { revision: null, build: null, release: null },
      watermark: db.prepare('SELECT MAX(stream_seq) AS seq FROM audit_events').get().seq,
    } });
  const restoredDirectory = join(directory, 'restore');
  await recoverCheckpoint(checkpoint, seal.manifestSha256, restoredDirectory);
  await verifyCheckpoint(restoredDirectory, seal.manifestSha256);
  // Recoveries are sealed evidence. Use a separate writable database and capture copy to resume.
  const working = join(directory, 'working');
  await mkdir(working);
  const restored = join(working, 'world.sqlite');
  await cp(join(restoredDirectory, 'sealed', 'world.sqlite'), restored);
  await cp(join(restoredDirectory, 'sealed', 'captures'), join(working, 'captures'), { recursive: true });
  await chmod(restored, 0o600);
  service = await start(restored, env);
  const recovered = await joinAs('review-james');
  const recoveredGarden = await msg(recovered, 'welcome');
  assert.equal(recoveredGarden.optical.itemId, grant.itemId);
  assert.equal(recoveredGarden.optical.pendingReceipt, true);
  for (let attempt = 0; attempt < 2; attempt++) {
    inRoom(recovered, recoveredGarden, { type: 'ackOptical', itemId: grant.itemId });
    assert.equal((await msg(recovered, 'opticalState')).state.pendingReceipt, false);
  }
  const restoredDb = new DatabaseSync(restored);
  assert.equal(restoredDb.prepare("SELECT count(*) AS n FROM audit_events WHERE type = 'equipment.receipt_acknowledged'").get().n, 1);
  assert.equal(restoredDb.prepare('PRAGMA quick_check').get().quick_check, 'ok');
  assert.equal(restoredDb.prepare("SELECT count(*) AS n FROM audit_events WHERE type = 'startup.transmission_variants_added'").get().n, 1);
  restoredDb.close();
});

test('optional phone pairs to its active owner and relays bounded controls and chat', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'commons-phone-test-'));
  const service = await start(join(directory, 'world.sqlite'), {
    ...previewEnv, COMMONS_COMPANION: '1', COMMONS_WEB_ROOT: directory,
    COMMONS_RESIDENT_GATE: '1', COMMONS_JAMES_ACCOUNT: 'phone-owner', COMMONS_STEVE_ACCOUNT: 'other-owner',
    COMMONS_DEBUG_ACCOUNT: 'debug', COMMONS_SKYE_ACCOUNT: 'skye',
  });
  t.after(async () => {
    await stop(service);
    await rm(directory, { recursive: true, force: true });
  });
  await writeFile(join(directory, 'controller.html'), 'synthetic controller');
  const headers = previewOptions('phone-owner').headers;
  assert.equal((await fetch(service.origin + '/controller')).status, 403);
  assert.equal((await fetch(service.origin + '/controller', { headers: { 'Remote-User': 'phone-owner' } })).status, 403);
  assert.equal((await fetch(service.origin + '/controller', { headers: previewOptions('outside').headers })).status, 403);
  assert.equal((await fetch(service.origin + '/controller', { headers })).status, 200);
  assert.equal((await fetch(service.origin + '/controller.html', { headers })).status, 404);
  const url = service.url.replace('/world', '/controller/socket');
  for (const options of [{}, { headers }, { headers, origin: 'https://untrusted.example' }]) {
    const denied = new WebSocket(url, options);
    const [error] = await once(denied, 'error');
    assert.match(error.message, /403/);
  }
  const game = await connect(service.url, 'Phone owner', '', previewOptions('phone-owner'));
  assert.equal((await msg(game, 'welcome')).companion, true);
  const other = await connect(service.url, 'Other owner', '', previewOptions('other-owner'));
  await msg(other, 'welcome');
  const issue = async () => {
    game.send({ type: 'pairCompanion' });
    return (await msg(game, 'companionCode')).code;
  };
  async function pair(code, account = 'phone-owner') {
    const socket = new WebSocket(url, previewOptions(account));
    const messages = [];
    socket.on('message', bytes => messages.push(JSON.parse(bytes)));
    await once(socket, 'open');
    const send = packet => socket.send(JSON.stringify(packet));
    const closed = once(socket, 'close');
    send({ type: 'pair', code });
    return { socket, send, closed, messages };
  }
  const code = await issue();
  assert.equal((await (await pair(code, 'other-owner')).closed)[0], 1008);
  const phone = await pair(code);
  assert.deepEqual((await msg(phone, 'paired')).chat, []);
  assert.equal((await (await pair(code)).closed)[0], 1008);
  const axes = [.5, -.4, -.3, .2, .1, .7];
  phone.send({ type: 'controls', sequence: 1, axes, buttons: 17 });
  assert.deepEqual((await msg(game, 'companionControls')).state, { axes, buttons: 17 });
  assert.equal(other.messages.some(packet => packet.type === 'companionControls'), false);
  phone.send({ type: 'controls', sequence: 2, axes: null, buttons: 0 });
  assert.equal((await msg(game, 'companionControls')).state, null);
  phone.send({ type: 'chat', sequence: 3, text: 'Phone message' });
  for (const client of [phone, game, other]) {
    const { entry } = await msg(client, 'chat');
    assert.equal(entry.text, 'Phone message');
    assert.equal(entry.name, 'Phone owner');
  }
  phone.send({ type: 'chat', sequence: 1, text: 'Replay' });
  assert.equal((await phone.closed)[0], 1008);
  assert.equal((await msg(game, 'companionControls')).state, null);
  const malformed = await pair(await issue());
  await msg(malformed, 'paired');
  malformed.send({ type: 'controls', sequence: 1, axes: [0, 0, 0, 0, -1, 0], buttons: 0 });
  assert.equal((await malformed.closed)[0], 1008);
  await msg(game, 'companionControls');
  const second = await pair(await issue());
  assert.equal((await msg(second, 'paired')).chat.at(-1).text, 'Phone message');
  game.send({ type: 'revokeCompanion' });
  assert.equal((await second.closed)[0], 1008);
  const third = await pair(await issue());
  await msg(third, 'paired');
  game.socket.close();
  assert.equal((await third.closed)[0], 1008);
});

test('explicit third synthetic resident can receive neutral optical equipment once', async t => {
  const directory = await mkdtemp('/tmp/commons-neutral-optical-');
  const env = { ...previewEnv, ...rehearsalEnv, COMMONS_REVIEW_GARDEN_FIXTURE: '1',
    COMMONS_OPTICAL_ENABLED: '1', COMMONS_REVIEW_TRANSMISSION: '1', COMMONS_WEB_ROOT: directory,
    COMMONS_PREVIEW_WORLD_ID: 'commons-transmission-review',
    COMMONS_JAMES_ACCOUNT: 'review-james', COMMONS_STEVE_ACCOUNT: 'review-stephen' };
  const service = await start(join(directory, 'world.sqlite'), env);
  t.after(async () => {
    await stop(service);
    await rm(directory, { recursive: true, force: true });
  });
  const debug = await connect(service.url, 'Debug', '', previewOptions('review-debug'));
  const hall = await msg(debug, 'welcome');
  const outsider = await connect(service.url, 'Outside', '', previewOptions('review-outside'));
  const other = await msg(outsider, 'welcome');
  assert.deepEqual(other.optical, {});
  assert.deepEqual(hall.optical, { name: 'Optical equipment', offer: false });
  inRoom(debug, hall, { type: 'receiveOptical' });
  await msg(debug, 'notice');
  inRoom(debug, hall, { type: 'beginTransmission' });
  const { passage } = await msg(debug, 'passageStarted');
  await new Promise(done => setTimeout(done, 1850));
  debug.send({ ...roomIntent(hall), passage });
  const garden = await msg(debug, 'roomChanged');
  await new Promise(done => setTimeout(done, 950));
  inRoom(debug, garden, { type: 'transmissionPresented' });
  assert.equal((await msg(debug, 'opticalState')).state.offer, true);
  inRoom(debug, garden, { type: 'receiveOptical' });
  const { state } = await msg(debug, 'opticalState');
  assert.equal(state.name, 'Optical equipment');
  assert.ok(state.itemId);
  inRoom(debug, garden, { type: 'receiveOptical' });
  assert.deepEqual((await msg(debug, 'opticalState')).state, state);
  inRoom(outsider, other, { type: 'ackOptical', itemId: state.itemId });
  await msg(outsider, 'notice');
});

test('phone pairing challenge expires at its deadline', async t => {
  let time = 0;
  const origin = 'https://controller.example';
  const phone = companion({
    origin,
    authenticated: () => true,
    send: () => assert.fail('An expired challenge cannot send a paired response'),
    now: () => time,
  });
  const relay = createServer();
  relay.on('upgrade', phone.upgrade);
  relay.listen(0, '127.0.0.1');
  await once(relay, 'listening');
  t.after(() => {
    phone.close();
    relay.close();
  });
  const code = phone.issue('owner', {}, () => [], () => {});
  const socket = new WebSocket('ws://127.0.0.1:' + relay.address().port, {
    headers: { 'Remote-User': 'owner' }, origin,
  });
  await once(socket, 'open');
  const closed = once(socket, 'close');
  time = 60_000;
  socket.send(JSON.stringify({ type: 'pair', code }));
  assert.equal((await closed)[0], 1008);
});

test('Live explicitly adopts the incumbent and keeps canonical Garden state isolated and durable', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'commons-live-test-'));
  const baseline = join(directory, 'incumbent.sqlite');
  const migrationDirectory = join(directory, 'live');
  const path = join(migrationDirectory, 'commons.sqlite');
  const release = process.env.COMMONS_TEST_LIVE_RELEASE;
  const webRoot = release ? join(release, 'web') : directory;
  const runtime = release ? join(release, 'runtime') : '.';
  const proxyKey = 'private-local-fixture-key-0123456789';
  const env = {
    COMMONS_OPTICAL_ENABLED: '1', COMMONS_LIVE: '1', COMMONS_HOST: '127.0.0.1', COMMONS_PORT: '0', COMMONS_DB: path,
    COMMONS_WEB_ROOT: webRoot, COMMONS_PROXY_ONLY: '1', COMMONS_RESIDENT_GATE: '1',
    COMMONS_PROXY_ADDRESS: '127.0.0.1', COMMONS_ORIGIN: previewOrigin, COMMONS_PROXY_KEY: proxyKey,
    COMMONS_TOKEN: token, COMMONS_COMPANION: '1', COMMONS_AUDITED_STARTUP: '1',
    COMMONS_STARTUP_SYSTEM_ACTOR_ID: 'b1ed8608-f58d-4408-88f7-ac3fc5ed9d33',
    COMMONS_JAMES_ACCOUNT: 'raskal', COMMONS_STEVE_ACCOUNT: 'silvratik',
    COMMONS_DEBUG_ACCOUNT: 'debug', COMMONS_SKYE_ACCOUNT: 'skye',
  };
  const serverPath = resolve(runtime, 'server/index.js');
  const migrate = more => execFileSync(process.execPath, [serverPath, '--migrate-live'], {
    env: { ...env, ...more }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
  const options = account => ({ origin: previewOrigin, headers: { 'Remote-User': account, 'X-Commons-Proxy-Key': proxyKey } });
  let service;
  t.after(async () => {
    if (service?.child.exitCode === null) await stop(service);
    await rm(directory, { recursive: true, force: true });
  });
  const incumbent = new DatabaseSync(baseline);
  incumbent.exec(Object.values(DOMAIN_SCHEMA).slice(0, 2).join('\n') +
    LEGACY_CAPTURES + DOMAIN_SCHEMA.characters + DOMAIN_SCHEMA.provisional_players);
  incumbent.exec(`INSERT INTO chair VALUES (1, 3, 2, 81);
    INSERT INTO chat VALUES (40, 'Original', 'An incumbent message', 1);
    INSERT INTO characters VALUES ('00000000-0000-4000-8000-000000000001', 'account:raskal', 0,
      'Original James', 'court-visitor', 1, 0, 5.7, 0);
    INSERT INTO provisional_players VALUES ('james', 'account:raskal');`);
  const id = '00000000-0000-4000-8000-000000000002';
  const asset = 'founding-hall/2026-12-01/' + id + '.png';
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/1xkAAAAASUVORK5CYII=', 'base64');
  incumbent.prepare('INSERT INTO captures VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, '2026-12-01T00:00:00Z', 'founding-hall', 'incumbent', 81, 'raskal', 'player',
      'photo', 'Mentioned', 'Original note', '{}', asset);
  await mkdir(join(directory, 'captures', dirname(asset)), { recursive: true });
  await writeFile(join(directory, 'captures', asset), png);
  await mkdir(migrationDirectory);
  await backup(incumbent, path);
  incumbent.close();
  await cp(join(directory, 'captures'), join(migrationDirectory, 'captures'), { recursive: true });

  assert.throws(() => migrate({ COMMONS_DB: join(directory, 'absent.sqlite') }), /existing copied incumbent/);
  assert.throws(() => migrate({ COMMONS_JAMES_ACCOUNT: 'review-james' }), /Invalid Live/);
  assert.throws(() => migrate({ COMMONS_REVIEW_GENESIS: '1' }), /Invalid Live/);
  const reviewCopy = join(migrationDirectory, 'review.sqlite');
  await cp(path, reviewCopy);
  const review = new DatabaseSync(reviewCopy);
  review.exec(LEGACY_TRANSMISSION_SCHEMA);
  review.close();
  assert.throws(() => migrate({ COMMONS_DB: reviewCopy }), /valid incumbent Hall/);
  assert.equal(migrate(), migrate(), 'migration rerun must preserve the watermark');
  const verifier = release ? join(release, 'config/verify-live-copy.mjs') : 'deploy/verify-live-copy.mjs';
  assert.equal(JSON.parse(execFileSync(process.execPath, [verifier, baseline, path])).preserved.captures, 1);
  const runtimeDb = new DatabaseSync(path);
  t.after(() => runtimeDb.close());
  assert.equal(runtimeDb.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE type LIKE '%arrival%'").get().n, 0);
  service = await start(path, env, runtime);
  const request = (route, account, init = {}) => fetch(service.origin + route, {
    ...init, headers: { ...(account ? options(account).headers : {}), ...init.headers },
  });

  for (const [subject, headers] of [[null, {}], [null, { 'Remote-User': 'raskal' }], ['outsider', {}]]) {
    for (const route of ['/', '/index.js', '/index.wasm', '/index.pck', '/session', '/controller', '/captures', '/api/captures']) {
      assert.equal((await request(route, subject, { headers })).status, 403, route);
    }
  }
  for (const url of [service.url, service.url.replace('/world', '/controller/socket')]) {
    for (const rejected of [{ origin: previewOrigin, headers: { 'Remote-User': 'raskal' } },
      options('outsider'), { ...options('raskal'), origin: 'https://untrusted.example' }]) {
      const socket = new WebSocket(url, rejected);
      assert.match((await once(socket, 'error'))[0].message, /403/);
    }
  }
  if (release) {
    const html = await (await request('/', 'raskal')).text();
    const config = JSON.parse(html.match(/id="godot-config">([^<]+)/)[1]);
    assert.match(html, /Connecting to Commons/);
    for (const [asset, mime] of [['index.wasm', 'application/wasm'], ['index.pck', 'application/octet-stream'],
      ['index.js', 'text/javascript'], ['startup.js', 'text/javascript'], ['index.audio.worklet.js', 'text/javascript']]) {
      const response = await request('/' + asset, 'raskal', { headers: { 'Accept-Encoding': 'gzip' } });
      assert.equal(response.status, 200);
      assert.ok(response.headers.get('content-type').startsWith(mime));
      assert.deepEqual(createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex'),
        checkpointSha(await readFile(join(webRoot, asset))));
      if (config.fileSizes[asset]) assert.equal(config.fileSizes[asset], (await stat(join(webRoot, asset))).size);
    }
    const raw = await request('/index.wasm', 'raskal', { method: 'HEAD', headers: { 'Accept-Encoding': 'gzip;q=0' } });
    assert.equal(raw.headers.get('content-encoding'), null);
    assert.equal(Number(raw.headers.get('content-length')), config.fileSizes['index.wasm']);
    const controller = await request('/controller', 'raskal');
    assert.equal(controller.status, 200);
    assert.match(controller.headers.get('content-security-policy'), /connect-src 'self' wss:\/\/preview\.example\/controller\/socket$/);
  }

  const roster = new Map();
  for (const [subject, item] of [['raskal', 'Scouter'], ['silvratik', 'Visor'],
    ['debug', 'Optical equipment'], ['skye', 'Optical equipment']]) {
    const client = await connect(service.url, '', '', options(subject));
    const welcome = await msg(client, 'welcome');
    assert.equal(welcome.optical.name, item);
    assert.equal(welcome.companion, true);
    roster.set(subject, { client, welcome });
  }
  assert.equal(new Set([...roster.values()].map(({ welcome }) => welcome.self.characterId)).size, 4);
  const { client: james, welcome: hall } = roster.get('raskal');
  assert.equal(hall.self.characterId, '00000000-0000-4000-8000-000000000001');
  assert.equal(hall.self.name, 'Original James');
  assert.equal(hall.self.x, 0);
  assert.equal(hall.chair.revision, 81);
  assert.equal(hall.chat[0].text, 'An incumbent message');
  const inbox = '/api/captures/';
  assert.equal((await (await request(inbox + id, 'raskal')).json()).canEditNotes, true);
  assert.equal((await (await request(inbox + id, 'skye')).json()).canEditNotes, false);
  assert.equal((await request(inbox + id, 'skye', { method: 'PATCH', body: '{"notes":"Spoof"}' })).status, 403);

  assert.equal(hall.room.tableSeats.length, 4);
  assert.equal(hall.room.stone.revealed, false);
  inRoom(james, hall, { type: 'beginTransmission' });
  await msg(james, 'roomChangeRejected');
  async function travel(current) {
    if (current.room.tableSeats) {
      let x = current.self.x, z = current.self.z;
      while (Math.hypot(x, z - 3.6) > .03) {
        const d = Math.hypot(x,z-3.6), step = Math.min(.5,d);
        x -= x/d*step; z += (3.6-z)/d*step;
        inRoom(james,current,{type:'move',x,z,yaw:0});
      }
      inRoom(james,current,{type:'sit'});
      if (!current.room.stone.revealed) await msg(james,'stoneRevealed');
    }
    inRoom(james, current, { type: 'beginTransmission' });
    const { passage } = await msg(james, 'passageStarted');
    await new Promise(done => setTimeout(done, 1850));
    james.send({ ...roomIntent(current), passage });
    return msg(james, 'roomChanged');
  }
  const garden = await travel(hall);
  assert.equal(garden.room.roomId, 'genesis-garden');
  await new Promise(done => setTimeout(done, 950));
  inRoom(james, garden, { type: 'transmissionPresented' });
  await msg(james, 'opticalState');
  inRoom(james, garden, { type: 'receiveOptical' });
  const { state } = await msg(james, 'opticalState');
  assert.ok(state.itemId);
  inRoom(james, garden, { type: 'chat', text: 'Canonical Garden test' });
  await msg(james, 'chat');
  const captureHeaders = { Authorization: 'Bearer ' + garden.captureToken, 'Content-Type': 'image/png',
    'X-Commons-Capture': encodeURIComponent(JSON.stringify({ mode: 'player', kind: 'photo' })) };
  assert.equal((await request('/api/captures', 'skye', { method: 'POST', body: png, headers: captureHeaders })).status, 403);
  const shot = await request('/api/captures', 'raskal', { method: 'POST', body: png, headers: captureHeaders });
  assert.equal(shot.status, 201);
  const record = await shot.json();
  assert.equal(record.room, 'genesis-garden');

  james.send({ type: 'pairCompanion' });
  const { code } = await msg(james, 'companionCode');
  const phone = new WebSocket(service.url.replace('/world', '/controller/socket'), options('raskal'));
  const messages = [];
  phone.on('message', bytes => messages.push(JSON.parse(bytes)));
  await once(phone, 'open');
  phone.send(JSON.stringify({ type: 'pair', code }));
  await msg({ messages }, 'paired');
  phone.send(JSON.stringify({ type: 'controls', sequence: 1, axes: [.5, 0, 0, 0, 0, .8], buttons: 1 }));
  assert.equal((await msg(james, 'companionControls')).state.axes[0], .5);
  const back = await travel(garden);
  await travel(back);
  await stop(service);
  service = await start(path, env, runtime);
  const returning = await connect(service.url, '', '', options('raskal'));
  const restored = await msg(returning, 'welcome');
  assert.equal(restored.room.roomId, 'genesis-garden');
  assert.equal(restored.optical.itemId, state.itemId);
  assert.equal(restored.chat.at(-1).text, 'Canonical Garden test');
  assert.deepEqual(Buffer.from(await (await request(record.image, 'skye')).arrayBuffer()), png);
  const firsts = runtimeDb.prepare("SELECT environment_id, payload FROM audit_events WHERE type = 'transmission.first_live_arrival'").all();
  assert.equal(firsts.length, 1);
  assert.equal(firsts[0].environment_id, 'live');
  assert.equal(JSON.parse(firsts[0].payload).characterId, hall.self.characterId);
});

test('Web bootstrap shows load progress, feature failures, expired auth and missing engine assets', async () => {
  const { runInNewContext } = await import('node:vm');
  const startup = await readFile(new URL('../client/web/startup.js', import.meta.url), 'utf8');
  function shell({ redirect, missing = [], noScript, loaderFailure } = {}) {
    const nodes = new Map(['startup', 'startup-message', 'startup-progress', 'startup-retry',
      'godot-config', 'canvas'].map(id => [id, { hidden: id !== 'startup', dataset: {}, removeAttribute() {} }]));
    nodes.get('godot-config').textContent = '{}';
    const context = {
      document: {
        currentScript: { dataset: { engine: 'index.js' } },
        getElementById: id => nodes.get(id),
        createElement: () => ({}),
        head: { appendChild: element => noScript ? element.onerror() : element.onload() },
      },
      fetch: async () => {
        if (redirect) throw new Error('redirect');
        return { ok: true, headers: { get: () => 'application/json' }, json: async () => ({}) };
      },
      Engine: class {
        static getMissingFeatures({ threads }) {
          assert.equal(threads, false);
          return missing;
        }
        async startGame({ onProgress }) {
          onProgress(30, 40);
          assert.equal(nodes.get('startup-progress').value, 30);
          if (loaderFailure) throw new Error('wasm streaming and buffered fallback failed');
        }
      },
      location: { pathname: '/' },
      window: { addEventListener() {} },
      console: { error() {} },
      setTimeout: () => 1,
      clearTimeout() {},
    };
    runInNewContext(startup, context);
    return new Promise(resolve => setImmediate(() => resolve(nodes)));
  }
  for (const [options, expected] of [[{ redirect: true }, /sign in/],
    [{ missing: ['WebGL2'] }, /WebGL2/], [{ noScript: true }, /game files/], [{ loaderFailure: true }, /game files/]]) {
    const nodes = await shell(options);
    assert.equal(nodes.get('startup').dataset.state, 'error');
    assert.equal(nodes.get('startup').hidden, false);
    assert.equal(nodes.get('startup-retry').hidden, false);
    assert.match(nodes.get('startup-message').textContent, expected);
  }
  const ready = await shell();
  assert.equal(ready.get('startup').dataset.state, 'ready');
  assert.equal(ready.get('startup').hidden, true);
});

test('TV scoped sessions preserve four residents, two origins and same-account phone controls', async t => {
  const directory = await mkdtemp('/tmp/commons-tv-integration-');
  const path = join(directory, 'commons.sqlite');
  const db = new DatabaseSync(path);
  db.exec(Object.values(DOMAIN_SCHEMA).slice(0, 2).join('\n') + LEGACY_CAPTURES + DOMAIN_SCHEMA.characters + DOMAIN_SCHEMA.provisional_players);
  db.exec('INSERT INTO chair VALUES(1,1.9,1.7,0)'); db.close();
  const env = { COMMONS_LIVE:'1', COMMONS_HOST:'127.0.0.1', COMMONS_DB:path, COMMONS_WEB_ROOT:directory,
    COMMONS_PROXY_ONLY:'1', COMMONS_RESIDENT_GATE:'1', COMMONS_PROXY_ADDRESS:'127.0.0.1',
    COMMONS_ORIGIN:'https://commons.raskal.io', COMMONS_INTERNAL_ORIGIN:'https://commons.rsk.al',
    COMMONS_PROXY_KEY:'synthetic-tv-proxy-key-0123456789', COMMONS_TOKEN:token, COMMONS_COMPANION:'1', COMMONS_AUDITED_STARTUP:'1',
    COMMONS_STARTUP_SYSTEM_ACTOR_ID:'b1ed8608-f58d-4408-88f7-ac3fc5ed9d33', COMMONS_JAMES_ACCOUNT:'raskal', COMMONS_STEVE_ACCOUNT:'silvratik',
    COMMONS_DEBUG_ACCOUNT:'debug', COMMONS_SKYE_ACCOUNT:'skye', COMMONS_TV_LAUNCHER:'1' };
  execFileSync(process.execPath, ['server/index.js','--migrate-live'], {env:{...process.env,...env},stdio:'pipe'});
  const service = await start(path, env);
  t.after(async () => { await stop(service); await rm(directory,{recursive:true,force:true}); });
  const {request:httpRequest} = await import('node:http');
  const exactFetch = (url, init={}) => new Promise((resolve,reject) => {
    const request=httpRequest(url,init,response=>{let body='';response.on('data',chunk=>body+=chunk);response.on('end',()=>resolve({status:response.statusCode,body,headers:{get:name=>{const value=response.headers[name];return Array.isArray(value)?value[0]:value;}}}));});
    request.on('error',reject);request.end(init.body);
  });
  const internal='https://commons.rsk.al', external='https://commons.raskal.io';
  const tvHeaders={Host:'commons.rsk.al','X-Commons-Proxy-Key':env.COMMONS_PROXY_KEY,'X-Commons-TV':'1'};
  const select = async (player, cookie) => {
    const response=await exactFetch(service.origin+'/tv/player',{method:'POST',headers:{...tvHeaders,Origin:internal,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify({player})});
    assert.equal(response.status,200); return response.headers.get('set-cookie').split(';')[0];
  };
  for(const subject of ['raskal','silvratik','debug','skye']) {
    for(const origin of [external,internal]) {
      const options={origin,headers:{Host:new URL(origin).host,'Remote-User':subject,'X-Commons-Proxy-Key':env.COMMONS_PROXY_KEY}};
      const client=await connect(service.url,'','',options);await msg(client,'welcome');client.socket.close();await once(client.socket,'close');
    }
  }
  for(const headers of [{...tvHeaders,Host:'commons.raskal.io'}, {Host:'commons.rsk.al','Remote-User':'raskal'}]) {
    assert.equal((await exactFetch(service.origin+'/tv/player',{method:'POST',headers,body:'{}'})).status,403);
  }
  const post = (path,headers,body) => exactFetch(service.origin+path,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const trusted={...tvHeaders,Origin:internal};
  const mobile=subject=>({Host:'commons.raskal.io',Origin:external,'Remote-User':subject,'X-Commons-Proxy-Key':env.COMMONS_PROXY_KEY});
  // A normal authenticated display may pair before entering; identity is never selectable across accounts.
  const display={Host:'commons.rsk.al',Origin:internal,'Remote-User':'raskal','X-Commons-Proxy-Key':env.COMMONS_PROXY_KEY};
  const displayRemote=JSON.parse((await post('/tv/remote-start',display,{})).body);
  assert.match(displayRemote.code,/^\d{6}$/);
  assert.equal((await post('/controller/tv',mobile('silvratik'),{code:displayRemote.code,action:'pair'})).status,403);
  const linked=await post('/controller/tv',mobile('raskal'),{code:displayRemote.code,action:'pair'});
  assert.equal(linked.status,200);
  const phoneToken=JSON.parse(linked.body).token;
  assert.equal(typeof phoneToken,'string');
  const poll=async()=>JSON.parse((await post('/tv/remote-poll',display,displayRemote)).body);
  const beforeEnter=await poll();assert.equal(beforeEnter.paired,true);assert.equal(beforeEnter.player,null);
  assert.equal((await post('/tv/player',display,{player:'stephen'})).status,403);
  assert.equal((await post('/controller/tv',mobile('raskal'),{code:displayRemote.code,action:'enter'})).status,403);
  const action=(action,extra={})=>post('/controller/tv',mobile('raskal'),{code:displayRemote.code,token:phoneToken,action,...extra});
  assert.equal((await action('navigate',{direction:'down'})).status,200);assert.deepEqual((await poll()).commands,['down']);
  assert.equal((await action('enter')).status,200);assert.equal((await poll()).player,'james');
  const displaySelection=await post('/tv/player',display,{player:'james',remoteCode:displayRemote.code,remoteSecret:displayRemote.secret});assert.equal(displaySelection.status,200);
  const displayCookie=displaySelection.headers.get('set-cookie').split(';')[0];
  const wrongDisplay=await exactFetch(service.origin+'/tv/session',{headers:{...display,'Remote-User':'silvratik',Cookie:displayCookie}});assert.equal(wrongDisplay.status,403);
  const displayGame=await connect(service.url.replace('/world','/tv/world'),'','',{origin:internal,headers:{...display,Cookie:displayCookie}});
  assert.equal((await msg(displayGame,'welcome')).self.name,'James');
  assert.match(JSON.parse((await action('status')).body).pairCode,/^\d{6}$/);
  const displayClosed=once(displayGame.socket,'close');displayGame.socket.close();await displayClosed;
  assert.equal((await action('return')).status,200);assert.equal((await poll()).back,true);
  assert.equal((await poll()).paired,true);
  assert.equal((await action('disconnect')).status,200);assert.equal((await poll()).disconnected,true);
  const remoteResponse=await post('/tv/remote-start',trusted,{});assert.equal(remoteResponse.status,200);
  const remote=JSON.parse(remoteResponse.body);assert.match(remote.code,/^\d{6}$/);
  assert.equal((await post('/tv/remote-poll',trusted,{...remote,secret:'wrong'})).status,404);
  assert.equal((await post('/controller/tv',mobile('debug'),{code:remote.code,action:'start'})).status,403);
  assert.equal((await post('/controller/tv',mobile('raskal'),{code:remote.code,action:'start'})).status,200);
  assert.equal((await post('/controller/tv',mobile('silvratik'),{code:remote.code,action:'status'})).status,403);
  assert.equal(JSON.parse((await post('/tv/remote-poll',trusted,remote)).body).player,'james');
  assert.equal((await post('/tv/player',trusted,{player:'stephen',remoteCode:remote.code,remoteSecret:remote.secret})).status,403);
  const selected=await post('/tv/player',trusted,{player:'james',remoteCode:remote.code,remoteSecret:remote.secret});assert.equal(selected.status,200);
  const first=selected.headers.get('set-cookie').split(';')[0];
  const occupied=await connect(service.url,'','',{origin:external,headers:{Host:'commons.raskal.io','Remote-User':'raskal','X-Commons-Proxy-Key':env.COMMONS_PROXY_KEY}});
  await msg(occupied,'welcome');
  const deniedTV=await connect(service.url.replace('/world','/tv/world'),'','',{origin:internal,headers:{...tvHeaders,Cookie:first}});
  assert.equal((await once(deniedTV.socket,'close'))[0],4001);
  assert.equal(occupied.socket.readyState,WebSocket.OPEN);
  occupied.socket.close();await once(occupied.socket,'close');
  const james=await connect(service.url.replace('/world','/tv/world'),'','',{origin:internal,headers:{...tvHeaders,Cookie:first,'Remote-User':'silvratik'}});
  const welcome=await msg(james,'welcome');assert.equal(welcome.self.name,'James');
  // Cookie has no authority at the public or ordinary internal route.
  assert.equal((await exactFetch(service.origin+'/session',{headers:{...tvHeaders,Cookie:first}})).status,403);
  const issued=await post('/controller/tv',mobile('raskal'),{code:remote.code,action:'status'});assert.equal(issued.status,200);const code=JSON.parse(issued.body).pairCode;assert.match(code,/^\d{6}$/);
  async function phone(subject) {
    const socket=new WebSocket(service.url.replace('/world','/controller/socket'),{origin:external,headers:{Host:'commons.raskal.io','Remote-User':subject,'X-Commons-Proxy-Key':env.COMMONS_PROXY_KEY}});
    const messages=[];socket.on('message',b=>messages.push(JSON.parse(b)));await once(socket,'open');socket.send(JSON.stringify({type:'pair',code}));return {socket,messages,send:m=>socket.send(JSON.stringify(m))};
  }
  const wrong=await phone('silvratik');assert.equal((await once(wrong.socket,'close'))[0],1008);
  const right=await phone('raskal');await msg(right,'paired');right.send({type:'controls',sequence:1,axes:[.3,0,0,0,0,0],buttons:0});assert.equal((await msg(james,'companionControls')).state.axes[0],.3);
  const closed=once(james.socket,'close'), phoneClosed=once(right.socket,'close');
  const second=await select('stephen',first);await closed;await phoneClosed;
  assert.equal((await exactFetch(service.origin+'/tv/session',{headers:{...tvHeaders,Cookie:first}})).status,403);
  const stephen=await connect(service.url.replace('/world','/tv/world'),'','',{origin:internal,headers:{...tvHeaders,Cookie:second}});
  const other=await msg(stephen,'welcome');assert.notEqual(other.self.characterId,welcome.self.characterId);assert.equal(other.self.name,'Steve');
  stephen.socket.close();await once(stephen.socket,'close');
  for(const origin of [undefined,external,'https://wrong.example']) {
    const denied=new WebSocket(service.url.replace('/world','/tv/world'),{origin,headers:{...tvHeaders,Cookie:second}});assert.match((await once(denied,'error'))[0].message,/403/);
  }
});

test('four Hall guests spawn apart, exchange chat, move and replace a departed guest', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'commons-four-'));
  const service = await start(join(directory, 'world.sqlite'));
  const guests = [];
  t.after(async () => {
    for (const guest of guests) guest.socket.terminate();
    await stop(service);
    await rm(directory, { recursive: true, force: true });
  });

  async function joinGuest(name) {
    const client = await connect(service.url, name);
    const { self, players } = await waitFor(client, e => e.type === 'welcome');
    assert.deepEqual(players.map(p => p.id).sort(), guests.map(g => g.id).sort());
    for (const peer of players) assert.ok(Math.hypot(peer.x - self.x, peer.z - self.z) >= 0.9);
    for (const peer of guests) await waitFor(peer, e => e.type === 'player' && e.player.id === self.id);
    guests.push({ ...client, id: self.id, name });
  }
  for (const name of ['Amber', 'Birch', 'Cedar', 'Dawn']) await joinGuest(name);
  for (const sender of guests) {
    const text = 'Here ' + sender.name;
    sender.send({ type: 'chat', text });
    await Promise.all(guests.map(peer => waitFor(peer, e =>
      e.type === 'chat' && e.entry.name === sender.name && e.entry.text === text)));
  }
  const first = guests[0];
  first.send({ type: 'move', x: 3, z: 5, yaw: 0.2 });
  await Promise.all(guests.slice(1).map(peer => waitFor(peer, e =>
    e.type === 'player' && e.player.id === first.id && e.player.x === 3 && e.player.z === 5)));
  const departed = guests.splice(1, 1)[0];
  departed.socket.close();
  await Promise.all(guests.map(peer => waitFor(peer, e => e.type === 'left' && e.id === departed.id)));
  await joinGuest(departed.name);
  assert.notEqual(guests.at(-1).id, departed.id);
});
