import { opticalEnabled, opticalActions } from './feature-policy.js';
import { openSyntheticSurvey } from './scouter-survey.js';
import { genesisNavigation } from './genesis-navigation.js';
import { movementAuthority } from './genesis-navigation.js';
import { tvLauncher } from './tv-launcher.js';
import { checkIncumbent, checkLiveDatabasePath, hasTable, liveConfig, liveGarden, liveVariants } from './live.js';
import { companion } from './companion.js';
import { DOMAIN_SCHEMA, TRANSMISSION_WORLD } from './startup-schema.js';
import { auditStartup, hasStartupLedger, startupActorConfig } from './startup-audit.js';
import { timingSafeEqual, randomUUID } from 'node:crypto';
import { createReadStream, mkdirSync, statSync, realpathSync, lstatSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { WebSocket, WebSocketServer } from 'ws';
import { rehearsalRooms, roomOffer } from './rehearsal-rooms.js';
import { openTransmission, arrivalMs, departureMs } from './transmission.js';
import { roomSpawn } from './room-spawns.js';
import { CHAT_RETENTION_BATCH, validAccent } from './event-log.js';
import { captureRoutes } from './captures.js';
import { appearance, characters, ownerKey } from './characters.js';
import { auditedChair, previewChairConfig } from './preview-chair.js';
import { readFileSync } from 'node:fs';
import { nativeAuth, nativeAuthRoute } from './native-auth.js';
import { nativeReleases } from './native-release.js';
import { PROTOCOL } from '../deploy/native/release.mjs';
import { fileURLToPath } from 'node:url';
import { clientCompatible } from './client-compatibility.js';

const token = process.env.COMMONS_TOKEN;
if (!token || token.length < 16) throw new Error('Set COMMONS_TOKEN to at least 16 characters.');

const proxyKey = process.env.COMMONS_PROXY_KEY;
const proxyAddress = process.env.COMMONS_PROXY_ADDRESS;
const publicOrigin = process.env.COMMONS_ORIGIN;
const proxyOnly = process.env.COMMONS_PROXY_ONLY === '1';
if (proxyOnly && (!proxyKey || !proxyAddress || !publicOrigin)) {
  throw new Error('Proxy-only mode requires a proxy key, address, and public origin.');
}

const residentList = ['JAMES', 'STEVE', 'DEBUG', 'SKYE'].map(role => process.env['COMMONS_' + role + '_ACCOUNT']);
const live = liveConfig(process.env, residentList);
const internalOrigin = process.env.COMMONS_INTERNAL_ORIGIN;
if (internalOrigin && (!live || internalOrigin !== 'https://commons.rsk.al' || publicOrigin !== 'https://commons.raskal.io')) {
  throw new Error('Invalid Commons internal origin.');
}
function expectedOrigin(request) {
  return internalOrigin && request.headers.host === new URL(internalOrigin).host ? internalOrigin : publicOrigin;
}
const residentGate = process.env.COMMONS_RESIDENT_GATE === '1';
if (residentGate && (!proxyOnly || !residentList.every(account => /^[a-zA-Z0-9._@-]{1,128}$/.test(account ?? '')) ||
    new Set(residentList).size !== 4 || !live && !['127.0.0.1', '::1'].includes(process.env.COMMONS_HOST ?? '127.0.0.1'))) {
  throw new Error('Resident gate requires four distinct account subjects and a loopback-only authenticated proxy.');
}

function authenticatedProxy(request) {
  if (['remote-user', 'x-commons-proxy-key', 'x-commons-tv'].some(name => request.rawHeaders.filter((value, index) => index % 2 === 0 && value.toLowerCase() === name).length > 1)) return false;
  return Boolean(proxyKey && request.socket.remoteAddress === proxyAddress &&
    sameSecret(request.headers['x-commons-proxy-key'], proxyKey) &&
    request.headers['remote-user'] && (!residentGate || residentList.includes(request.headers['remote-user'])));
}

const tv = tvLauncher({ enabled: process.env.COMMONS_TV_LAUNCHER === '1' && Boolean(live) && proxyOnly, peer: proxyAddress, key: proxyKey, origin: internalOrigin, authenticated: authenticatedProxy, expectedOrigin });

const companionEnabled = process.env.COMMONS_COMPANION === '1';
if (companionEnabled && !proxyOnly) throw new Error('Companion requires proxy-only sign-in.');
const phones = companionEnabled && companion({ origin: expectedOrigin, authenticated: authenticatedProxy, send, opticalEnabled });

const previewConfig = live || previewChairConfig(process.env, proxyOnly);
const startupActor = startupActorConfig(process.env, previewConfig);
const profileMode = Boolean(live) || process.env.COMMONS_REVIEW_PROFILES === '1';
if (profileMode && !startupActor) throw new Error('Review profiles require audited startup.');
const rehearsalMode = process.env.COMMONS_REVIEW_ROOM_REHEARSAL === '1';
if (rehearsalMode && !profileMode) throw new Error('Room rehearsal requires authenticated review profiles.');
const gardenMode = process.env.COMMONS_REVIEW_GARDEN_FIXTURE === '1';
const host = process.env.COMMONS_HOST ?? '127.0.0.1';
if (gardenMode && (!rehearsalMode || !proxyOnly || !['127.0.0.1', '::1'].includes(host) ||
    !process.env.COMMONS_DB || !process.env.COMMONS_WEB_ROOT)) {
  throw new Error('Garden fixture requires authenticated loopback rehearsal with explicit disposable paths.');
}
const transmissionMode = process.env.COMMONS_REVIEW_TRANSMISSION === '1';
if (transmissionMode && (!gardenMode || !process.env.COMMONS_DB.startsWith('/tmp/') ||
    previewConfig.worldId !== TRANSMISSION_WORLD ||
    process.env.COMMONS_JAMES_ACCOUNT && process.env.COMMONS_JAMES_ACCOUNT !== 'review-james' ||
    process.env.COMMONS_STEVE_ACCOUNT && process.env.COMMONS_STEVE_ACCOUNT !== 'review-stephen')) {
  throw new Error('Transmission requires the disposable review world and synthetic founder identities.');
}
const genesisMode = process.env.COMMONS_REVIEW_GENESIS === '1';
if (genesisMode && !transmissionMode) throw new Error('Genesis integration requires disposable transmission rehearsal.');
if (!transmissionMode && previewConfig?.worldId === TRANSMISSION_WORLD) {
  throw new Error('This synthetic review world requires transmission mode.');
}
const scouterMode = process.env.COMMONS_SCOUTER_SYNTHETIC === '1';
if (scouterMode && (live || !genesisMode || previewConfig?.environmentId !== 'scouter-synthetic-fixture')) {
  throw new Error('Scouter fixture requires isolated synthetic Genesis transmission scope.');
}
const database = resolve(process.env.COMMONS_DB ?? 'data/commons.sqlite');
const webRoot = resolve(process.env.COMMONS_WEB_ROOT ?? 'public');
if (transmissionMode && (!database.startsWith('/tmp/') ||
    realpathSync(dirname(database)) !== dirname(database) ||
    [database, database + '-wal', database + '-shm', resolve(dirname(database), 'captures')]
      .some(path => lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()))) {
  throw new Error('Transmission paths must be local disposable files.');
}
const migratingLive = process.argv[2] === '--migrate-live';
if (migratingLive && !live) throw new Error('Migration requires explicit Live mode.');
if (live) checkLiveDatabasePath(database);
mkdirSync(dirname(database), { recursive: true });
const db = new DatabaseSync(database);
const hasLive = hasTable(db, 'live_transmission');
if ((!live && hasLive) || (live && !hasLive && !migratingLive)) {
  throw new Error('Live state must be migrated explicitly and cannot run in review.');
}
if (migratingLive) checkIncumbent(db);
if (!startupActor && hasStartupLedger(db)) throw new Error('This database requires audited startup.');
if (!startupActor) db.exec('PRAGMA journal_mode = WAL');
const hasTransmission = db.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'review_transmission'").get();
if (Boolean(hasTransmission) !== transmissionMode &&
    (hasTransmission || db.prepare("SELECT 1 FROM sqlite_schema LIMIT 1").get())) {
  throw new Error('Transmission requires its own fresh review database.');
}
const startupLog = startupActor && auditStartup(db, previewConfig, startupActor, profileMode, Boolean(live));
if (migratingLive) {
  const { watermark } = db.prepare('SELECT MAX(stream_seq) AS watermark FROM audit_events').get();
  console.log(JSON.stringify({ world: live.worldId, environment: live.environmentId, watermark }));
  db.close();
  process.exit(0);
}
const transmission = (transmissionMode || live) && openTransmission(db, live ? liveVariants : undefined);
if (startupLog) {
  db.exec('PRAGMA journal_mode = WAL');
} else {
  db.exec(DOMAIN_SCHEMA.chair);
  db.exec('INSERT OR IGNORE INTO chair VALUES (1, 1.9, 1.7, 0)');
  db.exec(DOMAIN_SCHEMA.chat);
}
const updateChair = db.prepare('UPDATE chair SET x = ?, z = ?, revision = ? WHERE id = 1');
const insertChat = db.prepare('INSERT INTO chat (name, text, time) VALUES (?, ?, ?)');
const readChat = db.prepare('SELECT name, text, time FROM chat ORDER BY id DESC LIMIT 100');
const trimChat = db.prepare('DELETE FROM chat WHERE id <= (SELECT MAX(id) - 500 FROM chat)');
const readChair = db.prepare('SELECT x, z, revision FROM chair WHERE id = 1');
const previewChair = previewConfig && auditedChair(db, previewConfig, readChair, startupLog);
const insertPreviewChat = previewChair && db.prepare('INSERT INTO chat (name, text, time) VALUES (?, ?, ?) RETURNING id');
const trimPreviewChat = previewChair && db.prepare(`DELETE FROM chat WHERE id IN (
  SELECT id FROM chat WHERE id <= (SELECT MAX(id) - 500 FROM chat) ORDER BY id LIMIT ?
) RETURNING id`);
insertPreviewChat?.setReadBigInts(true);
trimPreviewChat?.setReadBigInts(true);
let chair = { ...readChair.get(), occupant: null };
const players = new Map();
const profiles = characters(db, previewChair?.log, previewConfig, startupLog, profileMode);
const nativeConfig = process.env.COMMONS_NATIVE_CONFIG && JSON.parse(readFileSync(process.env.COMMONS_NATIVE_CONFIG));
const nativeFixture = process.env.COMMONS_NATIVE_FIXTURE === '1';
if (nativeConfig && (!proxyOnly || !residentGate || nativeFixture &&
    (live || !database.startsWith('/tmp/') || !['127.0.0.1', '::1'].includes(host)))) throw Error('Native candidate requires the existing four-resident proxy boundary; fixture must be disposable.');
if (nativeConfig && !nativeFixture && !nativeConfig.packages) throw Error('Native production requires verified release manifests and a build allowlist.');
if (nativeConfig && nativeConfig.residents.some(row =>
  row.account !== residentList[['James', 'Stephen', 'Debug', 'Skye'].indexOf(row.resident)])) throw Error('Native binding differs from existing browser resident gate.');
const native = nativeConfig && nativeAuth(nativeConfig, { findResident: account => profiles.find(ownerKey(account)), fixture: nativeFixture });
const packages = nativeConfig?.packages && nativeReleases(nativeConfig.packages);
function nativeTransport(request) {
  return Boolean(native && request.socket.remoteAddress === proxyAddress &&
    sameSecret(request.headers['x-commons-proxy-key'], proxyKey) &&
    !['x-commons-proxy-key', 'x-forwarded-proto'].some(name => request.rawHeaders.filter((value, index) => index % 2 === 0 && value.toLowerCase() === name).length > 1) &&
    (request.headers['x-forwarded-proto'] === 'https' || nativeFixture));
}
const active = new Map();
const spendMovement = movementAuthority();
let shuttingDown = false;
function publicCharacter(profile) {
  return { characterId: profile.id, name: profile.name, model: profile.model, palette: profile.palette,
    ...(profileMode && { accent: profile.accent }) };
}
const hallTableSeats = [
  { seatId: 'hall/south', x: 0, z: 2.27, yaw: 0 },
  { seatId: 'hall/north', x: 0, z: -2.27, yaw: Math.PI },
  { seatId: 'hall/west', x: -2.3, z: 0, yaw: -Math.PI / 2 },
  { seatId: 'hall/east', x: 2.3, z: 0, yaw: Math.PI / 2 },
];
function hallAccepts(pose) {
  return Number.isFinite(pose.x) && Number.isFinite(pose.z) && Number.isFinite(pose.yaw) &&
    Math.abs(pose.x) <= 7 && Math.abs(pose.z) <= 7 &&
    Math.hypot(pose.x, pose.z) >= 1.55 &&
    (live ? hallTableSeats.every(seat => Math.hypot(pose.x-seat.x,pose.z-seat.z) >= .65) : Math.hypot(pose.x - chair.x, pose.z - chair.z) >= 0.65);
}
function guestSpawnX(room, preferred) {
  const peers = [...players.values()].filter(peer => peer.room === room);
  for (const offset of [1.1, 2.3, 3.5, 4.7, 5.9, 6.9]) {
    for (const x of [Math.sign(preferred) * offset, -Math.sign(preferred) * offset]) {
      if (hallAccepts({ x, z: 5.7, yaw: 0 }) &&
          peers.every(peer => Math.hypot(peer.x - x, peer.z - 5.7) >= 0.9)) return x;
    }
  }
  return preferred;
}

function safePose(profile, spawnX) {
  const fallback = { x: spawnX, z: 5.7, yaw: 0 };
  if (!profileMode && (!profile || !hallAccepts(profile))) return fallback;
  return roomSpawn(profile, hallAccepts, [fallback, { ...fallback, x: -spawnX }]);
}
const rooms = (live || rehearsalMode) && rehearsalRooms(db, previewConfig, hallAccepts, live || gardenMode, live || genesisMode);
const readGardenChat = live && db.prepare('SELECT name, text, time FROM garden_chat ORDER BY id DESC LIMIT 100');
const insertGardenChat = live && db.prepare('INSERT INTO garden_chat (name, text, time) VALUES (?, ?, ?) RETURNING id');
insertGardenChat?.setReadBigInts(true);
if (transmission) {
  rooms.hall.stone = { x: 0, z: 4.65, color: '#47dbaf',
    arrivals: [.93, .23, 1.63].map(x => ({ x, z: 5.42, yaw: Math.PI })) };
  if (live) {
    rooms.hall.tableSeats = hallTableSeats;
    rooms.hall.stoneRevealed = false;
    Object.assign(rooms.hall.stone, { x: 0, z: 0, ground: .93, scale: .65, color: '#ff333f', table: true });
  }
  rooms.fixture.stone = { x: .93, z: 6.18, color: '#47dbaf',
    arrivals: [0, -.7, .7].map(x => ({ x, z: 5.7, yaw: 0 })) };
}
const captureSessions = new Map();
const gardenCaptureVisits = new Map();
const captures = captureRoutes(db, resolve(dirname(database), 'captures'), () => chair.revision, previewChair && {
  log: previewChair.log,
  context: subject => ({ ...previewConfig, actorId: previewChair.actorFor(subject) }),
}, startupLog, live ? liveGarden : undefined);
let survey;
if (scouterMode && opticalEnabled) {
  rooms.fixture.scouterFixture = true;
  const navigation = genesisNavigation();
  survey = openSyntheticSurvey({ db, log: previewChair.log, scope: previewConfig,
    capturesDirectory: resolve(dirname(database), 'captures'), navigation, fixture: true,
    observe: (_who, pose, specimen) => {
      const dx=specimen.position.x-pose.x, dz=specimen.position.z-pose.z, distance=Math.hypot(dx,dz);
      if (distance > .1 && (-Math.sin(pose.yaw)*dx-Math.cos(pose.yaw)*dz)/distance < .5) return false;
      const count=Math.max(1,Math.ceil(distance/.2));let from=pose;
      for(let i=1;i<=count;i++) {
        const to={x:pose.x+dx*i/count,z:pose.z+dz*i/count,yaw:pose.yaw};
        if(!navigation.step(from,to))return false;
        from=to;
      }
      return true;
    },
  });
}
function captureAuthor(req, proxySignedIn) {
  if (proxySignedIn) {
    const subject = String(req.headers['remote-user']);
    const owner = ownerKey(subject);
    return { id: owner, name: profiles.find(owner)?.name ?? 'Commons visitor', legacy: subject.slice(0, 128), subject };
  }
  const value = req.headers.authorization;
  if (!value?.startsWith('Bearer ')) return null;
  return captureSessions.get(value.slice(7)) ?? (sameSecret(value.slice(7)) ? { id: 'local-editor', name: 'local-editor' } : null);
}

const types = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.wasm', 'application/wasm'], ['.pck', 'application/octet-stream'], ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'], ['.ico', 'image/x-icon'], ['.woff', 'font/woff'],
]);
const http = createServer((req, res) => {
  if (req.url === '/native' || req.url.startsWith('/native/')) {
    if (!nativeTransport(req)) return res.writeHead(403).end();
    let path;
    try { path = new URL(req.url, 'http://localhost').pathname; } catch { return res.writeHead(400).end(); }
    if (path.startsWith('/native/releases/')) {
      if (!packages || !native.authenticate(req) && !authenticatedProxy(req)) return res.writeHead(403).end();
      return packages.route(req, res, path);
    }
    void nativeAuthRoute(native, req, res, path); return;
  }
  if (tv.prepare(req, res)) return;
  if (proxyOnly && !req.tvAsset && !authenticatedProxy(req)) {
    res.writeHead(403).end();
    return;
  }
  let url, path;
  try {
    url = new URL(req.url, 'http://localhost');
    path = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (path === '/launcher' && !req.tvAsset && !req.tvSession && live && authenticatedProxy(req)) {
    res.writeHead(302, {Location:'/tv/launcher','Cache-Control':'no-store'}).end();return;
  }
  if (path === '/controller/tv') { if (req.tvSession || !authenticatedProxy(req)) return res.writeHead(403).end(); return tv.phone(req,res,req.headers['remote-user'],expectedOrigin(req)); }
  if (url.pathname === '/api/captures' || url.pathname.startsWith('/api/captures/')) {
    let author;
    if (rooms && (!live || req.method === 'POST' || req.headers.authorization)) {
      const header = req.headers.authorization;
      const subject = authenticatedProxy(req) && String(req.headers['remote-user']);
      author = subject && header?.startsWith('Bearer ') && gardenCaptureVisits.get(header.slice(7));
      if (!author || author.subject !== subject || !author.current()) {
        res.writeHead(403).end('An active capture-enabled room visit is required.');
        return;
      }
    }
    const origin = req.headers.origin;
    const allowedOrigin = expectedOrigin(req) ?? 'http://' + req.headers.host;
    if (req.method !== 'GET' && req.method !== 'HEAD' && origin && origin !== allowedOrigin) {
      res.writeHead(403).end();
      return;
    }
    const fallback = author || captureAuthor(req, authenticatedProxy(req));
    if (live && !author && fallback) fallback.allRooms = true;
    void captures(req, res, url, fallback);
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  if (path.startsWith('/controller')) {
    if (!phones || path !== '/controller' && path !== '/controller.js' && path !== '/controller.css') return res.writeHead(404).end();
    path = path === '/controller' ? '/controller.html' : path;
    const socketOrigin = live ? new URL(expectedOrigin(req)).origin.replace(/^http/, 'ws') : null;
    res.setHeader('Content-Security-Policy',
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" +
      (socketOrigin ? "; connect-src 'self' " + socketOrigin + '/controller/socket' : ''));
  }
  if (url.pathname === '/controller.html') return res.writeHead(404).end();
  if (path === '/captures') path = '/captures.html';
  if (path === '/session') {
    const proxySignIn = authenticatedProxy(req);
    const owner = ownerKey(proxySignIn ? req.headers['remote-user'] : null, req.headers['x-commons-player-key']);
    const profile = profiles.find(owner);
    const state = profile ? { proxySignIn, profile: publicCharacter(profile) } : { proxySignIn };
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      .end(req.method === 'HEAD' ? undefined : JSON.stringify(state));
    return;
  }
  if (path === '/healthz') {
    res.writeHead(200, {
      'Content-Type': 'text/plain', 'Cache-Control': 'private, no-store',
      ...(live && { 'X-Commons-Release': process.env.COMMONS_WORLD_BUILD ?? 'unknown' }),
    }).end(req.method === 'HEAD' ? undefined : 'ok');
    return;
  }
  const target = resolve(webRoot, '.' + (path === '/' ? '/index.html' : path));
  if (!opticalEnabled && ['captures.html', 'inbox.js'].some(file => target === resolve(webRoot, file))) return res.writeHead(404).end();
  const contentType = types.get(extname(target));
  if (!target.startsWith(webRoot + sep) || !contentType) {
    res.writeHead(404).end();
    return;
  }
  try {
    const gzipAccepted = (req.headers['accept-encoding'] ?? '').split(',').some(encoding =>
      /^gzip(?:\s*;\s*q=(?:1(?:\.0{0,3})?|0\.\d{0,2}[1-9]\d{0,2}))?$/i.test(encoding.trim()));
    const compressed = ['.wasm', '.pck', '.js'].includes(extname(target)) && gzipAccepted &&
      statSync(target + '.gz', { throwIfNoEntry: false })?.isFile();
    const source = compressed ? target + '.gz' : target;
    const file = statSync(source);
    if (!file.isFile()) throw new Error('Not a file');
    res.writeHead(200, {
      'Content-Type': contentType, 'Content-Length': file.size,
      'X-Content-Type-Options': 'nosniff', 'Cache-Control': proxyOnly || path.startsWith('/controller') ? 'private, no-store' : 'no-cache',
      'Vary': 'Accept-Encoding', ...(live && { 'X-Commons-Release': process.env.COMMONS_WORLD_BUILD ?? 'unknown' }), ...(compressed ? { 'Content-Encoding': 'gzip' } : {}),
    });
    if (req.method === 'HEAD') res.end();
    else createReadStream(source).on('error', () => res.destroy()).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});
const sockets = new WebSocketServer({ noServer: true, path: '/world', maxPayload: 8192 });
http.on('upgrade', (request, socket, head) => {
  if (tv.prepare(request)) return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
  if (request.url === '/controller/socket' && phones) return phones.upgrade(request, socket, head);
  if (request.url !== '/world') return socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
  const proxySignedIn = authenticatedProxy(request);
  const nativeSession = nativeTransport(request) && native.authenticate(request);
  const origin = request.headers.origin;
  if ((proxyOnly && !proxySignedIn && !nativeSession) || (nativeSession ? Boolean(origin) : expectedOrigin(request) && (live || origin || internalOrigin && request.headers.host === new URL(internalOrigin).host) && origin !== expectedOrigin(request))) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  sockets.handleUpgrade(request, socket, head, ws => {
    if (nativeSession) { ws.commonsNative = true; native.track(request, ws); }
    else tv.track(request, ws);
    sockets.emit('connection', ws, nativeSession ? nativeSession.account : proxySignedIn ? request.headers['remote-user'] : null);
  });
});

function send(socket, message) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function presence({ characterId, room, standingPose, ...player }) {
  return player;
}

function publish(message, room) {
  const payload = JSON.stringify(message);
  for (const [socket, player] of players) {
    if (player.room === room && socket.readyState === WebSocket.OPEN) {
      socket.send(payload);
      if (message.type === 'chat' && phones) phones.update(active.get(player.characterId)?.account, message.entry);
    }
  }
}

function snapshot(room, socket) {
  const inHall = !rooms || room === rooms.hall;
  return {
    players: [...players].filter(([peer, player]) => peer !== socket && player.room === room)
      .map(([, player]) => presence(player)),
    chair: inHall ? chair : null,
    chat: inHall ? readChat.all().reverse() : live ? readGardenChat.all().reverse() : room.chat ?? [],
    ...(previewChair && inHall && { chairPreview: previewChair.target }),
  };
}

function sameSecret(value, secret = token) {
  if (typeof value !== 'string') return false;
  const supplied = Buffer.from(value);
  const expected = Buffer.from(secret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function position(x, z, limit) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  return {
    x: Math.round(Math.max(-limit, Math.min(limit, x)) * 100) / 100,
    z: Math.round(Math.max(-limit, Math.min(limit, z)) * 100) / 100,
  };
}

const roomActions = ['move', 'place', 'sit', 'stand', 'chat', 'profileAccent', 'changeRoom', 'beginTransmission', 'cancelTransmission',
  'surveyStatus', 'surveyAccept', 'surveyDefer', 'surveyScan', 'surveyAttach', 'transmissionPresented', 'receiveOptical', 'ackOpticalOffer', 'ackOptical', 'opticalLens'];
const rejectRoom = (socket, reason) => send(socket, { type: 'roomChangeRejected', reason });
const reject = (socket, reason) => send(socket, { type: 'notice', reason });

sockets.on('connection', (socket, account) => {
  const proxySignedIn = Boolean(account);
  let character, owner;
  let previewActor;
  let room = rooms ? rooms.hall : undefined;
  let visit = rooms ? randomUUID() : undefined;
  let lastPose, poseSaved = 0;
  let passage, presentAfter = 0;
  function surveyWho() {
    return { ...room.scope, actorId:previewActor, characterId:character.id, captureAuthorId:owner };
  }
  function surveyState() { return survey && room === rooms.fixture ? survey.state(surveyWho()) : null; }
  function optical() {
    return opticalEnabled ? transmission.state(character.id, account) : {};
  }
  function sendOptical() {
    send(socket, { type: 'opticalState', state: optical() });
  }
  function canReachStone(player) {
    return room.tableSeats ? Boolean(player.seated && player.seatId && room.stoneRevealed) : !player.seated && Math.hypot(player.x - room.stone.x, player.z - room.stone.z) <= 1.65;
  }
  function clearPassage(player) {
    if (!passage) return;
    passage = undefined;
    publish({ type: 'passageEnded', id: player.id }, room);
  }
  function savePose() {
    if (!character || !lastPose || active.get(character.id)?.socket !== socket) return;
    try {
      if (rooms) {
        previewChair.log.commitCharacterPose({ ...room.scope, actorId: previewActor }, character.id, lastPose, {
          readState: () => room.spawns.read(character.id),
          writeState: pose => room.spawns.save(character.id, pose),
        });
      } else {
        profiles.save(character.id, lastPose, owner, previewActor);
      }
      poseSaved = Date.now();
      lastPose = null;
    } catch (error) {
      console.error('Character pose save failed:', previewChair ? error.code : error.message);
    }
  }
  function issuePhone(player) {
    const context = () => {
      if (active.get(character?.id)?.socket !== socket || !players.has(socket) || passage ||
          (rooms && room === rooms.fixture && !room.ground)) return null;
      return room?.ground ? room.chat.slice(-30) : readChat.all().slice(0,30).reverse();
    };
    if (!context()) return null;
    return phones.issue(account,socket,context,text=>postChat(player,text),state=>{
      if(socket.bufferedAmount<8192)send(socket,{type:'companionControls',state});
    },action=>{
      if(socket.bufferedAmount<8192)send(socket,{type:'companionAction',...action});
    });
  }
  function depart(player) {
    if (phones) phones.revoke(account, socket);
    if (!previewChair || !shuttingDown) savePose();
    if (character && active.get(character.id)?.socket === socket) active.delete(character.id);
    clearPassage(player);
    players.delete(socket);
    if (captureToken) captureSessions.delete(captureToken);
    clearGardenCaptureVisit();
    leaveRoom(player);
  }
  function leaveRoom(player) {
    if (chair.occupant === player.id) {
      chair.occupant = null;
      publish({ type: 'chair', chair }, room);
    }
    publish({ type: 'left', id: player.id }, room);
    if (room?.tableSeats && ![...players.values()].some(peer => peer.room === room)) room.stoneRevealed = false;
  }
  let captureToken, gardenCaptureToken;
  function clearGardenCaptureVisit() {
    if (gardenCaptureToken) gardenCaptureVisits.delete(gardenCaptureToken);
    gardenCaptureToken = undefined;
  }
  function setCaptureVisit(player) {
    gardenCaptureToken = randomUUID();
    const capturedVisit = visit;
    gardenCaptureVisits.set(gardenCaptureToken, {
      id: owner, name: player.name, legacy: live ? account : undefined, subject: account, room: room.ground ? room.scope : undefined,
      current: () => visit === capturedVisit && players.get(socket) === player &&
        socket.readyState === WebSocket.OPEN && active.get(character.id)?.socket === socket,
    });
  }
  const loginDeadline = setTimeout(() => socket.close(1008, 'Join timeout'), 8000);
  let budget = 50;
  let nextBudget = Date.now() + 1000;
  let alive = true;
  const pulse = setInterval(() => {
    if (!alive) return socket.terminate();
    alive = false;
    socket.ping();
  }, 20000);

  socket.on('pong', () => { alive = true; });
  socket.on('error', () => socket.terminate());
  socket.on('message', (bytes, binary) => {
    const now = Date.now();
    if (now >= nextBudget) {
      budget = 50;
      nextBudget = now + 1000;
    }
    if (--budget < 0 || binary || socket.readyState !== WebSocket.OPEN) return;
    let message;
    try {
      message = JSON.parse(bytes.toString());
    } catch {
      return;
    }
    if (!message || typeof message !== 'object') return;
    const player = players.get(socket);
    if (!player) {
      if (!clientCompatible(message, { native: socket.commonsNative, builds: packages?.builds })) {
        send(socket, { type: 'upgradeRequired', protocol: PROTOCOL, reason: socket.commonsNative
          ? 'Install a compatible Commons release from /native/releases/current/manifest.json, then reconnect.'
          : 'Reload Commons to upgrade the browser client. If this persists, contact the operator.' });
        return socket.close(4002, 'Upgrade Commons before reconnecting.');
      }
      if (message.type !== 'join' || (!proxySignedIn && !sameSecret(message.token))) {
        return socket.close(1008, 'Invalid room key');
      }
      if ((profileMode || socket.commonsNative) && ['characterId', 'owner', 'actorId', 'roomId', 'roomRevision', 'account', 'subject'].some(key => Object.hasOwn(message, key))) {
        return socket.close(1008, 'Join scope is assigned by the server.');
      }
      owner = ownerKey(account, message.playerKey);
      const outfit = message.model === undefined && message.palette === undefined ? null : appearance(message.model, message.palette);
      if ((message.model !== undefined || message.palette !== undefined) && !outfit) {
        return socket.close(1008, 'Choose a valid avatar and colour palette');
      }
      let existing = profiles.find(owner);
      const requested = typeof message.name === 'string' ? message.name.trim().slice(0, 32) : '';
      const name = requested || existing?.name;
      if (!name || /[\u0000-\u001f\u007f]/.test(name)) return socket.close(1008, 'Enter a display name');
      const previous = existing && active.get(existing.id);
      if (socket.commonsTV && previous) return socket.close(4001, 'This player is active in another session. Disconnect there before entering on TV.');
      if (players.size >= 12 && !previous) return socket.close(1008, 'The hall is full');
      if (previous && !previewChair) {
        previous.depart();
        previous.socket.close(4001, 'Character continued in another session.');
        existing = profiles.find(owner);
      }
      clearTimeout(loginDeadline);
      try {
        if (previewChair) previewActor = previewChair.actorFor(account);
        character = owner ? profiles.open(owner, existing, name, outfit, previewActor) : undefined;
      } catch (error) {
        console.error('Character could not be opened:', previewChair ? error.code : error.message);
        return socket.close(1011, 'Could not open your character.');
      }
      if (previous && previewChair) {
        previous.depart();
        previous.socket.close(4001, 'Character continued in another session.');
        character = profiles.find(owner);
      }
      const preferred = players.size % 2 ? 1.1 : -1.1;
      const spawnX = character || profileMode ? preferred : guestSpawnX(room, preferred);
      const joined = { id: randomUUID(), name, ...safePose(profileMode ? profiles.spawn(character.id) : character, spawnX), seated: false };
      if (outfit) Object.assign(joined, outfit);
      if (character) {
        Object.assign(joined, publicCharacter(character));
        active.set(character.id, {socket, account, savePose, depart: () => depart(joined)});
        poseSaved = now;
      }
      if (!proxySignedIn) {
        captureToken = randomUUID();
        captureSessions.set(captureToken, { id: owner ?? joined.id, name, legacy: name });
      }
      if (transmission) {
        const item = optical();
        if (item.itemId) joined.optical = { name: item.name, lowered: item.lowered };
        if (transmission.inGarden(character.id)) {
          room = rooms.fixture;
          const spawn = room.spawn(character.id);
          Object.assign(joined, spawn, { groundY: room.ground(spawn) });
          presentAfter = now + arrivalMs;
        }
        setCaptureVisit(joined);
      }
      send(socket, {
        captureToken: gardenCaptureToken ?? captureToken, type: 'welcome', self: joined, ...snapshot(room, socket), ...(scouterMode && {survey:surveyState()}),
        ...(rooms && { room: roomOffer(room, visit) }),
        ...(profileMode && { profileAccent: 1 }),
        ...(phones && proxySignedIn && { companion: true }),
        ...(transmission && { optical: optical() }),
      });
      joined.room = room;
      players.set(socket, joined);
      publish({ type: 'player', player: presence(joined) }, room);
      if (phones && socket.commonsTV) tv.ready(socket, () => issuePhone(joined));
      return;
    }

    if (phones && proxySignedIn && message.type === 'revokeCompanion') {
      phones.revoke(account, socket);
      return;
    }
    if (phones && proxySignedIn && message.type === 'pairCompanion') {
      const code = issuePhone(player);
      if (!code) return reject(socket, 'Open communications before pairing.');
      return send(socket, { type: 'companionCode', code });
    }
    if (message.type === 'companionActionAck' && phones && proxySignedIn &&
        Object.keys(message).every(key => ['type','visit','sequence','status'].includes(key))) {
      phones.acknowledge(account, socket, message.sequence, message.status);
      return;
    }


    if (rooms && roomActions.includes(message.type)) {
      if (message.visit !== visit) {
        const reply = message.type === 'changeRoom' ? rejectRoom : reject;
        return reply(socket, 'This room visit has ended.');
      }
      delete message.visit;
      if (!opticalEnabled && opticalActions.includes(message.type)) return reject(socket, 'Optical functionality is suspended.');
      if (message.type.startsWith('survey')) {
        if (!survey || room !== rooms.fixture || passage) return reject(socket, 'Synthetic survey unavailable.');
        try {
          const fields=message.type==='surveyAttach'?['type','captureId']:['type'];
          if(Object.keys(message).some(key=>!fields.includes(key)))throw Error('Invalid synthetic survey action.');
          const who=surveyWho();
          if(message.type==='surveyAccept')survey.accept(who);
          else if(message.type==='surveyDefer')survey.defer(who);
          else if(message.type==='surveyScan'){
            const equipment=optical();
            if(!equipment.itemId||equipment.pendingReceipt||!equipment.lowered)throw Error('Acknowledged active optical equipment required.');
            survey.scan(who,player);
          }
          else if(message.type==='surveyAttach')survey.attach(who,message.captureId);
          send(socket,{type:'surveyState',state:surveyState()});
        } catch { reject(socket,'Synthetic survey action unavailable; check acceptance, visibility, range and saved photo ownership.'); }
        return;
      }
      if (transmission) {
        if (message.type === 'beginTransmission') {
          if (Object.keys(message).length !== 1 || !canReachStone(player) ||
              (passage && now <= passage.expires)) return rejectRoom(socket, room.tableSeats ? 'Sit at the table to use Safe Passage.' : 'Stand near the Safe Passage stone.');
          passage = { id: randomUUID(), ready: now + departureMs, expires: now + 8000 };
          if (phones) phones.revoke(account, socket);
          send(socket, { type: 'passageStarted', passage: passage.id });
          for (const [peer, other] of players) {
            if (peer !== socket && other.room === room) send(peer, { type: 'passageEffect', id: player.id });
          }
          return;
        }
        if (message.type === 'cancelTransmission') {
          clearPassage(player);
          return;
        }
        if (passage && now > passage.expires) clearPassage(player);
        if (passage && message.type !== 'changeRoom') return;
        if (['transmissionPresented', 'receiveOptical', 'ackOpticalOffer', 'ackOptical', 'opticalLens'].includes(message.type)) {
          try {
            const allowed = previewChair.log.commitTransmission({ ...room.scope, actorId: previewActor },
              character.id, audit => transmission.action(character.id, account, message.type,
                message, room === rooms.fixture && presentAfter > 0 && now >= presentAfter, audit));
            if (!allowed) return reject(socket, 'That transmission action is unavailable.');
            const item = optical();
            if (item.itemId && (!player.optical || player.optical.lowered !== item.lowered)) {
              player.optical = { name: item.name, lowered: item.lowered };
              publish({ type: 'player', player: presence(player) }, room);
            }
            sendOptical();
          } catch (error) {
            console.error('Transmission write failed:', error.code);
            reject(socket, 'Could not save equipment progress. Try again.');
          }
          return;
        }
      }
      if (message.type === 'changeRoom') {
        const target = room.exit;
        if (transmission) {
          if (!passage || passage.id !== message.passage || now < passage.ready || !canReachStone(player)) {
            clearPassage(player);
            return rejectRoom(socket, 'Safe Passage expired or is unavailable.');
          }
          delete message.passage;
          clearPassage(player);
        }
        if (Object.keys(message).length !== 3 || message.roomId !== target.scope.roomId ||
            message.roomRevision !== target.scope.roomRevision) {
          return rejectRoom(socket, 'That room exit is unavailable.');
        }
        let arrival;
        if (transmission) {
          const occupied = [...players.values()].filter(peer => peer.room === target);
          const landing = room.stone.arrivals.find(pose => target.accepts(pose) &&
            occupied.every(peer => Math.hypot(pose.x - peer.x, pose.z - peer.z) >= .6));
          if (!landing) return rejectRoom(socket, 'Make room at the destination stone and try again.');
          arrival = {
            spawn: landing,
            record: () => transmission.land(character.id, target === rooms.fixture),
            ...(live && target === rooms.fixture && { recordCanonicalFirst: true }),
          };
        }
        let spawn;
        try {
          spawn = previewChair.log.commitRoomChange(previewActor, character.id, room, target, lastPose, arrival);
        } catch (error) {
          console.error('Room change failed:', error.code);
          return rejectRoom(socket, 'Could not change rooms. Try again.');
        }
        if (phones) phones.revoke(account, socket);
        players.delete(socket);
        leaveRoom(player);
        clearGardenCaptureVisit();
        room = target;
        visit = randomUUID();
        lastPose = null;
        poseSaved = now;
        Object.assign(player, spawn, { room, seated: false });
        delete player.standingPose;
        delete player.seatId;
        delete player.eyeY;
        delete player.groundY;
        if (room.ground) {
          player.groundY = room.ground(spawn);
          if (transmission) presentAfter = now + arrivalMs;
        }
        if (room.ground || transmission) setCaptureVisit(player);
        send(socket, {
          type: 'roomChanged', room: roomOffer(room, visit),
          ...(transmission && { optical: optical() }),
          ...(gardenCaptureToken && { captureToken: gardenCaptureToken }),
          self: { ...presence(player), characterId: character.id }, ...snapshot(room, socket), ...(scouterMode && {survey:surveyState()}),
        });
        players.set(socket, player);
        publish({ type: 'player', player: presence(player) }, room);
        return;
      }
      if (room.tableSeats && ['place', 'sit', 'stand'].includes(message.type)) {
        if (message.type === 'place') return reject(socket, 'The Founding Hall chairs belong at the table.');
        if (message.type === 'sit' && !player.seated) {
          const occupied = new Set([...players.values()].filter(peer => peer.room === room).map(peer => peer.seatId));
          const seat = room.tableSeats.filter(seat => !occupied.has(seat.seatId))
            .map(seat => ({...seat, distance: Math.hypot(seat.x-player.x,seat.z-player.z)}))
            .filter(seat => seat.distance <= 1.6).sort((a,b) => a.distance-b.distance)[0];
          if (!seat) return reject(socket, 'Move closer to an unoccupied chair at the table.');
          player.standingPose = { x: player.x, z: player.z, yaw: player.yaw };
          const {distance, ...pose} = seat;
          Object.assign(player, pose, { seated: true });
          publish({ type: 'player', player: presence(player) }, room);
          if (!room.stoneRevealed) {
            room.stoneRevealed = true;
            publish({type: 'stoneRevealed'}, room);
          }
        } else if (message.type === 'stand' && player.seated) {
          Object.assign(player, player.standingPose, {seated:false});
          delete player.standingPose;
          delete player.seatId;
          publish({type:'player',player:presence(player)},room);
        }
        return;
      }
      if (room.ground && ['place', 'sit', 'stand', 'chat'].includes(message.type)) {
        if (message.type === 'place') return reject(socket, 'Fixture placement is disabled.');
        if (message.type === 'chat') {
          postChat(player, message.text);
        } else if (message.type === 'sit' && !player.seated) {
          const occupied = new Set([...players.values()].filter(peer => peer.room === room).map(peer => peer.seatId));
          const seat = room.nearestSeat(player, occupied);
          if (!seat) return reject(socket, 'Move closer to a bench with a free place.');
          player.standingPose = { x: player.x, z: player.z, yaw: player.yaw };
          const { distance, ...seatedPose } = seat;
          Object.assign(player, seatedPose, { seated: true });
        } else if (message.type === 'stand' && player.seated) {
          Object.assign(player, player.standingPose, { seated: false });
          delete player.standingPose;
          delete player.seatId;
          delete player.eyeY;
        } else return;
        if (message.type !== 'chat') publish({ type: 'player', player: presence(player) }, room);
        return;
      }
      if (room === rooms.fixture && ['place', 'sit', 'stand', 'chat'].includes(message.type)) {
        return reject(socket, 'Chat and chair actions are disabled in the test room.');
      }
    }

    if (profileMode && message.type === 'profileAccent') {
      if (!validAccent(message.accent) || Object.keys(message).some(key => key !== 'type' && key !== 'accent')) {
        return send(socket, { type: 'profileAccentAck', status: 'invalid' });
      }
      try {
        const changed = profiles.accent(owner, character.id, message.accent, previewActor, room?.scope);
        player.accent = message.accent;
        send(socket, { type: 'profileAccentAck', status: changed ? 'committed' : 'unchanged', accent: player.accent });
        if (changed) publish({ type: 'player', player: presence(player) }, room);
      } catch (error) {
        console.error('Character accent save failed:', error.code);
        send(socket, { type: 'profileAccentAck', status: 'save_failed' });
      }
    } else if (message.type === 'move' && !player.seated && chair.occupant !== player.id) {
      const movementLimit = room?.movementLimit ?? 7;
      const next = position(message.x, message.z, movementLimit);
      if (!next || !Number.isFinite(message.yaw)) return;
      const pose = { ...next, yaw: message.yaw % (Math.PI * 2) };
      if (rooms && (!Number.isFinite(message.x) || !Number.isFinite(message.z) ||
          Math.abs(message.x) > movementLimit || Math.abs(message.z) > movementLimit ||
          (room === rooms.fixture && !room.accepts(pose)))) {
        if (room.ground) send(socket, { type: 'poseCorrection', self: presence(player) });
        return;
      }
      if (transmission && room === rooms.hall &&
          (!hallAccepts(pose) || Math.hypot(player.x - pose.x, player.z - pose.z) > .8)) {
        return send(socket, { type: 'poseCorrection', self: presence(player) });
      }
      if (room?.ground) {
        if (!room.step(player, pose) || (room.navigation && !spendMovement(character?.id, Math.hypot(pose.x - player.x, pose.z - player.z)))) {
          return send(socket, { type: 'poseCorrection', self: presence(player) });
        }
        player.groundY = room.ground(pose);
      }
      Object.assign(player, pose);
      lastPose = { x: player.x, z: player.z, yaw: player.yaw };
      if (now - poseSaved > 10000) savePose();
      publish({ type: 'player', player: presence(player) }, room);
    } else if (message.type === 'place') {
      if (previewChair) {
        const result = previewChair.place(message, previewActor, chair.occupant);
        if (result.chair) {
          chair = result.chair;
          publish({ type: 'chair', chair }, room);
        }
        send(socket, result.ack);
        return;
      }
      if (chair.occupant) return reject(socket, 'The chair is occupied.');
      if (message.revision !== chair.revision) return reject(socket, 'The chair changed. Pick a spot again.');
      const next = position(message.x, message.z, 6.4);
      if (!next) return;
      if (Math.hypot(next.x, next.z) < 2.1) return reject(socket, 'Leave room around the table.');
      if (next.x === chair.x && next.z === chair.z) return;
      const revision = chair.revision + 1;
      try {
        updateChair.run(next.x, next.z, revision);
      } catch (error) {
        console.error('Chair save failed:', error.message);
        return reject(socket, 'Could not save the chair position.');
      }
      chair = { ...next, revision, occupant: null };
      publish({ type: 'chair', chair }, room);
    } else if (message.type === 'sit') {
      if (chair.occupant && chair.occupant !== player.id) return reject(socket, 'The chair is occupied.');
      chair.occupant = player.id;
      Object.assign(player, { x: chair.x, z: chair.z, yaw: 0, seated: true });
      publish({ type: 'player', player: presence(player) }, room);
      publish({ type: 'chair', chair }, room);
    } else if (message.type === 'stand' && chair.occupant === player.id) {
      chair.occupant = null;
      player.z = Math.min(7, chair.z + 0.8);
      player.seated = false;
      if (!previewChair) lastPose = { x: player.x, z: player.z, yaw: player.yaw };
      publish({ type: 'player', player: presence(player) }, room);
      publish({ type: 'chair', chair }, room);
    } else if (message.type === 'chat' && typeof message.text === 'string') {
      postChat(player, message.text);
    }
  });
  function postChat(player, raw) {
    if (typeof raw !== 'string') return;
    if (room?.ground && !live) {
      const text = raw.trim().slice(0, 1000);
      if (!text) return;
      const entry = { name: player.name, text, time: new Date().toISOString() };
      room.chat.push(entry);
      if (room.chat.length > 100) room.chat.shift();
      publish({ type: 'chat', entry }, room);
      return;
    }
    const text = raw.trim().slice(0, 1000);
    if (!text) return;
    const entry = { name: player.name, text, time: new Date().toISOString() };
    try {
      if (previewChair) {
        const insert = live && room.ground ? insertGardenChat : insertPreviewChat;
        previewChair.log.commitChat({ ...(rooms ? room.scope : previewConfig), actorId: previewActor }, {
          insertState: () => insert.get(entry.name, entry.text, entry.time),
          trimBatch: () => live ? [] : trimPreviewChat.all(CHAT_RETENTION_BATCH),
        });
      } else {
        insertChat.run(entry.name, entry.text, entry.time);
      }
    } catch (error) {
      console.error('Chat save failed:', previewChair ? error.code ?? 'save_failed' : error.message);
      return reject(socket, 'Could not save your message.');
    }
    try {
      if (!previewChair) trimChat.run();
    } catch (error) {
      console.error('Chat retention cleanup failed:', error.message);
    }
    publish({ type: 'chat', entry }, room);
  }
  socket.on('close', () => {
    if (captureToken) captureSessions.delete(captureToken);
    clearTimeout(loginDeadline);
    clearInterval(pulse);
    const player = players.get(socket);
    if (!player) return;
    depart(player);
  });
});

const port = Number(process.env.COMMONS_PORT ?? 43120);
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  http.listen(port, host, () => console.log(`Commons listening on ${host}:${http.address().port}`));
}

function shutdown() {
  shuttingDown = true;
  for (const session of active.values()) session.savePose();
  if (phones) phones.close();
  if (native) native.close();
  for (const socket of sockets.clients) socket.terminate();
  http.close(() => db.close());
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
export { http as worldHttp, shutdown };
