// Both desktop and Sunshine call this same launcher, with no editor or browser game.
import { spawn } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { activeExecutable } from './install.mjs';

const [root, publicKeyPath, ...args] = process.argv.slice(2);
let running;
try {
  const publicKey = readFileSync(publicKeyPath);
  activeExecutable(root, publicKey); // validate the owned private install root first
  const lock = resolve(root, '.update-lock');
  const fd = openSync(lock, 'wx', 0o600);
  let executable;
  try {
    executable = activeExecutable(root, publicKey); // verify again under the updater lock
    running = resolve(root, '.running');
    if (existsSync(running)) throw Error('Commons is running or left a stale launch marker. Inspect it before launching.');
    writeFileSync(running, String(process.pid), { flag: 'wx', mode: 0o600 });
  } finally { closeSync(fd); rmSync(lock); }
  const child = spawn(executable, args, { stdio: 'inherit' });
  const cleanup = () => { if (running) { rmSync(running, { force: true }); running = null; } };
  child.once('error', error => { cleanup(); console.error(error.message); process.exitCode = 1; });
  child.once('exit', (code, signal) => { cleanup(); process.exitCode = signal ? 1 : code; });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => child.kill(signal));
} catch (error) { console.error(error.message); process.exitCode = 1; }
