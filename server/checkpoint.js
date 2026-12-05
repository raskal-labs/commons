import { TRANSMISSION_WORLD } from './startup-schema.js';
import { gardenScope } from './garden-fixture.js';
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import {
  chmodSync, closeSync, copyFileSync, fsyncSync, lstatSync, mkdirSync, mkdtempSync,
  openSync, readdirSync, readFileSync, readSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { validateId, validateRoomManifest } from './contracts.js';
import { startupReport } from './startup-audit.js';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const sha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const exact = (a, b) => isDeepStrictEqual(a, b);
const scopeFields = {
  worldId: 'world', environmentId: 'environment', streamId: 'session',
  roomId: 'room', roomRevision: 'session', placementId: 'placement',
};
const tables = {
  chair: 'id', characters: 'id', captures: 'id', chat: 'id',
  provisional_players: 'id', preview_chair_actors: 'actor_id', startup_migrations: 'run',
};

class CheckpointError extends Error {}
function requireCheck(condition, message) {
  if (!condition) throw new CheckpointError(message);
}

function shape(value, keys) {
  requireCheck(value && Object.getPrototypeOf(value) === Object.prototype &&
    exact(Object.keys(value).sort(), [...keys].sort()), 'Invalid object fields.');
}

function relative(path) {
  requireCheck(typeof path === 'string' && path.length <= 512 &&
    path.split('/').every(part => /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(part)),
  'Unsafe relative path.');
  return path;
}

function stat(path) {
  return lstatSync(path, { throwIfNoEntry: false });
}

function directory(path) {
  const absolute = resolve(path);
  if (absolute !== sep) directory(dirname(absolute));
  requireCheck(stat(absolute)?.isDirectory(), 'Missing or unsafe directory.');
  return absolute;
}

function regular(path) {
  directory(dirname(path));
  requireCheck(stat(path)?.isFile(), 'Missing or unsafe file.');
}

function readOnlyFile(path, operation) {
  regular(path);
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    return operation(fd);
  } finally {
    closeSync(fd);
  }
}

const read = path => readOnlyFile(path, readFileSync);

function files(root, prefix = '') {
  directory(root);
  const result = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const name = relative(prefix + entry.name);
    if (entry.isDirectory()) result.push(...files(join(root, entry.name), name + '/'));
    else {
      requireCheck(entry.isFile(), 'Unexpected file type.');
      result.push(name);
    }
  }
  return result.sort();
}

function fileRecord(path, bytes) {
  return { path, sha256: digest(bytes), size: bytes.length };
}

function databaseFile(root) {
  const path = 'world.sqlite';
  return readOnlyFile(join(root, path), fd => {
    const scratch = Buffer.alloc(64 * 1024);
    const hash = createHash('sha256');
    let size = 0;
    for (let count = readSync(fd, scratch); count > 0; count = readSync(fd, scratch)) {
      hash.update(scratch.subarray(0, count));
      size += count;
    }
    return { path, sha256: hash.digest('hex'), size };
  });
}

function validTime(value) {
  const parsed = new Date(value);
  return typeof value === 'string' && Number.isFinite(+parsed) && parsed.toISOString() === value;
}

function configuration(spec) {
  validateId('checkpoint', spec.id);
  shape(spec.scope, Object.keys(scopeFields));
  const scope = Object.fromEntries(Object.entries(scopeFields).map(([key, kind]) =>
    [key, validateId(kind, spec.scope[key])]));
  requireCheck(typeof spec.systemActor === 'string' &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(spec.systemActor),
  'Invalid system actor.');
  shape(spec.source, ['revision', 'build', 'release']);
  requireCheck(spec.source.revision === null || (typeof spec.source.revision === 'string' &&
    /^[a-f0-9]{40}$/.test(spec.source.revision)), 'Invalid source revision.');
  for (const field of ['build', 'release']) {
    if (spec.source[field] !== null) validateId('session', spec.source[field]);
  }
  requireCheck(Number.isSafeInteger(spec.watermark) && spec.watermark > 0, 'Invalid expected watermark.');
  const room = validateRoomManifest(spec.room);
  requireCheck(room.worldId === scope.worldId && room.roomId === scope.roomId &&
    room.revision === scope.roomRevision && room.placements.some(placement =>
      placement.placementId === scope.placementId && placement.aliases.some(alias =>
        alias.source === 'sqlite.chair' && alias.id === '1')), 'Room and chair pin must match scope.');
  const paths = room.assets.map(asset => relative('assets/' + relative(asset.path)));
  requireCheck(new Set(paths).size === paths.length && paths.every(path =>
    !paths.some(other => other.startsWith(path + '/'))), 'Conflicting asset paths.');
  return scope;
}

