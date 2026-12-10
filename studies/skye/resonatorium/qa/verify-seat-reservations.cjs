'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { reserveSeat, releaseSeats } = require('../integration/resonatorium-seats.cjs');

const markers = readFileSync(path.join(__dirname, '../godot/rooms/resonatorium_seats.tscn'), 'utf8');
const seats = [...markers.matchAll(/^\[node name="(Seat[^"]+)" type="Marker3D"/gm)].map(match => match[1]);
assert.equal(seats.length, 12);
const visit = id => ({ id, sharedSeating: true });

test('all twelve actual Godot seat IDs can be reserved', () => {
  const room = new Map();
  seats.forEach((seat, index) => assert.deepEqual(reserveSeat(room, visit(index), seat), { ok: true, seatId: seat }));
  assert.equal(room.size, 12);
});

test('a contested seat has one owner and a denied switch keeps the prior seat', async () => {
  const room = new Map();
  reserveSeat(room, visit('b'), seats[1]);
  const result = await Promise.all([
    Promise.resolve().then(() => reserveSeat(room, visit('a'), seats[0])),
    Promise.resolve().then(() => reserveSeat(room, visit('b'), seats[0])),
  ]);
  assert.deepEqual(result, [{ ok: true, seatId: seats[0] }, { ok: false, reason: 'occupied' }]);
  assert.equal(room.get(seats[1]), 'b');
});

test('a successful switch releases the old seat and a null request leaves the new seat', () => {
  const room = new Map();
  reserveSeat(room, visit('a'), seats[0]);
  assert.equal(reserveSeat(room, visit('a'), seats[1]).ok, true);
  assert.deepEqual([...room], [[seats[1], 'a']]);
  assert.equal(reserveSeat(room, visit('a'), null).ok, true);
  assert.equal(room.size, 0);
});

test('disconnect releases the seat and reconnect requires an explicit new claim', () => {
  const room = new Map();
  reserveSeat(room, visit('old'), seats[0]);
  releaseSeats(room, 'old');
  assert.equal(room.size, 0);
  assert.equal(reserveSeat(room, visit('new'), seats[0]).ok, true);
  releaseSeats(room, 'old');
  assert.equal(room.get(seats[0]), 'new');
});

test('reconnect cannot displace the current occupant', () => {
  const room = new Map();
  reserveSeat(room, visit('old'), seats[0]);
  releaseSeats(room, 'old');
  reserveSeat(room, visit('other'), seats[0]);
  assert.equal(reserveSeat(room, visit('new'), seats[0]).reason, 'occupied');
  assert.equal(room.get(seats[0]), 'other');
});

test('seat sharing is opt-in and withdrawal releases an existing seat', () => {
  const room = new Map();
  assert.equal(reserveSeat(room, { id: 'a' }, seats[0]).reason, 'consent-required');
  assert.equal(room.size, 0);
  reserveSeat(room, visit('a'), seats[0]);
  releaseSeats(room, 'a');
  assert.equal(room.size, 0);
});

test('room instances may use the same seat ID independently', () => {
  const halls = [new Map(), new Map()];
  assert.ok(reserveSeat(halls[0], visit('a'), seats[0]).ok);
  assert.ok(reserveSeat(halls[1], visit('b'), seats[0]).ok);
  releaseSeats(halls[0], 'a');
  assert.equal(halls[1].get(seats[0]), 'b');
});

test('invalid requests leave current reservations alone', () => {
  const room = new Map();
  reserveSeat(room, visit('a'), seats[0]);
  for (const invalid of [{ id: seats[1] }, 'SeatR4C1', 'SeatR2C7', undefined]) {
    assert.equal(reserveSeat(room, visit('a'), invalid).reason, 'invalid-seat');
  }
  assert.equal(room.get(seats[0]), 'a');
});
