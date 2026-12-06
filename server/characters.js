import { DOMAIN_SCHEMA } from './startup-schema.js';
import { roomSpawns } from './room-spawns.js';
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

export function seedFounders(db, record = () => {}, preserveOutfit = false, live = false) {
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
    } else if (!preserveOutfit && prior.model === catalog.defaultModel) {
      edit.run(prior.name, founder.model, -1, prior.id);
      record({ kind: 'founder_appearance_replaced', characterId });
    }
    bind.run(owner, founder.id);
    record({ kind: 'founder_bound', characterId });
  }
  if (live) {
    for (const [subject, name] of [['debug', 'Debug'], ['skye', 'Skye']]) {
      const owner = ownerKey(subject);
      if (find.get(owner)) continue;
      const characterId = randomUUID();
      create.run(characterId, owner, name, catalog.defaultModel, parseInt(characterId.slice(0, 2), 16) % 6);
      record({ kind: 'founder_created', characterId });
    }
  }
}

export function characters(db, log, room, startupAudited, profileMode) {
  if (!startupAudited) {
    db.exec(DOMAIN_SCHEMA.characters);
    db.exec(DOMAIN_SCHEMA.provisional_players);
    sqliteTransaction(db, () => seedFounders(db));
  }
  const { find: findCharacter, create, edit } = profileStatements(db);
  const spawns = profileMode && roomSpawns(db, room);
  const readAccent = profileMode && db.prepare('SELECT accent FROM player_accents WHERE character_id = ?');
  const writeAccent = profileMode && db.prepare(`INSERT INTO player_accents VALUES (?, ?)
    ON CONFLICT (character_id) DO UPDATE SET accent = excluded.accent`);
  const find = owner => {
    const profile = findCharacter.get(owner);
    if (profile && profileMode) profile.accent = readAccent.get(profile.id)?.accent ?? null;
    return profile;
  };
  const updatePose = db.prepare('UPDATE characters SET x = ?, z = ?, yaw = ? WHERE id = ?');
  const defaultOutfit = id => ({ model: catalog.defaultModel, palette: parseInt(id.slice(0, 2), 16) % 6 });
  return {
    spawn: id => spawns.read(id),
    accent(owner, id, accent, actorId, scope = room) {
      return log.commitAccent({ ...scope, actorId }, id, accent, {
        readState: () => find(owner),
        writeState: () => writeAccent.run(id, accent).changes,
      });
    },
    find: owner => owner ? find(owner) : undefined,
    open(owner, existing, name, outfit, actorId) {
      if (log) {
        const id = existing?.id ?? randomUUID();
        return log.commitCharacterProfile({ ...room, actorId }, { id, name, outfit, defaultOutfit: defaultOutfit(id) }, {
          readState: () => find(owner),
          enterRoom: spawns,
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
      return find(owner);
    },
    save(id, pose, owner, actorId) {
      const writeState = pose => spawns ? spawns.save(id, pose) : updatePose.run(pose.x, pose.z, pose.yaw, id).changes;
      if (log) {
        log.commitCharacterPose({ ...room, actorId }, id, pose, {
          readState: () => {
            const current = find(owner);
            return spawns && current?.id === id ? spawns.read(id) : current;
          }, writeState,
        });
      } else {
        writeState(pose);
      }
    },
  };
}
