'use strict';

const assert = require('node:assert/strict');
const { EventEmitter, once } = require('node:events');
const net = require('node:net');
const { createInterface } = require('node:readline');
const test = require('node:test');
const { createSeatVisits } = require('../integration/resonatorium-seat-visits.cjs');

test('independent loopback clients arbitrate seats and reclaim after disconnect', { timeout: 5000 }, async t => {
  const visits = createSeatVisits();
  const connections = new Set();
  const lifecycle = new EventEmitter();
  const server = net.createServer(socket => {
    connections.add(socket);
    const identity = Symbol();
    let visit = null;
    const lines = createInterface({ input: socket, crlfDelay: Infinity });
    socket.on('error', () => socket.destroy());
    socket.on('close', () => {
      visits.leave(visit);
      connections.delete(socket);
      lifecycle.emit('disconnected');
    });
    lines.on('line', line => {
      const { action, room, consent, seat } = JSON.parse(line);
      let result;
      switch (action) {
        case 'join':
          if (consent === true) visit = visits.join(identity, room, true);
          result = { ok: consent === true };
          break;
        case 'reserve':
          result = visits.reserve(visit, seat);
          break;
        case 'occupied':
          result = visits.occupied(visit);
          break;
        case 'withdraw':
          result = { ok: visits.leave(visit) };
          visit = null;
          break;
        default:
          throw new Error('Unknown fixture command');
      }
      socket.write(JSON.stringify(result) + '\n');
    });
  });
  t.after(async () => {
    for (const socket of connections) socket.destroy();
    if (server.listening) await new Promise(resolve => server.close(resolve));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  async function connect() {
    const socket = net.createConnection({ port: server.address().port, host: '127.0.0.1' });
    t.after(() => socket.destroy());
    const lines = createInterface({ input: socket, crlfDelay: Infinity });
    await once(socket, 'connect');
    return {
      async send(command) {
        const result = once(lines, 'line');
        socket.write(JSON.stringify(command) + '\n');
        return JSON.parse((await result)[0]);
      },
      async disconnect() {
        const done = once(lifecycle, 'disconnected');
        socket.destroy();
        await done;
      },
    };
  }

  const [a, b, c] = await Promise.all([connect(), connect(), connect()]);
  const join = (client, room, consent = true) => client.send({ action: 'join', room, consent });
  const reserve = (client, seat) => client.send({ action: 'reserve', seat });
  const occupied = client => client.send({ action: 'occupied' });
  const withdraw = client => client.send({ action: 'withdraw' });
  const seat = 'SeatR2C3';

  assert.deepEqual(await join(c, 'south', false), { ok: false });
  assert.equal((await reserve(c, seat)).reason, 'inactive-visit');
  assert.equal(await occupied(c), null);
  await Promise.all([join(a, 'north'), join(b, 'north'), join(c, 'south')]);
  const results = await Promise.all([reserve(a, seat), reserve(b, seat)]);
  assert.equal(results.filter(result => result.ok).length, 1);
  assert.equal(results.find(result => !result.ok).reason, 'occupied');
  assert.equal((await reserve(c, seat)).ok, true);
  assert.deepEqual(await occupied(c), [seat]);
  t.diagnostic('One winner for concurrent north-room claims. Independent south-room claim passed.');

  const [winner, waiting] = results[0].ok ? [a, b] : [b, a];
  assert.deepEqual(await occupied(waiting), [seat]);
  await winner.disconnect();
  assert.deepEqual(await occupied(waiting), []);
  const returning = await connect();
  await join(returning, 'north');
  assert.equal((await reserve(returning, seat)).ok, true);
  t.diagnostic('Socket close released the chair. The returning client explicitly reclaimed it.');

  await returning.disconnect();
  assert.equal((await reserve(waiting, seat)).ok, true);
  const late = await connect();
  await join(late, 'north');
  assert.equal((await reserve(late, seat)).reason, 'occupied');
  assert.deepEqual(await withdraw(waiting), { ok: true });
  assert.deepEqual(await occupied(late), []);
  assert.equal((await reserve(waiting, seat)).reason, 'inactive-visit');
  assert.deepEqual(await occupied(c), [seat]);
  t.diagnostic('An occupied chair denied a reclaim. Withdrawal released it and preserved the other room.');
});
