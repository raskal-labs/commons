'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const file = process.argv[2] ?? path.join(__dirname, '..', 'Commons-Skye-and-Resonatorium.html');
const html = fs.readFileSync(file, 'utf8');
const rooms = JSON.parse(html.match(/<script>const ROOMS = ([^\n]+);<\/script>/)[1]);
const walk = html.match(/function walk\(dt,room\)\{[\s\S]*?\n\}(?=\nfunction frame)/)[0];
const cases = [
  ['entrance floor', 'resonatorium', 0, 6.65, 0],
  ['approach floor', 'resonatorium', 0, -2.24, 0],
  ['front step', 'resonatorium', 0, -2.49, 0.076],
  ['step alongside wall', 'resonatorium', 2, -2.49, 0],
  ['stage platform', 'resonatorium', 0, -3.08, 0.28],
  ['platform side limit', 'resonatorium', 4.30, -3.08, 0],
  ['Skye room floor', 'skye', 0, 5.3, 0],
];

let failures = 0;
for (const [label, id, x, z, rise] of cases) {
  const pose = [x, 1.66, z, 0, 0];
  const dt = 0.01;
  vm.runInNewContext(walk + '\nwalk(dt, room);', {
    room: rooms[id], pose, dt, id, held: direction => direction === 'w',
  });
  const effectiveRise = (pose[1] - 1.66) / (dt * 9);
  const ok = Math.abs(effectiveRise - rise) < 0.0001;
  failures += Number(!ok);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}: sampled rise ${effectiveRise.toFixed(3)} m`);
}
assert.equal(failures, 0);
