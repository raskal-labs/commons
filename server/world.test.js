import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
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
  const restart = async () => {
    if (service) await stop(service);
    service = await start(path, previewEnv);
    return service;
  };
  return {
    db, restart,
    state: () => ({ ...db.prepare('SELECT x, z, revision FROM chair').get() }),
    events: () => db.prepare('SELECT * FROM audit_events ORDER BY stream_seq').all(),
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
  const [event] = fixture.events();
  assert.equal(fixture.events().length, 1);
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
  assert.equal(fixture.events().length, 1);
  second.send({ ...previewMove, revision: 5, x: -4 });
  assert.equal((await msg(second, 'chairAck')).status, 'committed');
  assert.equal(fixture.events().length, 2);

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
  assert.equal(fixture.events().length, 2);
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
  assert.equal(fixture.events().length, 0);
  assert.deepEqual(fixture.state(), { x: -3, z: 4, revision: 4 });

  fixture.db.exec('DROP TRIGGER test_audit_failure');
  first.send(previewMove);
  assert.equal((await msg(first, 'chairAck')).status, 'committed');
  assert.equal((await msg(second, 'chair')).chair.revision, 5);
  assert.equal(fixture.events().length, 1);
});
