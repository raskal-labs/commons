const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { readFileSync } = require('node:fs');
const http = require('node:http');
const { promisify } = require('node:util');

const run = promisify(execFile);
const fixture = `<!doctype html><meta charset="utf-8">
<body data-result="pending"><iframe title="Guidestone phone viewport"
  src="/index.html" style="width:360px;height:700px;border:0"></iframe>
<script>
const iframe = document.querySelector('iframe');
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const tick = () => new Promise(resolve => setTimeout(resolve, 50));
iframe.addEventListener('load', async () => {
  const preview = iframe.contentDocument;
  const get = selector => preview.querySelector(selector);
  const click = selector => get(selector).click();
  try {
    await tick();
    assert(get('#interface').hidden, 'Interface starts closed');
    const art = get('#crystals');
    const pixels = art.getContext('2d').getImageData(0, 0, art.width, art.height).data;
    const warmPixels = (start, end) => {
      let count = 0;
      for (let y = 0; y < art.height; y++) {
        for (let x = start; x < end; x++) {
          const i = (y * art.width + x) * 4;
          if (pixels[i + 3] > 220 && pixels[i] - pixels[i + 1] > 35) count++;
        }
      }
      return count;
    };
    assert(warmPixels(0, Math.floor(art.width / 2)) > 300, 'Shield quartz rendered');
    assert(warmPixels(Math.floor(art.width / 2), art.width) > 300, 'Ring quartz rendered');
    click('#use-ring');
    assert(get('#access-source').textContent.includes('ring'), 'Ring opens the map');
    assert(preview.activeElement.dataset.panel === 'map', 'Map receives focus');
    click('#travel');
    assert(get('#confirm').matches(':modal'), 'Native travel dialog opens');
    click('button[value=cancel]');
    await tick();
    assert(get('[aria-current=location]').dataset.room === 'hall', 'Cancel preserves place');
    click('#travel');
    click('button[value=travel]');
    await tick();
    assert(get('[aria-current=location]').dataset.room === 'garden', 'Confirm updates place');
    click('[data-panel=options]');
    click('#type');
    assert(preview.body.classList.contains('large'), 'Larger text applies');
    assert(preview.documentElement.scrollWidth <= iframe.clientWidth, 'No horizontal overflow at 360px');
    click('#close-interface');
    assert(preview.activeElement.id === 'use-ring', 'Focus returns to ring');
    click('#touch-stone');
    assert(!get('#interface').hidden, 'Stone opens the same interface');
    document.body.dataset.result = 'passed';
  } catch (error) {
    document.body.dataset.result = 'failed';
    document.body.dataset.failure = error.message;
  }
}, {once: true});
</script>`;

const files = new Map([
  ['/index.html', 'text/html'],
  ['/guidestone.css', 'text/css'],
  ['/guidestone.js', 'text/javascript'],
  ['/crystals.js', 'text/javascript'],
]);
async function main() {
  const server = http.createServer((request, response) => {
    if (request.url === '/test') return response.writeHead(200, {'Content-Type': 'text/html'}).end(fixture);
    const contentType = files.get(request.url);
    if (!contentType) return response.writeHead(404).end();
    response.writeHead(200, {'Content-Type': contentType}).end(readFileSync(__dirname + request.url));
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const chrome = process.env.GUIDESTONE_CHROME || 'google-chrome';
    const { stdout } = await run(chrome, [
      '--headless', '--disable-gpu', '--disable-background-networking', '--disable-component-update',
      '--no-first-run', '--virtual-time-budget=4000', '--dump-dom',
      'http://127.0.0.1:' + server.address().port + '/test',
    ], {timeout: 20000});
    const body = stdout.match(/<body\b[^>]*>/)?.[0] || '';
    assert.match(body, /data-result="passed"/, 'Browser fixture result: ' + body);
    console.log('Guidestone browser smoke passed at 360 CSS pixels');
  } finally {
    server.close();
  }
}
main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
