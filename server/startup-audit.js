import { DatabaseSync } from 'node:sqlite';
import { seedFounders } from './characters.js';
import { AUDIT_SCHEMA, openEventLog, sqliteTransaction } from './event-log.js';
import { bindPreviewScope } from './preview-chair.js';
import { ADD_CAPTURE_AUTHOR, DOMAIN_SCHEMA, LEGACY_CAPTURES, LIVE_SCHEMA, LEGACY_TRANSMISSION_SCHEMA, PREVIEW_SCHEMA, PROFILE_SCHEMA, PROFILE_STARTUP_VERSION, STARTUP_VERSION, TRANSMISSION_SCHEMA, TRANSMISSION_WORLD } from './startup-schema.js';

const LEDGER_SCHEMA = `
  CREATE TABLE startup_migrations (
    run INTEGER PRIMARY KEY CHECK (run > 0),
    version INTEGER NOT NULL CHECK (version > 0),
    system_actor TEXT NOT NULL,
    first_seq INTEGER NOT NULL CHECK (first_seq > 0),
    last_seq INTEGER NOT NULL CHECK (last_seq >= first_seq)
  ) STRICT;
`;

const normalize = sql => sql.trim().replace(/\s+/g, ' ').replace(/\s*([(),])\s*/g, '$1').replace(/;$/, '');

function knownSchema(profileMode, transmission, live) {
  const reference = new DatabaseSync(':memory:');
  try {
    reference.exec(LEGACY_CAPTURES);
    const legacy = reference.prepare("SELECT sql FROM sqlite_schema WHERE name = 'captures'").get().sql;
    reference.exec(ADD_CAPTURE_AUTHOR);
    for (const ddl of Object.values(DOMAIN_SCHEMA)) reference.exec(ddl);
    reference.exec(PREVIEW_SCHEMA + AUDIT_SCHEMA + LEDGER_SCHEMA);
    if (profileMode) for (const ddl of Object.values(PROFILE_SCHEMA)) reference.exec(ddl);
    if (transmission && profileMode) reference.exec(TRANSMISSION_SCHEMA);
    if (profileMode && live) for (const ddl of Object.values(LIVE_SCHEMA)) reference.exec(ddl);
    const objects = reference.prepare('SELECT name, sql FROM sqlite_schema WHERE sql IS NOT NULL').all();
    return { legacy: normalize(legacy), objects };
  } finally {
    reference.close();
  }
}

const systemId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function startupActorConfig(env, preview) {
  if (env.COMMONS_AUDITED_STARTUP !== '1') return null;
  if (!preview || !systemId.test(env.COMMONS_STARTUP_SYSTEM_ACTOR_ID)) {
    throw new Error('Audited startup requires authenticated review mode and a configured system UUID v4.');
  }
  return env.COMMONS_STARTUP_SYSTEM_ACTOR_ID;
}

