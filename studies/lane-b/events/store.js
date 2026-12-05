import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { advance, begin, validate } from '../../../server/side-study/experience-model.js';

const step = (id, kind, extra) => ({ id, kind, ...extra });
const variants = Object.fromEntries(['a', 'b', 'c', 'd', 'generic'].map(variant => [variant, [
  step(`objective-${variant}`, 'objective'),
  step('response', 'response'),
  step('award', 'award', { entitlement: 'lane-b-fixture-token' }),
]]));
const required = { id: 'lane-b-required', version: 1, required: true, availability: 'permanent', variants };
const optional = {
  id: 'lane-b-optional', version: 1, required: false, availability: 'timed',
  variants: { generic: [step('objective', 'objective')] },
};
const catalog = new Map([
  ['lane-b-start', [required, { start: 100, end: null }]],
  ['lane-b-catch-up', [required, { start: 200, end: null }]],
  ['lane-b-window', [optional, { start: 100, end: 200 }]],
]);
const roster = new Map([
  ['fixture-a', 'a'], ['fixture-b', 'b'], ['fixture-c', 'c'], ['fixture-d', 'd'], ['fixture-new', null],
]);
const pin = createHash('sha256').update(JSON.stringify([[...catalog], [...roster]])).digest('hex');

export function openFixture(filename, clock = Date.now) {
  const db = new DatabaseSync(filename);
  try {
    db.exec(`
      PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS fixture_pin (pin TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS runs (
        occurrence TEXT, actor TEXT, state TEXT NOT NULL, PRIMARY KEY (occurrence, actor)
      );
      CREATE TABLE IF NOT EXISTS requests (
        occurrence TEXT, actor TEXT, request TEXT, input TEXT NOT NULL, result TEXT NOT NULL,
        PRIMARY KEY (occurrence, actor, request)
      );
      CREATE TABLE IF NOT EXISTS audit (
        occurrence TEXT, actor TEXT, revision INTEGER, state TEXT NOT NULL, at INTEGER NOT NULL,
        provenance TEXT, source_id TEXT, PRIMARY KEY (occurrence, actor, revision)
      );
      CREATE TABLE IF NOT EXISTS awards (key TEXT PRIMARY KEY, occurrence TEXT NOT NULL);
    `);
    transaction(() => {
      const stored = db.prepare('SELECT pin FROM fixture_pin').get();
      if (stored && stored.pin !== pin) throw new Error('fixture_pin_changed');
      if (!stored) db.prepare('INSERT INTO fixture_pin VALUES (?)').run(pin);
    });
  } catch (error) {
    db.close();
    throw error;
  }

  function transaction(work) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function entry(characterId, occurrenceId) {
    if (!roster.has(characterId)) throw new Error('not_eligible');
    if (!catalog.has(occurrenceId)) throw new Error('unknown_occurrence');
    const [definition, window] = catalog.get(occurrenceId);
    const occurrence = { id: occurrenceId, definitionPin: validate(definition), ...window };
    const row = db.prepare('SELECT state FROM runs WHERE occurrence=? AND actor=?').get(occurrenceId, characterId);
    const now = clock();
    if (!Number.isSafeInteger(now) || now < 0) throw new Error('bad_clock');
    return {
      definition, occurrence, prior: row ? JSON.parse(row.state) : null,
      context: { characterId, eligible: true, authorizedVariant: roster.get(characterId), now },
    };
  }

  function save(run, now, response = {}) {
    const { occurrenceId, characterId, revision, status } = run;
    db.prepare(`INSERT INTO runs VALUES (?, ?, ?)
      ON CONFLICT (occurrence, actor) DO UPDATE SET state=excluded.state`)
      .run(occurrenceId, characterId, JSON.stringify(run));
    db.prepare('INSERT INTO audit VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(occurrenceId, characterId, revision, status, now, response.provenance ?? null, response.sourceId ?? null);
  }

  function expire({ definition, occurrence, prior, context }) {
    if (prior?.status !== 'active' || occurrence.end === null || context.now < occurrence.end) return prior;
    const { run } = advance(definition, occurrence, prior, context, {});
    save(run, context.now);
    return run;
  }

  function read(characterId, occurrenceId) {
    return transaction(() => expire(entry(characterId, occurrenceId)));
  }

  // This fixture API receives actor, clock and completion evidence from trusted test code.
  function apply({ characterId, occurrenceId, requestId, action, evidence = {} }) {
    if (typeof requestId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(requestId)) throw new Error('bad_request');
    const { revision, stepId, verified, kind, provenance, sourceId } = evidence;
    const input = JSON.stringify([action, revision, stepId, verified, kind, provenance, sourceId]);
    return transaction(() => {
      const { definition, occurrence, prior, context } = entry(characterId, occurrenceId);
      const args = [occurrenceId, characterId, requestId];
      const replay = db.prepare('SELECT input, result FROM requests WHERE occurrence=? AND actor=? AND request=?').get(...args);
      if (replay) {
        if (replay.input !== input) throw new Error('request_conflict');
        return JSON.parse(replay.result);
      }

      let run = prior;
      let granted = [];
      if (action === 'start') {
        if (run) {
          run = expire({ definition, occurrence, prior, context });
        } else {
          run = begin(definition, occurrence, context);
          save(run, context.now);
        }
      } else if (action === 'advance' && prior) {
        const next = advance(definition, occurrence, prior, context, evidence);
        run = next.run;
        let response;
        if (kind === 'response' && run.status !== 'expired') {
          if (typeof sourceId !== 'string' || !/^fixture-[a-z0-9-]{1,48}$/.test(sourceId)) throw new Error('bad_source_id');
          response = { provenance, sourceId };
        }
        save(run, context.now, response);
        const award = db.prepare('INSERT INTO awards VALUES (?, ?) ON CONFLICT (key) DO NOTHING');
        granted = next.intents.filter(intent => award.run(intent.key, occurrenceId).changes === 1);
      } else {
        throw new Error('bad_action');
      }

      const result = { run, granted };
      db.prepare('INSERT INTO requests VALUES (?, ?, ?, ?, ?)').run(...args, input, JSON.stringify(result));
      return result;
    });
  }

  return { apply, read, close: () => db.close() };
}
