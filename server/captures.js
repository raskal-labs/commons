import { gardenScope, genesisScope } from './garden-fixture.js';
import { ADD_CAPTURE_AUTHOR, DOMAIN_SCHEMA, LEGACY_CAPTURES } from './startup-schema.js';
import { createReadStream } from 'node:fs';
import { link, mkdir, open, readFile, stat, writeFile, unlink } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';

import { CAPTURE_LIMIT, CAPTURE_MODES, CAPTURE_KINDS, CAPTURE_STATUSES } from './event-log.js';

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

const sha256Of = bytes => createHash('sha256').update(bytes).digest('hex');

async function discardCaptureFile(path) {
  try {
    await unlink(path);
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('Capture cleanup failed:', error.code);
  }
}

async function publishVerifiedCapture(target, bytes) {
  const stage = target + '.stage';
  const file = await open(stage, 'wx', 0o640);
  try {
    try {
      await file.writeFile(bytes);
      await file.sync();
    } finally {
      await file.close();
    }
    const staged = await readFile(stage);
    const sha256 = sha256Of(bytes);
    if (staged.length !== bytes.length || sha256Of(staged) !== sha256) {
      throw new Error('Capture staging verification failed.');
    }
    // Both names are on the same filesystem. Linking fails if the final name exists.
    await link(stage, target);
    return sha256;
  } finally {
    await discardCaptureFile(stage);
  }
}

