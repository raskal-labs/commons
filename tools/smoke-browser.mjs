// Use an already installed Playwright module and browser. Storage state contains credentials.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [url, browserName = 'webkit', storageState, expectedRelease] = process.argv.slice(2);
if (!url) throw new Error('Usage: node tools/smoke-browser.mjs URL [webkit|chromium|firefox] [PRIVATE_STORAGE_STATE] [RELEASE]');
const modulePath = process.env.COMMONS_PLAYWRIGHT_MODULE;
const playwright = await import(modulePath ? pathToFileURL(resolve(modulePath)).href : 'playwright');
assert.ok(['webkit', 'chromium', 'firefox'].includes(browserName));
const browser = await playwright[browserName].launch({ headless: process.env.COMMONS_HEADED !== '1' });
try {
  const context = await browser.newContext({ storageState });
  const page = await context.newPage();
  const assetError = /\/index\.(wasm|pck)(\?.*)?$/;
  await page.route(assetError, route => route.abort());
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator('#startup[data-state="error"]').waitFor({ state: 'visible', timeout: 60000 });
  assert.match(await page.locator('#startup-message').textContent(), /load the game files/);
  await page.unroute(assetError);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#startup[data-state="ready"]').waitFor({ state: 'attached', timeout: 180000 });
  assert.equal(await page.locator('#startup[data-state="ready"]').count(), 1);
  await page.locator('#canvas').waitFor({ state: 'visible' });
  const health = await context.request.get(new URL('/healthz', url).href);
  assert.equal(health.status(), 200);
  if (expectedRelease) assert.equal(health.headers()['x-commons-release'], expectedRelease);
  // Open both sockets and close before joining or pairing. This leaves world state untouched.
  const upgrades = await page.evaluate(async () => {
    const base = location.origin.replace(/^http/, 'ws');
    return Promise.all(['/world', '/controller/socket'].map(path => new Promise(resolve => {
      const socket = new WebSocket(base + path);
      const timeout = setTimeout(() => { socket.close(); resolve(false); }, 8000);
      socket.onopen = () => { clearTimeout(timeout); socket.close(); resolve(true); };
      socket.onerror = () => { clearTimeout(timeout); resolve(false); };
    })));
  });
  assert.deepEqual(upgrades, [true, true]);
  console.log(JSON.stringify({ engine: browserName, version: browser.version(), startup: 'ready', failureCase: 'visible', upgrades }));
} finally {
  await browser.close();
}
