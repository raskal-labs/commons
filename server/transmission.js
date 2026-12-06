import { randomUUID } from 'node:crypto';

export const departureMs = 1800;
export const arrivalMs = 900;

// These identities exist only behind the disposable review relay.
const reviewVariants = new Map([
  ['review-james', 'Scouter'],
  ['review-stephen', 'Visor'],
  ['review-debug', 'Optical equipment'],
  ['review-skye', 'Optical equipment'],
]);

export function openTransmission(db, liveVariants) {
  const variants = liveVariants ?? reviewVariants;
  const table = liveVariants ? 'live_transmission' : 'review_transmission';
  const get = db.prepare(`SELECT * FROM ${table} WHERE character_id = ?`);
  const land = db.prepare(`INSERT INTO ${table}(character_id, garden, arrived) VALUES (?, ?, ?)
    ON CONFLICT(character_id) DO UPDATE SET garden = excluded.garden, arrived = MAX(arrived, excluded.arrived)`);
  const presented = db.prepare(`UPDATE ${table} SET presented = 1 WHERE character_id = ?`);
  const acquire = db.prepare(`UPDATE ${table} SET item_id = ?, item_name = ?
    WHERE character_id = ? AND item_id IS NULL`);
  const ackOffer = db.prepare(`UPDATE ${table} SET offer_ack = 1 WHERE character_id = ?`);
  const setLens = db.prepare(`UPDATE ${table} SET lowered = ? WHERE character_id = ?`);
  const acknowledge = db.prepare(`UPDATE ${table} SET receipt_ack = 1 WHERE character_id = ?`);
  return {
    inGarden: id => Boolean(get.get(id)?.garden),
    land: (id, garden) => land.run(id, Number(garden), Number(garden)).changes,
    state(id, account) {
      const row = get.get(id);
      const name = row?.item_name ?? variants.get(account);
      if (!name) return {};
      return {
        name,
        ...(row?.item_id ? { itemId: row.item_id, revision: 1, pendingReceipt: !row.receipt_ack, pendingOfferAck: !row.offer_ack, lowered: Boolean(row.lowered) } :
          { offer: Boolean(row?.presented && !row.offer_ack) }),
      };
    },
    action(id, account, type, { itemId, lowered }, time, audit) {
      const row = get.get(id);
      if (type === 'transmissionPresented' && row?.arrived && time) {
        if (!row.presented) audit('transmission.presented', {}, () => presented.run(id).changes);
        return true;
      }
      const name = variants.get(account);
      if (type === 'receiveOptical' && name && row?.presented) {
        if (!row.item_id) {
          const ownedId = randomUUID();
          audit('equipment.acquired', { itemId: ownedId, name, revision: 1, protected: true },
            () => acquire.run(ownedId, name, id).changes);
        }
        return true;
      }
      if (type === 'opticalLens' && row?.item_id && typeof lowered === 'boolean') {
        if (Boolean(row.lowered) !== lowered) audit('equipment.lens_changed', { itemId: row.item_id, name: row.item_name, lowered },
          () => setLens.run(Number(lowered), id).changes);
        return true;
      }
      if (type === 'ackOpticalOffer' && row?.item_id && itemId === row.item_id) {
        if (!row.offer_ack) audit('equipment.offer_acknowledged', { itemId, name: row.item_name },
          () => ackOffer.run(id).changes);
        return true;
      }
      if (type === 'ackOptical' && row?.item_id && itemId === row.item_id) {
        if (!row.receipt_ack) audit('equipment.receipt_acknowledged', { itemId, name: row.item_name },
          () => acknowledge.run(id).changes);
        return true;
      }
      return false;
    },
  };
}
