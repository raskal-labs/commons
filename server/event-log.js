import { DOMAIN_SCHEMA, LIVE_SCHEMA, PROFILE_SCHEMA, PROFILE_STARTUP_VERSION, STARTUP_VERSION } from './startup-schema.js';
import { createHash, randomUUID } from 'node:crypto';
import { validateId, validatePlacementIntent, validateTransform } from './contracts.js';

const MAX_BATCH = 32;
const MAX_PAGE = 100;
export const CHAT_RETENTION_BATCH = 100;
export const CAPTURE_LIMIT = 8 * 1024 * 1024;
export const CAPTURE_MODES = Object.freeze(['player', 'selfie', 'debug', 'tripod']);
export const CAPTURE_KINDS = Object.freeze(['photo', 'bug', 'idea', 'lore']);
export const CAPTURE_STATUSES = Object.freeze(['Mentioned', 'In Progress', 'Verified']);

function captureStatus(status) {
  if (!CAPTURE_STATUSES.includes(status)) throw new TypeError('Invalid capture status');
  return status;
}

function chatRowId(id) {
  if (typeof id !== 'bigint') throw new TypeError('Invalid chat row ID');
  return id.toString();
}

const fingerprintFor = value => createHash('sha256').update(JSON.stringify([1, value])).digest('hex');

function outfitOf({ model, palette }) {
  validateId('asset', model);
  if (!Number.isSafeInteger(palette)) throw new TypeError('Invalid character palette');
  return { model, palette };
}

function poseOf({ x, z, yaw }, persisted = false) {
  if (![x, z, yaw].every(value => Number.isFinite(value) || (persisted && value === null))) {
    throw new TypeError('Invalid character pose');
  }
  return { x, z, yaw };
}

function copyTransform(transform) {
  validateTransform(transform);
  const { position, rotationRadians, scale } = transform;
  return Object.fromEntries(Object.entries({ position, rotationRadians, scale }).map(([key, vector]) => {
    const copy = Array.from(vector);
    if (!copy.every(Number.isFinite)) throw new TypeError('Invalid transform coordinates');
    return [key, copy];
  }));
}

function reject(code) {
  throw Object.assign(new Error(code), { code });
}

export const AUDIT_SCHEMA = `
    CREATE TABLE IF NOT EXISTS audit_events (
      event_id TEXT PRIMARY KEY NOT NULL,
      world_id TEXT NOT NULL, environment_id TEXT NOT NULL, stream_id TEXT NOT NULL,
      stream_seq INTEGER NOT NULL CHECK (stream_seq > 0),
      actor_kind TEXT NOT NULL, actor_id TEXT NOT NULL,
      type TEXT NOT NULL, schema_version INTEGER NOT NULL,
      class TEXT NOT NULL, visibility TEXT NOT NULL,
      occurred_at TEXT NOT NULL, recorded_at TEXT NOT NULL,
      transaction_id TEXT NOT NULL, correlation_id TEXT NOT NULL,
      request_id TEXT NOT NULL, fingerprint TEXT NOT NULL,
      ordinal INTEGER NOT NULL CHECK (ordinal >= 0),
      payload TEXT NOT NULL,
      UNIQUE (world_id, environment_id, stream_id, stream_seq),
      UNIQUE (transaction_id, ordinal)
    ) STRICT;
    CREATE UNIQUE INDEX IF NOT EXISTS audit_request ON audit_events
      (world_id, environment_id, actor_kind, actor_id, type, request_id) WHERE ordinal = 0;
    CREATE TRIGGER IF NOT EXISTS audit_events_no_update BEFORE UPDATE ON audit_events
      BEGIN SELECT RAISE(ABORT, 'Audit events are append-only'); END;
    CREATE TRIGGER IF NOT EXISTS audit_events_no_delete BEFORE DELETE ON audit_events
      BEGIN SELECT RAISE(ABORT, 'Audit events are append-only'); END;
    -- REPLACE can delete conflicting rows without firing delete triggers.
    CREATE TRIGGER IF NOT EXISTS audit_events_no_replace BEFORE INSERT ON audit_events
      WHEN EXISTS (SELECT 1 FROM audit_events WHERE event_id = NEW.event_id)
        OR EXISTS (SELECT 1 FROM audit_events WHERE world_id = NEW.world_id
          AND environment_id = NEW.environment_id AND stream_id = NEW.stream_id AND stream_seq = NEW.stream_seq)
        OR EXISTS (SELECT 1 FROM audit_events WHERE transaction_id = NEW.transaction_id AND ordinal = NEW.ordinal)
        OR (NEW.ordinal = 0 AND EXISTS (SELECT 1 FROM audit_events WHERE ordinal = 0
          AND world_id = NEW.world_id AND environment_id = NEW.environment_id
          AND actor_kind = NEW.actor_kind AND actor_id = NEW.actor_id AND type = NEW.type
          AND request_id = NEW.request_id))
      BEGIN SELECT RAISE(ABORT, 'Audit events are append-only'); END;
  `;

