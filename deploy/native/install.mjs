// Local public-client updater. Explicit command only; never called mid-session.
import { chmodSync, closeSync, existsSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, readlinkSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkedFile, openManifest, releaseId, sha256 } from './release.mjs';
import { publicClientLogin } from './login.mjs';

function localRoot(root) {
  root = resolve(root);
  mkdirSync(root, { recursive: true, mode: 0o700 });
  // Owned, private install root; the updater never executes package contents.
  const st = lstatSync(root);
  if (!st.isDirectory() || st.isSymbolicLink() || st.uid !== process.getuid() || (st.mode & 0o077)) throw Error('Install root must be an owned private directory.');
  for (const name of ['releases', 'current', 'previous', '.update-lock', '.running']) {
    const entry = lstatSync(resolve(root, name), { throwIfNoEntry: false });
    if (entry && (name === 'releases' ? !entry.isDirectory() || entry.isSymbolicLink() : name.startsWith('.') ? entry.isSymbolicLink() : !entry.isSymbolicLink())) throw Error('Unexpected install path.');
  }
  return root;
}
function point(root, name, target) {
  const tmp = resolve(root, name + '.next');
  if (lstatSync(tmp, { throwIfNoEntry: false })) throw Error('Interrupted activation: inspect ' + name + '.next before retrying.');
  symlinkSync(target, tmp); renameSync(tmp, resolve(root, name));
  const fd = openSync(root, 'r'); try { fsyncSync(fd); } finally { closeSync(fd); }
}
function flush(path) {
  const fd = openSync(path, 'r'); try { fsyncSync(fd); } finally { closeSync(fd); }
}
function selected(root, name) {
  const path = resolve(root, name);
  if (!lstatSync(path, { throwIfNoEntry: false })) return null;
  const target = readlinkSync(path);
  if (!/^releases\/[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(target) || target === 'releases/..') throw Error('Invalid installed release pointer.');
  return target;
}
function locked(root, run) {
  if (existsSync(resolve(root, '.running'))) throw Error('Exit Commons before changing releases.');
  const lock = openSync(resolve(root, '.update-lock'), 'wx', 0o600);
  return Promise.resolve().then(run).finally(() => { closeSync(lock); rmSync(resolve(root, '.update-lock')); });
}
function verifyInstalled(root, target, publicKey) {
  const directory = resolve(root, target);
  const manifest = openManifest(JSON.parse(readFileSync(resolve(directory, 'manifest.json'))), publicKey);
  if (target !== 'releases/' + manifest.release) throw Error('Installed release ID mismatch.');
  for (const [file, row] of Object.entries(manifest.files)) if (file.startsWith('linux/')) checkedFile(directory, file, row);
  return directory;
}

export async function install({ root, envelope, publicKey, download }) {
  root = localRoot(root);
  return locked(root, async () => {
    const manifest = openManifest(envelope, publicKey);
    const releases = resolve(root, 'releases'); mkdirSync(releases, { recursive: true, mode: 0o700 });
    const target = 'releases/' + manifest.release;
    const final = resolve(root, target), stage = resolve(releases, '.' + manifest.release + '.partial');
    if (lstatSync(final, { throwIfNoEntry: false }) || lstatSync(stage, { throwIfNoEntry: false })) throw Error('Release already present or interrupted. Inspect before another attempt.');
    mkdirSync(stage, { mode: 0o700 }); mkdirSync(resolve(stage, 'linux'), { mode: 0o700 });
    try {
      for (const [file, row] of Object.entries(manifest.files)) {
        if (!file.startsWith('linux/')) continue;
        if (!['linux/commons.x86_64', 'linux/commons.pck'].includes(file)) throw Error('Unexpected native package path.');
        const bytes = await download(manifest.release, file, row.size);
        if (bytes.length !== row.size || sha256(bytes) !== row.sha256) throw Error('Download incomplete or checksum mismatch. Current release retained.');
        const path = resolve(stage, file); writeFileSync(path, bytes, { mode: 0o600, flag: 'wx' });
        const fd = openSync(path, 'r'); try { fsyncSync(fd); } finally { closeSync(fd); }
      }
      writeFileSync(resolve(stage, 'manifest.json'), JSON.stringify(envelope), { mode: 0o600, flag: 'wx' });
      chmodSync(resolve(stage, 'linux/commons.x86_64'), 0o700);
      flush(resolve(stage, 'manifest.json')); flush(resolve(stage, 'linux/commons.x86_64'));
      flush(resolve(stage, 'linux')); flush(stage);
      renameSync(stage, final);
      flush(releases);
      const prior = selected(root, 'current');
      if (prior) { verifyInstalled(root, prior, publicKey); point(root, 'previous', prior); }
      point(root, 'current', target);
      return manifest.release;
    } catch (error) {
      // Leave interrupted bytes inspectable. The old current remains selected.
      throw error;
    }
  });
}

export async function rollback({ root, publicKey }) {
  root = localRoot(root);
  return locked(root, () => {
    const prior = selected(root, 'previous'), current = selected(root, 'current');
    if (!prior || !current) throw Error('No previous release.');
    verifyInstalled(root, prior, publicKey); verifyInstalled(root, current, publicKey);
    point(root, 'current', prior); point(root, 'previous', current);
    return prior.slice('releases/'.length);
  });
}

export function activeExecutable(root, publicKey) {
  root = localRoot(root);
  const target = selected(root, 'current');
  if (!target) throw Error('Install a release first.');
  return resolve(verifyInstalled(root, target, publicKey), 'linux/commons.x86_64');
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, root, keyPath, origin, version = 'current'] = process.argv.slice(2);
  try {
    const publicKey = readFileSync(keyPath);
    if (command === 'rollback') console.log(await rollback({ root, publicKey }));
    else if (command === 'install-local') {
      const envelope = JSON.parse(readFileSync(resolve(origin, 'manifest.json')));
      const manifest = openManifest(envelope, publicKey);
      console.log(await install({ root, envelope, publicKey, download: async (_id, file) => checkedFile(origin, file, manifest.files[file]) }));
    } else if (command === 'install' || command === 'update') {
      const base = new URL(origin);
      if (base.protocol !== 'https:' || base.username || base.password || base.pathname !== '/' || base.search || base.hash || !releaseId(version)) throw Error('Pinned HTTPS origin and release required.');
      // Credential arrives on stdin, never in command arguments, env or disk.
      const login = command === 'update' ? await publicClientLogin(base.href) : null;
      const session = login ? login.session : readFileSync(0, 'utf8').trim();
      if (!/^[A-Za-z0-9_-]{43}$/.test(session)) throw Error('Ephemeral scoped session required on stdin.');
      const get = async (path, maximum) => {
        const response = await fetch(new URL(path, base), { headers: { Authorization: 'Bearer ' + session }, redirect: 'error', signal: AbortSignal.timeout(120000) });
        if (!response.ok) throw Error('Authenticated download failed: ' + response.status + '. Sign in again or contact operator.');
        let size = 0; const chunks = [];
        for await (const chunk of response.body) { size += chunk.length; if (size > maximum) throw Error('Download exceeds signed size.'); chunks.push(Buffer.from(chunk)); }
        return Buffer.concat(chunks);
      };
      try {
        const envelope = JSON.parse(await get('/native/releases/' + version + '/manifest.json', 200000));
        console.log(await install({ root, envelope, publicKey, download: (id, file, size) => get('/native/releases/' + id + '/' + file, size) }));
      } finally {
        if (login) try { await login.logout(); }
        catch { console.error('Installer sign-out could not reach Commons. The memory-only session expires within 15 minutes.'); }
      }
    } else throw Error('Usage: node install.mjs update|install|install-local|rollback PRIVATE_ROOT TRUSTED_KEY [HTTPS_ORIGIN_OR_PACKAGE_DIR] [RELEASE]');
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
