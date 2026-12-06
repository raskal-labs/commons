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

function append(entry) {
  const row = document.createElement('li');
  row.textContent = entry.name + ': ' + entry.text;
  history.append(row);
  if (history.children.length > 30) history.firstElementChild.remove();
}

pair.querySelector('button').disabled = false;
pair.addEventListener('submit', event => {
  event.preventDefault();
  if (socket || !/^[\w-]{22}$/.test(code.value.trim())) return;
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
      pair.hidden = true;
      conversation.hidden = false;
      status.textContent = 'Paired to your Commons session.';
      packet.chat.forEach(append);
    } else if (packet.type === 'chat') append(packet.entry);
  });
  socket.addEventListener('close', () => {
    socket = undefined;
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