export function sqliteTransaction(db, operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const value = operation();
    db.exec('COMMIT');
    return value;
  } catch (error) {
    // A SQLite ROLLBACK conflict may already have ended the transaction.
    if (db.isTransaction) db.exec('ROLLBACK');
    throw error;
  }
}

const startupTypes = new Set([
  'capture_author_added', 'chair_seeded', 'alias_seeded',
  'founder_created', 'founder_appearance_replaced', 'founder_bound',
]);

export function validAccent(value) {
  return typeof value === 'string' && value.length === 7 && /^#[0-9a-f]{6}$/.test(value);
}

function startupEvent(version, { kind, object, baseline, characterId, count, roomId, roomRevision, accent }) {
  if (![STARTUP_VERSION, PROFILE_STARTUP_VERSION].includes(version)) throw new Error('Unknown startup version.');
  const payload = { version };
  if (kind === 'coverage_started') {
    if (!['fresh', 'legacy_adoption'].includes(baseline)) throw new Error('Invalid startup baseline.');
    Object.assign(payload, { baseline, priorStartupCoverage: baseline === 'fresh' ? 'none' : 'unknown' });
  } else if (kind === 'schema_created') {
    if (!Object.hasOwn(DOMAIN_SCHEMA, object) &&
        !(version === PROFILE_STARTUP_VERSION && (Object.hasOwn(PROFILE_SCHEMA, object) || Object.hasOwn(LIVE_SCHEMA, object) || object === 'review_transmission'))) throw new Error('Unknown startup schema object.');
    payload.object = object;
  } else if (version === PROFILE_STARTUP_VERSION && kind === 'transmission_variants_added') {
    payload.object = 'review_transmission';
  } else if (version === PROFILE_STARTUP_VERSION && kind === 'hall_poses_adopted') {
    if (!Number.isSafeInteger(count) || count < 1) throw new Error('Invalid adopted pose count.');
    Object.assign(payload, { count, roomId: validateId('room', roomId), roomRevision: validateId('session', roomRevision) });
  } else if (version === PROFILE_STARTUP_VERSION && kind === 'founder_accent_initialized') {
    if (!validAccent(accent)) throw new Error('Invalid founder accent.');
    Object.assign(payload, { characterId: validateId('character', characterId), accent });
  } else {
    if (!startupTypes.has(kind)) throw new Error('Unknown startup operation.');
    if (kind.startsWith('founder_')) payload.characterId = validateId('character', characterId);
  }
  return { type: 'startup.' + kind, payload };
}

