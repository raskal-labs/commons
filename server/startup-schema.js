// The same DDL serves legacy initialization and the audited migration.
export const LEGACY_CAPTURES = `CREATE TABLE IF NOT EXISTS captures (
      id TEXT PRIMARY KEY, created TEXT NOT NULL, room TEXT NOT NULL,
      build TEXT NOT NULL, revision INTEGER NOT NULL, author TEXT NOT NULL,
      mode TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL,
      notes TEXT NOT NULL, lens TEXT NOT NULL, asset TEXT NOT NULL
    );`;
export const ADD_CAPTURE_AUTHOR = 'ALTER TABLE captures ADD COLUMN author_id TEXT';

export const DOMAIN_SCHEMA = Object.freeze({
  chair: `CREATE TABLE IF NOT EXISTS chair (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    x REAL NOT NULL, z REAL NOT NULL, revision INTEGER NOT NULL
  );`,
  chat: `CREATE TABLE IF NOT EXISTS chat (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, text TEXT NOT NULL, time TEXT NOT NULL
  );`,
  captures: LEGACY_CAPTURES.replace('asset TEXT NOT NULL', 'asset TEXT NOT NULL, author_id TEXT'),
  captures_created: 'CREATE INDEX IF NOT EXISTS captures_created ON captures(created DESC);',
  characters: `CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, slot INTEGER NOT NULL,
      name TEXT NOT NULL, model TEXT NOT NULL, palette INTEGER NOT NULL,
      x REAL, z REAL, yaw REAL,
      UNIQUE(owner, slot)
    );`,
  provisional_players: `CREATE TABLE IF NOT EXISTS provisional_players (
      id TEXT PRIMARY KEY, owner TEXT UNIQUE
    );`,
});

export const PREVIEW_SCHEMA = `
    CREATE TABLE IF NOT EXISTS preview_chair_scope (
      id INTEGER PRIMARY KEY CHECK (id = 1), config TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS preview_chair_actors (
      account TEXT PRIMARY KEY NOT NULL, actor_id TEXT UNIQUE NOT NULL
    ) STRICT;
  `;

export const STARTUP_VERSION = 1;

export const PROFILE_STARTUP_VERSION = 2;
export const PROFILE_SCHEMA = Object.freeze({
  player_accents: `CREATE TABLE player_accents (
    character_id TEXT PRIMARY KEY NOT NULL REFERENCES characters(id),
    accent TEXT NOT NULL CHECK (length(accent) = 7 AND substr(accent, 1, 1) = '#'
      AND substr(accent, 2) NOT GLOB '*[^0-9a-f]*')
  ) STRICT;`,
  room_spawns: `CREATE TABLE room_spawns (
    character_id TEXT NOT NULL REFERENCES characters(id),
    room_id TEXT NOT NULL, layout_id TEXT NOT NULL,
    x REAL, z REAL, yaw REAL,
    visited INTEGER NOT NULL CHECK (visited IN (0, 1)),
    CHECK ((x IS NULL AND z IS NULL AND yaw IS NULL) OR
      (x IS NOT NULL AND z IS NOT NULL AND yaw IS NOT NULL)),
    PRIMARY KEY (character_id, room_id, layout_id)
  ) STRICT;`,
});
