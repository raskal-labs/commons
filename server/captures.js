import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';

const LIMIT = 8 * 1024 * 1024;
const MODES = new Set(['player', 'selfie', 'debug', 'tripod']);
const KINDS = new Set(['photo', 'bug', 'idea', 'lore']);
const STATUSES = new Set(['Mentioned', 'In Progress', 'Verified']);
const MIME = { jpg: 'image/jpeg', png: 'image/png' };
const BUILD = process.env.COMMONS_WORLD_BUILD ?? '0.2.0';
const ROOM = 'founding-hall';

function json(res, status, response) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' });
  res.end(JSON.stringify(response));
}

function imageType(bytes) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 &&
      bytes.at(-2) === 255 && bytes.at(-1) === 217) return 'jpg';
  return null;
}

async function body(req, max) {
  if (Number(req.headers['content-length']) > max) throw Object.assign(new Error('Capture exceeds upload limit.'), { status: 413 });
  const chunks = [];
  let size = 0;
  // Keep the socket available for the structured 413 response.
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > max) throw Object.assign(new Error('Capture exceeds upload limit.'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export function captureRoutes(db, directory, getRevision) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS captures (
      id TEXT PRIMARY KEY, created TEXT NOT NULL, room TEXT NOT NULL,
      build TEXT NOT NULL, revision INTEGER NOT NULL, author TEXT NOT NULL,
      mode TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL,
      notes TEXT NOT NULL, lens TEXT NOT NULL, asset TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS captures_created ON captures(created DESC);
  `);
  if (!db.prepare('PRAGMA table_info(captures)').all().some(column => column.name === 'author_id')) {
    db.exec('ALTER TABLE captures ADD COLUMN author_id TEXT');
  }
  const insert = db.prepare('INSERT INTO captures VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const lookup = db.prepare('SELECT * FROM captures WHERE id = ?');
  const update = db.prepare('UPDATE captures SET notes = ?, status = ? WHERE id = ?');
  const list = db.prepare(`SELECT * FROM captures
    WHERE (? = '' OR kind = ?) AND (? = '' OR mode = ?) AND (? = '' OR status = ?)
      AND (? = '' OR author LIKE '%' || ? || '%') AND (? = '' OR build = ?)
    ORDER BY created DESC, id DESC LIMIT 60 OFFSET ?`);
  const recent = new Map();
  const canEditNotes = (row, author) => row.author_id ? row.author_id === author.id : row.author === author.legacy;
  const expose = (row, author) => {
    const { asset, lens, author_id, ...record } = row;
    return { ...record, canEditNotes: canEditNotes(row, author), lens: JSON.parse(lens), image: '/api/captures/' + record.id + '/image' };
  };

  return async function route(req, res, url, author) {
    if (!author) return json(res, 401, { error: 'Join Commons or sign in to view captures.' });
    try {
      if (url.pathname === '/api/captures') {
        if (req.method === 'GET') {
          const kind = url.searchParams.get('kind') ?? '';
          const mode = url.searchParams.get('mode') ?? '';
          const status = url.searchParams.get('status') ?? '';
          const offset = Math.max(0, Math.min(100000, Number.parseInt(url.searchParams.get('offset'), 10) || 0));
          const byAuthor = (url.searchParams.get('author') ?? '').slice(0, 128);
          const build = (url.searchParams.get('build') ?? '').slice(0, 128);
          return json(res, 200, { author: author.name, items: list.all(kind, kind, mode, mode, status, status,
            byAuthor, byAuthor, build, build, offset).map(row => expose(row, author)) });
        }
        if (req.method !== 'POST') return json(res, 405, { error: 'Use GET or POST.' });
        if (recent.size > 200) for (const [name, time] of recent) if (Date.now() - time > 30000) recent.delete(name);
        if (Date.now() - (recent.get(author.id) ?? 0) < 900) return json(res, 429, { error: 'Wait a moment before saving another shot.' });
        recent.set(author.id, Date.now());

        let metadata;
        try {
          const input = req.headers['x-commons-capture'] ?? '';
          if (input.length > 7000) throw Error();
          metadata = JSON.parse(decodeURIComponent(input));
          if (!MODES.has(metadata.mode) || !KINDS.has(metadata.kind)) throw Error();
        } catch {
          return json(res, 400, { error: 'Invalid capture mode or category.' });
        }
        const cleanPose = value => Array.isArray(value) && value.length === 3 &&
          value.every(n => Number.isFinite(n) && Math.abs(n) <= 1000) ? value : null;
        const lens = JSON.stringify({
          position: cleanPose(metadata.position), rotationRadians: cleanPose(metadata.rotationRadians),
          mount: metadata.mount === 'founding-hall.chair' ? metadata.mount : null,
        });
        const notes = typeof metadata.notes === 'string' ? metadata.notes.trim().slice(0, 1000) : '';
        const revision = getRevision();
        const bytes = await body(req, LIMIT);
        const type = imageType(bytes);
        if (!type || req.headers['content-type'] !== MIME[type]) return json(res, 415, { error: 'Use a JPEG or PNG image.' });
        const id = randomUUID();
        const created = new Date().toISOString();
        const asset = [ROOM, created.slice(0, 10), id + '.' + type].join('/');
        const target = join(directory, asset);
        await mkdir(dirname(target), { recursive: true, mode: 0o750 });
        await writeFile(target, bytes, { flag: 'wx', mode: 0o640, flush: true });
        try {
          insert.run(id, created, ROOM, BUILD, revision, author.name, metadata.mode, metadata.kind,
                     'Mentioned', notes, lens, asset, author.id);
        } catch (error) {
          await unlink(target).catch(() => {});
          throw error;
        }
        return json(res, 201, expose(lookup.get(id), author));
      }

      const match = /^\/api\/captures\/([a-f0-9-]{36})(\/image)?$/.exec(url.pathname);
      const record = match && lookup.get(match[1]);
      if (!record) return json(res, 404, { error: 'Capture not found.' });
      if (!match[2] && req.method === 'GET') return json(res, 200, expose(record, author));
      if (!match[2] && req.method === 'PATCH') {
        let changes;
        try {
          changes = JSON.parse(await body(req, 7000));
          if (!changes || typeof changes !== 'object' ||
              (changes.notes !== undefined && typeof changes.notes !== 'string') ||
              (changes.status !== undefined && !STATUSES.has(changes.status))) throw Error();
        } catch {
          return json(res, 400, { error: 'Invalid capture update.' });
        }
        if (changes.notes !== undefined && !canEditNotes(record, author)) {
          return json(res, 403, { error: 'Only the capture author can edit its note.' });
        }
        const latest = lookup.get(record.id);
        update.run(changes.notes?.trim().slice(0, 1000) ?? latest.notes, changes.status ?? latest.status, record.id);
        return json(res, 200, expose(lookup.get(record.id), author));
      }
      if (match[2] && (req.method === 'GET' || req.method === 'HEAD')) {
        const path = join(directory, record.asset);
        const file = await stat(path);
        res.writeHead(200, {
          'Content-Type': MIME[record.asset.split('.').at(-1)],
          'Content-Length': file.size, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
        });
        if (req.method === 'HEAD') res.end();
        else createReadStream(path).on('error', () => res.destroy()).pipe(res);
        return;
      }
      return json(res, 405, { error: 'Method unavailable.' });
    } catch (error) {
      if (!error.status) console.error('Capture request failed:', error.message);
      if (!res.headersSent) json(res, error.status ?? 500, { error: error.status ? error.message : 'Capture could not be saved or loaded.' });
      else res.destroy();
    }
  };
}
