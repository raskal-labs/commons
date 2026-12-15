import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateKeyPairSync } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { sealManifest, openManifest, sha256 } from '../deploy/native/release.mjs';
import { install, rollback, activeExecutable } from '../deploy/native/install.mjs';
import { nativeReleases } from './native-release.js';
import { clientCompatible } from './client-compatibility.js';
import { callbackCode } from '../deploy/native/login.mjs';

export function releaseFixture(id = 'current-1') {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const key = publicKey.export({ format: 'pem', type: 'spki' });
  const bytes = { 'linux/commons.x86_64': Buffer.from('synthetic executable ' + id), 'linux/commons.pck': Buffer.from('synthetic pack ' + id),
    'web/index.html': Buffer.from('<html>synthetic</html>'), 'web/index.js': Buffer.from('// synthetic loader'),
    'web/index.wasm': Buffer.from('synthetic wasm'), 'web/index.pck': Buffer.from('synthetic web pack') };
  const manifest = { schema: 1, release: id, source: '4bfbcbeb43c2d21805bb2c3e32734a1ff1265d77', sourceTree: 'a'.repeat(64),
    protocol: 1, engine: '4.7.2.stable.official.ed1daf0bf', assetManifest: 'b'.repeat(64),
    files: Object.fromEntries(Object.entries(bytes).map(([file, value]) => [file, { sha256: sha256(value), size: value.length }])) };
  return { bytes, manifest, key, privateKey, envelope: sealManifest(manifest, privateKey) };
}
function directory(t) {
  const root = mkdtempSync(join(tmpdir(), 'commons-native-'));
  t.after(() => rmSync(root, { recursive: true, force: true })); return root;
}

test('signed release integrity, schema, path and protocol gates reject tampering', () => {
  const f = releaseFixture();
  assert.equal(openManifest(f.envelope, f.key).release, 'current-1');
  const stranger = releaseFixture(); assert.throws(() => openManifest(f.envelope, stranger.key));
  assert.throws(() => openManifest({ ...f.envelope, payload: f.envelope.payload + 'x' }, f.key));
  assert.throws(() => sealManifest({ ...f.manifest, protocol: 2 }, f.privateKey));
  assert.throws(() => sealManifest({ ...f.manifest, files: { ...f.manifest.files, 'linux/../escape': { size: 1, sha256: 'a'.repeat(64) } } }, f.privateKey));
});

test('installer loopback callback binds host, path, state and unique code', () => {
  const binding = { redirectUri: 'http://127.0.0.1:54321/callback', state: 'synthetic-state' };
  const valid = { method: 'GET', host: '127.0.0.1:54321', url: '/callback?state=synthetic-state&code=synthetic-code' };
  assert.equal(callbackCode(valid, binding), 'synthetic-code');
  for (const patch of [{ method: 'POST' }, { host: 'localhost:54321' }, { url: '/callback?state=wrong&code=a' },
    { url: valid.url + '&code=duplicate' }, { url: valid.url + '&error=access_denied' }, { url: '/other?state=synthetic-state&code=a' }]) {
    assert.throws(() => callbackCode({ ...valid, ...patch }, binding));
  }
});

test('install current/prior compatible releases, rollback, integrity check; no database involved', async t => {
  const root = directory(t), f = releaseFixture('prior-1');
  const get = async (_id, file) => f.bytes[file];
  await install({ root, envelope: f.envelope, publicKey: f.key, download: get });
  assert.equal(readlinkSync(join(root, 'current')), 'releases/prior-1');
  const current = { ...f.manifest, release: 'current-2' };
  await install({ root, envelope: sealManifest(current, f.privateKey), publicKey: f.key, download: get });
  assert.equal(readlinkSync(join(root, 'current')), 'releases/current-2');
  assert.equal(readlinkSync(join(root, 'previous')), 'releases/prior-1');
  assert.match(activeExecutable(root, f.key), /current-2\/linux\/commons.x86_64$/);
  assert.equal(await rollback({ root, publicKey: f.key }), 'prior-1');
  assert.equal(await rollback({ root, publicKey: f.key }), 'current-2');
  writeFileSync(join(root, 'releases/prior-1/linux/commons.pck'), 'corrupt');
  await assert.rejects(rollback({ root, publicKey: f.key }), /checksum/);
  assert.equal(readlinkSync(join(root, 'current')), 'releases/current-2');
});

