import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { isDeepStrictEqual } from 'node:util';

const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const SHA256 = /^[a-f0-9]{64}$/;

export class ObjectSnapshotError extends Error {}

function requireSnapshot(condition, message) {
  if (!condition) throw new ObjectSnapshotError(message);
}

function exactObject(value, fields) {
  requireSnapshot(value && Object.getPrototypeOf(value) === Object.prototype &&
    isDeepStrictEqual(Object.keys(value).sort(), [...fields].sort()), 'Invalid object fields.');
}

function id(value, label) {
  requireSnapshot(typeof value === 'string' && ID.test(value), `Invalid ${label}.`);
  return value;
}

function finiteVector(value, label) {
  requireSnapshot(Array.isArray(value) && value.length === 3 && value.every(Number.isFinite),
    `Invalid ${label}.`);
  return [...value];
}

function transform(value) {
  exactObject(value, ['position', 'rotationRadians', 'scale']);
  const scale = finiteVector(value.scale, 'scale');
  requireSnapshot(scale.every(component => component > 0), 'Invalid scale.');
  return {
    position: finiteVector(value.position, 'position'),
    rotationRadians: finiteVector(value.rotationRadians, 'rotation'),
    scale,
  };
}

function normalizeScope(scope) {
  exactObject(scope, ['worldId', 'environmentId', 'roomId', 'layoutRevision']);
  return {
    worldId: id(scope.worldId, 'world ID'),
    environmentId: id(scope.environmentId, 'environment ID'),
    roomId: id(scope.roomId, 'room ID'),
    layoutRevision: id(scope.layoutRevision, 'layout revision'),
  };
}

function normalizeObjects(objects) {
  requireSnapshot(Array.isArray(objects) && objects.length > 0 && objects.length <= 10_000,
    'Invalid authored object set.');
  const seen = new Set();
  return objects.map(object => {
    exactObject(object, ['objectId', 'transform']);
    const objectId = id(object.objectId, 'object ID');
    requireSnapshot(!seen.has(objectId), 'Duplicate object ID.');
    seen.add(objectId);
    return { objectId, transform: transform(object.transform) };
  }).sort((left, right) => left.objectId.localeCompare(right.objectId));
}

function canonical(value) {
  return JSON.stringify(value);
}

function authoredDigest(objects) {
  return createHash('sha256').update(canonical(objects)).digest('hex');
}

function withImmediate(db, operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}

function createSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS room_object_snapshot_bootstrap (
      world_id TEXT NOT NULL,
      environment_id TEXT NOT NULL,
      room_id TEXT NOT NULL,
      layout_revision TEXT NOT NULL,
      schema_version INTEGER NOT NULL CHECK(schema_version = 1),
      authored_sha256 TEXT NOT NULL,
      object_count INTEGER NOT NULL CHECK(object_count > 0),
      committed_at TEXT NOT NULL,
      PRIMARY KEY(world_id, environment_id, room_id, layout_revision)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS room_object_snapshots (
      world_id TEXT NOT NULL,
      environment_id TEXT NOT NULL,
      room_id TEXT NOT NULL,
      layout_revision TEXT NOT NULL,
      object_id TEXT NOT NULL,
      state_revision INTEGER NOT NULL CHECK(state_revision >= 0),
      transform_json TEXT NOT NULL,
      PRIMARY KEY(world_id, environment_id, room_id, layout_revision, object_id),
      FOREIGN KEY(world_id, environment_id, room_id, layout_revision)
        REFERENCES room_object_snapshot_bootstrap(world_id, environment_id, room_id, layout_revision)
        ON DELETE RESTRICT
    ) STRICT;
  `);
}

function scopeArguments(scope) {
  return [scope.worldId, scope.environmentId, scope.roomId, scope.layoutRevision];
}

function readSnapshot(db, scope) {
  const rows = db.prepare(`
    SELECT object_id, state_revision, transform_json
    FROM room_object_snapshots
    WHERE world_id = ? AND environment_id = ? AND room_id = ? AND layout_revision = ?
    ORDER BY object_id
  `).all(...scopeArguments(scope));
  return rows.map(row => ({
    objectId: row.object_id,
    stateRevision: Number(row.state_revision),
    transform: transform(JSON.parse(row.transform_json)),
  }));
}

export function openObjectSnapshotStore({ database, scope, authoredObjects }) {
  requireSnapshot(typeof database === 'string' && database.length > 0, 'Invalid database path.');
  const absolute = resolve(database);
  mkdirSync(dirname(absolute), { recursive: true, mode: 0o700 });
  const expectedScope = normalizeScope(scope);
  const authored = normalizeObjects(authoredObjects);
  const authoredSha256 = authoredDigest(authored);
  requireSnapshot(SHA256.test(authoredSha256), 'Invalid authored digest.');

  const db = new DatabaseSync(absolute);
  db.exec('PRAGMA busy_timeout = 10000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  let bootstrapped = false;
  try {
    withImmediate(db, () => {
      createSchema(db);
      const args = scopeArguments(expectedScope);
      const existing = db.prepare(`
        SELECT schema_version, authored_sha256, object_count
        FROM room_object_snapshot_bootstrap
        WHERE world_id = ? AND environment_id = ? AND room_id = ? AND layout_revision = ?
      `).get(...args);
      if (!existing) {
        const committedAt = new Date().toISOString();
        db.prepare(`
          INSERT INTO room_object_snapshot_bootstrap
          (world_id, environment_id, room_id, layout_revision, schema_version,
           authored_sha256, object_count, committed_at)
          VALUES (?, ?, ?, ?, 1, ?, ?, ?)
        `).run(...args, authoredSha256, authored.length, committedAt);
        const insert = db.prepare(`
          INSERT INTO room_object_snapshots
          (world_id, environment_id, room_id, layout_revision, object_id, state_revision, transform_json)
          VALUES (?, ?, ?, ?, ?, 0, ?)
        `);
        for (const object of authored) insert.run(...args, object.objectId, canonical(object.transform));
        bootstrapped = true;
      } else {
        requireSnapshot(existing.schema_version === 1 && existing.authored_sha256 === authoredSha256 &&
          existing.object_count === authored.length, 'Authored snapshot conflicts with persisted bootstrap.');
      }
      const snapshot = readSnapshot(db, expectedScope);
      requireSnapshot(snapshot.length === authored.length && snapshot.every((entry, index) =>
        entry.objectId === authored[index].objectId), 'Persisted object snapshot is incomplete or unexpected.');
    });
    return {
      bootstrapped,
      authoredSha256,
      scope: expectedScope,
      objects: readSnapshot(db, expectedScope),
      close: () => db.close(),
    };
  } catch (error) {
    db.close();
    throw error;
  }
}
