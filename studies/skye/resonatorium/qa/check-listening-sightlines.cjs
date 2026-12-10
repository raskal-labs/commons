'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const room = JSON.parse(fs.readFileSync(path.join(__dirname, '../godot/rooms.json'))).resonatorium;

// The seating study uses the authored box meshes, transformed into each box's
// local coordinates. Sound propagation and live avatars are outside this probe.
function intersect(origin, target, box) {
  function local(point) {
    const [x, y, z] = point.map((value, axis) => value - box.at[axis]);
    const cx = Math.cos(box.pitch), sx = Math.sin(box.pitch);
    const cy = Math.cos(box.yaw), sy = Math.sin(box.yaw);
    const rotatedX = cy * x - sy * z, rotatedZ = sy * x + cy * z;
    return [rotatedX, cx * y + sx * rotatedZ, -sx * y + cx * rotatedZ];
  }
  const start = local(origin), end = local(target);
  let near = 0, far = 0.9999;
  for (let axis = 0; axis < 3; axis++) {
    const half = box.size[axis] / 2;
    const delta = end[axis] - start[axis];
    if (Math.abs(delta) < 1e-9) {
      if (Math.abs(start[axis]) > half) return Infinity;
      continue;
    }
    const first = (-half - start[axis]) / delta;
    const second = (half - start[axis]) / delta;
    near = Math.max(near, Math.min(first, second));
    far = Math.min(far, Math.max(first, second));
    if (near > far) return Infinity;
  }
  return near;
}

const unitBox = {at: [0, 0, 0], size: [2, 2, 2], yaw: 0, pitch: 0};
assert.equal(intersect([-2, 0, 0], [2, 0, 0], unitBox), 0.25);
assert.equal(intersect([-2, 2, 0], [2, 2, 0], unitBox), Infinity);
const turnedBox = {at: [3, 0, -2], size: [2, 1, 0.5], yaw: Math.PI / 2, pitch: 0};
assert.ok(Math.abs(intersect([3, 0, 0], [3, 0, -4], turnedBox) - 0.25) < 1e-9);

const boxes = room.objects.filter(object => object.type === 'box');
const cushions = boxes.filter(box => box.at[1] === 0.48 && box.size.join() === '0.83,0.19,0.75')
  .sort((a, b) => a.at[2] - b.at[2] || a.at[0] - b.at[0]);
assert.equal(cushions.length, 12);
const stand = room.objects.find(object => object.type === 'tube' && object.size.join() === '0.088,0.14,0.088');
assert.ok(stand);
const targets = [
  ['stage front', [0, 0.33, -3.15]],
  ['microphone', stand.at],
  ['performer eye level', [stand.at[0], 1.94, stand.at[2]]],
];
let stageVisible = 0;
let microphoneVisible = 0;
let performerVisible = 0;
for (const [index, seat] of cushions.entries()) {
  const origin = [seat.at[0], room.spots['Listening seats'][1], seat.at[2]];
  const results = targets.map(([label, target]) => {
    const hit = boxes.map(box => [intersect(origin, target, box), box])
      .reduce((nearest, item) => item[0] < nearest[0] ? item : nearest, [Infinity]);
    if (label === 'stage front' && !Number.isFinite(hit[0])) stageVisible++;
    if (label === 'microphone' && !Number.isFinite(hit[0])) microphoneVisible++;
    if (label === 'performer eye level' && !Number.isFinite(hit[0])) performerVisible++;
    return Number.isFinite(hit[0]) ? `${label} obstructed by box at (${hit[1].at.join(', ')})` : `${label} clear`;
  });
  console.log(`Row ${Math.floor(index / 4) + 1}, seat ${index % 4 + 1}: ${results.join(' | ')}`);
}
console.log(`Clear lines through box meshes: stage front ${stageVisible}/12, microphone ${microphoneVisible}/12, performer eye level ${performerVisible}/12.`);
