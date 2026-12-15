'use strict';

// Coordinates are illustrative. The published route has one adjacent exit each way.
const rooms = {
  hall: { title: 'Founding Hall', description: 'The Commons’ starting room.', exit: 'garden' },
  garden: { title: 'Genesis Garden', description: 'The stone circle, garden paths and reflecting pool.', exit: 'hall' },
};
let current = 'hall';
let selected = rooms[current].exit;
let pending = null;
const $ = id => document.getElementById(id);
const roomButtons = [...document.querySelectorAll('[data-room]')];
const sectionButtons = [...document.querySelectorAll('[data-panel]')];
const dialog = $('confirm');
const chart = $('chart');
const motion = $('motion');
motion.checked = matchMedia('(prefers-reduced-motion: reduce)').matches;
const accessPoints = [$('touch-stone'), $('use-ring')];
let openedWith = null;

for (const point of accessPoints) {
  point.addEventListener('click', () => {
    openedWith = point;
    $('interface').hidden = false;
    for (const access of accessPoints) access.setAttribute('aria-expanded', 'true');
    $('access-source').textContent = point === $('use-ring') ? 'Opened with the ring' : 'Opened at the Guidestone';
    sectionButtons[0].focus();
  });
}
$('close-interface').addEventListener('click', () => {
  $('interface').hidden = true;
  for (const access of accessPoints) access.setAttribute('aria-expanded', 'false');
  openedWith?.focus();
});

function updateMap() {
  $('location').textContent = 'Current room · ' + rooms[current].title;
  for (const button of roomButtons) {
    const id = button.dataset.room;
    const status = id === current ? 'You are here' : 'Passage available';
    button.setAttribute('aria-pressed', String(selected === id));
    if (current === id) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
    button.querySelector('small').textContent = status;
  }
  $('destination').textContent = rooms[selected].title;
  $('description').textContent = rooms[selected].description;
  $('travel').disabled = rooms[current].exit !== selected;
}

function drawChart() {
  const { width, height } = chart.getBoundingClientRect();
  if (!width || !height) return;
  const pixelRatio = Math.min(devicePixelRatio, 2);
  chart.width = Math.round(width * pixelRatio);
  chart.height = Math.round(height * pixelRatio);
  const ctx = chart.getContext('2d');
  ctx.scale(pixelRatio, pixelRatio);
  ctx.strokeStyle = '#333349';
  for (let x = 12; x < width; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
  for (let y = 12; y < height; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
  const hall = width * .26;
  const garden = width * .74;
  const middle = height * .5;
  const radius = Math.min(width * .185, height * .36);
  ctx.fillStyle = '#272444';
  ctx.strokeStyle = '#9a91ba';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(hall - radius, middle - radius * .8, radius * 2, radius * 1.6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(garden, middle, radius, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#746894';
  ctx.beginPath();
  ctx.arc(garden, middle, radius * .79, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.strokeStyle = '#e3b6ef';
  ctx.shadowBlur = 11;
  ctx.shadowColor = '#dcc8ff';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(hall + radius, middle);
  ctx.lineTo(garden - radius, middle);
  ctx.stroke();
}

for (const button of roomButtons) {
  button.addEventListener('click', () => { selected = button.dataset.room; updateMap(); });
}
for (const button of sectionButtons) {
  button.addEventListener('click', () => {
    for (const tab of sectionButtons) {
      const active = tab === button;
      tab.setAttribute('aria-pressed', String(active));
      $(tab.dataset.panel).hidden = !active;
    }
  });
}
$('type').addEventListener('change', event => document.body.classList.toggle('large', event.target.checked));
$('travel').addEventListener('click', () => {
  if (dialog.open || rooms[current].exit !== selected) return;
  pending = selected;
  $('confirm-title').textContent = 'Travel to ' + rooms[pending].title + '?';
  dialog.showModal();
});
$('cancel-travel').addEventListener('click', () => dialog.close());
$('confirm-travel').addEventListener('click', () => {
  if (!dialog.open || pending !== rooms[current].exit) return;
  const destination = pending;
  pending = null;
  dialog.close();
  current = destination;
  selected = current;
  updateMap();
  const marker = roomButtons.find(button => button.dataset.room === current);
  marker.focus();
  if (!motion.checked) {
    chart.classList.remove('arrival');
    requestAnimationFrame(() => requestAnimationFrame(() => chart.classList.add('arrival')));
  }
});
new ResizeObserver(drawChart).observe(chart);
updateMap();
