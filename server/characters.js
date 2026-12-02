import { DOMAIN_SCHEMA } from './startup-schema.js';
import { sqliteTransaction } from './event-log.js';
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

function profileStatements(db) {
  const find = db.prepare('SELECT id, name, model, palette, x, z, yaw FROM characters WHERE owner = ? AND slot = 0');
  const create = db.prepare('INSERT INTO characters (id, owner, slot, name, model, palette) VALUES (?, ?, 0, ?, ?, ?)');
  const edit = db.prepare('UPDATE characters SET name = ?, model = ?, palette = ? WHERE id = ?');
  return { find, create, edit };
}

export function seedFounders(db, record = () => {}) {
  const { find, create, edit } = profileStatements(db);
  const provisional = db.prepare('INSERT INTO provisional_players (id) VALUES (?)');
  const binding = db.prepare('SELECT owner FROM provisional_players WHERE id = ?');
  const bind = db.prepare('UPDATE provisional_players SET owner = ? WHERE id = ?');
  for (const founder of founders) {
    const existing = binding.get(founder.id);
    if (!existing) {
      provisional.run(founder.id);
      record({ kind: 'alias_seeded' });
    }
    if (!founder.subject) continue;
    const owner = ownerKey(founder.subject);
    const priorOwner = existing?.owner;
    if (priorOwner === owner) continue;
    if (priorOwner) throw Error('A provisional player is already bound to a different sign-in.');
    const prior = find.get(owner);
    const characterId = prior?.id ?? randomUUID();
    if (!prior) {
      create.run(characterId, owner, founder.name, founder.model, -1);
      record({ kind: 'founder_created', characterId });
    } else if (prior.model === catalog.defaultModel) {
      edit.run(prior.name, founder.model, -1, prior.id);
      record({ kind: 'founder_appearance_replaced', characterId });
    }
    bind.run(owner, founder.id);
    record({ kind: 'founder_bound', characterId });
  }
}

export function characters(db, log, room, startupAudited) {
  if (!startupAudited) {
    db.exec(DOMAIN_SCHEMA.characters);
    db.exec(DOMAIN_SCHEMA.provisional_players);
    sqliteTransaction(db, () => seedFounders(db));
  }
  const { find, create, edit } = profileStatements(db);
  const updatePose = db.prepare('UPDATE characters SET x = ?, z = ?, yaw = ? WHERE id = ?');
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
