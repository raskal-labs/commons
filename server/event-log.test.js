import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { openEventLog } from './event-log.js';

const scope = { worldId: 'fixture-world', environmentId: 'fixture-review', streamId: 'fixture-stream' };
const context = { actorId: 'fixture-actor', actorKind: 'participant', requestId: 'request-1', correlationId: 'trace-1' };
const transform = (x, z = 1.7) => ({ position: [x, 0, z], rotationRadians: [0, 0, 0], scale: [1, 1, 1] });
const intent = (x, { requestId = context.requestId, expectedRevision = 7, placementId = 'fixture-chair' } = {}) => ({
  schemaVersion: 1, type: 'placement.set', requestId, worldId: scope.worldId,
  roomId: 'fixture-hall', roomRevision: 'fixture-v1', placementId, expectedRevision, transform: transform(x),
});

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'commons-event-'));
  const file = join(dir, 'fixture.sqlite');
  const connections = new Set();
  t.after(() => {
    for (const db of connections) db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  function connect() {
    const db = new DatabaseSync(file);
    connections.add(db);
    return db;
  }
  function close(db) {
    db.close();
    connections.delete(db);
  }
  const db = connect();
  db.exec(`
    CREATE TABLE chair (id INTEGER PRIMARY KEY CHECK (id = 1), x REAL NOT NULL, z REAL NOT NULL, revision INTEGER NOT NULL);
    INSERT INTO chair VALUES (1, 1.9, 1.7, 7);
    CREATE TABLE bench (id INTEGER PRIMARY KEY CHECK (id = 1), x REAL NOT NULL, z REAL NOT NULL, revision INTEGER NOT NULL);
    INSERT INTO bench VALUES (1, 4.5, 1.7, 7);
    CREATE TABLE chat (id INTEGER PRIMARY KEY, name TEXT NOT NULL, text TEXT NOT NULL, time TEXT NOT NULL);
    INSERT INTO chat VALUES (12, 'Fixture visitor', 'private fixture message', '2026-12-01T10:00:00Z');
  `);
  const read = (table = 'chair') => db.prepare(`SELECT x, z, revision FROM ${table} WHERE id = 1`).get();
  return { db, connect, close, read, log: openEventLog(db, scope), state: placementState(db) };
}

function placementState(db) {
  const routes = new Map(['chair', 'bench'].map(table => [`fixture-${table}`, {
    read: db.prepare(`SELECT x, z, revision FROM ${table} WHERE id = 1`),
    write: db.prepare(`UPDATE ${table} SET x = ?, z = ?, revision = ? WHERE id = 1 AND revision = ?`),
  }]));
  return {
    readState({ placementId }) {
      const row = routes.get(placementId)?.read.get();
      return row && { roomRevision: 'fixture-v1', revision: row.revision, transform: transform(row.x, row.z) };
    },
    writeState({ placementId, expectedRevision }, { revision, transform: { position: [x, , z] } }) {
      return routes.get(placementId).write.run(x, z, revision, expectedRevision).changes;
    },
  };
}

test('preserves legacy rows and records an ordered batch durably across connections', t => {
  const { db, connect, close, read, log, state } = fixture(t);
  assert.equal(log.watermark(), 0);
  assert.equal(read().revision, 7);
  const response = log.commitPlacements(context, [intent(2.8), intent(4, { placementId: 'fixture-bench' })], state);
  assert.equal(read().x, 2.8);
  assert.equal(read('bench').revision, 8);
  close(db);
  const restarted = connect();
  const reopened = openEventLog(restarted, scope);
  assert.equal(restarted.prepare('SELECT revision FROM chair WHERE id = 1').get().revision, 8);
  const rows = reopened.read();
  assert.equal(reopened.watermark(), 2);
  assert.deepEqual(rows.map(row => row.stream_seq), [1, 2]);
  assert.deepEqual(reopened.read({ after: 1, limit: 1 }), rows.slice(1));
  assert.throws(() => reopened.read({ limit: 101 }), RangeError);
  assert.equal(rows[1].transaction_id, rows[0].transaction_id);
  assert.notEqual(rows[0].event_id, rows[1].event_id);
  assert.equal(rows[0].correlation_id, context.correlationId);
  assert.equal(rows[0].actor_id, context.actorId);
  assert.equal(rows[0].actor_kind, context.actorKind);
  assert.equal(rows[0].type, 'placement.updated');
  assert.equal(rows[0].schema_version, 1);
  assert.equal(rows[0].class, 'mutation');
  assert.equal(rows[0].visibility, 'internal');
  assert.equal(rows[0].fingerprint.length, 64);
  for (const row of rows) {
    for (const time of [row.occurred_at, row.recorded_at]) assert.equal(new Date(time).toISOString(), time);
    assert.ok(row.occurred_at <= row.recorded_at);
  }
  assert.deepEqual(rows[0].payload.before, { revision: 7, transform: transform(1.9) });
  assert.deepEqual(rows[0].payload.after, { revision: 8, transform: transform(2.8) });
  assert.deepEqual(response[0], {
    roomId: 'fixture-hall', roomRevision: 'fixture-v1', placementId: 'fixture-chair', revision: 8, transform: transform(2.8),
  });
  assert.equal(restarted.prepare('SELECT text FROM chat WHERE id = 12').get().text, 'private fixture message');
  assert.doesNotMatch(JSON.stringify(rows), /private fixture message/);
  assert.throws(() => reopened.commitPlacements(context, [{ ...intent(2.8), notes: 'private fixture note' }], placementState(restarted)),
    /Invalid fields/);
});

test('rolls back a batch on stale state, rejected state SQL or rejected audit SQL', t => {
  const { db, read, log, state } = fixture(t);
  const batch = [intent(2.8), intent(4, { placementId: 'fixture-bench' })];
  assert.throws(() => log.commitPlacements(context, [batch[0], { ...batch[1], expectedRevision: 6 }], state),
    { code: 'stale_revision' });
  db.exec("CREATE TRIGGER reject_state BEFORE UPDATE ON bench BEGIN SELECT RAISE(ABORT, 'state failure'); END");
  assert.throws(() => log.commitPlacements(context, batch, state), /state failure/);
  db.exec(`
    DROP TRIGGER reject_state;
    CREATE TRIGGER reject_audit BEFORE INSERT ON audit_events WHEN NEW.ordinal = 1
      BEGIN SELECT RAISE(ABORT, 'audit failure'); END;
  `);
  assert.throws(() => log.commitPlacements(context, batch, state), /audit failure/);
  assert.equal(read().revision, 7);
  assert.equal(read('bench').revision, 7);
  assert.deepEqual(log.read(), []);
  assert.equal(log.watermark(), 0);
  db.exec('DROP TRIGGER reject_audit');
  log.commitPlacements(context, batch, state);
  assert.deepEqual(log.read().map(row => row.stream_seq), [1, 2]);
});

test('replays the original result across connections and streams and scopes conflicting requests', t => {
  const { log, state, connect } = fixture(t);
  const original = log.commitPlacements(context, [intent(2.8)], state);
  const db = connect();
  const secondState = placementState(db);
  const otherStream = openEventLog(db, { ...scope, streamId: 'retry-stream' });
  const replay = intent(2.8);
  replay.transform = { scale: [1, 1, 1], position: [2.8, 0, 1.7], rotationRadians: [0, 0, 0] };
  assert.deepEqual(otherStream.commitPlacements({ ...context, correlationId: 'trace-retry' }, [replay], {
    readState: () => assert.fail('Replay attempted a state read'),
    writeState: () => assert.fail('Replay attempted a state write'),
  }), original);
  assert.equal(otherStream.watermark(), 0);
  assert.throws(() => otherStream.commitPlacements(context, [intent(3)], secondState), { code: 'idempotency_conflict' });

  otherStream.commitPlacements({ ...context, actorId: 'second-actor' }, [intent(3, { expectedRevision: 8 })], secondState);
  const otherEnv = openEventLog(db, { ...scope, environmentId: 'fixture-preview' });
  assert.equal(otherEnv.watermark(), 0);
  otherEnv.commitPlacements(context, [intent(4, { expectedRevision: 9 })], secondState);
  assert.equal(otherEnv.watermark(), 1);
  assert.equal(otherStream.watermark(), 1);
  assert.equal(log.watermark(), 1);
  assert.equal(otherEnv.read()[0].environment_id, 'fixture-preview');
});

test('competing connections reject stale edits and can retry after refreshing state', t => {
  const { db, connect, log, state } = fixture(t);
  const second = connect();
  const competitor = openEventLog(second, scope);
  const competingState = placementState(second);
  const edit = { ...context, requestId: 'request-2' };
  db.exec('BEGIN IMMEDIATE');
  try {
    assert.throws(() => competitor.commitPlacements(edit, [intent(4, edit)], competingState), /database is locked/);
  } finally {
    db.exec('ROLLBACK');
  }
  log.commitPlacements(context, [intent(2.8)], state);
  assert.throws(() => competitor.commitPlacements(edit, [intent(4, edit)], competingState), { code: 'stale_revision' });
  competitor.commitPlacements(edit, [intent(4, { ...edit, expectedRevision: 8 })], competingState);
  assert.equal(log.watermark(), 2);
});

test('guards event rows from update, delete and replacement', t => {
  const { db, log, state } = fixture(t);
  log.commitPlacements(context, [intent(2.8)], state);
  const rows = log.read();
  for (const sql of [
    "UPDATE audit_events SET actor_id = 'other'",
    'DELETE FROM audit_events',
    'INSERT OR REPLACE INTO audit_events SELECT * FROM audit_events',
  ]) assert.throws(() => db.exec(sql), /append-only/);
  assert.deepEqual(log.read(), rows);
});
