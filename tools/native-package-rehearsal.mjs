// Explicit dry run over an actual export; prior/broken releases are synthetic
// aliases of these same bytes, never evidence of a historical accepted build.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { install, rollback, activeExecutable } from '../deploy/native/install.mjs';
import { checkedFile, openManifest, sealManifest } from '../deploy/native/release.mjs';

const [packagePath, trustedKey, fixtureSigningKey, installPath] = process.argv.slice(2);
if (!installPath) throw Error('Usage: node tools/native-package-rehearsal.mjs PACKAGE_DIR TRUSTED_KEY FIXTURE_SIGNING_KEY NEW_INSTALL_ROOT');
const publicKey = readFileSync(trustedKey), privateKey = readFileSync(fixtureSigningKey);
const envelope = JSON.parse(readFileSync(resolve(packagePath, 'manifest.json'))), manifest = openManifest(envelope, publicKey);
if (existsSync(installPath)) throw Error('Use a new disposable install root.');
mkdirSync(installPath, { recursive: true, mode: 0o700 });
const download = async (_id, file) => checkedFile(packagePath, file, manifest.files[file]);
const prior = manifest.release + '-prior-fixture';
await install({ root: installPath, publicKey, envelope: sealManifest({ ...manifest, release: prior }, privateKey), download });
await install({ root: installPath, publicKey, envelope, download });
assert.equal(readlinkSync(resolve(installPath, 'current')), 'releases/' + manifest.release);
assert.equal(await rollback({ root: installPath, publicKey }), prior);
assert.equal(await rollback({ root: installPath, publicKey }), manifest.release);
const broken = sealManifest({ ...manifest, release: manifest.release + '-broken-fixture' }, privateKey);
await assert.rejects(install({ root: installPath, publicKey, envelope: broken, download: async () => Buffer.from('truncated fixture') }), /checksum/);
assert.equal(readlinkSync(resolve(installPath, 'current')), 'releases/' + manifest.release);
writeFileSync(resolve(installPath, '.running'), 'synthetic dry-run marker', { mode: 0o600, flag: 'wx' });
await assert.rejects(rollback({ root: installPath, publicKey }), /Exit Commons/);
rmSync(resolve(installPath, '.running'));
console.log(JSON.stringify({ evidence: 'Actual exported files verified and installed; prior/broken aliases are synthetic, no network/device play',
  release: manifest.release, source: manifest.source, sourceTree: manifest.sourceTree, checks: ['signature', 'both native checksums', 'activation', 'update', 'rollback twice', 'truncated download retains current', 'running marker blocks rollback'],
  executable: activeExecutable(installPath, publicKey), files: Object.fromEntries(Object.entries(manifest.files).filter(([file]) => file.startsWith('linux/'))) }, null, 2));
