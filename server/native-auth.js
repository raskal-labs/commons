// Optional public-client OIDC bridge. Nothing is enabled by the browser proxy gate.
// Tokens and pending authorizations are deliberately ephemeral and never logged.
import { createHash, createPublicKey, randomBytes, verify } from 'node:crypto';

const hash = value => createHash('sha256').update(value).digest('base64url');
const random = () => randomBytes(32).toString('base64url');
const opaque = value => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
const fail = (status, message) => Object.assign(new Error(message), { status });
const roles = ['James', 'Stephen', 'Debug', 'Skye'];

export function nativeAuth(config, { findResident, now = Date.now, fetcher = fetch, fixture = false } = {}) {
  const pending = new Map(), sessions = new Map(), usedTokens = new Map();
  function endpoint(value) {
    const url = new URL(value);
    if (url.username || url.password || url.hash || url.search ||
        (url.protocol !== 'https:' && !(fixture && url.protocol === 'http:' && url.hostname === '127.0.0.1'))) {
      throw Error('Native OIDC requires pinned HTTPS endpoints.');
    }
    return url;
  }
  const issuer = endpoint(config.issuer);
  for (const key of ['authorizationEndpoint', 'tokenEndpoint', 'jwksUri']) {
    if (endpoint(config[key]).origin !== issuer.origin) throw Error('OIDC endpoint origin mismatch.');
  }
  if (!config.clientId || !Number.isInteger(config.sessionSeconds ?? 900) ||
      (config.sessionSeconds ?? 900) < 1 || (config.sessionSeconds ?? 900) > 900 ||
      !Array.isArray(config.residents) || config.residents.length !== 4 ||
      roles.some(role => config.residents.filter(row => row.resident === role).length !== 1) ||
      ['subject', 'account', 'characterId'].some(key => new Set(config.residents.map(row => row[key])).size !== 4) ||
      config.residents.some(row => typeof row.subject !== 'string' || !row.subject ||
        !/^[a-zA-Z0-9._@-]{1,128}$/.test(row.account ?? '') ||
        !/^[0-9a-f-]{36}$/.test(row.characterId ?? ''))) throw Error('Native OIDC requires four explicit existing resident bindings.');

  function redirect(value) {
    const url = new URL(value);
    // RFC 8252 loopback IP literal with an ephemeral port. No wildcard path/host.
    if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port ||
        Number(url.port) < 1024 || url.pathname !== '/callback' || url.search || url.hash || url.username || url.password) {
      throw fail(400, 'Invalid native redirect binding.');
    }
    return url.href;
  }
  function sweep() {
    for (const [id, row] of pending) if (row.expires <= now()) pending.delete(id);
    for (const [id, expiry] of usedTokens) if (expiry <= now()) usedTokens.delete(id);
    for (const [id, row] of sessions) if (row.expires <= now()) revoke(id);
  }
  async function json(url, options) {
    const response = await fetcher(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw fail(401, 'Sign-in failed. Start sign-in again.');
    const reader = response.body.getReader();
    let size = 0; const chunks = [];
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 65536) { await reader.cancel(); throw fail(401, 'Invalid identity response.'); }
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }
  function authorize(body) {
    sweep();
    if (pending.size >= 128) throw fail(429, 'Too many sign-ins. Try later.');
    const redirectUri = redirect(body.redirectUri);
    if (![body.state, body.nonce, body.challenge].every(opaque)) throw fail(400, 'PKCE S256, state and nonce required.');
    const transaction = random();
    pending.set(transaction, { redirectUri, state: body.state, nonce: body.nonce, challenge: body.challenge, expires: now() + 180000 });
    const url = new URL(config.authorizationEndpoint);
    url.search = new URLSearchParams({ client_id: config.clientId, response_type: 'code', scope: 'openid',
      redirect_uri: redirectUri, state: body.state, nonce: body.nonce, code_challenge: body.challenge, code_challenge_method: 'S256' }).toString();
    return { transaction, authorizationUrl: url.href, expiresIn: 180 };
  }
  async function exchange(body) {
    sweep();
    const row = pending.get(body.transaction);
    // Consume even failed exchanges; neither a code nor an authorization gets retried.
    pending.delete(body.transaction);
    if (!row || body.state !== row.state || body.redirectUri !== row.redirectUri ||
        typeof body.verifier !== 'string' || !/^[A-Za-z0-9._~-]{43,128}$/.test(body.verifier) || hash(body.verifier) !== row.challenge ||
        typeof body.code !== 'string' || !body.code || body.code.length > 4096) throw fail(401, 'Sign-in expired or binding mismatch. Sign in again.');
    const tokens = await json(config.tokenEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'authorization_code', client_id: config.clientId, code: body.code,
        redirect_uri: row.redirectUri, code_verifier: body.verifier }) });
    const jwt = tokens.id_token;
    if (typeof jwt !== 'string' || jwt.length > 16000 || jwt.split('.').length !== 3) throw fail(401, 'Invalid identity token.');
    const [head, payload, signature] = jwt.split('.');
    const header = JSON.parse(Buffer.from(head, 'base64url'));
    const claims = JSON.parse(Buffer.from(payload, 'base64url'));
    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || header.crit || header.jku || header.jwk || header.x5u) throw fail(401, 'Unsupported identity signature.');
    const jwks = await json(config.jwksUri);
    const keys = jwks.keys?.filter(key => key.kid === header.kid && key.kty === 'RSA' &&
      (!key.use || key.use === 'sig') && (!key.alg || key.alg === 'RS256') && (!key.key_ops || key.key_ops.includes('verify')));
    if (keys?.length !== 1) throw fail(401, 'Invalid identity signature.');
    const signingKey = createPublicKey({ key: keys[0], format: 'jwk' });
    if (signingKey.asymmetricKeyDetails.modulusLength < 2048 || !verify('RSA-SHA256', Buffer.from(head + '.' + payload), signingKey, Buffer.from(signature, 'base64url'))) throw fail(401, 'Invalid identity signature.');
    const seconds = now() / 1000;
    const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (claims.iss !== config.issuer || !audience.includes(config.clientId) ||
        (audience.length > 1 || claims.azp !== undefined) && claims.azp !== config.clientId ||
        !Number.isFinite(claims.exp) || claims.exp <= seconds || claims.exp > seconds + 3600 ||
        !Number.isFinite(claims.iat) || claims.iat > seconds + 30 || claims.iat < seconds - 600 || claims.exp <= claims.iat ||
        claims.nbf !== undefined && (!Number.isFinite(claims.nbf) || claims.nbf > seconds) ||
        claims.nonce !== row.nonce || typeof claims.sub !== 'string' || usedTokens.has(hash(jwt))) throw fail(401, 'Identity token expired, replayed or incorrectly bound.');
    const resident = config.residents.find(person => person.subject === claims.sub);
    if (!resident || findResident(resident.account)?.id !== resident.characterId) throw fail(403, 'Resident binding requires operator verification.');
    if (sessions.size >= 128 || usedTokens.size >= 1024) throw fail(429, 'Too many sessions. Sign out first.');
    usedTokens.set(hash(jwt), claims.exp * 1000);
    const session = random();
    const expires = Math.min(claims.exp * 1000, now() + (config.sessionSeconds ?? 900) * 1000);
    sessions.set(session, { account: resident.account, characterId: resident.characterId, expires, sockets: new Set() });
    return { session, expiresAt: expires, scope: ['world', 'release'], characterId: resident.characterId };
  }
  function credential(request) {
    const duplicates = request.rawHeaders.filter((value, index) => index % 2 === 0 && value.toLowerCase() === 'authorization').length;
    const value = request.headers.authorization;
    return duplicates === 1 && typeof value === 'string' && value.startsWith('Bearer ') && opaque(value.slice(7)) ? value.slice(7) : null;
  }
  function authenticate(request) { sweep(); return sessions.get(credential(request)) ?? null; }
  function revoke(id) {
    const row = sessions.get(id); sessions.delete(id);
    for (const socket of row?.sockets ?? []) socket.close(4003, 'Session expired or revoked. Sign in again.');
  }
  const timer = setInterval(sweep, 1000); timer.unref();
  return { authorize, exchange, authenticate, logout: request => revoke(credential(request)),
    track(request, socket) {
      const row = authenticate(request);
      if (!row) return socket.close(4003, 'Sign in again.');
      row.sockets.add(socket); socket.once('close', () => row.sockets.delete(socket));
    },
    close() { clearInterval(timer); for (const id of sessions.keys()) revoke(id); pending.clear(); },
  };
}

export async function nativeAuthRoute(auth, request, response, pathname) {
  const send = (code, body) => response.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff' }).end(JSON.stringify(body));
  if (request.method !== 'POST' || !['/native/authorize', '/native/session', '/native/logout'].includes(pathname)) return send(404, { error: 'Unknown native endpoint.' });
  if (request.headers.origin) return send(403, { error: 'Native endpoint does not accept browser requests.' });
  if (pathname === '/native/logout') { auth.logout(request); return send(200, { signedOut: true }); }
  if (request.headers['content-type'] !== 'application/json') return send(415, { error: 'Expected JSON.' });
  try {
    let size = 0; const chunks = [];
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 8192) { send(413, { error: 'Request too large.' }); return; }
      chunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail(400, 'Invalid request.');
    send(200, pathname === '/native/authorize' ? auth.authorize(body) : await auth.exchange(body));
  } catch (error) { send(error.status ?? 401, { error: error.status ? error.message : 'Sign-in failed. Start sign-in again.' }); }
}
