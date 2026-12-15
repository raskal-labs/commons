'use strict';

const status = document.querySelector('#status');
const pair = document.querySelector('#pair');
const code = document.querySelector('#code');
const conversation = document.querySelector('#conversation');
const history = document.querySelector('#history');
const chat = document.querySelector('#chat');
const message = document.querySelector('#message');
const sendButton = chat.querySelector('button');
let socket;
let sequence = 0;
let mode = "combined";
let availableActions = [];

function append(entry) {
  const row = document.createElement('li');
  row.textContent = entry.name + ': ' + entry.text;
  const atBottom = history.scrollHeight - history.scrollTop - history.clientHeight < 80;
  history.append(row);
  if (history.children.length > 30) history.firstElementChild.remove();
  if (atBottom) history.scrollTop = history.scrollHeight;
}

pair.querySelector('button').disabled = false;
pair.addEventListener('submit', event => {
  event.preventDefault();
  if (socket || !/^\d{6}$/.test(code.value.trim())) return;
  const challenge = code.value.trim();
  code.value = '';
  const endpoint = new URL('/controller/socket', location.href);
  endpoint.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  socket = new WebSocket(endpoint);
  status.textContent = 'Pairing…';
  socket.addEventListener('open', () => socket.send(JSON.stringify({ type: 'pair', code: challenge })));
  socket.addEventListener('message', event => {
    const packet = JSON.parse(event.data);
    if (packet.type === 'paired') {
      sequence = 0;
      availableActions = packet.semanticActions || [];
      document.querySelector('#scouter-actions').hidden = !availableActions.length;
      document.querySelectorAll('[data-action]').forEach(button => {button.hidden = !availableActions.includes(button.dataset.action);});
      pair.hidden = true;
      conversation.hidden = false;
      if (mode === "companion") releaseAll();
      status.textContent = 'Paired to your Commons session.';
      packet.chat.forEach(append);
    } else if (packet.type === 'chat') append(packet.entry);
    else if (packet.type === 'actionAck' && packet.status !== 'relayed') status.textContent = packet.status === 'applied' ? 'Action applied on main display.' : packet.status === 'local-priority' ? 'Main display input has priority. Try again when it is neutral.' : 'Action unavailable in the current view.';
  });
  socket.addEventListener('close', () => {
    socket = undefined;
    availableActions = [];
    document.querySelector('#scouter-actions').hidden = true;
    releaseAll();
    message.value = '';
    history.replaceChildren();
    conversation.hidden = true;
    pair.hidden = false;
    status.textContent = 'Disconnected. Choose Pair phone again in Commons for a new code.';
  });
});

chat.addEventListener('submit', event => {
  event.preventDefault();
  if (sendButton.disabled || socket?.readyState !== WebSocket.OPEN || !message.value.trim()) return;
  socket.send(JSON.stringify({ type: 'chat', sequence: ++sequence, text: message.value }));
  message.value = '';
  sendButton.disabled = true;
  setTimeout(() => { sendButton.disabled = false; }, 750);
});
document.querySelector('#disconnect').addEventListener('click', () => socket?.close());
window.addEventListener('pagehide', () => socket?.close());

const axes = [0, 0, 0, 0, 0, 0];
let buttons = 0;
const held = new Map();

function release(element) {
  const pointer = held.get(element);
  if (pointer === undefined) return;
  held.delete(element);
  if (element.hasPointerCapture(pointer)) element.releasePointerCapture(pointer);
  if (element.matches('.stick')) {
    const index = Number(element.dataset.axis);
    axes[index] = axes[index + 1] = 0;
    element.firstElementChild.style.transform = '';
  } else if ('bit' in element.dataset) {
    buttons &= ~(1 << Number(element.dataset.bit));
  } else {
    axes[Number(element.dataset.axis)] = 0;
  }
  delete element.dataset.active;
}

function stickPosition(element, event) {
  const box = element.getBoundingClientRect();
  const radius = Math.min(box.width, box.height) * .34;
  const x = (event.clientX - box.left - box.width / 2) / radius;
  const y = (event.clientY - box.top - box.height / 2) / radius;
  const scale = Math.max(1, Math.hypot(x, y));
  const index = Number(element.dataset.axis);
  axes[index] = Math.round(x / scale * 100) / 100;
  axes[index + 1] = Math.round(y / scale * 100) / 100;
  element.firstElementChild.style.transform = `translate(${axes[index] * radius}px, ${axes[index + 1] * radius}px)`;
}