test('failed download and interrupted stage preserve current; live launch lock blocks update', async t => {
  const root = directory(t), f = releaseFixture('prior');
  await install({ root, envelope: f.envelope, publicKey: f.key, download: async (_id, file) => f.bytes[file] });
  const envelope = sealManifest({ ...f.manifest, release: 'broken' }, f.privateKey);
  await assert.rejects(install({ root, envelope, publicKey: f.key, download: async () => Buffer.from('truncated') }), /checksum/);
  assert.equal(readlinkSync(join(root, 'current')), 'releases/prior');
  assert.ok(existsSync(join(root, 'releases/.broken.partial')));
  await assert.rejects(install({ root, envelope, publicKey: f.key, download: async (_id, file) => f.bytes[file] }), /interrupted/);
  writeFileSync(join(root, '.running'), 'synthetic');
  await assert.rejects(install({ root, envelope: sealManifest({ ...f.manifest, release: 'blocked' }, f.privateKey), publicKey: f.key, download: async () => null }), /Exit Commons/);
  await assert.rejects(rollback({ root, publicKey: f.key }), /Exit Commons/);
});

test('package server verifies all bytes before startup and refuses corrupt downloads', t => {
  const root = directory(t), f = releaseFixture('release-1'), keyPath = join(root, 'trusted.pem');
  writeFileSync(keyPath, f.key);
  const release = join(root, 'release-1'); mkdirSync(release);
  for (const [file, bytes] of Object.entries(f.bytes)) {
    mkdirSync(join(release, file.split('/')[0]), { recursive: true }); writeFileSync(join(release, file), bytes);
  }
  writeFileSync(join(release, 'manifest.json'), JSON.stringify(f.envelope));
  const config = { root, releases: ['release-1'], current: 'release-1', publicKey: keyPath };
  const packages = nativeReleases(config);
  function get(path, method = 'GET') {
    const result = {};
    packages.route({ method }, { writeHead(status, headers) { Object.assign(result, { status, headers }); return this; }, end(body) { result.body = body; } }, path);
    return result;
  }
  assert.equal(get('/native/releases/current/manifest.json').status, 200);
  assert.equal(get('/native/releases/release-1/linux/commons.pck').headers['Content-Type'], 'application/octet-stream');
  assert.equal(get('/native/releases/release-1/linux/commons.pck', 'HEAD').body, undefined);
  assert.equal(get('/native/releases/release-1/web/index.html').status, 404);
  assert.equal(get('/native/releases/release-1/linux/../../trusted.pem').status, 404);
  writeFileSync(join(release, 'linux/commons.pck'), 'corrupt');
  assert.equal(get('/native/releases/release-1/linux/commons.pck').status, 503);
  assert.throws(() => nativeReleases(config), /checksum/);
});

test('current/prior Web/Linux compatibility matrix retains incumbent browser and rejects upgrade before mutation', () => {
  const builds = new Set(['prior', 'current']);
  assert.equal(clientCompatible({ type: 'join' }, { builds }), true);
  for (const native of [false, true]) for (const build of builds) {
    assert.equal(clientCompatible({ protocol: 1, build }, { native, builds }), true);
    assert.equal(clientCompatible({ protocol: 2, build }, { native, builds }), false);
  }
  assert.equal(clientCompatible({}, { native: true, builds }), false);
  assert.equal(clientCompatible({ protocol: 1, build: 'unknown' }, { native: true, builds }), false);
});
