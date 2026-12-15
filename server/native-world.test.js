// Explicit in-memory HTTP/WebSocket fixture. No TCP/TLS/browser/native-device claim.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import { randomBytes, generateKeyPairSync, sign } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Readable, Writable, Duplex } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { WebSocket } from 'ws';
import { DOMAIN_SCHEMA } from './startup-schema.js';
import { sealManifest, sha256 } from '../deploy/native/release.mjs';

const key = 'synthetic-proxy-key-native-20261215';
const roles = ['James', 'Stephen', 'Debug', 'Skye'];
const residents = roles.map((resident, index) => ({ resident, subject: 'oidc-' + index, account: 'review-' + index,
  characterId: `10000000-0000-4000-8000-00000000000${index}` }));
const random = () => randomBytes(32).toString('base64url');

function pair() {
  let a, b;
  const create = other => new Duplex({ read() {}, write(chunk, _encoding, done) {
    const bytes = Buffer.from(chunk); queueMicrotask(() => { other().push(bytes); done(); });
  }, final(done) { queueMicrotask(() => { other().push(null); done(); }); } });
  a = create(() => b); b = create(() => a);
  a.once('close', () => b.destroy()); b.once('close', () => a.destroy());
  for (const stream of [a, b]) {
    stream.setTimeout = () => stream; stream.setNoDelay = () => stream; stream.remoteAddress = '127.0.0.1';
    stream.on('error', () => {});
  }
  return [a, b];
}
function messages(socket) {
  const queue = [];
  socket.on('message', bytes => queue.push(JSON.parse(bytes.toString())));
  return async predicate => {
    const end = Date.now() + 2000;
    while (Date.now() < end) {
      const at = queue.findIndex(predicate);
      if (at >= 0) return queue.splice(at, 1)[0];
      await new Promise(done => setTimeout(done, 5));
    }
    assert.fail('Fixture event missing: ' + JSON.stringify(queue));
  };
}

