import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { openObjectSnapshotStore, ObjectSnapshotError } from '../object-snapshot-store.mjs';

const scope = {
  worldId: 'fixture-world',
  environmentId: 'isolated-concurrent-startup',
  roomId: 'genesis-review-fixture',
  layoutRevision: 'fixture-layout-1',
};
const authoredObjects = [
  { objectId: 'genesis.cutting', transform: {
    position: [0, 0, 0], rotationRadians: [0, 0, 0], scale: [1, 1, 1],
  } },
  { objectId: 'fixture.guidestone', transform: {
    position: [2.5, 0, -1.25], rotationRadians: [0, 0.3, 0], scale: [0.75, 0.75, 0.75],
  } },
];

function encoded(config) {
  return Buffer.from(JSON.stringify(config)).toString('base64url');
}

async function runWorkers(database, configs) {
  const gate = join(tmpdir(), `commons-object-snapshot-gate-${process.pid}-${Date.now()}`);
  const worker = fileURLToPath(new URL('./startup-worker.mjs', import.meta.url));
  const pending = configs.map(config => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [worker, database, encoded(config), gate], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '', stderr = '';
    child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    child.once('error', reject);
    child.once('close', code => {
      try { resolve({ code, stderr, result: JSON.parse(stdout) }); }
      catch (error) { reject(new Error(`worker output: ${stdout}\n${stderr}`, { cause: error })); }
    });
  }));
  writeFileSync(gate, 'go');
  try { return await Promise.all(pending); }
  finally { rmSync(gate, { force: true }); }
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'commons-object-snapshots-'));
  return { root, database: join(root, 'world.sqlite'), dispose: () => rmSync(root, { recursive: true }) };
}

test('twelve concurrent starters publish exactly one complete authored snapshot', async () => {
  const work = fixture();
  try {
    const config = { scope, authoredObjects };
    const workers = await runWorkers(work.database, Array.from({ length: 12 }, () => config));
    assert.equal(workers.filter(worker => worker.result.ok).length, 12);
    assert.equal(workers.filter(worker => worker.result.bootstrapped).length, 1);
    assert.equal(new Set(workers.map(worker => worker.result.authoredSha256)).size, 1);
    for (const worker of workers) {
      assert.equal(worker.code, 0, worker.stderr);
      assert.deepEqual(worker.result.objects.map(object => object.objectId),
        ['fixture.guidestone', 'genesis.cutting']);
      assert.deepEqual(worker.result.objects.map(object => object.stateRevision), [0, 0]);
    }
    const db = new DatabaseSync(work.database, { readOnly: true });
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM room_object_snapshot_bootstrap').get().count, 1);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM room_object_snapshots').get().count, 2);
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    db.close();
  } finally { work.dispose(); }
});

test('restart readers retain a newer object revision instead of reseeding it', async () => {
  const work = fixture();
  try {
    const initial = openObjectSnapshotStore({ database: work.database, scope, authoredObjects });
    initial.close();
    const db = new DatabaseSync(work.database);
    const moved = { position: [1.25, 0, -0.5], rotationRadians: [0, 0.1, 0], scale: [1, 1, 1] };
    db.prepare(`UPDATE room_object_snapshots SET state_revision = 7, transform_json = ?
      WHERE object_id = 'genesis.cutting'`).run(JSON.stringify(moved));
    db.close();

    const workers = await runWorkers(work.database,
      Array.from({ length: 8 }, () => ({ scope, authoredObjects })));
    assert.equal(workers.every(worker => worker.code === 0 && worker.result.ok &&
      worker.result.bootstrapped === false), true);
    for (const worker of workers) {
      const cutting = worker.result.objects.find(object => object.objectId === 'genesis.cutting');
      assert.equal(cutting.stateRevision, 7);
      assert.deepEqual(cutting.transform, moved);
    }
  } finally { work.dispose(); }
});

test('a conflicting authored revision fails closed while valid starters recover', async () => {
  const work = fixture();
  try {
    const initial = openObjectSnapshotStore({ database: work.database, scope, authoredObjects });
    initial.close();
    const conflict = structuredClone(authoredObjects);
    conflict[0].transform.position[0] = 99;
    const workers = await runWorkers(work.database, [
      ...Array.from({ length: 6 }, () => ({ scope, authoredObjects })),
      ...Array.from({ length: 4 }, () => ({ scope, authoredObjects: conflict })),
    ]);
    assert.equal(workers.filter(worker => worker.code === 0 && worker.result.ok).length, 6);
    assert.equal(workers.filter(worker => worker.code === 2 && !worker.result.ok &&
      /conflicts/.test(worker.result.message)).length, 4);
    const recovered = openObjectSnapshotStore({ database: work.database, scope, authoredObjects });
    assert.equal(recovered.bootstrapped, false);
    assert.deepEqual(recovered.objects.map(object => object.stateRevision), [0, 0]);
    recovered.close();
  } finally { work.dispose(); }
});

test('a partial snapshot is rejected and is not silently repaired', () => {
  const work = fixture();
  try {
    const initial = openObjectSnapshotStore({ database: work.database, scope, authoredObjects });
    initial.close();
    const db = new DatabaseSync(work.database);
    db.exec('PRAGMA foreign_keys = ON');
    db.prepare("DELETE FROM room_object_snapshots WHERE object_id = 'fixture.guidestone'").run();
    db.close();
    assert.throws(() => openObjectSnapshotStore({ database: work.database, scope, authoredObjects }),
      error => error instanceof ObjectSnapshotError && /incomplete/.test(error.message));
    const inspect = new DatabaseSync(work.database, { readOnly: true });
    assert.equal(inspect.prepare('SELECT COUNT(*) AS count FROM room_object_snapshots').get().count, 1);
    inspect.close();
  } finally { work.dispose(); }
});