export function hasStartupLedger(db) {
  return Boolean(db.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'startup_migrations'").get());
}

function inspectSchema(db, profileMode, transmission, live) {
  const { legacy, objects } = knownSchema(profileMode, transmission, live);
  const catalog = new Map(db.prepare('SELECT name, sql FROM sqlite_schema WHERE sql IS NOT NULL').all()
    .map(row => [row.name, row]));
  const schema = Object.fromEntries(objects.map(({ name, sql }) => {
    const actual = catalog.get(name)?.sql;
    if (!actual) return [name, 'missing'];
    if (normalize(actual) === normalize(sql)) return [name, 'known'];
    if (name === 'captures' && normalize(actual) === legacy) return [name, 'legacy'];
    if (name === 'review_transmission' && normalize(actual) === normalize(LEGACY_TRANSMISSION_SCHEMA)) return [name, 'previous_transmission'];
    return [name, 'incompatible'];
  }));
  // Unknown objects can change write semantics or indicate a different database.
  const unexpected = [...catalog.keys()].filter(name => !name.startsWith('sqlite_') && !Object.hasOwn(schema, name)).length;
  return { schema, unexpected };
}

function streamSummary(db, config) {
  const { worldId, environmentId, streamId } = config;
  return db.prepare(`
    SELECT COUNT(*) AS total, COUNT(scoped_seq) AS scoped, COALESCE(MAX(scoped_seq), 0) AS watermark
    FROM (SELECT CASE WHEN world_id = ? AND environment_id = ? AND stream_id = ?
      THEN stream_seq END AS scoped_seq FROM audit_events)
  `).get(worldId, environmentId, streamId);
}

function readScope(db) {
  return db.prepare('SELECT config FROM preview_chair_scope WHERE id = 1').get()?.config;
}

function systemActorCollision(db, actorId) {
  return Boolean(db.prepare('SELECT 1 FROM preview_chair_actors WHERE actor_id = ?').get(actorId));
}

function ledgerSummary(db, actorId, watermark, version) {
  const { runs, invalid } = db.prepare(`
    WITH ordered AS (
      SELECT *, LAG(last_seq, 1, 0) OVER (ORDER BY run) AS prior,
        LAG(version, 1, 1) OVER (ORDER BY run) AS prior_version,
        ROW_NUMBER() OVER (ORDER BY run) AS expected FROM startup_migrations
    )
    SELECT COUNT(*) AS runs, COALESCE(SUM(run != expected OR version NOT BETWEEN 1 AND ? OR version < prior_version
      OR system_actor != ? OR first_seq <= prior OR last_seq > ?), 0) AS invalid FROM ordered
  `).get(version, actorId, watermark);
  const { mismatches } = db.prepare(`
    SELECT COUNT(*) AS mismatches FROM startup_migrations AS m
    WHERE NOT EXISTS (
      SELECT 1 FROM audit_events AS e WHERE e.stream_seq BETWEEN m.first_seq AND m.last_seq
      GROUP BY e.transaction_id HAVING COUNT(*) = m.last_seq - m.first_seq + 1
        AND MIN(e.actor_kind = 'system' AND e.actor_id = m.system_actor
          AND substr(e.type, 1, 8) = 'startup.' AND json_extract(e.payload, '$.version') = m.version
          AND e.ordinal = e.stream_seq - m.first_seq) = 1
        AND SUM(e.type = 'startup.coverage_started' AND e.ordinal = 0) = (m.run = 1)
    )
  `).get();
  const { unledgered } = db.prepare(`
    SELECT COUNT(*) AS unledgered FROM audit_events AS e WHERE substr(e.type, 1, 8) = 'startup.'
    AND NOT EXISTS (SELECT 1 FROM startup_migrations AS m WHERE e.stream_seq BETWEEN m.first_seq AND m.last_seq)
  `).get();
  const bounds = db.prepare('SELECT MIN(version) AS firstVersion, MAX(version) AS lastVersion FROM startup_migrations').get();
  const coverageStartsAt = db.prepare('SELECT first_seq FROM startup_migrations WHERE run = 1').get()?.first_seq ?? null;
  return { ...bounds, runs, coverageStartsAt, consistent: runs > 0 && bounds.lastVersion === version && !invalid && !mismatches && !unledgered };
}

const validStream = stream => stream && stream.total === stream.scoped && stream.scoped === stream.watermark;

function domainState(db, schema) {
  const chairSeedPresent = schema.chair === 'known' && Boolean(db.prepare('SELECT 1 FROM chair WHERE id = 1').get());
  const aliasesPresent = schema.provisional_players === 'known' &&
    db.prepare("SELECT COUNT(*) AS count FROM provisional_players WHERE id IN ('steve', 'james')").get().count === 2;
  let orphanedBindings = null;
  if (schema.provisional_players === 'known') {
    const missingCharacter = schema.characters === 'known'
      ? 'AND NOT EXISTS (SELECT 1 FROM characters AS c WHERE c.owner = p.owner AND c.slot = 0)'
      : '';
    orphanedBindings = db.prepare(`SELECT COUNT(*) AS count FROM provisional_players AS p
      WHERE owner IS NOT NULL ${missingCharacter}`).get().count;
  }
  return { chairSeedPresent, aliasesPresent, orphanedBindings };
}

export function auditStartup(db, config, actorId, profileMode = false, live = false) {
  if (!config || !systemId.test(actorId)) throw new Error('Invalid system startup context.');
  return sqliteTransaction(db, () => {
    const { user_version } = db.prepare('PRAGMA user_version').get();
    const version = user_version === 2 ? PROFILE_STARTUP_VERSION : STARTUP_VERSION;
    const migrating = profileMode && user_version === 0;
    const { schema, unexpected } = inspectSchema(db, user_version === 2, config.worldId === TRANSMISSION_WORLD, config.environmentId === 'live');
    const adopted = schema.startup_migrations !== 'missing';
    const shapes = Object.values(schema);
    if ((user_version !== 0 && !(profileMode && user_version === 2 && adopted)) || unexpected || shapes.includes('incompatible') || (adopted && shapes.some(shape => !['known', 'previous_transmission'].includes(shape)))) {
      throw new Error('Unsupported startup schema.');
    }
    if (user_version === 2 && db.prepare('PRAGMA foreign_key_check').get()) {
      throw new Error('Inconsistent review profile references.');
    }
    const hasPreview = ['preview_chair_scope', 'preview_chair_actors', 'audit_events']
      .some(name => schema[name] !== 'missing');
    if (hasPreview && (schema.preview_chair_scope !== 'known' || readScope(db) !== JSON.stringify(config))) {
      throw new Error('Audited startup scope does not match the review database.');
    }
    if (hasPreview && ['preview_chair_actors', 'audit_events', 'audit_request', 'audit_events_no_update',
      'audit_events_no_delete', 'audit_events_no_replace'].some(name => schema[name] !== 'known')) {
      throw new Error('Incomplete review audit bookkeeping.');
    }
    const stream = hasPreview ? streamSummary(db, config) : { watermark: 0, total: 0, scoped: 0 };
    if (!validStream(stream)) throw new Error('Inconsistent review audit stream.');
    if (adopted && !ledgerSummary(db, actorId, stream.watermark, version).consistent) {
      throw new Error('Invalid startup migration history or system actor binding.');
    }
    if (!adopted && hasPreview && db.prepare("SELECT 1 FROM audit_events WHERE type GLOB 'startup.*' LIMIT 1").get()) {
      throw new Error('Startup audit events exist without their migration ledger.');
    }
    if (hasPreview && systemActorCollision(db, actorId)) {
      throw new Error('System actor is already assigned to a participant.');
    }

    const state = domainState(db, schema);
    if (state.orphanedBindings || (adopted && (!state.chairSeedPresent || !state.aliasesPresent))) {
      throw new Error('Inconsistent startup seed or binding state.');
    }
    const changes = [];
    if (!adopted) {
      const baseline = shapes.every(shape => shape === 'missing') ? 'fresh' : 'legacy_adoption';
      changes.push({ kind: 'coverage_started', baseline });
      db.exec(LEDGER_SCHEMA);
    }
    if (!hasPreview) bindPreviewScope(db, config);
    const log = openEventLog(db, config);
    for (const [object, ddl] of Object.entries(DOMAIN_SCHEMA)) {
      if (schema[object] !== 'missing') continue;
      db.exec(ddl);
      changes.push({ kind: 'schema_created', object });
    }
    if (schema.captures === 'legacy') {
      db.exec(ADD_CAPTURE_AUTHOR);
      changes.push({ kind: 'capture_author_added' });
    }
    if (!state.chairSeedPresent) {
      db.exec('INSERT INTO chair VALUES (1, 1.9, 1.7, 0)');
      changes.push({ kind: 'chair_seeded' });
    }
    seedFounders(db, change => changes.push(change), profileMode, live);
    if (migrating) {
      for (const [object, ddl] of Object.entries(PROFILE_SCHEMA)) {
        db.exec(ddl);
        changes.push({ kind: 'schema_created', object });
      }
      // Live adopts poses from the incumbent Hall. Review requires an already pinned Hall scope.
      if (live || (hasPreview && ['hall', 'founding-hall'].includes(config.roomId))) {
        const { changes: count } = db.prepare(`INSERT INTO room_spawns
          SELECT id, ?, ?, x, z, yaw, ? FROM characters
          WHERE x IS NOT NULL AND z IS NOT NULL AND yaw IS NOT NULL`).run(config.roomId, config.roomRevision, Number(live));
        if (count) changes.push({ ...config, kind: 'hall_poses_adopted', count });
      }
      if (config.worldId === TRANSMISSION_WORLD) {
        db.exec(TRANSMISSION_SCHEMA);
        changes.push({ kind: 'schema_created', object: 'review_transmission' });
      }
      if (live) {
        for (const [object, ddl] of Object.entries(LIVE_SCHEMA)) {
          db.exec(ddl);
          changes.push({ kind: 'schema_created', object });
        }
      }
      db.exec('PRAGMA user_version = 2');
    }
    if (schema.review_transmission === 'previous_transmission') {
      db.exec(`ALTER TABLE review_transmission RENAME TO previous_transmission;
        ${TRANSMISSION_SCHEMA}
        INSERT INTO review_transmission SELECT * FROM previous_transmission;
        DROP TABLE previous_transmission;`);
      changes.push({ kind: 'transmission_variants_added' });
    }
    if (profileMode) {
      const defaults = db.prepare(`INSERT INTO player_accents
        SELECT c.id, ? FROM characters c JOIN provisional_players p ON p.owner = c.owner
        WHERE p.id = ? AND c.slot = 0 ON CONFLICT (character_id) DO NOTHING RETURNING character_id`);
      for (const [alias, accent] of [['james', '#ef78ad'], ['steve', '#39b8ae']]) {
        const initialized = defaults.get(accent, alias);
        if (initialized) changes.push({ kind: 'founder_accent_initialized', characterId: initialized.character_id, accent });
      }
    }
    if (changes.length) {
      const nextVersion = profileMode ? PROFILE_STARTUP_VERSION : STARTUP_VERSION;
      const { first, last } = log.recordStartup({ actorId, version: nextVersion }, changes);
      db.prepare(`INSERT INTO startup_migrations (run, version, system_actor, first_seq, last_seq)
        SELECT COALESCE(MAX(run), 0) + 1, ?, ?, ?, ? FROM startup_migrations`).run(nextVersion, actorId, first, last);
    }
    return log;
  });
}

// Call inside a read transaction on an operator-controlled database handle.
export function startupReport(db, config, actorId) {
  const integrity = db.prepare('PRAGMA quick_check(1)').get()?.quick_check === 'ok';
  const { user_version: userVersion } = db.prepare('PRAGMA user_version').get();
  const version = userVersion === 2 ? PROFILE_STARTUP_VERSION : STARTUP_VERSION;
  const { schema, unexpected } = inspectSchema(db, userVersion === 2, config.worldId === TRANSMISSION_WORLD, config.environmentId === 'live');
  const referencesValid = userVersion !== 2 || (Object.keys(PROFILE_SCHEMA).every(key => schema[key] === 'known') &&
    db.prepare('PRAGMA foreign_key_check').get() === undefined);
  const scopeMatches = schema.preview_chair_scope === 'known' && readScope(db) === JSON.stringify(config);
  const stream = schema.audit_events === 'known' && scopeMatches ? streamSummary(db, config) : null;
  const ledger = schema.startup_migrations === 'known' && stream
    ? ledgerSummary(db, actorId, stream.watermark, version) : null;
  const actorCollision = schema.preview_chair_actors === 'known' && systemActorCollision(db, actorId);
  const state = domainState(db, schema);
  const consistent = integrity && referencesValid && [0, 2].includes(userVersion) && Object.values(schema).every(shape => ['known', 'previous_transmission'].includes(shape)) && !unexpected &&
    scopeMatches && validStream(stream) && Boolean(ledger?.consistent) && !actorCollision &&
    state.chairSeedPresent && state.aliasesPresent && state.orphanedBindings === 0;
  return { consistent, integrity, userVersion, schema, unexpected, scopeMatches, stream, ledger, actorCollision, ...state };
}
