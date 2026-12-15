import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkedFile, openManifest, releaseId } from '../deploy/native/release.mjs';

// Load and verify immutable operator-selected releases before opening the listener.
export function nativeReleases(config) {
  const key = readFileSync(config.publicKey);
  if (!Array.isArray(config.releases) || !config.releases.length || !config.releases.includes(config.current)) throw Error('Invalid release selection.');
  const releases = new Map(config.releases.map(id => {
    if (!releaseId(id)) throw Error('Invalid release ID.');
    const root = resolve(config.root, id);
    const envelope = readFileSync(resolve(root, 'manifest.json'));
    const manifest = openManifest(JSON.parse(envelope), key);
    if (manifest.release !== id) throw Error('Release directory mismatch.');
    // Fail startup on incomplete/corrupt releases. No silent fallback.
    for (const [file, row] of Object.entries(manifest.files)) checkedFile(root, file, row);
    return [id, { root, envelope, manifest }];
  }));
  return {
    builds: new Set(releases.keys()),
    route(req, res, path) {
      const send = (status, body, type = 'application/json') => res.writeHead(status, { 'Content-Type': type,
        'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Length': body?.length ?? 0 }).end(req.method === 'HEAD' ? undefined : body);
      if (!['GET', 'HEAD'].includes(req.method)) return send(405);
      const parts = path.split('/');
      const id = parts[3] === 'current' ? config.current : parts[3];
      const entry = releases.get(id);
      if (!entry) return send(404);
      const file = parts.slice(4).join('/');
      if (file === 'manifest.json') return send(200, entry.envelope);
      // Package surface cannot become a second static Web origin.
      if (!file.startsWith('linux/') || !Object.hasOwn(entry.manifest.files, file)) return send(404);
      try { return send(200, checkedFile(entry.root, file, entry.manifest.files[file]), 'application/octet-stream'); }
      catch { return send(503, Buffer.from('{"error":"Release integrity check failed; contact operator."}')); }
    },
  };
}
