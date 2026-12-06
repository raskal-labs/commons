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

export const TRANSMISSION_WORLD = 'commons-transmission-review';
export const LEGACY_TRANSMISSION_SCHEMA = `CREATE TABLE review_transmission (
  character_id TEXT PRIMARY KEY NOT NULL REFERENCES characters(id),
  garden INTEGER NOT NULL DEFAULT 0 CHECK (garden IN (0, 1)),
  arrived INTEGER NOT NULL DEFAULT 0 CHECK (arrived IN (0, 1)),
  presented INTEGER NOT NULL DEFAULT 0 CHECK (presented IN (0, 1)),
  item_id TEXT UNIQUE,
  item_name TEXT CHECK (item_name IN ('Scouter', 'Visor')),
  offer_ack INTEGER NOT NULL DEFAULT 0 CHECK (offer_ack IN (0, 1)),
  receipt_ack INTEGER NOT NULL DEFAULT 0 CHECK (receipt_ack IN (0, 1)),
  lowered INTEGER NOT NULL DEFAULT 1 CHECK (lowered IN (0, 1)),
  CHECK (garden <= arrived AND presented <= arrived),
  CHECK ((item_id IS NULL AND item_name IS NULL AND offer_ack = 0 AND receipt_ack = 0)
    OR (item_id IS NOT NULL AND item_name IS NOT NULL AND presented = 1))
) STRICT;`;

export const TRANSMISSION_SCHEMA = LEGACY_TRANSMISSION_SCHEMA.replace(
  "'Scouter', 'Visor'", "'Scouter', 'Visor', 'Optical equipment'");

export const LIVE_SCHEMA = Object.freeze({
  live_transmission: TRANSMISSION_SCHEMA.replace('review_transmission', 'live_transmission'),
  garden_chat: DOMAIN_SCHEMA.chat.replace('IF NOT EXISTS chat', 'garden_chat'),
});
