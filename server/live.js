import { lstatSync, realpathSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { genesisScope } from './garden-fixture.js';

export const liveScope = Object.freeze({
  worldId: 'commons', environmentId: 'live', streamId: 'world',
  roomId: 'founding-hall', roomRevision: 'incumbent-hall-1', placementId: 'founding-hall-chair',
});

export const liveVariants = new Map([
  ['raskal', 'Scouter'], ['silvratik', 'Visor'],
  ['debug', 'Optical equipment'], ['skye', 'Optical equipment'],
]);

export function liveConfig(env, residents, isolated) {
  if (env.COMMONS_LIVE !== '1') return null;
  const local = ['127.0.0.1', '::1'].includes(env.COMMONS_HOST);
  const trustedTransport = isolated || (
    (local ? env.COMMONS_HOST === env.COMMONS_PROXY_ADDRESS
      : env.COMMONS_HOST === '10.64.0.4' && env.COMMONS_PROXY_ADDRESS === '10.64.0.202') &&
    env.COMMONS_PROXY_KEY?.length >= 32 && env.COMMONS_PROXY_KEY !== env.COMMONS_TOKEN
  );
  if (env.COMMONS_PROXY_ONLY !== '1' || env.COMMONS_RESIDENT_GATE !== '1' ||
      env.COMMONS_COMPANION !== '1' || !trustedTransport ||
      ((isolated || !local) && env.COMMONS_ORIGIN !== 'https://commons.raskal.io') ||
      !env.COMMONS_DB?.startsWith('/') || !env.COMMONS_WEB_ROOT?.startsWith('/') ||
      [...liveVariants.keys()].some((subject, index) => residents[index] !== subject) ||
      Object.entries(env).some(([key, value]) => key.startsWith('COMMONS_REVIEW_') && value === '1')) {
    throw new Error('Invalid Live transport, resident subjects, credentials, paths or review settings.');
  }
  return liveScope;
}

export function hasTable(db, name) {
  return Boolean(db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = ?").get(name));
}

export function checkLiveDatabasePath(database) {
  const file = lstatSync(database, { throwIfNoEntry: false });
  if (!file?.isFile() || file.nlink !== 1) {
    throw new Error('Live requires an existing copied incumbent database.');
  }
  if (['/var/lib/commons', '/var/lib/private/commons', '/lab/commons'].some(root => {
    const actual = realpathSync(database);
    return actual === root || actual.startsWith(root + sep);
  })) throw new Error('Live migration and service require a separate state directory.');
  for (const path of [database + '-wal', database + '-shm', resolve(dirname(database), 'captures')]) {
    if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Live state cannot use linked sidecars or media.');
  }
}

export function checkIncumbent(db) {
  if (!['chair', 'chat', 'characters', 'captures'].every(name => hasTable(db, name)) ||
      hasTable(db, 'review_transmission') ||
      db.prepare('PRAGMA integrity_check').all().some(row => Object.values(row)[0] !== 'ok') ||
      db.prepare('PRAGMA foreign_key_check').get()) {
    throw new Error('Live migration requires a valid incumbent Hall database.');
  }
  const unsupported = db.prepare("SELECT 1 FROM captures WHERE room <> ? OR room IS NULL").get(liveScope.roomId);
  if (unsupported && !hasTable(db, 'live_transmission')) throw new Error('Unrecognized incumbent capture room.');
}

export const liveGarden = genesisScope.roomId;
