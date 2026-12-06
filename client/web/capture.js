(() => {
  const prefix = location.pathname.startsWith('/tv/') ? '/tv' : '';
  let command, root, openButton, panel, mode, note, category, quality, message, save, retry, receipt;
  let token = '', fixtureVisit = false, settings, pending, generation = 0;

  function create() {
    root = document.createElement('section');
    root.id = 'commons-capture';
    root.hidden = true;
    root.innerHTML = `
      <button type="button" class="photo-open">Photo</button>
      <div class="photo-panel" hidden>
        <header><strong>Camera</strong><button class="photo-close">Close</button></header>
        <label>View <select class="photo-mode">
          <option value="player">Player view</option><option value="selfie">Selfie</option>
          <option value="debug">Debug camera</option><option value="tripod">Tripod / mounted</option>
        </select></label>
        <div class="camera-tools" hidden>
          <button data-camera="height" data-offset="0.5" aria-label="Raise camera">Raise</button>
          <button data-camera="height" data-offset="-0.5" aria-label="Lower camera">Lower</button>
        </div>
        <details><summary>Tripod and mounts</summary>
          <button data-camera="tripod">Fix camera here</button>
          <button data-camera="mount">Mount on chair</button>
          <button data-camera="preview" hidden>Check framing</button>
        </details>
        <div class="photo-options">
          <label>Category <select class="photo-kind">
            <option value="photo">Photo</option><option value="bug">Bug</option>
            <option value="idea">Idea</option><option value="lore">Lore</option>
          </select></label>
          <label class="high-quality"><input type="checkbox"> High quality PNG</label>
        </div>
        <textarea maxlength="650" aria-label="Capture note" placeholder="Add a note (optional)" rows="2"></textarea>
        <div class="photo-commit">
          <button class="photo-save">Save shot</button><button class="photo-retry" hidden>Retry upload</button>
          <a href="${prefix}/captures" target="_blank" rel="noopener">Capture inbox</a>
        </div>
        <div class="photo-message" role="status"></div><a class="photo-receipt" hidden>Open saved shot</a>
      </div>`;
    document.body.append(root);
    const find = selector => root.querySelector(selector);
    openButton = find('.photo-open'); panel = find('.photo-panel'); mode = find('.photo-mode');
    note = find('textarea'); category = find('.photo-kind'); quality = find('input');
    message = find('.photo-message'); save = find('.photo-save'); retry = find('.photo-retry');
    receipt = find('.photo-receipt');

    function close() {
      panel.hidden = true;
      openButton.hidden = false;
      if (!save.disabled) {
        mode.value = 'player';
        command('mode', 'player');
      }
    }
    openButton.onclick = () => { panel.hidden = false; openButton.hidden = true; };
    find('.photo-close').onclick = close;
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
      }
    });
    mode.onchange = () => {
      command('mode', mode.value);
      modeHelp();
      document.querySelector('canvas')?.focus({ preventScroll: true });
    };
    root.querySelectorAll('[data-camera]').forEach(button => {
      button.onclick = () => { command(button.dataset.camera, Number(button.dataset.offset ?? 0)); };
    });
    save.onclick = () => {
      pending = null;
      retry.hidden = true;
      receipt.hidden = true;
      settings = { mode: mode.value, kind: category.value, notes: note.value };
      save.disabled = true;
      message.textContent = 'Saving…';
      command('capture', quality.checked);
    };
    retry.onclick = () => { if (pending) void saveImage(); };

    // When the note keyboard opens, keep the shutter reachable.
    const adjust = () => {
      const visual = window.visualViewport;
      if (visual) root.style.setProperty('--keyboard', Math.max(0, innerHeight - visual.height - visual.offsetTop) + 'px');
    };
    window.visualViewport?.addEventListener('resize', adjust);
    window.visualViewport?.addEventListener('scroll', adjust);
  }

  function modeHelp(text) {
    root.querySelector('.camera-tools').hidden = mode.value !== 'debug';
    const finder = root.querySelector('[data-camera="preview"]');
    finder.hidden = mode.value !== 'tripod';
    finder.textContent = 'Check framing';
    message.textContent = text ?? ({
      player: '', selfie: 'Preview includes your avatar.',
      debug: 'Drag to look. Use arrows or WASD to fly.',
      tripod: 'Walk into the frame and save from the fixed camera.',
    }[mode.value]);
  }

  async function saveImage() {
    const shot = pending;
    const session = generation;
    retry.hidden = true;
    save.disabled = true;
    message.textContent = 'Saving…';
    try {
      const headers = { 'Content-Type': shot.mime, 'X-Commons-Capture': encodeURIComponent(JSON.stringify(shot.meta)) };
      if (token) headers.Authorization = 'Bearer ' + token;
      const response = await fetch(prefix + '/api/captures', { method: 'POST', headers, body: shot.image });
      if (!response.ok) {
        const details = await response.json().catch(() => ({}));
        throw Error(details.error ?? 'Save failed. Try again.');
      }
      const record = await response.json();
      if (session !== generation) return;
      receipt.href = prefix + '/captures?shot=' + encodeURIComponent(record.id);
      receipt.hidden = fixtureVisit;
      if (note.value === shot.meta.notes) note.value = '';
      message.textContent = fixtureVisit ? 'Saved in this fixture room.' : 'Saved to Capture inbox.';
      pending = null;
    } catch (error) {
      if (session !== generation) return;
      message.textContent = error.message;
      retry.hidden = false;
    } finally {
      if (session === generation) save.disabled = false;
    }
  }

  window.commonsCapture = {
    bind(callback) {
      command = callback;
      if (!root) create();
    },
    show(visible, key, fixture = false) {
      generation++;
      token = key;
      fixtureVisit = fixture;
      root.querySelector('[data-camera="mount"]').hidden = fixture;
      pending = null;
      settings = null;
      root.hidden = !visible;
      panel.hidden = true;
      openButton.hidden = false;
      mode.value = 'player';
      save.disabled = false;
      retry.hidden = true;
      receipt.hidden = true;
      note.value = '';
      modeHelp();
    },
    optical(name) {
      root.classList.toggle('optical', Boolean(name));
      openButton.style.display = name ? 'none' : '';
      panel.querySelector('header strong').textContent = name ? name + ' camera' : 'Camera';
    },
    openBasic() {
      if (!root.hidden && panel.hidden) openButton.click();
    },
    modeChanged(value, text) {
      mode.value = value;
      modeHelp(text);
    },
    finderChanged(active) {
      root.querySelector('[data-camera="preview"]').textContent = active ? 'Return to player' : 'Check framing';
      message.textContent = active ? 'Tripod preview.' : 'Walk into the frame, then save.';
    },
    typing() {
      return root?.contains(document.activeElement) && document.activeElement === note;
    },
    failed(text) {
      if (root.hidden) return;
      message.textContent = text;
      save.disabled = false;
    },
    upload(encoded, mime, lens) {
      if (root.hidden || !settings) return;
      const content = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
      pending = { mime, image: new Blob([content], { type: mime }), meta: { ...settings, ...JSON.parse(lens) } };
      void saveImage();
    },
  };
})();
