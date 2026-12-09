import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const navigationPath = new URL('../client/genesis-release/navigation-v1.json', import.meta.url);
export const navigation = JSON.parse(readFileSync(navigationPath, 'utf8'));
export const navigationHash = createHash('sha256').update(readFileSync(navigationPath)).digest('hex');
if (navigation.version !== 1 || navigation.revision !== 'genesis-walkable-1' ||
    navigation.packSha256 !== 'cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b' ||
    navigation.mask.length !== navigation.depth || navigation.mask.some(row => !/^[01]+$/.test(row) || row.length !== navigation.width) ||
    navigation.heights.length !== (navigation.width + 1) * (navigation.depth + 1)) throw Error('Invalid Genesis navigation data');

export function genesisNavigation(data = navigation) {
  const { minX, minZ, step: spacing, width, depth, mask, heights } = data;
  const open = (col, row) => col >= 0 && row >= 0 && col < width && row < depth && mask[row][col] === '1';
  function covered(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    const u = (x - minX) / spacing, v = (z - minZ) / spacing;
    const col = Math.floor(u), row = Math.floor(v);
    // 25 micrometres absorbs native Vector2 float rounding conservatively on BOTH sides.
    const cols = Math.abs(u - Math.round(u)) < 1e-4 ? [Math.round(u) - 1, Math.round(u)] : [col];
    const rows = Math.abs(v - Math.round(v)) < 1e-4 ? [Math.round(v) - 1, Math.round(v)] : [row];
    return cols.every(c => rows.every(r => open(c, r)));
  }
  function ground({ x, z }) {
    if (!covered(x, z)) return null;
    const u = (x - minX) / spacing, v = (z - minZ) / spacing;
    const col = Math.floor(u), row = Math.floor(v), dx = u - col, dz = v - row;
    const i = row * (width + 1) + col;
    const [a, b, c, d] = [heights[i], heights[i + 1], heights[i + width + 1], heights[i + width + 2]];
    if (![a, b, c, d].every(Number.isFinite)) return null;
    return dx + dz <= 1 ? (1 - dx - dz) * a + dx * b + dz * c :
      (dx + dz - 1) * d + (1 - dz) * b + (1 - dx) * c;
  }
  const accepts = pose => Number.isFinite(pose?.yaw) && ground(pose) !== null;
  function segment(from, to, limit = data.maxSegment) {
    if (!accepts(from) || !accepts(to) || Math.hypot(to.x - from.x, to.z - from.z) > limit) return false;
    // Every grid crossing and every intervening interval, including grazing corners.
    const times = [0, 1];
    for (const [axis, origin] of [['x', minX], ['z', minZ]]) {
      const delta = to[axis] - from[axis];
      if (!delta) continue;
      const a = (from[axis] - origin) / spacing, b = (to[axis] - origin) / spacing;
      for (let edge = Math.floor(Math.min(a, b)) + 1; edge <= Math.ceil(Math.max(a, b)) - 1; edge++) {
        const t = (origin + edge * spacing - from[axis]) / delta;
        if (t > 0 && t < 1) times.push(t);
      }
    }
    times.sort((a, b) => a - b);
    const at = t => covered(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t);
    return times.every((t, i) => at(t) && (i === 0 || at((t + times[i - 1]) / 2)));
  }
  return { accepts, ground, step: segment, navigation: { revision: data.revision, sha256: navigationHash },
    movementLimit: Math.max(Math.abs(minX), Math.abs(minZ), Math.abs(minX + width * spacing), Math.abs(minZ + depth * spacing)) };
}

// Server-time credit prevents repeated valid short segments from becoming a speed/teleport bypass.
// 0.8m burst accommodates the existing 90ms sender and ordinary packet jitter.
export function movementCredit(clock = () => performance.now()) {
  let credit = .8, previous = clock();
  return distance => {
    const now = clock();
    credit = Math.min(.8, credit + Math.max(0, now - previous) / 1000 * 3.6);
    previous = now;
    if (!Number.isFinite(distance) || distance < 0 || distance > credit + 1e-9) return false;
    credit -= distance;
    return true;
  };
}

// Continue credit across socket replacement/resume for the same stable character.
// Old, fully refilled entries may be discarded without granting extra movement.
export function movementAuthority(clock = () => performance.now()) {
  const budgets = new Map();
  return (characterId, distance) => {
    if (typeof characterId !== 'string' || !characterId) return false;
    const now = clock();
    if (budgets.size >= 128) {
      for (const [id, entry] of budgets) if (now - entry.at > 1000) budgets.delete(id);
    }
    let entry = budgets.get(characterId);
    if (!entry) {
      entry = { spend: movementCredit(clock), at: now };
      budgets.set(characterId, entry);
    }
    entry.at = now;
    return entry.spend(distance);
  };
}
