// Public-client sign-in for the explicit installer/update command. System browser
// only; credentials remain in memory. Shares the server PKCE transaction contract.
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';

const random = () => randomBytes(32).toString('base64url');
export function callbackCode({ method, url, host }, { state, redirectUri }) {
  const redirect = new URL(redirectUri), incoming = new URL(url, redirect.origin);
  if (method !== 'GET' || host !== redirect.host || incoming.origin !== redirect.origin || incoming.pathname !== '/callback' ||
      [...incoming.searchParams.keys()].some(key => incoming.searchParams.getAll(key).length !== 1) ||
      incoming.searchParams.get('state') !== state || !incoming.searchParams.get('code') || incoming.searchParams.has('error')) throw Error('Sign-in callback rejected. Start sign-in again.');
  return incoming.searchParams.get('code');
}
export async function publicClientLogin(origin, { fetcher = fetch, openBrowser = url => {
  const child = spawn('xdg-open', [url], { stdio: 'ignore' });
  return new Promise((resolve, reject) => { child.once('error', reject); child.once('exit', code => code === 0 ? resolve() : reject(Error('System browser could not open sign-in.'))); });
} } = {}) {
  const base = new URL(origin);
  if (base.protocol !== 'https:' || base.username || base.password || base.pathname !== '/' || base.search || base.hash) throw Error('Pinned HTTPS Commons origin required.');
  const post = async (path, body, session) => {
    const response = await fetcher(new URL(path, base), { method: 'POST', headers: { 'Content-Type': 'application/json', ...(session && { Authorization: 'Bearer ' + session }) },
      body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    if (text.length > 65536) throw Error('Invalid sign-in response.');
    const result = JSON.parse(text);
    if (!response.ok) throw Error(result.error ?? 'Sign-in failed. Start sign-in again.');
    return result;
  };
  const state = random(), nonce = random(), verifier = random();
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  let resolveCode, rejectCode;
  const codeReady = new Promise((resolve, reject) => { resolveCode = resolve; rejectCode = reject; });
  // Attach a rejection handler immediately, including bind/browser failures.
  codeReady.catch(() => {});
  let redirectUri;
  const server = createServer({ maxHeaderSize: 8192, requestTimeout: 10000 }, (req, res) => {
    try {
      const code = callbackCode({ method: req.method, url: req.url, host: req.headers.host }, { state, redirectUri });
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store', Connection: 'close' }).end('Sign-in received. Return to the Commons installer.');
      resolveCode(code);
    } catch (error) {
      res.writeHead(400, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store', Connection: 'close' }).end('Sign-in rejected. Return to the Commons installer.');
      rejectCode(error);
    }
  });
  const timeout = setTimeout(() => rejectCode(Error('Sign-in timed out. Start sign-in again.')), 180000);
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    redirectUri = `http://127.0.0.1:${server.address().port}/callback`;
    const pending = await post('/native/authorize', { redirectUri, state, nonce, challenge });
    if (typeof pending.authorizationUrl !== 'string' || !pending.authorizationUrl.startsWith('https://')) throw Error('Invalid sign-in URL.');
    await Promise.race([openBrowser(pending.authorizationUrl), codeReady.then(() => undefined)]);
    const code = await codeReady;
    const result = await post('/native/session', { transaction: pending.transaction, state, verifier, code, redirectUri });
    if (!/^[A-Za-z0-9_-]{43}$/.test(result.session ?? '') || result.expiresAt <= Date.now()) throw Error('Invalid or expired session. Sign in again.');
    return { session: result.session, logout: () => post('/native/logout', {}, result.session) };
  } finally { clearTimeout(timeout); server.close(); server.closeAllConnections(); }
}