// Internal API. Context and state callbacks come from the authority, never from the wire.
export function openEventLog(db, { worldId, environmentId, streamId }) {
  const scope = [
    validateId('world', worldId), validateId('environment', environmentId),
    validateId('session', streamId),
  ];
  db.exec(AUDIT_SCHEMA);
  const watermark = db.prepare(`SELECT COALESCE(MAX(stream_seq), 0) AS seq FROM audit_events
    WHERE world_id = ? AND environment_id = ? AND stream_id = ?`);
  const page = db.prepare(`SELECT * FROM audit_events
    WHERE world_id = ? AND environment_id = ? AND stream_id = ? AND stream_seq > ?
    ORDER BY stream_seq LIMIT ?`);
  const request = db.prepare(`SELECT transaction_id, fingerprint FROM audit_events
    WHERE world_id = ? AND environment_id = ? AND actor_kind = ? AND actor_id = ?
      AND type = 'placement.updated' AND request_id = ? AND ordinal = 0`);
  const transaction = db.prepare('SELECT payload FROM audit_events WHERE transaction_id = ? ORDER BY ordinal');
  const insert = db.prepare(`INSERT INTO audit_events
    (event_id, world_id, environment_id, stream_id, stream_seq, actor_kind, actor_id, type,
     schema_version, class, visibility, occurred_at, recorded_at, transaction_id, correlation_id,
     request_id, fingerprint, ordinal, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'internal', ?, ?, ?, ?, ?, ?, ?, ?)`);

  const transact = operation => sqliteTransaction(db, operation);

  function writer(actorKind, actorId, requestId, correlationId, fingerprint, count) {
    const transactionId = randomUUID();
    let seq = watermark.get(...scope).seq;
    if (!Number.isSafeInteger(seq + count)) throw new RangeError('Audit sequence exhausted');
    return (type, ordinal, payload, writeState) => {
      if (!Number.isSafeInteger(seq + 1)) throw new RangeError('Audit sequence exhausted');
      const encoded = JSON.stringify(payload);
      const occurredAt = new Date().toISOString();
      if (writeState && writeState() !== 1) reject('state_write_failed');
      insert.run(randomUUID(), ...scope, ++seq, actorKind, actorId, type,
        type === 'startup.coverage_started' ? 'coverage' : 'mutation',
        occurredAt, new Date().toISOString(), transactionId, correlationId, requestId, fingerprint, ordinal, encoded);
      return encoded;
    };
  }

  function participantRoom({ actorId, roomId, roomRevision }) {
    validateId('actor', actorId);
    return { roomId: validateId('room', roomId), roomRevision: validateId('session', roomRevision) };
  }

  function writeParticipant(actorId, type, payload, writeState) {
    const operationId = randomUUID();
    const append = writer('participant', actorId, operationId, operationId, fingerprintFor(payload), 1);
    append(type, 0, payload, writeState);
  }

  function savePose(context, characterId, pose, { readState, writeState }) {
    const room = participantRoom(context);
    validateId('character', characterId);
    const after = poseOf(pose);
    const current = readState();
    if (!current || current.id !== characterId) reject('state_write_failed');
    const before = poseOf(current, true);
    if (before.x === after.x && before.z === after.z && before.yaw === after.yaw) return;
    writeParticipant(context.actorId, 'character.pose_saved', { ...room, characterId, before, after },
      () => writeState(after));
  }

  // The command result can be projected separately from private audit rows.
  const result = ({ roomId, roomRevision, placementId, after: { revision, transform } }) =>
    ({ roomId, roomRevision, placementId, revision, transform });

  return {
    // The startup coordinator owns the transaction that also writes the migration ledger.
    recordStartup({ actorId, version }, changes) {
      if (!changes.length || changes.length > MAX_BATCH) throw new RangeError('Invalid startup batch.');
      if (!db.isTransaction) throw new Error('Startup audit requires a transaction.');
      validateId('actor', actorId);
      const operationId = randomUUID();
      const events = changes.map(change => startupEvent(version, change));
      const append = writer('system', actorId, operationId, operationId, fingerprintFor(events), events.length);
      const first = watermark.get(...scope).seq + 1;
      events.forEach(({ type, payload }, ordinal) => append(type, ordinal, payload));
      return { first, last: watermark.get(...scope).seq };
    },
    watermark: () => watermark.get(...scope).seq,
    read({ after = 0, limit = MAX_PAGE } = {}) {
      if (!Number.isSafeInteger(after) || after < 0 || !Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE) {
        throw new RangeError('Invalid audit page');
      }
      return page.all(...scope, after, limit).map(row => ({ ...row, payload: JSON.parse(row.payload) }));
    },
    commitPlacements({ actorId, actorKind, requestId, correlationId }, intents, { readState, writeState }) {
      validateId('actor', actorId);
      validateId('session', requestId);
      validateId('session', correlationId);
      if (!['participant', 'system', 'admin'].includes(actorKind)) throw new TypeError('Invalid actor kind');
      if (!Array.isArray(intents) || intents.length < 1 || intents.length > MAX_BATCH) {
        throw new RangeError('Invalid placement batch');
      }
      const changes = Array.from(intents, intent => {
        validatePlacementIntent(intent);
        if (intent.worldId !== worldId || intent.requestId !== requestId) throw new TypeError('Intent scope mismatch');
        const { roomId, roomRevision, placementId, expectedRevision } = intent;
        if (expectedRevision === Number.MAX_SAFE_INTEGER) throw new RangeError('Placement revision exhausted');
        return { roomId, roomRevision, placementId, expectedRevision, transform: copyTransform(intent.transform) };
      });
      if (new Set(changes.map(change => change.placementId)).size !== changes.length) {
        throw new TypeError('Duplicate placement in batch');
      }
      const fingerprint = fingerprintFor(changes);
      return transact(() => {
        const prior = request.get(worldId, environmentId, actorKind, actorId, requestId);
        if (prior) {
          if (prior.fingerprint !== fingerprint) reject('idempotency_conflict');
          return transaction.all(prior.transaction_id).map(row => result(JSON.parse(row.payload)));
        }

        const append = writer(actorKind, actorId, requestId, correlationId, fingerprint, changes.length);
        return changes.map((change, ordinal) => {
          const { roomId, roomRevision, placementId, expectedRevision, transform } = change;
          const current = readState(change);
          if (current?.revision !== expectedRevision || current.roomRevision !== roomRevision) reject('stale_revision');
          const before = { revision: expectedRevision, transform: copyTransform(current.transform) };
          const after = { revision: expectedRevision + 1, transform };
          const payload = { roomId, roomRevision, placementId, before, after };
          const encoded = append('placement.updated', ordinal, payload, () => writeState(change, after));
          return result(JSON.parse(encoded));
        });
      });
    },

    commitChat(context, { insertState, trimBatch }) {
      const room = participantRoom(context);
      return transact(() => {
        const payload = { ...room, rowId: chatRowId(insertState().id) };
        const operationId = randomUUID();
        const append = writer('participant', context.actorId, operationId, operationId, fingerprintFor(payload), 1);
        append('chat.created', 0, payload);
        for (let ordinal = 1; ; ordinal++) {
          const rows = trimBatch();
          if (!rows.length) break;
          if (rows.length > CHAT_RETENTION_BATCH) throw new RangeError('Invalid chat retention batch');
          const rowIds = rows.map(row => row.id).sort((a, b) => a < b ? -1 : Number(a > b)).map(chatRowId);
          // These deletions are caused by the participant insert in the same operation.
          append('chat.retention_deleted', ordinal, { ...room, rowIds, count: rowIds.length });
        }
      });
    },

    commitCaptureCreation(context, { id, mode, kind, chairRevision, byteCount, sha256 }, writeState) {
      const room = participantRoom(context);
      const captureId = validateId('character', id);
      if (!CAPTURE_MODES.includes(mode) || !CAPTURE_KINDS.includes(kind) ||
          !Number.isSafeInteger(chairRevision) || chairRevision < 0 ||
          !Number.isSafeInteger(byteCount) || byteCount < 1 || byteCount > CAPTURE_LIMIT ||
          typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256)) {
        throw new TypeError('Invalid capture provenance');
      }
      const payload = { ...room, captureId, mode, kind, status: 'Mentioned', chairRevision, byteCount, sha256 };
      return transact(() => writeParticipant(context.actorId, 'capture.created', payload, writeState));
    },

    commitCaptureUpdate(context, id, { readChange, writeState }) {
      const room = participantRoom(context);
      const captureId = validateId('character', id);
      return transact(() => {
        const { noteChanged, before, after } = readChange();
        if (!noteChanged && before === after) return;
        const payload = { ...room, captureId, noteChanged };
        if (before !== after) payload.status = { before: captureStatus(before), after: captureStatus(after) };
        writeParticipant(context.actorId, 'capture.updated', payload, writeState);
      });
    },

    commitCharacterProfile(context, { id, name, outfit, defaultOutfit }, { readState, createState, editState, enterRoom }) {
      const room = participantRoom(context);
      return transact(() => {
        const current = readState();
        const characterId = validateId('character', current?.id ?? id);
        const after = outfitOf(outfit ?? current ?? defaultOutfit);
        const target = { ...room, characterId };
        const enter = () => {
          if (enterRoom && !enterRoom.read(characterId)?.visited) {
            writeParticipant(context.actorId, 'character.room_entered', target, () => enterRoom.enter(characterId));
          }
          return readState();
        };
        if (!current) {
          writeParticipant(context.actorId, 'character.created', { ...target, appearance: after },
            () => createState(characterId, name, after));
          return enter();
        }

        const before = outfitOf(current);
        const changedFields = [];
        if (current.name !== name) changedFields.push('name');
        if (before.model !== after.model) changedFields.push('model');
        if (before.palette !== after.palette) changedFields.push('palette');
        if (!changedFields.length) return enter();

        const payload = { ...target, changedFields };
        if (before.model !== after.model || before.palette !== after.palette) {
          payload.appearance = { before, after };
        }
        writeParticipant(context.actorId, 'character.updated', payload,
          () => editState(characterId, name, after));
        return enter();
      });
    },

    commitAccent(context, characterId, accent, { readState, writeState }) {
      const room = participantRoom(context);
      validateId('character', characterId);
      if (!validAccent(accent)) throw new TypeError('Invalid accent');
      return transact(() => {
        const current = readState();
        if (!current || current.id !== characterId) reject('state_write_failed');
        const before = current.accent;
        if (before === accent) return false;
        writeParticipant(context.actorId, 'character.accent_updated', { ...room, characterId, before, after: accent }, writeState);
        return true;
      });
    },

    commitCharacterPose(context, characterId, pose, state) {
      return transact(() => savePose(context, characterId, pose, state));
    },

    commitTransmission(context, characterId, operation) {
      const room = participantRoom(context);
      validateId('character', characterId);
      return transact(() => operation((type, fields, write) =>
        writeParticipant(context.actorId, type, { ...room, characterId, ...fields }, write)));
    },

    commitRoomChange(actorId, characterId, from, to, pendingPose, passage) {
      const source = participantRoom({ ...from.scope, actorId });
      const destination = participantRoom({ ...to.scope, actorId });
      validateId('character', characterId);
      return transact(() => {
        const spawn = passage ? passage.spawn : to.spawn(characterId);
        if (passage && !to.accepts(spawn)) reject('unsafe_arrival');
        if (pendingPose) {
          savePose({ ...source, actorId }, characterId, pendingPose, {
            readState: () => from.spawns.read(characterId),
            writeState: pose => from.spawns.save(characterId, pose),
          });
        }
        const firstRecordedEntry = !to.spawns.read(characterId)?.visited;
        if (firstRecordedEntry) {
          writeParticipant(actorId, 'character.room_entered', { ...destination, characterId },
            () => to.spawns.enter(characterId));
        }
        if (passage) {
          writeParticipant(actorId, 'transmission.arrived', { ...destination, characterId },
            passage.record);
          if (firstRecordedEntry && passage.recordCanonicalFirst) {
            writeParticipant(actorId, 'transmission.first_live_arrival', { ...destination, characterId });
          }
          if (to.spawns.save(characterId, spawn) !== 1) reject('state_write_failed');
        }
        writeParticipant(actorId, 'character.room_changed', { characterId, from: source, to: destination });
        return spawn;
      });
    },
  };
}