function withDatabase(path, operation, { source = false } = {}) {
  regular(path);
  requireCheck(!stat(path + '-journal'), 'Unexpected SQLite rollback journal.');
  const wal = stat(path + '-wal');
  const shm = stat(path + '-shm');
  if (wal || shm) {
    requireCheck(source && wal?.isFile() && shm?.isFile(), 'Unexpected or incomplete SQLite sidecars.');
  }
  const url = pathToFileURL(path);
  // With no WAL to replay, immutable avoids creating any sidecars on read.
  if (!wal) url.search = '?immutable=1';
  const db = new DatabaseSync(url, { readOnly: true });
  return Promise.resolve().then(() => {
    db.exec('PRAGMA trusted_schema = OFF; BEGIN');
    return operation(db);
  }).finally(() => db.close());
}

function rowDigest(rows) {
  const hash = createHash('sha256');
  for (const row of rows) hash.update(JSON.stringify(row) + '\n');
  return hash.digest('hex');
}

function databaseState(db, scope, spec) {
  const report = startupReport(db, scope, spec.systemActor);
  requireCheck(report.consistent && db.prepare('PRAGMA integrity_check').all().every(row =>
    row.integrity_check === 'ok'), 'Inconsistent or incompatible SQLite database.');
  requireCheck(report.stream.watermark === spec.watermark, 'Unexpected stream watermark.');
  const events = db.prepare('SELECT * FROM audit_events ORDER BY stream_seq');
  const captures = db.prepare('SELECT id, room, asset, mode, kind, revision FROM captures ORDER BY id').all();
  const creation = new Map();
  for (const row of db.prepare("SELECT payload, schema_version FROM audit_events WHERE type = 'capture.created'").iterate()) {
    const entry = JSON.parse(row.payload);
    requireCheck(row.schema_version === 1 && !creation.has(entry.captureId) &&
      ((entry.roomId === scope.roomId && entry.roomRevision === scope.roomRevision) ||
        (entry.roomId === gardenScope.roomId && entry.roomRevision === gardenScope.roomRevision)) &&
      sha(entry.sha256) && Number.isSafeInteger(entry.byteCount) && entry.byteCount > 0,
    'Invalid capture creation evidence.');
    creation.set(entry.captureId, entry);
  }
  const paths = new Set();
  const references = captures.map(row => {
    validateId('character', row.id);
    const path = relative(row.asset);
    const components = path.split('/');
    const event = creation.get(row.id);
    const garden = row.room === gardenScope.roomId;
    requireCheck(components.length === 3 && components[0] === (garden ? gardenScope.roomId : 'founding-hall') &&
      (garden ? event?.roomId === gardenScope.roomId && event.roomRevision === gardenScope.roomRevision &&
        row.revision === 0 : !event || event.roomId === scope.roomId) &&
      /^\d{4}-\d{2}-\d{2}$/.test(components[1]) &&
      ['png', 'jpg'].some(ext => components[2] === row.id + '.' + ext) && !paths.has(path),
    'Unexpected capture path.');
    paths.add(path);
    if (event) {
      requireCheck(event.mode === row.mode && event.kind === row.kind && event.chairRevision === row.revision,
        'Capture metadata differs from its creation event.');
      creation.delete(row.id);
    }
    return { path, sha256: event?.sha256 ?? null, size: event?.byteCount ?? null };
  });
  requireCheck(creation.size === 0, 'Capture creation event has no row.');
  return {
    schema: { sqliteUserVersion: report.userVersion, startupLedgerVersion: report.ledger.lastVersion },
    stream: { watermark: report.stream.watermark, prefixSha256: rowDigest(events.iterate()),
      startupCoverageStartsAt: report.ledger.coverageStartsAt },
    state: {
      chair: { ...db.prepare('SELECT x, z, revision FROM chair WHERE id = 1').get() },
      tables: Object.fromEntries(Object.entries({
        ...tables,
        ...(scope.worldId === TRANSMISSION_WORLD && { review_transmission: 'character_id' }),
        ...(report.userVersion === 2 && { player_accents: 'character_id', room_spawns: 'character_id, room_id, layout_id' }),
      }).map(([table, order]) =>
        [table, rowDigest(db.prepare(`SELECT * FROM ${table} ORDER BY ${order}`).iterate())])),
    },
    references,
  };
}

