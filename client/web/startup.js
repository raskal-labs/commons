(() => {
  const script = document.currentScript;
  const overlay = document.getElementById('startup');
  const message = document.getElementById('startup-message');
  const progress = document.getElementById('startup-progress');
  const retry = document.getElementById('startup-retry');
  let settled = false;
  const timeout = setTimeout(() => fail('Startup timed out. Check your connection and reload.'), 180000);

  function finish(state) {
    settled = true;
    clearTimeout(timeout);
    overlay.dataset.state = state;
  }

  function fail(reason) {
    if (settled) return;
    finish('error');
    progress.hidden = true;
    message.textContent = reason;
    retry.hidden = false;
  }

  async function start() {
    try {
      const session = await fetch((location.pathname.startsWith('/tv/') ? '/tv' : '') + '/session', { credentials: 'same-origin', cache: 'no-store', redirect: 'error' });
      if (!session.ok || !/^application\/json\b/i.test(session.headers.get('content-type') || '')) throw new Error();
      await session.json();
    } catch {
      return fail('Commons could not verify this session. Reload to sign in again.');
    }
    if (settled) return;
    try {
      const config = JSON.parse(document.getElementById('godot-config').textContent);
      const engineScript = document.createElement('script');
      engineScript.src = script.dataset.engine;
      await new Promise((resolve, reject) => {
        engineScript.onload = resolve;
        engineScript.onerror = reject;
        document.head.appendChild(engineScript);
      });
      if (settled) return;
      const missing = Engine.getMissingFeatures({ threads: false });
      if (missing.length) return fail('This browser cannot start Commons. Required features: ' + missing.join(', ') + '.');
      const engine = new Engine(config);
      message.textContent = 'Downloading Founding Hall and Genesis Garden…';
      progress.hidden = false;
      await engine.startGame({
        canvas: document.getElementById('canvas'),
        onProgress(current, total) {
          if (settled) return;
          if (current > 0 && total > 0) {
            progress.max = total;
            progress.value = current;
            if (current >= total) message.textContent = 'Starting Commons…';
          } else {
            progress.removeAttribute('value');
          }
        },
      });
      if (settled) return;
      finish('ready');
      overlay.hidden = true;
    } catch (error) {
      console.error('Commons startup failed', error);
      fail('Commons could not load the game files or start graphics. Reload to try again.');
    }
  }

  void start();
})();

window.addEventListener('keydown', event => {
  if (event.key === 'F10' && location.pathname.startsWith('/tv/')) {
    event.preventDefault(); window.parent.postMessage({type:'commons-tv-return'}, location.origin);
  }
});
