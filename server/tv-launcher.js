import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

// Only Caddy can assert the streaming boundary. Never consume browser identity.
export function tvLauncher({ enabled, peer, key, origin, authenticated = () => false, expectedOrigin = () => origin, now = Date.now }) {
  const sessions = new Map();
  const remotes = new Map();
  const failed = new Map();
  const remoteTTL = 2 * 60_000;
  function cleanRemotes() { for (const [code, value] of remotes) if (value.expires <= now()) remotes.delete(code); }
  function reply(res, status, value) { res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(value)); }
  function json(req,res,fn) { let body=''; req.on('data',c=>{body+=c;if(body.length>512)req.destroy();}); req.on('end',()=>{let value;try{value=JSON.parse(body);}catch{return reply(res,400,{});}if(!value||typeof value!=='object')return reply(res,400,{});fn(value);}); }
  function phone(req,res,account,expected) {
    if (!enabled || req.method!=='POST' || req.headers.origin!==expected || req.headers['content-type']!=='application/json' || !Object.values(accounts).includes(account)) return reply(res,403,{});
    json(req,res,body=>{cleanRemotes();const time=now();const recent=(failed.get(account)||[]).filter(t=>time-t<60_000);if(recent.length>=5)return reply(res,429,{});const remote=remotes.get(String(body.code||''));if(!remote){failed.set(account,[...recent,time]);return reply(res,404,{});}
      if(remote.displayAccount && remote.displayAccount!==account){failed.set(account,[...recent,time]);return reply(res,403,{});}
      if(body.action==='pair' && !remote.account){
        remote.account=account;remote.expires=now()+12*3600_000;
        remote.phoneToken=randomBytes(24).toString('base64url');
        return reply(res,200,{paired:true,token:remote.phoneToken});
      }
      if(body.action==='start'&&!remote.account){remote.account=account;remote.expires=now()+12*3600_000;remote.player=Object.keys(accounts).find(k=>accounts[k]===account);return reply(res,200,{waiting:true});}
      if(remote.account!==account || (remote.phoneToken && body.token!==remote.phoneToken) || remote.disconnected){failed.set(account,[...recent,time]);return reply(res,403,{});}
      if(body.action==='disconnect'){remote.returnRequested=true;remote.disconnected=true;remote.issue=null;return reply(res,200,{});}
      if(body.action==='return'){remote.returnRequested=true;remote.issue=null;remote.issued=false;remote.player=null;remote.delivered=false;return reply(res,200,{});}
      if(body.action==='enter'){remote.player=Object.keys(accounts).find(k=>accounts[k]===account);remote.delivered=false;return reply(res,200,{waiting:true});}
      if(body.action==='navigate' && ['up','down','confirm','back'].includes(body.direction)){
        remote.commands ||= [];if(remote.commands.length<8)remote.commands.push(body.direction);return reply(res,200,{});
      }
      if(body.action!=='status'&&body.action!=='start')return reply(res,400,{});
      if(remote.issue && (body.action==='start'||!remote.issued)){const code=remote.issue();if(code){remote.issued=true;return reply(res,200,{pairCode:code});}}
      return reply(res,200,{waiting:true});
    });
  }
  function ready(ws, issue) { const remote=remotes.get(ws.commonsRemote); if(remote&&remote.expires>now()){remote.issue=issue;remote.issued=false;} }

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
    const stream=trusted(req);
    const requestOrigin=stream?origin:expectedOrigin(req);
    const displayAccount=enabled && !stream && authenticated(req) && requestOrigin && req.headers.host===new URL(requestOrigin).host && Object.values(accounts).includes(req.headers['remote-user'])?req.headers['remote-user']:null;
    if(!stream&&!displayAccount)return deny(403);
    delete req.headers['remote-user'];
    if (res && ['/tv/remote-start','/tv/remote-poll'].includes(req.url)) {
      if(req.method!=='POST'||req.headers.origin!==requestOrigin||req.headers['content-type']!=='application/json')return deny(403);
      json(req,res,body=>{cleanRemotes();
        if(req.url==='/tv/remote-start') { if(remotes.size>=64)return reply(res,503,{});let code;do {code=String(randomInt(1000000)).padStart(6,'0');} while(remotes.has(code));const secret=randomBytes(24).toString('base64url');remotes.set(code,{secret,displayAccount,requestOrigin,expires:now()+remoteTTL});return reply(res,200,{code,secret}); }
        const remote=remotes.get(body.code);if(!remote||remote.secret!==body.secret||remote.displayAccount!==displayAccount||remote.requestOrigin!==requestOrigin)return reply(res,404,{});
        const player=remote.player&&!remote.delivered?remote.player:null;if(player)remote.delivered=true;
        const back=Boolean(remote.returnRequested), disconnected=Boolean(remote.disconnected);
        const paired=Boolean(remote.account);const selected=Object.keys(accounts).find(k=>accounts[k]===(remote.account||displayAccount));
        const commands=remote.commands||[];remote.commands=[];remote.returnRequested=false;
        if(disconnected)remotes.delete(body.code);
        return reply(res,200,{player,back,paired,selected,commands,disconnected,displayPlayer:Object.keys(accounts).find(k=>accounts[k]===displayAccount)});
      });return true;
    }

    if (req.url === '/tv/player' && res) {
      if (req.method !== 'POST') return deny(405);
      if (req.headers.origin !== requestOrigin || req.headers['content-type'] !== 'application/json') return deny(403);
      let body = '';
      req.on('data', chunk => { body += chunk; if (body.length > 128) req.destroy(); });
      req.on('end', () => {
        let player, remoteCode, remoteSecret; try { ({player,remoteCode,remoteSecret}=JSON.parse(body)); } catch { return deny(400); }
        if (!Object.hasOwn(accounts, player)) return deny(400);
        if(displayAccount && accounts[player]!==displayAccount)return deny(403);
        const remote = remotes.get(remoteCode);
        if (remoteCode && (!remote || remote.expires <= now() || remote.secret !== remoteSecret || remote.account !== accounts[player] || remote.displayAccount!==displayAccount || remote.requestOrigin!==requestOrigin)) return deny(403);
        const old = session(req);
        if (old && old.displayAccount===displayAccount && old.requestOrigin===requestOrigin) { old.sockets.forEach(ws => ws.close(1000, 'Switch player')); sessions.delete(old.id); }
        // Bound memory even if trusted clients repeatedly abandon cookies.
        for (const [id, value] of sessions) if (value.expires <= now()) { value.sockets.forEach(ws => ws.close()); sessions.delete(id); }
        if (sessions.size >= 128) return deny(503);
        const id = randomBytes(32).toString('base64url');
        sessions.set(id, { account: accounts[player], displayAccount, requestOrigin, expires: now() + 12 * 3600_000, sockets: new Set(), remoteCode });
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
          'Set-Cookie': `${cookieName}=${id}; Path=/tv/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200` }).end(JSON.stringify({ player }));
      });
      return true;
    }
    const value = session(req);
    const asset = /^\/tv\/(launcher(?:\.js|\.css)?|art\/[a-z0-9-]+\.png)$/.test(req.url);
    const valid=value && value.displayAccount===displayAccount && value.requestOrigin===requestOrigin && (!displayAccount || value.account===displayAccount);
    if(!valid&&!asset)return deny(403);
    req.tvSession = valid?value:null;
    if (valid) req.headers['remote-user'] = value.account;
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
    ws.commonsRemote = value.remoteCode;
    value.sockets.add(ws);
    const expiry = setTimeout(() => ws.close(1008, 'TV session expired'), Math.max(1, value.expires - now()));
    expiry.unref();
    ws.on('close', () => { clearTimeout(expiry); value.sockets.delete(ws); });
  }
  return { prepare, track, phone, ready };
}
