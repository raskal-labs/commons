'use strict';

const seatName = /^SeatR[1-3]C[1-4]$/;

/**
 * Call synchronously with the host's current, authenticated visit and the
 * authoritative occupancy map for the room instance. A fresh visit after
 * reconnect can explicitly retry its previously confirmed seat.
 */
function reserveSeat(occupancy, visit, requestedSeat) {
  if (visit.sharedSeating !== true) return { ok: false, reason: 'consent-required' };
  if (requestedSeat !== null && (typeof requestedSeat !== 'string' || !seatName.test(requestedSeat))) {
    return { ok: false, reason: 'invalid-seat' };
  }

  const currentOwner = occupancy.get(requestedSeat);
  if (currentOwner !== undefined && currentOwner !== visit.id) {
    return { ok: false, reason: 'occupied' };
  }

  releaseSeats(occupancy, visit.id);
  if (requestedSeat !== null) occupancy.set(requestedSeat, visit.id);
  return { ok: true, seatId: requestedSeat };
}

// Call on disconnect or opt-out, with a visit ID unique to that connection.
function releaseSeats(occupancy, visitId) {
  for (const [seat, owner] of occupancy) {
    if (owner === visitId) occupancy.delete(seat);
  }
}

module.exports = { reserveSeat, releaseSeats };