function payload(dbFile, captureRoot, assetRoot, spec, snapshot, stage = null) {
  const { references, ...database } = snapshot;
  const inventory = stat(captureRoot) ? files(captureRoot) : [];
  requireCheck(exact(inventory, references.map(ref => ref.path).sort()),
    'Capture inventory mismatch: missing, orphan or staged files.');
  const records = [dbFile];
  function retain(prefix, path, from, expectedHash, expectedSize = null) {
    const bytes = read(join(from, path));
    const entry = fileRecord(prefix + path, bytes);
    requireCheck(expectedHash === null || (entry.sha256 === expectedHash &&
      (expectedSize === null || entry.size === expectedSize)), 'Referenced bytes do not match.');
    if (stage) writePrivate(join(stage, entry.path), bytes);
    records.push(entry);
  }
  for (const ref of references) retain('captures/', ref.path, captureRoot, ref.sha256, ref.size);
  for (const asset of spec.room.assets) retain('assets/', asset.path, assetRoot, asset.sha256);
  records.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return {
    ...database,
    coverage: {
      world: 'partial-room-and-assets',
      captures: references.some(ref => ref.sha256 === null) ? 'unknown-prior-provenance' : 'hash-verified',
      recovery: 'bounded-historical-copy',
    },
    files: records,
  };
}

function writePrivate(path, bytes) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, bytes, { flag: 'wx', mode: 0o600 });
}

