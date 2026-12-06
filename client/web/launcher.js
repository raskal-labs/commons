(() => {
  'use strict';
  let player = 'james', busy = false, frame, remote = null, remoteEnter = false;
  const $ = id => document.getElementById(id);
  function settings() {
    try { return JSON.parse(localStorage.getItem('commons.tv.settings.' + player)) || {}; } catch { return {}; }
  }
  function save(value) { try { localStorage.setItem('commons.tv.settings.' + player, JSON.stringify(value)); } catch { $('status').textContent = 'Settings apply now; storage unavailable on this TV.'; } }
  function select(value) {
    player = value;
    document.querySelectorAll('[data-player]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.player === player)));
    $('phone-player').textContent = $('settings-player').textContent = player === 'james' ? 'James (raskal)' : 'Stephen (silvratik)';
    const prefs = settings(); $('motion').checked = Boolean(prefs.motion); $('audio').checked = prefs.audio !== false;
  }
  document.querySelectorAll('[data-player]').forEach(b => b.onclick = () => select(b.dataset.player));
  for (const kind of ['controller', 'settings']) $(kind).onclick = () => {
    const panel = $(kind + '-panel'); panel.hidden = !panel.hidden; $(kind).setAttribute('aria-expanded', String(!panel.hidden));
  };
  for (const id of ['motion', 'audio']) $(id).onchange = () => save({ motion: $('motion').checked, audio: $('audio').checked });
  function leave() {
    if (!frame) return;
    frame.remove(); frame = null; $('game').hidden = true; $('launcher').hidden = false;
    $('status').textContent = 'Progress saved by the world. Choose a player to resume.'; $('enter').focus();
  }
  $('enter').onclick = async () => {
    if (busy) return; busy = true; $('enter').disabled = true; $('status').textContent = 'Opening your session…';
    try {
      const response = await fetch('/tv/player', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ player, ...(remoteEnter && remote ? {remoteCode:remote.code,remoteSecret:remote.secret} : {}) }) });
      if (!response.ok) throw Error();
      frame = document.createElement('iframe'); frame.title = 'Commons world'; frame.src = '/tv/'; frame.allow = 'gamepad; fullscreen; autoplay';
      $('game').append(frame); $('game').hidden = false; $('launcher').hidden = true; frame.focus();
    } catch { $('status').textContent = 'The trusted TV session is unavailable. Try again.'; }
    finally { remoteEnter = false; busy = false; $('enter').disabled = false; }
  };
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame?.contentWindow) return;
    if (event.data?.type === 'commons-tv-return') leave();
    if (event.data?.type === 'commons-tv-settings') save(event.data.settings);
  });
  window.commonsTVSettings = () => settings();
  window.addEventListener('keydown', event => { if (event.key === 'F10') { event.preventDefault(); leave(); } });
  function navigate(direction) {
    const elements = [...document.querySelectorAll('button:not(:disabled),input')].filter(x => x.getClientRects().length);
    const current = elements.indexOf(document.activeElement);
    elements[(current + direction + elements.length) % elements.length]?.focus();
  }
  document.addEventListener('keydown', e => {
    if (frame) return;
    if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); navigate(['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1); }
    if (e.key === 'Escape') { for (const kind of ['controller','settings']) { $(kind+'-panel').hidden = true; $(kind).setAttribute('aria-expanded','false'); } $('enter').focus(); }
  });
  let last = 0, held = false, backSince = 0;
  function poll(time) {
    const pad = [...(navigator.getGamepads?.() || [])].find(Boolean);
    if (pad) {
      const back = pad.buttons[8]?.pressed;
      if (back && !backSince) backSince = time;
      if (!back) backSince = 0;
      if (frame && backSince && time - backSince > 900) { leave(); backSince = 0; }
      if (!frame) {
        const direction = pad.buttons[13]?.pressed || pad.buttons[15]?.pressed || pad.axes[0] > .6 || pad.axes[1] > .6 ? 1 : pad.buttons[12]?.pressed || pad.buttons[14]?.pressed || pad.axes[0] < -.6 || pad.axes[1] < -.6 ? -1 : 0;
        if (direction && time - last > 220) { navigate(direction); last = time; }
        const confirm = pad.buttons[0]?.pressed;
        if (confirm && !held) document.activeElement?.click(); held = Boolean(confirm);
      }
    } else { held = false; backSince = 0; }
    setTimeout(() => poll(performance.now()), 50);
  }
  async function remotePost(path,body) {const r=await fetch('/tv/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error();return r.json();}
  async function remotePoll(){
    try { if(!remote){remote=await remotePost('remote-start',{});$('tv-code').textContent=remote.code;}
      const result=await remotePost('remote-poll',remote);
      if(result.back) {leave();remote=null;}
      if(result.player && !frame && !busy){select(result.player);remoteEnter=true;$('enter').click();}
    } catch { remote=null;$('tv-code').textContent='Reconnecting…'; }
    setTimeout(remotePoll,1200);
  }
  void remotePoll();
  select(player); $('james').focus(); setTimeout(() => poll(performance.now()), 50);
})();