test('in-memory world: authenticated dual delivery, shared authority, stable identity, reconnect, expiry and incompatibility', { timeout: 12000 }, async t => {
  const root = mkdtempSync('/tmp/commons-native-world-');
  const database = resolve(root, 'world.sqlite'), web = resolve(root, 'web'), releaseRoot = resolve(root, 'releases');
  mkdirSync(web); mkdirSync(releaseRoot);
  const exportRoot = process.env.COMMONS_TEST_EXPORT_ROOT;
  const files = {};
  for (const [name, fixture] of Object.entries({ 'index.html': '<html>synthetic fixture</html>', 'index.js': '// fixture', 'index.wasm': 'fixture wasm', 'index.pck': 'fixture pack' })) {
    const bytes = exportRoot ? readFileSync(resolve(exportRoot, 'web', name)) : Buffer.from(fixture);
    writeFileSync(resolve(web, name), bytes); files['web/' + name] = { sha256: sha256(bytes), size: bytes.length };
  }
  if (exportRoot) cpSync(resolve(exportRoot, 'web'), web, { recursive: true });
  const source = new DatabaseSync(database); source.exec(DOMAIN_SCHEMA.characters);
  for (const row of residents) source.prepare('INSERT INTO characters (id,owner,slot,name,model,palette) VALUES (?,?,0,?,?,0)')
    .run(row.characterId, 'account:' + row.account, row.resident, 'court-visitor');
  source.close();
  const { publicKey: releaseKey, privateKey: signingKey } = generateKeyPairSync('ed25519');
  const publicKeyPath = resolve(root, 'release.pub'); writeFileSync(publicKeyPath, releaseKey.export({ type: 'spki', format: 'pem' }));
  for (const id of ['prior', 'native-candidate-20261215']) {
    const directory = resolve(releaseRoot, id); mkdirSync(directory); mkdirSync(resolve(directory, 'linux')); mkdirSync(resolve(directory, 'web'));
    for (const [file, row] of Object.entries(files)) writeFileSync(resolve(directory, file), readFileSync(resolve(web, file.slice(4))));
    const releaseFiles = { ...files };
    for (const name of ['commons.x86_64', 'commons.pck']) {
      const bytes = exportRoot ? readFileSync(resolve(exportRoot, 'linux', name)) : Buffer.from('synthetic native ' + name);
      writeFileSync(resolve(directory, 'linux', name), bytes);
      releaseFiles['linux/' + name] = { sha256: sha256(bytes), size: bytes.length };
    }
    const manifest = { schema: 1, release: id, source: '4bfbcbeb43c2d21805bb2c3e32734a1ff1265d77', sourceTree: 'a'.repeat(64), protocol: 1,
      engine: '4.7.2.stable.official.ed1daf0bf', assetManifest: 'b'.repeat(64), files: releaseFiles };
    writeFileSync(resolve(directory, 'manifest.json'), JSON.stringify(sealManifest(manifest, signingKey)));
  }
  const config = { issuer: 'https://fixture-idp.invalid', authorizationEndpoint: 'https://fixture-idp.invalid/authorize', tokenEndpoint: 'https://fixture-idp.invalid/token',
    jwksUri: 'https://fixture-idp.invalid/jwks', clientId: 'commons-native', residents, sessionSeconds: 1,
    packages: { root: releaseRoot, current: 'native-candidate-20261215', releases: ['prior', 'native-candidate-20261215'], publicKey: publicKeyPath } };
  const configPath = resolve(root, 'native.json'); writeFileSync(configPath, JSON.stringify(config));
  Object.assign(process.env, { COMMONS_TOKEN: 'synthetic-room-key-20261215', COMMONS_DB: database, COMMONS_WEB_ROOT: web,
    COMMONS_HOST: '127.0.0.1', COMMONS_PROXY_ADDRESS: '127.0.0.1', COMMONS_PROXY_KEY: key, COMMONS_PROXY_ONLY: '1', COMMONS_RESIDENT_GATE: '1',
    COMMONS_ORIGIN: 'https://commons.fixture.invalid', COMMONS_NATIVE_CONFIG: configPath, COMMONS_NATIVE_FIXTURE: '0',
    ...Object.fromEntries(['JAMES', 'STEVE', 'DEBUG', 'SKYE'].map((role, i) => ['COMMONS_' + role + '_ACCOUNT', residents[i].account])) });
  const { privateKey: idpKey, publicKey: idpPublic } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...idpPublic.export({ format: 'jwk' }), kid: 'idp', alg: 'RS256', use: 'sig' };
  const codes = new Map();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    if (url === config.jwksUri) return Response.json({ keys: [jwk] });
    assert.equal(url, config.tokenEndpoint);
    const code = options.body.get('code'), transaction = codes.get(code); codes.delete(code);
    assert.ok(transaction, 'mock IdP code is single-use');
    assert.equal(sha256(options.body.get('code_verifier')), transaction.verifierHash);
    assert.equal(options.body.get('redirect_uri'), transaction.redirectUri);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'idp' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ iss: config.issuer, sub: transaction.subject, aud: config.clientId,
      iat: Math.floor(Date.now()/1000), exp: Math.floor(Date.now()/1000) + 300, nonce: transaction.nonce })).toString('base64url');
    return Response.json({ id_token: header + '.' + payload + '.' + sign('RSA-SHA256', Buffer.from(header + '.' + payload), idpKey).toString('base64url') });
  };
  const runtimeEntry = process.env.COMMONS_TEST_RUNTIME_ENTRY;
  const entryUrl = runtimeEntry ? pathToFileURL(resolve(runtimeEntry)).href : new URL('./index.js', import.meta.url).href;
  let { worldHttp, shutdown } = await import(entryUrl);
  const clients = [];
  t.after(() => { for (const socket of clients) socket.terminate(); shutdown(); globalThis.fetch = originalFetch; rmSync(root, { recursive: true, force: true }); });
  const edge = { 'x-commons-proxy-key': key, 'x-forwarded-proto': 'https' };
  function request(path, { method = 'GET', headers = {}, body } = {}) {
    const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
    Object.assign(req, { url: path, method, headers, rawHeaders: Object.entries(headers).flat(), socket: { remoteAddress: '127.0.0.1' } });
    const chunks = [], result = { headers: {} };
    const res = new Writable({ write(chunk, _encoding, done) { chunks.push(Buffer.from(chunk)); done(); } });
    res.setHeader = (name, value) => result.headers[name] = value;
    res.writeHead = (status, headers = {}) => { result.status = status; Object.assign(result.headers, headers); return res; };
    const finish = once(res, 'finish').then(() => ({ ...result, bytes: Buffer.concat(chunks), json: () => JSON.parse(Buffer.concat(chunks)) }));
    worldHttp.emit('request', req, res); return finish;
  }
  async function login(index = 0) {
    const verifier = random(), state = random(), nonce = random(), redirectUri = 'http://127.0.0.1:54321/callback';
    const body = { verifier, state, nonce, redirectUri, challenge: Buffer.from(sha256(verifier), 'hex').toString('base64url') };
    const pending = await request('/native/authorize', { method: 'POST', headers: { ...edge, 'content-type': 'application/json' }, body });
    assert.equal(pending.status, 200);
    const code = random(); codes.set(code, { verifierHash: sha256(verifier), redirectUri, nonce, subject: residents[index].subject });
    const result = await request('/native/session', { method: 'POST', headers: { ...edge, 'content-type': 'application/json' },
      body: { ...body, code, transaction: pending.json().transaction } });
    assert.equal(result.status, 200); return result.json().session;
  }
  function connect(headers) {
    const [server, client] = pair();
    let initial = true;
    // The server handshake is inspected rather than passed as a WebSocket frame.
    const originalPush = client.push.bind(client);
    client.push = chunk => {
      if (initial && chunk) { assert.match(chunk.toString(), /^HTTP\/1.1 101/); initial = false; return true; }
      return originalPush(chunk);
    };
    const socket = new WebSocket(null, undefined, { autoPong: true, closeTimeout: 100 }); socket._isServer = false;
    socket.on('error', () => {}); socket.setSocket(client, Buffer.alloc(0), { maxPayload: 8192 }); clients.push(socket);
    const wait = messages(socket);
    const req = { method: 'GET', url: '/world', socket: server, headers: { upgrade: 'websocket', connection: 'Upgrade',
      'sec-websocket-key': randomBytes(16).toString('base64'), 'sec-websocket-version': '13', ...headers },
      rawHeaders: Object.entries(headers).flat() };
    worldHttp.emit('upgrade', req, server, Buffer.alloc(0));
    return { socket, wait, send: message => socket.send(JSON.stringify(message)) };
  }
  assert.equal((await request('/index.html')).status, 403);
  const browserHeaders = { ...edge, 'remote-user': residents[1].account, origin: process.env.COMMONS_ORIGIN };
  for (const [path, type] of [['/', 'text/html; charset=utf-8'], ['/index.js', 'text/javascript; charset=utf-8'], ['/index.wasm', 'application/wasm'], ['/index.pck', 'application/octet-stream']]) {
    const response = await request(path, { headers: browserHeaders }); assert.equal(response.status, 200); assert.equal(response.headers['Content-Type'], type); assert.ok(response.bytes.length);
  }
  if (exportRoot) {
    for (const file of ['startup.js', 'display.js', 'chat.js', 'capture.js', 'startup.css', 'PocketTextReview-Regular.woff']) {
      const response = await request('/' + file, { headers: browserHeaders });
      assert.equal(response.status, 200); assert.deepEqual(response.bytes, readFileSync(resolve(web, file)));
    }
    const gzip = await request('/index.wasm', { headers: { ...browserHeaders, 'accept-encoding': 'gzip' } });
    assert.equal(gzip.status, 200); assert.equal(gzip.headers['Content-Encoding'], 'gzip');
    assert.deepEqual(gzip.bytes, readFileSync(resolve(web, 'index.wasm.gz')));
  }
  assert.equal((await request('/native/releases/current/manifest.json', { headers: edge })).status, 403);
  assert.equal((await request('/native/authorize', { method: 'POST', headers: { ...edge, 'x-forwarded-proto': 'http' } })).status, 403);
  assert.equal((await request('/native/authorize', { method: 'POST', headers: { ...edge, 'x-commons-proxy-key': 'spoofed' } })).status, 403);
  assert.equal((await request('/native/authorize', { method: 'POST', headers: { ...edge, origin: 'https://attacker.invalid' } })).status, 403);
  const session = await login();
  const nativeHeaders = { ...edge, authorization: 'Bearer ' + session };
  assert.equal((await request('/native/releases/current/manifest.json', { headers: nativeHeaders })).status, 200);
  assert.equal((await request('/native/releases/prior/linux/commons.pck', { headers: nativeHeaders })).status, 200);
  assert.equal((await request('/native/releases/current/manifest.json', { headers: browserHeaders })).status, 200);
  assert.equal((await request('/native/releases/current/linux/commons.pck', { headers: { ...edge, authorization: 'Bearer invalid' } })).status, 403);
  const browser = connect(browserHeaders); browser.send({ type: 'join', name: 'Stephen' });
  const webWelcome = await browser.wait(event => event.type === 'welcome');
  assert.equal(webWelcome.self.characterId, residents[1].characterId);
  const native = connect(nativeHeaders); native.send({ type: 'join', name: 'James', protocol: 1, build: 'native-candidate-20261215' });
  const nativeWelcome = await native.wait(event => event.type === 'welcome');
  assert.equal(nativeWelcome.self.characterId, residents[0].characterId);
  assert.equal(nativeWelcome.players[0].id, webWelcome.self.id);
  const spoof = connect(nativeHeaders), spoofClosed = once(spoof.socket, 'close');
  spoof.send({ type: 'join', name: 'Impersonation fixture', protocol: 1, build: 'prior', account: residents[1].account });
  assert.equal((await spoofClosed)[0], 1008);
  native.send({ type: 'move', x: 3, z: 5, yaw: .2 });
  await browser.wait(event => event.type === 'player' && event.player.id === nativeWelcome.self.id && event.player.x === 3);
  native.send({ type: 'chat', text: 'Synthetic native shared chat' });
  await browser.wait(event => event.type === 'chat' && event.entry.text === 'Synthetic native shared chat');
  const nativeClosed = once(native.socket, 'close'); native.socket.close(); await nativeClosed;
  const resumed = connect(nativeHeaders); resumed.send({ type: 'join', name: 'James', protocol: 1, build: 'prior' });
  const restored = await resumed.wait(event => event.type === 'welcome');
  assert.equal(restored.self.characterId, residents[0].characterId); assert.equal(restored.self.x, 3);
  assert.equal(restored.chat.at(-1).text, 'Synthetic native shared chat');
  const bad = connect(nativeHeaders); const badClosed = once(bad.socket, 'close'); bad.send({ type: 'join', name: 'Bad', protocol: 2, build: 'prior' });
  await bad.wait(event => event.type === 'upgradeRequired');
  const [badCode] = await badClosed; assert.equal(badCode, 4002);
  const resumedClosed = once(resumed.socket, 'close');
  assert.equal((await request('/native/logout', { method: 'POST', headers: nativeHeaders })).status, 200);
  const [revoked] = await resumedClosed; assert.equal(revoked, 4003);
  assert.equal((await request('/native/releases/current/manifest.json', { headers: nativeHeaders })).status, 403);
  const newSession = await login(2), expiryClient = connect({ ...edge, authorization: 'Bearer ' + newSession });
  expiryClient.send({ type: 'join', name: 'Debug', protocol: 1, build: 'prior' });
  await expiryClient.wait(event => event.type === 'welcome');
  const [expired] = await once(expiryClient.socket, 'close'); assert.equal(expired, 4003);
  browser.send({ type: 'chat', text: 'Browser continues after native expiry' });
  await browser.wait(event => event.type === 'chat' && event.entry.text === 'Browser continues after native expiry');
  const check = new DatabaseSync(database, { readOnly: true });
  assert.equal(check.prepare('SELECT COUNT(*) AS count FROM characters').get().count, 4);
  assert.equal(check.prepare('SELECT COUNT(*) AS count FROM chat').get().count, 2); check.close();
  // Reinitialize the actual service module over the same disposable SQLite file.
  // This is a fixture restart; no listener or production process is involved.
  shutdown(); await new Promise(done => setImmediate(done));
  ({ worldHttp, shutdown } = await import(entryUrl + '?native-restart-fixture'));
  assert.equal((await request('/native/releases/current/manifest.json', { headers: nativeHeaders })).status, 403);
  const afterRestart = connect(browserHeaders); afterRestart.send({ type: 'join', name: 'Stephen', protocol: 1, build: 'prior' });
  const restartWelcome = await afterRestart.wait(event => event.type === 'welcome');
  assert.equal(restartWelcome.self.characterId, residents[1].characterId);
  assert.equal(restartWelcome.chat.length, 2);
  const fresh = await login(0), nativeRestart = connect({ ...edge, authorization: 'Bearer ' + fresh });
  nativeRestart.send({ type: 'join', name: 'James', protocol: 1, build: 'native-candidate-20261215' });
  const resumeAfterRestart = await nativeRestart.wait(event => event.type === 'welcome');
  assert.equal(resumeAfterRestart.self.characterId, residents[0].characterId);
  assert.equal(resumeAfterRestart.self.x, 3);
  assert.equal(resumeAfterRestart.players[0].id, restartWelcome.self.id);
  console.log('Evidence: in-memory streams, disposable SQLite, mock IdP fetch; real network/TLS/native/Web sessions remain Blocked.');
});
