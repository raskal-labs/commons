import { genesisNavigation } from './genesis-navigation.js';
import { readFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(new URL('../client/' + path, import.meta.url), 'utf8'));
export const gardenScope = Object.freeze({
  roomId: 'c006-b2b-garden-review-only', roomRevision: 'stephen-pr2-fixture-1',
});
const bounds = 7;
const withinBox = (x, z, shape, margin) => {
  const dx = x - shape.x, dz = z - shape.z;
  const c = Math.cos(shape.yaw), s = Math.sin(shape.yaw);
  return Math.abs(dx * c - dz * s) <= shape.w / 2 + margin &&
    Math.abs(dx * s + dz * c) <= shape.d / 2 + margin;
};

export const genesisScope = Object.freeze({
  roomId: 'genesis-garden', roomRevision: 'server-export-1-compatibility',
});

export function gardenFixture(genesis = false) {
  const layout = read('garden/assets/layout.json');
  const henge = read('garden/assets/henge-layout.json');
  const { seats } = read('garden-inspection/manifest.json');
  const grid = read('garden-fixture/garden-ground.json');
  const obstacles = henge.stones.filter(stone => stone.y < 1.8);
  for (const bay of henge.gardenFit.arcades) {
    for (const side of [-1, 1]) {
      obstacles.push({ x: bay.x + side * 1.04 * Math.cos(bay.yaw),
        z: bay.z - side * 1.04 * Math.sin(bay.yaw), yaw: bay.yaw, w: .44, d: .44 });
    }
  }
  const benches = layout.seats.map(seat => ({ ...seat, yaw: Math.atan2(seat.x, seat.z), w: 1.72, d: .9 }));
  const accepts = ({ x, z, yaw }) =>
    [x, z, yaw].every(Number.isFinite) && Math.abs(x) < bounds && Math.abs(z) < bounds &&
    Math.hypot(x, z) > layout.poolRadius + .18 &&
    !(Math.abs(x) < .53 && Math.abs(z + 2.69) < .55) &&
    !obstacles.some(stone => withinBox(x, z, stone, .14)) &&
    !benches.some(bench => withinBox(x, z, bench, 0));

  function ground({ x, z }) {
    const u = (x + bounds) * 2, v = (z + bounds) * 2;
    const col = Math.floor(u), row = Math.floor(v);
    const dx = u - col, dz = v - row, i = row * 29 + col;
    return dx + dz <= 1 ?
      (1 - dx - dz) * grid[i] + dx * grid[i + 1] + dz * grid[i + 29] :
      (dx + dz - 1) * grid[i + 30] + (1 - dz) * grid[i + 1] + (1 - dx) * grid[i + 29];
  }

  function step(from, to) {
    const distance = Math.hypot(to.x - from.x, to.z - from.z);
    if (distance > .8 || !accepts(to)) return false;
    const count = Math.ceil(distance / .025);
    for (let i = 1; i < count; i++) {
      const t = i / count;
      if (!accepts({ x: (1 - t) * from.x + t * to.x, z: (1 - t) * from.z + t * to.z, yaw: to.yaw })) return false;
    }
    return true;
  }

  function nearestSeat(player, occupied) {
    return seats.flatMap(bench => Object.entries(bench.places).map(([side, [x, , z]]) => ({
      seatId: bench.id + '/' + side, x, z, yaw: Math.atan2(x, z), eyeY: bench.eyeHeight,
      distance: Math.hypot(x - player.x, z - player.z),
    }))).filter(seat => seat.distance <= 1.25 && !occupied.has(seat.seatId))
      .sort((a, b) => a.distance - b.distance)[0];
  }

  return {
    scope: genesis ? genesisScope : gardenScope,
    scene: genesis ? 'res://garden/summer_evening_review.tscn' : 'res://garden-fixture/garden-room.tscn',
    title: genesis ? 'Genesis Garden' : 'Garden review fixture',
    fallbacks: [{ x: .93, z: 5.42, yaw: 0 }], accepts, ground, step, nearestSeat, chat: [],
    ...(genesis ? genesisNavigation() : {}),
  };
}
