(() => {
  const prefix = location.pathname.startsWith('/tv/') ? '/tv' : '';
  let command, root, openButton, panel, mode, note, category, quality, message, save, retry, receipt;
  let galleryOpen = false, galleryURLs = [], surveyState = {}, lastSaved = null;
  let token = '', fixtureVisit = false, settings, pending, generation = 0, previewURL = '', ended = false, uploading = false;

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
          <button class="photo-save">Take photo</button><button class="photo-retry" hidden>Retry save</button>
          <img class="photo-preview" alt="Unsaved clean photo preview" hidden>
          <button class="photo-associate" hidden>Attach saved photo to synthetic record</button><button class="photo-accept" hidden>Save photo</button><button class="photo-retake" hidden>Retake</button><button class="photo-discard" hidden>Discard</button>
          <button class="photo-my-gallery">My photos</button><button class="photo-shared-gallery">Shared inbox</button>
          <section class="photo-gallery" hidden><strong class="photo-gallery-title"></strong><button class="photo-gallery-close">Back to camera</button><div class="photo-gallery-items"></div></section>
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
      if (panel.hidden) return;
      if (pending || save.disabled || note.value.trim()) { protectDraft(); return; }
      panel.hidden = true;
      command('closed');
      command('sound', 'camera.closed');
      galleryOpen = false;
      root.querySelector('.photo-gallery').hidden = true;
      openButton.hidden = false;
      if (!save.disabled) {
        mode.value = 'player';
        command('mode', 'player');
      }
    }
    openButton.onclick = () => { panel.hidden = false; openButton.hidden = true; command('sound', 'camera.opened'); };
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
      settings = { mode: mode.value, kind: category.value, notes: note.value, requestId: crypto.randomUUID() };
      save.disabled = true;
      message.textContent = 'Taking photo…';
      command('capture', quality.checked);
    };
    retry.onclick = () => { if (pending && !ended && !uploading) void saveImage(); };
    find('.photo-accept').onclick = () => { if (pending && !ended && !uploading) void saveImage(); };
    find('.photo-retake').onclick = () => {
      if (uploading) return;
      clearDraft();
      command('sound', 'camera.retake');
      message.textContent = 'Frame the next photo, then take it.';
    };
    find('.photo-associate').onclick = () => {
      if (lastSaved && surveyState.scanned && !surveyState.complete && !ended) command('associate', lastSaved.id);
    };
    find('.photo-my-gallery').onclick = () => { void gallery(true); };
    find('.photo-shared-gallery').onclick = () => { void gallery(false); };
    find('.photo-gallery-close').onclick = () => {
      galleryOpen = false;
      command('sound', 'camera.gallery_closed');
      find('.photo-gallery').hidden = true;
      for (const url of galleryURLs) URL.revokeObjectURL(url);
      galleryURLs = [];
    };
    find('.photo-discard').onclick = () => {
      if (uploading) return;
      clearDraft();
      note.value = '';
      command('sound', 'camera.discard');
      message.textContent = 'Unsaved photo and note discarded.';
      if (ended) root.hidden = true;
    };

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

  async function gallery(own) {
    if (pending || uploading || save.disabled || note.value.trim()) { protectDraft(); return; }
    galleryOpen = true;
    command('sound', 'camera.gallery_opened');
    const session = generation;
    const list = root.querySelector('.photo-gallery-items');
    list.replaceChildren();
    for (const url of galleryURLs) URL.revokeObjectURL(url);
    galleryURLs = [];
    root.querySelector('.photo-gallery').hidden = false;
    root.querySelector('.photo-gallery-title').textContent = own ? 'My photos · ownership filter, not privacy' : 'Shared capture inbox';
    const headers = token ? {Authorization: 'Bearer ' + token} : {};
    try {
      const response = await fetch(prefix + '/api/captures?kind=photo', {headers});
      if (!response.ok) throw Error('Gallery unavailable for this visit.');
      const result = await response.json();
      if (session !== generation || !galleryOpen) return;
      const records = result.items.filter(record => !own || record.canEditNotes).slice(0, 12);
      for (const record of records) {
        const row = document.createElement('p');
        const view = document.createElement('button');
        view.type = 'button';
        view.textContent = record.author + ' · ' + record.created + ' · View photo';
        view.onclick = async () => {
          try {
            const image = await fetch(prefix + record.image, {headers});
            if (!image.ok) throw Error('Photo unavailable for this visit.');
            const blob = await image.blob();
            if (session !== generation || !galleryOpen) return;
            const url = URL.createObjectURL(blob); galleryURLs.push(url);
            const preview = document.createElement('img'); preview.src = url;
            preview.alt = 'Saved photo by ' + record.author; preview.className = 'photo-preview';
            row.replaceChildren(view, preview);
            command('sound', 'camera.photo_opened');
          } catch (error) { message.textContent = error.message; }
        };
        row.append(view); list.append(row);
      }
      if (!records.length) list.textContent = 'No photos in this authorized page.';
    } catch (error) { if (session === generation && galleryOpen) { message.textContent = error.message; command('sound', 'camera.gallery_failed'); } }
  }

  function clearDraft() {
    pending = null;
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = '';
    const preview = root.querySelector('.photo-preview');
    preview.removeAttribute('src');
    for (const name of ['preview', 'accept', 'retake', 'discard', 'retry']) root.querySelector('.photo-' + name).hidden = true;
    save.disabled = false;
  }

  function protectDraft() {
    root.hidden = false;
    panel.hidden = false;
    openButton.hidden = true;
    root.querySelector('.photo-discard').hidden = false;
    message.textContent = ended ? 'This visit ended. The unsaved photo remains here for review or explicit discard.' : 'Unsaved photo: save, retake or discard before closing or raising the lens.';
  }

  async function saveImage() {
    if (!pending || ended || uploading) return;
    uploading = true;
    const shot = pending;
    const session = generation;
    retry.hidden = true;
    save.disabled = true;
    message.textContent = 'Saving…';
    command('sound', 'camera.save_started');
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
      clearDraft();
      lastSaved = record;
      command('sound', 'camera.saved');
      root.querySelector('.photo-associate').hidden = !surveyState.scanned || surveyState.complete;
    } catch (error) {
      if (session !== generation) return;
      message.textContent = error.message;
      retry.hidden = false;
      command('sound', 'camera.save_failed');
    } finally {
      uploading = false;
      if (session === generation) save.disabled = Boolean(pending);
    }
  }

  window.commonsCapture = {
    bind(callback) {
      command = callback;
      if (!root) create();
    },
    show(visible, key, fixture = false) {
      if (pending || uploading || save.disabled || note.value.trim()) {
        if (!visible || key !== token) {
          ended = key !== token;
          if (ended) token = '';
          protectDraft();
        }
        return;
      }
      generation++;
      galleryOpen = false;
      root.querySelector('.photo-gallery').hidden = true;
      ended = false;
      lastSaved = null;
      root.querySelector('.photo-associate').hidden = true;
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
    closeBasic() { root.querySelector('.photo-close').click(); },
    survey(encoded) {
      surveyState = JSON.parse(encoded);
      root.querySelector('.photo-associate').hidden = !lastSaved || !surveyState.scanned || surveyState.complete;
      if (surveyState.complete) message.textContent = 'Synthetic record complete: saved photo verified and attached.';
    },
    hasDraft() { return Boolean(pending || save?.disabled || uploading || note?.value.trim()); },
    reviewing() { return Boolean(pending || uploading || galleryOpen); },
    protectDraft,
    endVisit() {
      ended = true;
      token = '';
      if (pending || uploading || save.disabled || note.value.trim()) protectDraft();
      else root.hidden = true;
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
      previewURL = URL.createObjectURL(pending.image);
      const preview = root.querySelector('.photo-preview');
      preview.src = previewURL;
      for (const name of ['preview', 'accept', 'retake', 'discard']) root.querySelector('.photo-' + name).hidden = false;
      message.textContent = 'Review this clean photo. Save, retake or discard.';
      save.disabled = true;
    },
  };
})();