export function captureRoutes(db, directory, getRevision, audit, startupAudited, gardenRoom = gardenScope.roomId) {
  if (!startupAudited) {
    db.exec(LEGACY_CAPTURES);
    db.exec(DOMAIN_SCHEMA.captures_created);
    if (!db.prepare('PRAGMA table_info(captures)').all().some(column => column.name === 'author_id')) {
      db.exec(ADD_CAPTURE_AUTHOR);
    }
  }
  const insert = db.prepare('INSERT INTO captures VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const lookup = db.prepare('SELECT * FROM captures WHERE id = ?');
  const update = db.prepare('UPDATE captures SET notes = ?, status = ? WHERE id = ?');
  const list = db.prepare(`SELECT * FROM captures
    WHERE (? OR (room = ?) = ?) AND (? = '' OR kind = ?) AND (? = '' OR mode = ?) AND (? = '' OR status = ?)
      AND (? = '' OR author LIKE '%' || ? || '%') AND (? = '' OR build = ?)
    ORDER BY created DESC, id DESC LIMIT 60 OFFSET ?`);
  const recent = new Map();
  // Optional manual-shot retry key lives in the existing lens metadata; no schema change.
  const retryLookup = db.prepare(`SELECT * FROM captures WHERE author_id = ? AND room = ?
    AND json_extract(lens, '$.requestId') = ? ORDER BY created, id LIMIT 1`);
  const canEditNotes = (row, author) => row.author_id ? row.author_id === author.id : row.author === author.legacy;
  const expose = (row, author) => {
    const { asset, lens, author_id, ...record } = row;
    return { ...record, canEditNotes: canEditNotes(row, author), lens: JSON.parse(lens), image: '/api/captures/' + record.id + '/image' };
  };

  return async function route(req, res, url, author) {
    if (!author || (audit && !author.subject)) return json(res, 401, { error: 'Join Commons or sign in to view captures.' });
    const captureRoom = author.room?.roomId ?? ROOM;
    const context = record => ({
      ...audit.context(author.subject),
      ...(record?.room === genesisScope.roomId ? genesisScope : author.room),
    });
    const requireVisit = () => {
      if (author.current && !author.current()) {
        throw Object.assign(new Error('This room visit has ended.'), { status: 403 });
      }
    };
    try {
      requireVisit();
      if (url.pathname === '/api/captures') {
        if (req.method === 'GET') {
          const kind = url.searchParams.get('kind') ?? '';
          const mode = url.searchParams.get('mode') ?? '';
          const status = url.searchParams.get('status') ?? '';
          const offset = Math.max(0, Math.min(100000, Number.parseInt(url.searchParams.get('offset'), 10) || 0));
          const byAuthor = (url.searchParams.get('author') ?? '').slice(0, 128);
          const build = (url.searchParams.get('build') ?? '').slice(0, 128);
          return json(res, 200, { author: author.name, items: list.all(Number(Boolean(author.allRooms)), gardenRoom, Number(Boolean(author.room)), kind, kind, mode, mode, status, status,
            byAuthor, byAuthor, build, build, offset).map(row => expose(row, author)) });
        }
        if (req.method !== 'POST') return json(res, 405, { error: 'Use GET or POST.' });
        if (recent.size > 200) for (const [name, time] of recent) if (Date.now() - time > 30000) recent.delete(name);
        let metadata;
        try {
          const input = req.headers['x-commons-capture'] ?? '';
          if (input.length > 7000) throw Error();
          metadata = JSON.parse(decodeURIComponent(input));
          if (!CAPTURE_MODES.includes(metadata.mode) || !CAPTURE_KINDS.includes(metadata.kind)) throw Error();
          if (metadata.requestId !== undefined && (typeof metadata.requestId !== 'string' ||
              !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(metadata.requestId))) throw Error();
        } catch {
          return json(res, 400, { error: 'Invalid capture mode or category.' });
        }
        const cleanPose = value => Array.isArray(value) && value.length === 3 &&
          value.every(n => Number.isFinite(n) && Math.abs(n) <= 1000) ? value : null;
        const lensData = {
          position: cleanPose(metadata.position), rotationRadians: cleanPose(metadata.rotationRadians),
          mount: !author.room && metadata.mount === 'founding-hall.chair' ? metadata.mount : null,
        };
        const notes = typeof metadata.notes === 'string' ? metadata.notes.trim().slice(0, 1000) : '';
        const revision = author.room ? 0 : getRevision();
        const bytes = await body(req, CAPTURE_LIMIT);
        const type = imageType(bytes);
        if (!type || req.headers['content-type'] !== MIME[type]) return json(res, 415, { error: 'Use a JPEG or PNG image.' });
        const lens = JSON.stringify({ ...lensData, ...(metadata.requestId && {
          requestId: metadata.requestId, sha256: sha256Of(bytes),
          requestFingerprint: sha256Of(Buffer.from(JSON.stringify({mode:metadata.mode,kind:metadata.kind,notes,lensData,sha256:sha256Of(bytes)}))),
        }) });
        const replay = () => metadata.requestId && retryLookup.get(author.id, captureRoom, metadata.requestId);
        const respondReplay = row => {
          if (row.mode !== metadata.mode || row.kind !== metadata.kind || row.lens !== lens) {
            return json(res, 409, { error: 'This photo retry key belongs to a different shot.' });
          }
          return json(res, 200, expose(row, author));
        };
        const existing = replay();
        if (existing) return respondReplay(existing);
        if (Date.now() - (recent.get(author.id) ?? 0) < 900) return json(res, 429, { error: 'Wait a moment before saving another shot.' });
        recent.set(author.id, Date.now());
        const id = randomUUID();
        const created = new Date().toISOString();
        const asset = [captureRoom, created.slice(0, 10), id + '.' + type].join('/');
        const target = join(directory, asset);
        await mkdir(dirname(target), { recursive: true, mode: 0o750 });
        const sha256 = audit ? await publishVerifiedCapture(target, bytes) : null;
        if (!audit) await writeFile(target, bytes, { flag: 'wx', mode: 0o640, flush: true });
        try {
          requireVisit();
          const raced = replay();
          if (raced) {
            await discardCaptureFile(target);
            return respondReplay(raced);
          }
          const save = () => insert.run(id, created, captureRoom, BUILD, revision, author.name, metadata.mode, metadata.kind,
            'Mentioned', notes, lens, asset, author.id).changes;
          if (audit) {
            audit.log.commitCaptureCreation(context(), {
              id, mode: metadata.mode, kind: metadata.kind, chairRevision: revision, byteCount: bytes.length, sha256,
            }, save);
          } else {
            save();
          }
        } catch (error) {
          await discardCaptureFile(target);
          throw error;
        }
        return json(res, 201, expose(lookup.get(id), author));
      }

      const match = /^\/api\/captures\/([a-f0-9-]{36})(\/image)?$/.exec(url.pathname);
      const record = match && lookup.get(match[1]);
      if (!record || (!author.allRooms && (record.room === gardenRoom) !== Boolean(author.room))) return json(res, 404, { error: 'Capture not found.' });
      if (!match[2] && req.method === 'GET') return json(res, 200, expose(record, author));
      if (!match[2] && req.method === 'PATCH') {
        let changes;
        try {
          changes = JSON.parse(await body(req, 7000));
          if (!changes || typeof changes !== 'object' ||
              (changes.notes !== undefined && typeof changes.notes !== 'string') ||
              (changes.status !== undefined && !CAPTURE_STATUSES.includes(changes.status))) throw Error();
        } catch {
          return json(res, 400, { error: 'Invalid capture update.' });
        }
        requireVisit();
        if (audit) {
          let notes, status;
          audit.log.commitCaptureUpdate(context(record), record.id, {
            readChange() {
              const latest = lookup.get(record.id);
              if (!latest) throw Object.assign(new Error('Capture not found.'), { status: 404 });
              if (changes.notes !== undefined && !canEditNotes(latest, author)) {
                throw Object.assign(new Error('Only the capture author can edit its note.'), { status: 403 });
              }
              notes = changes.notes?.trim().slice(0, 1000) ?? latest.notes;
              status = changes.status ?? latest.status;
              return { noteChanged: notes !== latest.notes, before: latest.status, after: status };
            },
            writeState: () => update.run(notes, status, record.id).changes,
          });
          return json(res, 200, expose(lookup.get(record.id), author));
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
        requireVisit();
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
      if (!error.status) console.error('Capture request failed:', audit ? error.code ?? 'save_or_load_failed' : error.message);
      if (!res.headersSent) json(res, error.status ?? 500, { error: error.status ? error.message : 'Capture could not be saved or loaded.' });
      else res.destroy();
    }
  };
}
