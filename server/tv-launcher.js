import { randomBytes, timingSafeEqual } from 'node:crypto';

// Only Caddy can assert the streaming boundary. Never consume browser identity.
export function tvLauncher({ enabled, peer, key, origin, now = Date.now }) {
  const sessions = new Map();
  const accounts = { james: 'raskal', stephen: 'silvratik' };
  const cookieName = '__Secure-commons-tv';
  function trusted(req) {
    const supplied = Buffer.from(String(req.headers['x-commons-proxy-key'] || ''));
    const expected = Buffer.from(key || '');
    return enabled && req.socket.remoteAddress === peer && expected.length > 0 &&
      supplied.length === expected.length && timingSafeEqual(supplied, expected) &&
      req.headers['x-commons-tv'] === '1' && req.headers.host === new URL(origin).host;
  }
  function session(req) {
    const cookie = String(req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(cookieName + '='));
    const id = cookie?.slice(cookieName.length + 1);
    const value = sessions.get(id);
    if (value && value.expires > now()) return { id, ...value };
    if (value) { value.sockets.forEach(ws => ws.close(1008, 'TV session expired')); sessions.delete(id); }
    return null;
  }
  function prepare(req, res) {
    if (!req.url.startsWith('/tv/')) return false;
    const deny = code => { if (res) res.writeHead(code).end(); return true; };
    if (!trusted(req)) return deny(403);
    delete req.headers['remote-user'];
    if (req.url === '/tv/player' && res) {
      if (req.method !== 'POST') return deny(405);
      if (req.headers.origin !== origin || req.headers['content-type'] !== 'application/json') return deny(403);
      let body = '';
      req.on('data', chunk => { body += chunk; if (body.length > 128) req.destroy(); });
      req.on('end', () => {
        let player; try { player = JSON.parse(body).player; } catch { return deny(400); }
        if (!Object.hasOwn(accounts, player)) return deny(400);
        const old = session(req);
        if (old) { old.sockets.forEach(ws => ws.close(1000, 'Switch player')); sessions.delete(old.id); }
        // Bound memory even if trusted clients repeatedly abandon cookies.
        for (const [id, value] of sessions) if (value.expires <= now()) { value.sockets.forEach(ws => ws.close()); sessions.delete(id); }
        if (sessions.size >= 128) return deny(503);
        const id = randomBytes(32).toString('base64url');
        sessions.set(id, { account: accounts[player], expires: now() + 12 * 3600_000, sockets: new Set() });
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
          'Set-Cookie': `${cookieName}=${id}; Path=/tv/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200` }).end(JSON.stringify({ player }));
      });
      return true;
    }
    const value = session(req);
    const asset = /^\/tv\/(launcher(?:\.js|\.css)?|art\/[a-z0-9-]+\.png)$/.test(req.url);
    if (!value && !asset) return deny(403);
    req.tvSession = value;
    if (value) req.headers['remote-user'] = value.account;
    else req.tvAsset = true;
    req.url = req.url.slice(3);
    if (req.url === '/launcher') req.url = '/launcher.html';
    return false;
  }
  function track(req, ws) {
    if (!req.tvSession) return;
    const value = sessions.get(req.tvSession.id);
    if (!value) return ws.close(1008);
    ws.commonsTV = true;
    value.sockets.add(ws);
    const expiry = setTimeout(() => ws.close(1008, 'TV session expired'), Math.max(1, value.expires - now()));
    expiry.unref();
    ws.on('close', () => { clearTimeout(expiry); value.sockets.delete(ws); });
  }
  return { prepare, track };
}
