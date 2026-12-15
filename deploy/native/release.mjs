import { createHash, createPublicKey, sign, verify } from 'node:crypto';
import { readFileSync, statSync, realpathSync } from 'node:fs';
import { resolve, sep } from 'node:path';

export const PROTOCOL = 1;
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const releaseId = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(value) && value !== '..';
const safePath = value => typeof value === 'string' && /^(linux|web)\/[A-Za-z0-9._/-]+$/.test(value) && !value.split('/').some(part => !part || part === '.' || part === '..');

export function validateManifest(manifest) {
  if (manifest.schema !== 1 || !releaseId(manifest.release) || !/^[0-9a-f]{40}$/.test(manifest.source) ||
      !/^[0-9a-f]{64}$/.test(manifest.sourceTree) || manifest.protocol !== PROTOCOL ||
      manifest.engine !== '4.7.2.stable.official.ed1daf0bf' || !/^[0-9a-f]{64}$/.test(manifest.assetManifest) ||
      !manifest.files || typeof manifest.files !== 'object' || Array.isArray(manifest.files) ||
      !['linux/commons.x86_64', 'linux/commons.pck', 'web/index.html', 'web/index.js', 'web/index.wasm', 'web/index.pck'].every(file => Object.hasOwn(manifest.files, file)) ||
      Object.entries(manifest.files).some(([file, row]) => !safePath(file) || !/^[0-9a-f]{64}$/.test(row.sha256) || !Number.isSafeInteger(row.size) || row.size <= 0)) {
    throw Error('Incompatible or malformed release. Install a compatible Commons release from the operator.');
  }
  return manifest;
}

export function sealManifest(manifest, privateKey) {
  validateManifest(manifest);
  const payload = Buffer.from(JSON.stringify(manifest)).toString('base64url');
  if (createPublicKey(privateKey).asymmetricKeyType !== 'ed25519') throw Error('Ed25519 release key required.');
  return { payload, signature: sign(null, Buffer.from(payload), privateKey).toString('base64url') };
}

export function openManifest(envelope, publicKey) {
  const key = createPublicKey(publicKey);
  if (key.asymmetricKeyType !== 'ed25519' || typeof envelope.payload !== 'string' || envelope.payload.length > 200000 ||
      typeof envelope.signature !== 'string' || !verify(null, Buffer.from(envelope.payload), key, Buffer.from(envelope.signature, 'base64url'))) {
    throw Error('Release signature rejected. Keep the installed release; contact the operator.');
  }
  return validateManifest(JSON.parse(Buffer.from(envelope.payload, 'base64url')));
}

export function checkedFile(root, file, row) {
  const path = resolve(root, file), actualRoot = realpathSync(root);
  if (!realpathSync(path).startsWith(actualRoot + sep) || !statSync(path).isFile()) throw Error('Release path rejected.');
  const bytes = readFileSync(path);
  if (bytes.length !== row.size || sha256(bytes) !== row.sha256) throw Error('Release checksum rejected.');
  return bytes;
}
