'use strict';

const { reserveSeat, releaseSeats } = require('./resonatorium-seats.cjs');

function createSeatVisits() {
  const active = new Map();
  const rooms = new Map();

  // The host passes authenticated connection and room identities. The returned
  // visit handle stays inside the host and is captured by that visit's handlers.
  function join(connectionId, roomId, consent) {
    if (consent !== true) return null;
    const preceding = active.get(connectionId);
    if (preceding) leave(preceding);

    let room = rooms.get(roomId);
    if (!room) {
      room = { visits: 0, occupancy: new Map() };
      rooms.set(roomId, room);
    }
    const visit = Object.freeze({ connectionId, roomId, id: Symbol(), sharedSeating: true });
    active.set(connectionId, visit);
    room.visits++;
    return visit;
  }

  function roomFor(visit) {
    if (!visit || active.get(visit.connectionId) !== visit) return null;
    return rooms.get(visit.roomId);
  }

  function leave(visit) {
    const room = roomFor(visit);
    if (!room) return false;
    releaseSeats(room.occupancy, visit.id);
    active.delete(visit.connectionId);
    if (--room.visits === 0) rooms.delete(visit.roomId);
    return true;
  }

  function reserve(visit, seatId) {
    const room = roomFor(visit);
    if (!room) return { ok: false, reason: 'inactive-visit' };
    return reserveSeat(room.occupancy, visit, seatId);
  }

  function occupied(visit) {
    const room = roomFor(visit);
    return room ? [...room.occupancy.keys()].sort() : null;
  }

  return { join, leave, reserve, occupied };
}

module.exports = { createSeatVisits };
