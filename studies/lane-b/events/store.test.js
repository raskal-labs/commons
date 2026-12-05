import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { openFixture } from './store.js';

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'commons-lane-b-events-'));
  const filename = join(dir, 'fixture.sqlite');
  const handles = new Set();
  let now = 100;
  t.after(() => {
    for (const handle of [...handles].reverse()) handle.close();
    rmSync(dir, { recursive: true });
  });
  return {
    setTime: value => { now = value; },
    open: () => {
      const store = openFixture(filename, () => now);
      handles.add(store);
      return store;
    },
    close: handle => {
      handle.close();
      handles.delete(handle);
    },
    inspect: () => {
      const db = new DatabaseSync(filename);
      handles.add(db);
      return db;
    },
  };
}
const invoke = (store, occurrenceId = 'lane-b-start', characterId = 'fixture-a') =>
  (requestId, action, evidence) => store.apply({ characterId, occurrenceId, requestId, action, evidence });
const proof = (revision, stepId, kind, extra) => ({ revision, stepId, kind, verified: true, ...extra });

test('pins four authored variants and the generic route; rejects unknown actors', t => {
  const store = setup(t).open();
  for (const [actor, variant] of [['a', 'a'], ['b', 'b'], ['c', 'c'], ['d', 'd'], ['new', 'generic']]) {
    assert.equal(invoke(store, 'lane-b-start', `fixture-${actor}`)('start', 'start').run.variant, variant);
  }
  assert.throws(() => invoke(store, 'lane-b-start', 'outside')('start', 'start'), /not_eligible/);
});

test('reopens a run, rejects stale and conflicting input, and grants one fixture token across occurrences', t => {
  const fixture = setup(t);
  const first = fixture.open();
  const call = invoke(first);
  call('start', 'start');
  const advance = proof(0, 'objective-a', 'objective');
  const moved = call('objective', 'advance', advance);
  fixture.close(first);
  const reopened = fixture.open();
  const next = invoke(reopened);
  assert.deepEqual(next('objective', 'advance', advance), moved);
  assert.throws(() => next('objective', 'advance', { ...advance, revision: 1 }), /request_conflict/);
  assert.throws(() => next('stale', 'advance', advance), /stale_step/);
  const response = proof(1, 'response', 'response', {
    provenance: 'authored_fallback', sourceId: 'fixture-card-001',
  });
  next('fallback', 'advance', response);
  const award = proof(2, 'award', 'award');
  const result = next('award', 'advance', award);
  assert.equal(result.run.status, 'completed');
  assert.equal(result.granted.length, 1);
  assert.deepEqual(next('award', 'advance', award), result);

  fixture.setTime(250);
  const catchUp = invoke(reopened, 'lane-b-catch-up');
  catchUp('start', 'start');
  catchUp('objective', 'advance', advance);
  assert.throws(() => catchUp('response', 'advance', proof(1, 'response', 'response')), /bad_response_provenance/);
  catchUp('response', 'advance', { ...response, provenance: 'actual_participant', sourceId: 'fixture-proof-001' });
  assert.deepEqual(catchUp('award', 'advance', award).granted, []);
  const audit = fixture.inspect().prepare('SELECT provenance, source_id FROM audit WHERE provenance IS NOT NULL ORDER BY rowid').all();
  assert.deepEqual(audit.map(row => Object.values(row)), [
    ['authored_fallback', 'fixture-card-001'], ['actual_participant', 'fixture-proof-001'],
  ]);
});

test('reevaluates exclusive deadline after reopen and preserves the permanent route', t => {
  const fixture = setup(t);
  const first = fixture.open();
  invoke(first, 'lane-b-window')('start', 'start');
  fixture.close(first);
  fixture.setTime(200);
  const reopened = fixture.open();
  const expired = reopened.read('fixture-a', 'lane-b-window');
  assert.equal(expired.status, 'expired');
  assert.equal(expired.revision, 1);
  assert.deepEqual(reopened.read('fixture-a', 'lane-b-window'), expired);
  assert.throws(() => invoke(reopened, 'lane-b-window', 'fixture-new')('start', 'start'), /not_available/);
  assert.equal(invoke(reopened)('start', 'start').run.status, 'active');
});

test('failed audit rolls back progress and leaves the request retryable', t => {
  const fixture = setup(t);
  const store = fixture.open();
  const call = invoke(store);
  call('start', 'start');
  const db = fixture.inspect();
  db.exec(`CREATE TRIGGER reject_audit BEFORE INSERT ON audit BEGIN SELECT RAISE(ABORT, 'rejected'); END`);
  const advance = proof(0, 'objective-a', 'objective');
  assert.throws(() => call('advance', 'advance', advance), /rejected/);
  assert.equal(store.read('fixture-a', 'lane-b-start').revision, 0);
  db.exec('DROP TRIGGER reject_audit');
  assert.equal(call('advance', 'advance', advance).run.revision, 1);
});

test('failure after writing an award rolls back award, progress, and audit', t => {
  const fixture = setup(t);
  const store = fixture.open();
  const call = invoke(store);
  call('start', 'start');
  call('objective', 'advance', proof(0, 'objective-a', 'objective'));
  call('fallback', 'advance', proof(1, 'response', 'response', {
    provenance: 'authored_fallback', sourceId: 'fixture-card',
  }));
  const db = fixture.inspect();
  db.exec(`CREATE TRIGGER reject_request BEFORE INSERT ON requests BEGIN SELECT RAISE(ABORT, 'rejected'); END`);
  const award = proof(2, 'award', 'award');
  assert.throws(() => call('award', 'advance', award), /rejected/);
  assert.equal(db.prepare('SELECT count(*) AS n FROM awards').get().n, 0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM audit').get().n, 3);
  assert.equal(store.read('fixture-a', 'lane-b-start').revision, 2);
  db.exec('DROP TRIGGER reject_request');
  assert.equal(call('award', 'advance', award).granted.length, 1);
});
