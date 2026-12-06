(() => {
  const prefix = location.pathname.startsWith('/tv/') ? '/tv' : '';
  let key = '', offset = 0, nextLoad = 0;
  const auth = document.querySelector('#capture-key');
  const filters = document.querySelector('#capture-filters');
  const message = document.querySelector('#inbox-status');
  const gallery = document.querySelector('.captures');
  const more = document.querySelector('#capture-more');
  const shotId = new URLSearchParams(location.search).get('shot');
  const shotPath = shotId && /^[a-f0-9-]{36}$/.test(shotId) ? '/api/captures/' + shotId : '';

  async function request(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (key) headers.Authorization = 'Bearer ' + key;
    return fetch(prefix + path, { ...options, headers });
  }

  function render(shot) {
    const card = document.createElement('article');
    const imageLink = document.createElement('a');
    const image = document.createElement('img');
    const title = document.createElement('h2');
    const meta = document.createElement('p');
    const notes = document.createElement('p');
    image.alt = 'Saved ' + shot.mode + ' view of ' + shot.room;
    image.loading = 'lazy';
    imageLink.target = '_blank';
    imageLink.rel = 'noopener';
    if (!key) {
      imageLink.href = prefix + shot.image;
      image.src = prefix + shot.image;
    } else {
      void request(shot.image).then(response => response.blob()).then(bytes => {
        const url = URL.createObjectURL(bytes);
        imageLink.href = url;
        image.src = url;
      });
    }
    imageLink.append(image);
    title.textContent = shot.kind + ' · ' + shot.mode;
    meta.textContent = [shot.room, shot.author, new Date(shot.created).toLocaleString(),
      'Build ' + shot.build + ' · layout ' + shot.revision].join(' · ');
    notes.textContent = shot.notes;
    const form = document.createElement('form');
    const status = document.createElement('select');
    status.setAttribute('aria-label', 'Status');
    for (const value of ['Mentioned', 'In Progress', 'Verified']) status.add(new Option(value, value));
    status.value = shot.status;
    const note = document.createElement('textarea');
    note.maxLength = 1000;
    note.value = shot.notes;
    note.setAttribute('aria-label', 'Capture note');
    const editable = shot.canEditNotes === true;
    const update = document.createElement('button');
    update.textContent = 'Save update';
    const updateStatus = document.createElement('span');
    updateStatus.setAttribute('role', 'status');
    if (editable) form.append(note);
    form.append(status, update, updateStatus);
    form.onsubmit = async event => {
      event.preventDefault();
      update.disabled = true;
      try {
        const changes = { status: status.value };
        if (editable) changes.notes = note.value;
        const response = await request('/api/captures/' + shot.id, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(changes),
        });
        if (!response.ok) throw Error('Update failed.');
        const record = await response.json();
        notes.textContent = record.notes;
        updateStatus.textContent = 'Saved.';
      } catch (error) {
        updateStatus.textContent = error.message;
      } finally {
        update.disabled = false;
      }
    };
    card.append(imageLink, title, meta, notes, form);
    gallery.append(card);
  }

  async function load(reset = true) {
    const current = ++nextLoad;
    if (reset) { offset = 0; gallery.replaceChildren(); }
    const query = new URLSearchParams(new FormData(filters));
    query.set('offset', String(offset));
    try {
      const response = await request('/api/captures?' + query);
      if (current !== nextLoad) return;
      if (response.status === 401) {
        auth.hidden = false;
        message.textContent = 'Enter the local room key to view captures.';
        return;
      }
      if (!response.ok) throw Error('Could not load the capture inbox.');
      const data = await response.json();
      auth.hidden = true;
      if (shotPath && reset && !location.search.includes('all=1')) {
        const shot = await request(shotPath);
        if (current !== nextLoad) return;
        if (!shot.ok) throw Error('Capture not found.');
        render(await shot.json());
        message.textContent = '';
        more.hidden = true;
        const link = document.createElement('a');
        link.href = prefix + '/captures';
        link.textContent = 'View all captures';
        message.append(link);
        return;
      }
      for (const shot of data.items) render(shot);
      message.textContent = gallery.children.length ? '' : 'No captures match.';
      offset += data.items.length;
      more.hidden = data.items.length < 60;
    } catch (error) {
      if (current === nextLoad) message.textContent = error.message;
    }
  }

  auth.onsubmit = event => {
    event.preventDefault();
    key = auth.querySelector('input').value;
    void load();
  };
  filters.onsubmit = event => {
    event.preventDefault();
    if (shotPath) history.replaceState(null, '', prefix + '/captures?all=1');
    void load();
  };
  more.onclick = () => { void load(false); };
  void load();
})();
