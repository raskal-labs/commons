import { createHash, randomUUID } from 'node:crypto';

export function ownerKey(account, browserKey) {
  if (account) return 'account:' + account;
  if (typeof browserKey !== 'string' || !/^[a-f0-9]{64}$/.test(browserKey)) return null;
  return 'browser:' + createHash('sha256').update(browserKey).digest('hex');
}

export function characters(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, slot INTEGER NOT NULL,
      name TEXT NOT NULL, model TEXT NOT NULL, palette INTEGER NOT NULL,
      x REAL, z REAL, yaw REAL,
      UNIQUE(owner, slot)
    );
  `);
  const find = db.prepare('SELECT id, name, model, palette, x, z, yaw FROM characters WHERE owner = ? AND slot = 0');
  const create = db.prepare('INSERT INTO characters (id, owner, slot, name, model, palette) VALUES (?, ?, 0, ?, ?, ?)');
  const rename = db.prepare('UPDATE characters SET name = ? WHERE id = ?');
  const updatePose = db.prepare('UPDATE characters SET x = ?, z = ?, yaw = ? WHERE id = ?');
  return {
    find: owner => owner ? find.get(owner) : undefined,
    open(owner, existing, name) {
      if (existing) {
        if (name !== existing.name) rename.run(name, existing.id);
      } else {
        const id = randomUUID();
        create.run(id, owner, name, 'court-visitor', parseInt(id.slice(0, 2), 16) % 6);
      }
      return find.get(owner);
    },
    save(id, {x, z, yaw}) {
      updatePose.run(x, z, yaw, id);
    },
  };
}