function syncFile(path) {
  const fd = openSync(path, 'r');
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

const encodeManifest = manifest => Buffer.from(JSON.stringify(manifest, null, 2) + '\n');
const manifestName = 'manifest.json';
const seal = 'sealed';

function checkLayout(root) {
  requireCheck(exact(readdirSync(directory(root)), [seal]), 'Incomplete or unexpected publication contents.');
  return directory(join(root, seal));
}

async function inspect(root, expectedHash) {
  const bytes = read(join(root, manifestName));
  const manifestSha256 = digest(bytes);
  requireCheck(sha(expectedHash) && manifestSha256 === expectedHash, 'Manifest seal mismatch.');
  const manifest = JSON.parse(bytes);
  requireCheck(bytes.equals(encodeManifest(manifest)), 'Noncanonical manifest encoding.');
  shape(manifest, ['version', 'spec', 'window', 'consistency', 'schema', 'stream', 'state', 'coverage', 'files']);
  requireCheck(manifest.version === 1 && manifest.consistency === 'operator-fenced-offline',
    'Unsupported manifest version or consistency.');
  shape(manifest.window, ['startedAt', 'finishedAt']);
  const { startedAt, finishedAt } = manifest.window;
  requireCheck(validTime(startedAt) && validTime(finishedAt) && startedAt <= finishedAt, 'Invalid capture window.');
  const { spec } = manifest;
  shape(spec, ['id', 'scope', 'systemActor', 'source', 'watermark', 'room']);
  const scope = configuration(spec);
  const inventory = files(root);
  requireCheck(inventory.includes('world.sqlite') && !inventory.some(path =>
    path.startsWith('world.sqlite-')), 'Unexpected checkpoint database inventory.');
  const dbFile = databaseFile(root);
  requireCheck(Array.isArray(manifest.files) &&
    manifest.files.some(record => exact(record, dbFile)), 'Database hash or size differs.');
  // Derive every payload path from the validated room and SQLite references.
  const actual = await withDatabase(join(root, 'world.sqlite'), db =>
    payload(dbFile, join(root, 'captures'), join(root, 'assets'), spec, databaseState(db, scope, spec)));
  const { schema, stream, state, coverage, files: records } = manifest;
  requireCheck(exact(actual, { schema, stream, state, coverage, files: records }) &&
    exact(inventory, [manifestName, ...actual.files.map(entry => entry.path)].sort()),
  'Checkpoint inventory or snapshot metadata differs.');
  return { manifest, manifestSha256 };
}

async function publish(destination, operation) {
  const target = resolve(destination);
  const parent = directory(dirname(target));
  requireCheck(!stat(target), 'Destination already exists.');
  const stage = mkdtempSync(join(parent, '.commons-checkpoint-'));
  try {
    const result = await operation(stage);
    for (const file of files(stage)) syncFile(join(stage, file));
    // mkdir exclusively claims the destination, so even an empty directory is never replaced.
    mkdirSync(target, { mode: 0o700 });
    renameSync(stage, join(target, seal));
    return result;
  } finally {
    if (stat(stage)) rmSync(stage, { recursive: true });
  }
}

export async function createCheckpoint({ database, assetRoot, destination, spec, offline }) {
  requireCheck(offline === true, 'Explicit offline writer fence is required.');
  shape(spec, ['id', 'scope', 'systemActor', 'source', 'watermark', 'room']);
  const scope = configuration(spec);
  const source = resolve(database);
  const captureRoot = join(dirname(source), 'captures');
  const target = resolve(destination);
  const repository = directory(assetRoot);
  requireCheck(dirname(source) !== dirname(target) &&
    !target.startsWith(captureRoot + sep) && target !== captureRoot &&
    !target.startsWith(repository + sep) && target !== repository,
  'Use a separate output directory outside source inventories.');
  return publish(target, async stage => {
    const startedAt = new Date().toISOString();
    const copy = join(stage, 'world.sqlite');
    const before = await withDatabase(source, async db => {
      const snapshot = databaseState(db, scope, spec);
      await backup(db, copy);
      return snapshot;
    }, { source: true });
    chmodSync(copy, 0o600);
    const writable = new DatabaseSync(copy);
    try {
      writable.exec('PRAGMA journal_mode = DELETE');
    } finally {
      writable.close();
    }
    const after = await withDatabase(copy, db => databaseState(db, scope, spec));
    requireCheck(exact(before, after), 'SQLite backup differs from source snapshot.');
    const metadata = payload(databaseFile(stage), captureRoot, repository, spec, after, stage);
    const manifest = {
      version: 1, spec, window: { startedAt, finishedAt: new Date().toISOString() },
      consistency: 'operator-fenced-offline', ...metadata,
    };
    const bytes = encodeManifest(manifest);
    writePrivate(join(stage, manifestName), bytes);
    return inspect(stage, digest(bytes));
  });
}

export function verifyCheckpoint(checkpoint, expectedHash) {
  return inspect(checkLayout(checkpoint), expectedHash);
}

export async function recoverCheckpoint(checkpoint, expectedHash, destination) {
  const root = checkLayout(checkpoint);
  const target = resolve(destination);
  requireCheck(!target.startsWith(resolve(checkpoint) + sep), 'Destination must be outside checkpoint.');
  const { manifest } = await inspect(root, expectedHash);
  return publish(target, async stage => {
    for (const path of [manifestName, ...manifest.files.map(entry => entry.path)]) {
      const from = join(root, path);
      regular(from);
      const to = join(stage, path);
      mkdirSync(dirname(to), { recursive: true, mode: 0o700 });
      copyFileSync(from, to, constants.COPYFILE_EXCL);
      chmodSync(to, 0o400);
    }
    return inspect(stage, expectedHash);
  });
}

export function checkpointError(error) {
  return error instanceof CheckpointError ? error.message : 'Checkpoint operation failed.';
}
