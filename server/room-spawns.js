// Scope comes from the server's loaded room, never the join message.
export function roomSpawns(db, room) {
  const key = [room.roomId, room.roomRevision];
  const read = db.prepare('SELECT character_id AS id, x, z, yaw, visited FROM room_spawns WHERE character_id = ? AND room_id = ? AND layout_id = ?');
  const enter = db.prepare(`INSERT INTO room_spawns (character_id, room_id, layout_id, visited)
    VALUES (?, ?, ?, 1) ON CONFLICT (character_id, room_id, layout_id) DO UPDATE SET visited = 1`);
  const save = db.prepare('UPDATE room_spawns SET x = ?, z = ?, yaw = ? WHERE character_id = ? AND room_id = ? AND layout_id = ?');
  return {
    read: id => read.get(id, ...key),
    enter: id => enter.run(id, ...key).changes,
    save: (id, { x, z, yaw }) => save.run(x, z, yaw, id, ...key).changes,
  };
}

export function roomSpawn(saved, accepts, fallbacks) {
  if (saved && accepts(saved)) return { x: saved.x, z: saved.z, yaw: saved.yaw };
  const fallback = fallbacks.find(accepts);
  if (!fallback) throw new Error('No safe room spawn.');
  return fallback;
}