for (const element of document.querySelectorAll('.stick, #buttons button')) {
  element.addEventListener('pointerdown', event => {
    if (mode === "companion" || document.activeElement === message || event.button !== 0 || held.has(element)) return;
    event.preventDefault();
    element.setPointerCapture(event.pointerId);
    held.set(element, event.pointerId);
    element.dataset.active = '';
    if (element.matches('.stick')) stickPosition(element, event);
    else if ('bit' in element.dataset) buttons |= 1 << Number(element.dataset.bit);
    else axes[Number(element.dataset.axis)] = 1;
    if (!element.matches('.stick')) sendControls();
  });
  element.addEventListener('pointermove', event => {
    if (held.get(element) === event.pointerId && element.matches('.stick')) stickPosition(element, event);
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    element.addEventListener(end, event => {
      if (held.get(element) !== event.pointerId) return;
      if (end === 'pointerup') {
        release(element);
        sendControls();
      } else {
        releaseAll();
      }
    });
  }
}

function sendControls() {
  if (mode === "companion" || conversation.hidden || socket?.readyState !== WebSocket.OPEN) return;
  if (document.hidden || document.activeElement === message) return;
  socket.send(JSON.stringify({ type: 'controls', sequence: ++sequence, axes, buttons }));
}
setInterval(sendControls, 50);

function releaseAll() {
  for (const element of held.keys()) release(element);
  if (!conversation.hidden && socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: 'controls', sequence: ++sequence, axes: null, buttons: 0 }));
  }
}

function setMode(value) {
  if (!['companion','gamepad','combined'].includes(value)) return;
  if (value === 'companion') releaseAll();
  mode = value;
  document.querySelector('#touch-controls').hidden = mode === 'companion';
  document.querySelector('#chat-panel').hidden = mode === 'gamepad';
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  document.querySelector('#mode-help').textContent = {
    companion:'Live chat and keyboard. No phone movement packets; use your physical gamepad.',
    gamepad:'Touch movement and action buttons.',
    combined:'Touch controls and live chat together.'
  }[mode];
  try {localStorage.setItem('commons.phone.mode',mode);} catch {}
}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
try {setMode(localStorage.getItem('commons.phone.mode')||'combined');} catch {setMode('combined');}

window.addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseAll();
});

const tvForm=document.querySelector('#tv-pair'), tvStatus=document.querySelector('#tv-status'), tvCode=document.querySelector('#tv-code'), tvReturn=document.querySelector('#tv-return'), remotePanel=document.querySelector('#launcher-remote');
let tvActive=null,tvToken=null,tvPending=false, remotePolling=false;
async function tvPost(action,code,extra={}){const r=await fetch('/controller/tv',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,code,...(tvToken?{token:tvToken}:{}),...extra})});if(!r.ok)throw Error();return r.json();}
async function remotePoll(){
  if(remotePolling||!tvActive)return;remotePolling=true;
  try{if(socket)return;const result=await tvPost('status',tvActive);if(result.pairCode&&!socket){code.value=result.pairCode;pair.requestSubmit();tvStatus.textContent='World connected. Use the controls below.';}}
  catch{tvStatus.textContent='Display connection expired. Reconnect using its code.';tvActive=null;tvToken=null;remotePanel.hidden=true;tvForm.hidden=false;socket?.close();}
  finally{remotePolling=false;if(tvActive)setTimeout(remotePoll,1200);}
}
tvForm.addEventListener('submit',async e=>{e.preventDefault();if(tvPending||socket||tvActive)return;const value=tvCode.value.trim();if(!/^\d{6}$/.test(value))return;tvPending=true;tvForm.querySelector('button').disabled=true;try{const result=await tvPost('pair',value);tvActive=value;tvToken=result.token;tvForm.hidden=true;remotePanel.hidden=false;tvStatus.textContent='Display connected. Enter the world when ready.';void remotePoll();}catch{tvStatus.textContent='Display unavailable or code expired. Check its code and try again.';}finally{tvPending=false;tvForm.querySelector('button').disabled=false;}});
async function remoteAction(action,extra={}){if(!tvActive)return;try{await tvPost(action,tvActive,extra);if(action==='return'){socket?.close();tvStatus.textContent='Returning to launcher. Phone stays connected.';}if(action==='disconnect'){socket?.close();tvActive=null;tvToken=null;remotePanel.hidden=true;tvForm.hidden=false;tvStatus.textContent='Display disconnected.';}if(action==='enter')tvStatus.textContent='Starting Commons…';}catch{tvStatus.textContent='Display action failed. Try reconnecting.';}}
document.querySelector('#remote-enter').onclick=()=>remoteAction('enter');
tvReturn.onclick=()=>remoteAction('return');
document.querySelector('#remote-reconnect').onclick=async()=>{if(!tvActive||socket)return;try{const result=await tvPost('start',tvActive);if(result.pairCode){code.value=result.pairCode;pair.requestSubmit();}else tvStatus.textContent='Game not ready for controls. Choose Pair phone in Commons Settings and try again.';}catch{tvStatus.textContent='Reconnect failed.';}};
document.querySelector('#remote-disconnect').onclick=()=>remoteAction('disconnect');
for(const direction of ['up','down','confirm','back'])document.querySelector('#remote-'+direction).onclick=()=>remoteAction('navigate',{direction});

// Discrete commands share the paired socket/sequence with chat and legacy controls.
message.addEventListener('focus', releaseAll);
document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
  const action = button.dataset.action;
  if (socket?.readyState !== WebSocket.OPEN || !availableActions.includes(action) || document.hidden) return;
  socket.send(JSON.stringify({type:'action',sequence:++sequence,action}));
}));
