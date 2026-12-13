import { gardenFixture } from './garden-fixture.js';
import { roomSpawn, roomSpawns } from './room-spawns.js';

export function rehearsalRooms(db, hallScope, hallAccepts, garden, genesis) {
  const hall = {
    scope: { roomId: hallScope.roomId, roomRevision: hallScope.roomRevision },
    scene: 'res://hall-room.tscn', title: 'Founding Hall', accepts: hallAccepts,
    fallbacks: [{ x: -1.1, z: 5.7, yaw: 0 }, { x: 1.1, z: 5.7, yaw: 0 }],
  };
  const fixture = garden ? gardenFixture(genesis) : {
    scope: { roomId: 'c006-a-test-only', roomRevision: 'layout-1' },
    scene: 'res://c006-a-test-room.tscn', title: 'C006-A Test Room',
    accepts: ({ x, z, yaw }) => Number.isFinite(x) && Number.isFinite(z) && Number.isFinite(yaw) &&
      Math.abs(x) <= 4 && Math.abs(z) <= 4,
    fallbacks: [{ x: 0, z: 2, yaw: 0 }],
  };
  if (hall.scope.roomId === fixture.scope.roomId) throw new Error('Hall and rehearsal room IDs must differ.');
  for (const [room, exit] of [[hall, fixture], [fixture, hall]]) {
    room.spawns = roomSpawns(db, room.scope);
    room.spawn = id => roomSpawn(room.spawns.read(id), room.accepts, room.fallbacks);
    room.exit = exit;
  }
  return { hall, fixture };
}

export function roomOffer(room, visit) {
  const stoneGround = room.stone && (room.stone.ground ?? (room.ground ? room.ground(room.stone) : 0));
  if (room.stone && !Number.isFinite(stoneGround)) throw new Error('Passage stone has no supported ground.');
  return {
    ...room.scope, visit, scene: room.scene, title: room.title,
    ...(room.stone && { stone: { x: room.stone.x, z: room.stone.z, ground: stoneGround, color: room.stone.color, ...(room.stone.table && {table:true, scale:room.stone.scale, revealed:room.stoneRevealed}) } }),
    ...(room.tableSeats && {tableSeats:room.tableSeats}),
    exit: { ...room.exit.scope, title: room.exit.title },
    ...(room.ground && { gardenFixture: true }),
    ...(room.scouterFixture && {scouterFixture:true}),
    ...(room.navigation && { navigation: room.navigation }),
  };
}
