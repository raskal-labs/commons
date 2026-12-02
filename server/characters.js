import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('../client/assets/avatars/catalog.json', import.meta.url)));
const founders = [
  { id: 'steve', name: 'Steve', model: 'bridge-officer', subject: process.env.COMMONS_STEVE_ACCOUNT?.trim() },
  { id: 'james', name: 'James', model: 'flight-pilot', subject: process.env.COMMONS_JAMES_ACCOUNT?.trim() },
];

export function ownerKey(account, browserKey) {
  if (account) return 'account:' + account;
  if (typeof browserKey !== 'string' || !/^[a-f0-9]{64}$/.test(browserKey)) return null;
  return 'browser:' + createHash('sha256').update(browserKey).digest('hex');
}

export function appearance(model, palette) {
  if (typeof model !== 'string' || !Object.hasOwn(catalog.models, model) ||
      !Number.isInteger(palette) || palette < -1 || palette >= catalog.palettes.length - 1) return null;
  return { model, palette };
}

export function characters(db, log, room) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, slot INTEGER NOT NULL,
      name TEXT NOT NULL, model TEXT NOT NULL, palette INTEGER NOT NULL,
      x REAL, z REAL, yaw REAL,
      UNIQUE(owner, slot)
    );
    CREATE TABLE IF NOT EXISTS provisional_players (
      id TEXT PRIMARY KEY, owner TEXT UNIQUE
    );
  `);
  const find = db.prepare('SELECT id, name, model, palette, x, z, yaw FROM characters WHERE owner = ? AND slot = 0');
  const create = db.prepare('INSERT INTO characters (id, owner, slot, name, model, palette) VALUES (?, ?, 0, ?, ?, ?)');
  const edit = db.prepare('UPDATE characters SET name = ?, model = ?, palette = ? WHERE id = ?');
  const updatePose = db.prepare('UPDATE characters SET x = ?, z = ?, yaw = ? WHERE id = ?');
  const provisional = db.prepare('INSERT OR IGNORE INTO provisional_players (id) VALUES (?)');
  const binding = db.prepare('SELECT owner FROM provisional_players WHERE id = ?');
  const bind = db.prepare('UPDATE provisional_players SET owner = ? WHERE id = ?');
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const founder of founders) {
      provisional.run(founder.id);
      if (!founder.subject) continue;
      const owner = ownerKey(founder.subject);
      const priorOwner = binding.get(founder.id).owner;
      if (priorOwner === owner) continue;
      if (priorOwner) throw Error('A provisional player is already bound to a different sign-in.');
      const prior = find.get(owner);
      if (!prior) {
        create.run(randomUUID(), owner, founder.name, founder.model, -1);
      } else if (prior.model === catalog.defaultModel) {
        edit.run(prior.name, founder.model, -1, prior.id);
      }
      bind.run(owner, founder.id);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  const defaultOutfit = id => ({ model: catalog.defaultModel, palette: parseInt(id.slice(0, 2), 16) % 6 });
  return {
    find: owner => owner ? find.get(owner) : undefined,
    open(owner, existing, name, outfit, actorId) {
      if (log) {
        const id = existing?.id ?? randomUUID();
        return log.commitCharacterProfile({ ...room, actorId }, { id, name, outfit, defaultOutfit: defaultOutfit(id) }, {
          readState: () => find.get(owner),
          createState: (id, name, { model, palette }) => create.run(id, owner, name, model, palette).changes,
          editState: (id, name, { model, palette }) => edit.run(name, model, palette, id).changes,
        });
      }
      if (existing) {
        const { model, palette } = outfit ?? existing;
        if (name !== existing.name || model !== existing.model || palette !== existing.palette) {
          edit.run(name, model, palette, existing.id);
        }
      } else {
        const id = randomUUID();
        const { model, palette } = outfit ?? defaultOutfit(id);
        create.run(id, owner, name, model, palette);
      }
      return find.get(owner);
    },
    save(id, pose, owner, actorId) {
      const writeState = ({ x, z, yaw }) => updatePose.run(x, z, yaw, id).changes;
      if (log) {
        log.commitCharacterPose({ ...room, actorId }, id, pose, {
          readState: () => find.get(owner), writeState,
        });
      } else {
        writeState(pose);
      }
    },
  };
}
