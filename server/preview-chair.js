import { randomUUID } from 'node:crypto';
import { validateId } from './contracts.js';
import { openEventLog } from './event-log.js';

export function previewChairConfig(env, proxyOnly) {
  if (env.COMMONS_AUDITED_CHAIR_PREVIEW !== '1') return null;
  if (!proxyOnly || !env.COMMONS_DB) {
    throw new Error('Audited chair preview requires proxy-only mode and an explicit review database.');
  }
  return {
    worldId: validateId('world', env.COMMONS_PREVIEW_WORLD_ID),
    environmentId: validateId('environment', env.COMMONS_PREVIEW_ENVIRONMENT_ID),
    streamId: validateId('session', env.COMMONS_PREVIEW_STREAM_ID),
    roomId: validateId('room', env.COMMONS_PREVIEW_ROOM_ID),
    roomRevision: validateId('session', env.COMMONS_PREVIEW_LAYOUT_REVISION),
    placementId: validateId('placement', env.COMMONS_PREVIEW_CHAIR_ID),
  };
}

const transformAt = (x, z) => ({
  position: [x, 0, z], rotationRadians: [0, 0, 0], scale: [1, 1, 1],
});

const rejections = new Set(['occupied', 'stale_revision', 'no_change', 'idempotency_conflict']);
function fail(code) {
  throw Object.assign(new Error(code), { code });
}

export function auditedChair(db, config, readChair) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS preview_chair_scope (
      id INTEGER PRIMARY KEY CHECK (id = 1), config TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS preview_chair_actors (
      account TEXT PRIMARY KEY NOT NULL, actor_id TEXT UNIQUE NOT NULL
    ) STRICT;
  `);
  const scope = JSON.stringify(config);
  db.prepare('INSERT OR IGNORE INTO preview_chair_scope VALUES (1, ?)').run(scope);
  if (db.prepare('SELECT config FROM preview_chair_scope WHERE id = 1').get().config !== scope) {
    throw new Error('Audited chair preview scope does not match the review database.');
  }

  const log = openEventLog(db, config);
  const insertActor = db.prepare('INSERT OR IGNORE INTO preview_chair_actors VALUES (?, ?)');
  const readActor = db.prepare('SELECT actor_id FROM preview_chair_actors WHERE account = ?');
  const update = db.prepare('UPDATE chair SET x = ?, z = ?, revision = ? WHERE id = 1 AND revision = ?');
  const { worldId, roomId, roomRevision, placementId } = config;

  return {
    log,
    target: { roomId, roomRevision, placementId },
    actorFor(account) {
      if (typeof account !== 'string' || !account.trim()) throw new Error('Missing proxy account');
      insertActor.run(account, randomUUID());
      return validateId('actor', readActor.get(account)?.actor_id);
    },
    place(message, actorId, occupant) {
      const ack = { type: 'chairAck', requestId: null, status: 'invalid' };
      try {
        ack.requestId = validateId('session', message.requestId);
      } catch {
        return { ack };
      }
      if (!actorId) return { ack: { ...ack, status: 'unauthorized' } };

      const { x, z, revision } = message;
      if (message.roomId !== roomId || message.roomRevision !== roomRevision ||
          message.placementId !== placementId || !Number.isSafeInteger(revision) ||
          revision < 0 || revision === Number.MAX_SAFE_INTEGER ||
          !Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 6.4 || Math.abs(z) > 6.4) {
        return { ack };
      }
      const next = { x, z };
      if (Math.hypot(x, z) < 2.1) return { ack };

      let wrote = false;
      try {
        const [result] = log.commitPlacements({
          actorId, actorKind: 'participant', requestId: ack.requestId, correlationId: randomUUID(),
        }, [{
          schemaVersion: 1, type: 'placement.set', requestId: ack.requestId,
          worldId, roomId, roomRevision, placementId, expectedRevision: revision,
          transform: transformAt(next.x, next.z),
        }], {
          readState() {
            if (occupant) fail('occupied');
            const current = readChair.get();
            if (current.revision === revision && current.x === next.x && current.z === next.z) fail('no_change');
            return { revision: current.revision, roomRevision, transform: transformAt(current.x, current.z) };
          },
          writeState(change, after) {
            wrote = true;
            return update.run(next.x, next.z, after.revision, change.expectedRevision).changes;
          },
        });
        ack.status = wrote ? 'committed' : 'replayed';
        ack.revision = result.revision;
        return { ack, chair: wrote ? { ...next, revision: result.revision, occupant: null } : undefined };
      } catch (error) {
        ack.status = rejections.has(error.code) ? error.code : 'save_failed';
        if (ack.status === 'save_failed') console.error('Audited chair save failed:', error.code);
        return { ack };
      }
    },
  };
}
