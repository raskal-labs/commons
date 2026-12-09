// Disposable regression against an existing Caddy binary, never the live config.
// Usage: node tools/check-caddy-residents.mjs CADDY [MUSL_LOADER]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [binary, loader] = process.argv.slice(2);
assert.ok(binary, 'Pass an installed Caddy executable');
const scratch = await mkdtemp(join(tmpdir(), 'commons-caddy-match-'));
const stub = createServer((req, res) => {
  const subject = req.headers['x-fixture-subject'];
  if (subject === 'anonymous') return res.writeHead(302, { Location: '/fixture-login' }).end();
  if (subject && subject !== 'missing') res.setHeader('Remote-User', subject);
  res.writeHead(204).end();
});
await new Promise(resolve => stub.listen(0, '127.0.0.1', resolve));
const reserve = createServer();
await new Promise(resolve => reserve.listen(0, '127.0.0.1', resolve));
const port = reserve.address().port;
await new Promise(resolve => reserve.close(resolve));
let child;
try {
  const config = join(scratch, 'Caddyfile');
  await writeFile(config, `{
    admin off
    auto_https off
  }
  http://127.0.0.1:${port} {
    route {
      request_header -Remote-User
      forward_auth 127.0.0.1:${stub.address().port} {
        uri /auth
        copy_headers Remote-User
      }
      @oldDenied not header Remote-User raskal silvratik debug skye
      @newDenied not header_regexp commonsResident Remote-User ^(raskal|silvratik|debug|skye)$
      handle_path /old/* {
        respond @oldDenied 403
        respond "resident" 200
      }
      respond @newDenied 403
      respond "resident" 200
    }
  }`);
  child = spawn(loader ?? binary, [...(loader ? [binary] : []), 'run', '--config', config, '--adapter', 'caddyfile'], {
    env: { ...process.env, XDG_DATA_HOME: scratch, XDG_CONFIG_HOME: scratch }, stdio: ['ignore', 'ignore', 'pipe'],
  });
  let diagnostics = '';
  child.stderr.on('data', bytes => { diagnostics += bytes; });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    try { await fetch(base); ready = true; break; } catch { await new Promise(resolve => setTimeout(resolve, 50)); }
  }
  assert.ok(ready, diagnostics);
  for (const subject of ['raskal', 'silvratik', 'debug', 'skye']) {
    const headers = { 'X-Fixture-Subject': subject, 'Remote-User': 'outsider' };
    assert.equal((await fetch(base + '/old/', { headers })).status, 403, 'deployed matcher rejects ' + subject);
    assert.equal((await fetch(base + '/', { headers })).status, 200, 'corrected matcher accepts ' + subject);
  }
  for (const subject of ['missing', 'outsider', 'Raskal', 'raskal-extra', 'raskal, skye']) {
    assert.equal((await fetch(base, { headers: { 'X-Fixture-Subject': subject, 'Remote-User': 'raskal' } })).status, 403);
  }
  assert.equal((await fetch(base, { redirect: 'manual', headers: { 'X-Fixture-Subject': 'anonymous', 'Remote-User': 'raskal' } })).status, 302);
  console.log('Verified: deployed matcher denies all four; corrected matcher accepts exactly four; spoof stripping and auth redirect preserved. Synthetic auth only.');
} finally {
  if (child && child.exitCode === null) { const exited = once(child, 'exit'); child.kill('SIGTERM'); await exited; }
  await new Promise(resolve => stub.close(resolve));
  await rm(scratch, { recursive: true, force: true });
}
