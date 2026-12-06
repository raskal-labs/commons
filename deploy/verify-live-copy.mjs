import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream, lstatSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const [before, after] = process.argv.slice(2);
if (!before || !after || realpathSync(before) === realpathSync(after)) {
  throw new Error('Usage: node verify-live-copy.mjs INCUMBENT_SNAPSHOT MIGRATED_COPY');
}
const db = new DatabaseSync(after, { readOnly: true });
db.prepare('ATTACH DATABASE ? AS incumbent').run(before);
try {
  const preserved = {};
  for (const table of ['chair', 'chat', 'characters', 'captures', 'provisional_players']) {
    if (!db.prepare('SELECT 1 FROM incumbent.sqlite_schema WHERE name = ?').get(table)) continue;
    const columns = db.prepare('SELECT name FROM pragma_table_info(?, ?)').all(table, 'incumbent')
      .map(({ name }) => '"' + name.replaceAll('"', '""') + '"').join(', ');
    const original = `SELECT ${columns} FROM incumbent.${table}`;
    const migrated = `SELECT ${columns} FROM main.${table}`;
    const comparison = table === 'provisional_players'
      ? original + ' WHERE owner IS NOT NULL'
      : original;
    assert.equal(db.prepare(`${comparison} EXCEPT ${migrated} LIMIT 1`).get(), undefined, table + ' changed');
    if (['chair', 'chat', 'captures'].includes(table)) {
      assert.equal(db.prepare(`${migrated} EXCEPT ${original} LIMIT 1`).get(), undefined, table + ' gained rows');
    }
    preserved[table] = db.prepare(`SELECT COUNT(*) AS count FROM incumbent.${table}`).get().count;
  }
  assert.equal(db.prepare('PRAGMA quick_check').get().quick_check, 'ok');
  assert.equal(db.prepare('PRAGMA foreign_key_check').get(), undefined);
  const baseline = resolve(dirname(before), 'captures');
  const copy = resolve(dirname(after), 'captures');
  const files = root => readdirSync(root, { recursive: true }).filter(path => {
    const stat = lstatSync(join(root, path));
    assert.ok(stat.isFile() || stat.isDirectory(), 'Unexpected media file type');
    return stat.isFile();
  }).sort();
  const baselineFiles = files(baseline);
  assert.deepEqual(files(copy), baselineFiles, 'Capture directory inventory differs');
  const digest = async path => {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(path)) hash.update(chunk);
    return hash.digest('hex');
  };
  for (const path of baselineFiles) {
    assert.equal(await digest(join(copy, path)), await digest(join(baseline, path)), 'Capture bytes differ');
  }
  const knownFiles = new Set(baselineFiles);
  for (const { asset } of db.prepare('SELECT asset FROM captures').iterate()) {
    const path = resolve(copy, asset);
    assert.ok(path.startsWith(copy + sep) && knownFiles.has(relative(copy, path)) && relative(copy, path) === asset,
      'Missing or invalid referenced capture. Inspect snapshot privately.');
  }
  const { watermark } = db.prepare('SELECT MAX(stream_seq) AS watermark FROM audit_events').get();
  console.log(JSON.stringify({ preserved, captureFiles: baselineFiles.length, watermark }));
} finally {
  db.close();
}
