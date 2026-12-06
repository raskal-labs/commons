import { chmodSync, lstatSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export function isolatedTransport(env) {
  const mode = env.COMMONS_PROXY_TRANSPORT ?? 'keyed';
  if (mode === 'keyed' && env.COMMONS_PROXY_SOCKET === undefined) return null;
  if (mode !== 'isolated') throw new Error('Invalid Commons proxy transport configuration.');

  const path = env.COMMONS_PROXY_SOCKET;
  const origin = URL.parse(env.COMMONS_ORIGIN ?? '');
  const uid = process.geteuid?.();
  if (process.platform !== 'linux' || !uid || env.COMMONS_PROXY_ONLY !== '1' ||
      env.COMMONS_RESIDENT_GATE !== '1' || origin?.protocol !== 'https:' ||
      origin.origin !== env.COMMONS_ORIGIN || !path?.startsWith('/') ||
      resolve(path) !== path || Buffer.byteLength(path) > 107 || path.includes('\0') ||
      ['HOST', 'PORT', 'PROXY_ADDRESS', 'PROXY_KEY'].some(key => env['COMMONS_' + key] !== undefined)) {
    throw new Error('Isolated transport requires Linux, a non-root UID, HTTPS origin, resident gating and an exclusive Unix socket.');
  }

  const directory = dirname(path);
  const privateDir = lstatSync(directory);
  if (!privateDir.isDirectory() || privateDir.uid !== uid || (privateDir.mode & 0o7777) !== 0o700) {
    throw new Error('Isolated socket directory must be owned by Commons with mode 0700.');
  }
  for (let parent = dirname(directory); parent !== directory; parent = dirname(parent)) {
    const entry = lstatSync(parent);
    // A root-owned sticky directory such as /tmp protects entries owned by trusted UIDs.
    const sticky = entry.uid === 0 && (entry.mode & 0o1000);
    if (!entry.isDirectory() || (entry.uid !== 0 && entry.uid !== uid) || ((entry.mode & 0o022) && !sticky)) {
      throw new Error('Isolated socket path has an untrusted ancestor.');
    }
    if (parent === '/') break;
  }
  if (lstatSync(path, { throwIfNoEntry: false })) throw new Error('Isolated socket path already exists.');

  let ready = false;
  return {
    accepts(request) {
      return ready && request.socket.remoteAddress === undefined &&
        request.headersDistinct['remote-user']?.length === 1;
    },
    listen(server) {
      server.listen(path, () => {
        chmodSync(path, 0o600);
        const socket = lstatSync(path);
        if (!socket.isSocket() || socket.uid !== uid || (socket.mode & 0o7777) !== 0o600) {
          throw new Error('Isolated socket ownership or permissions could not be established.');
        }
        ready = true;
        console.log('Commons listening on isolated Unix socket');
      });
    },
  };
}
