'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { createSeatVisits } = require('../integration/resonatorium-seat-visits.cjs');

const seat = 'SeatR1C1';
const otherSeat = 'SeatR1C2';

test('consent creates a visit and withdrawal fences its callbacks', () => {
  const seats = createSeatVisits();
  assert.equal(seats.join('a', 'north', false), null);
  assert.equal(seats.occupied(null), null);
  const a = seats.join('a', 'north', true);
  const b = seats.join('b', 'north', true);
  seats.reserve(a, seat);
  assert.equal(seats.leave(a), true);
  assert.equal(seats.reserve(a, seat).reason, 'inactive-visit');
  assert.deepEqual(seats.occupied(b), []);
});

test('room switch frees the old seat before joining the new room', () => {
  const seats = createSeatVisits();
  const old = seats.join('a', 'north', true);
  const peer = seats.join('peer', 'north', true);
  assert.equal(seats.reserve(old, seat).ok, true);
  const current = seats.join('a', 'south', true);
  assert.equal(seats.reserve(current, seat).ok, true);
  assert.equal(seats.leave(old), false);
  assert.equal(seats.reserve(old, otherSeat).reason, 'inactive-visit');
  assert.deepEqual(seats.occupied(peer), []);
  assert.deepEqual(seats.occupied(current), [seat]);
});

test('late callbacks cannot touch the new visit after a reconnect', async () => {
  const seats = createSeatVisits();
  const old = seats.join('guest', 'north', true);
  seats.reserve(old, seat);
  const lateClaim = Promise.resolve().then(() => seats.reserve(old, otherSeat));
  const lateLeave = Promise.resolve().then(() => seats.leave(old));
  assert.equal(seats.leave(old), true);
  const current = seats.join('guest', 'north', true);
  assert.deepEqual(seats.occupied(current), []);
  assert.equal(seats.reserve(current, seat).ok, true);
  assert.equal((await lateClaim).reason, 'inactive-visit');
  assert.equal(await lateLeave, false);
  assert.deepEqual(seats.occupied(current), [seat]);
});

test('an already claimed seat stays with its occupant on reconnect', () => {
  const seats = createSeatVisits();
  const old = seats.join('guest', 'north', true);
  seats.reserve(old, seat);
  seats.leave(old);
  const peer = seats.join('peer', 'north', true);
  seats.reserve(peer, seat);
  const current = seats.join('guest', 'north', true);
  assert.equal(seats.reserve(current, seat).reason, 'occupied');
  assert.deepEqual(seats.occupied(current), [seat]);
});

test('availability exposes seat IDs alone in the caller’s room', () => {
  const seats = createSeatVisits();
  const a = seats.join('private-a', 'north', true);
  const b = seats.join('private-b', 'south', true);
  seats.reserve(a, seat);
  seats.reserve(b, otherSeat);
  assert.deepEqual(seats.occupied(a), [seat]);
  assert.deepEqual(seats.occupied(b), [otherSeat]);
  assert.equal(seats.occupied({ ...a }), null);
});
