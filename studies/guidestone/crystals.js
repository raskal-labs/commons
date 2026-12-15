'use strict';

const crystalCanvas = document.getElementById('crystals');
const crystalInk = crystalCanvas.getContext('2d');

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function polygon(points) {
  const path = new Path2D();
  path.moveTo(...points[0]);
  for (const point of points.slice(1)) path.lineTo(...point);
  path.closePath();
  return path;
}

function crystalTexture(path, bounds, seed, grains) {
  const ctx = crystalInk;
  const [x, y, width, height] = bounds;
  const random = randomSequence(seed);
  ctx.save();
  ctx.clip(path, 'evenodd');
  for (let index = 0; index < grains; index++) {
    ctx.fillStyle = random() > .5 ? '#ffe4c56b' : '#39132581';
    const radius = .35 + random() * 1.1;
    ctx.fillRect(x + random() * width, y + random() * height, radius, radius * .65);
  }
  for (let index = 0; index < 8; index++) {
    const start = x + random() * width;
    const drift = width * (.4 - random() * .8);
    ctx.beginPath();
    ctx.moveTo(start, y);
    ctx.lineTo(start + drift * .2, y + height * .31);
    ctx.lineTo(start + drift * .63 + 4, y + height * .67);
    ctx.lineTo(start + drift, y + height);
    ctx.strokeStyle = index % 2 ? '#ffe0ad51' : '#431a318f';
    ctx.lineWidth = index % 2 ? .7 : 1.35;
    ctx.stroke();
  }
  ctx.restore();
}

function glow(x, y, radius, colour) {
  const ctx = crystalInk;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, '#dba5e500');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

function drawStandingStone(x, y, scale) {
  const ctx = crystalInk;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  glow(0, -110, 150, '#cd9bdf56');
  glow(0, 5, 90, '#e89b7260');
  const shaft = ctx.createLinearGradient(0, -240, 0, 5);
  shaft.addColorStop(0, '#dcb3ee00');
  shaft.addColorStop(.4, '#e0b6f22e');
  shaft.addColorStop(1, '#ffb58788');
  ctx.fillStyle = shaft;
  ctx.fill(polygon([[-24, 0], [-10, -241], [15, -241], [24, 0]]));
  ctx.fillStyle = '#100d1a';
  ctx.beginPath();
  ctx.ellipse(0, 8, 94, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b28bac';
  for (const radius of [82, 68]) {
    ctx.beginPath();
    ctx.ellipse(0, 6, radius, radius * .135, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Seventeen perimeter vertices, with a single bottom point and a broad shield crown.
  const outline = [
    [-18, -184], [18, -184], [43, -177], [59, -166],
    [62, -151], [59, -128], [50, -102], [37, -79], [20, -59],
    [0, -44], [-20, -59], [-37, -79], [-50, -102], [-59, -128],
    [-62, -151], [-59, -166], [-43, -177],
  ];
  const crown = outline.map(([px, py]) => [px * .66 - 3, (py + 120) * .66 - 120]);
  const back = outline.map(([px, py]) => [px + 13, py + 7]);
  ctx.fillStyle = '#733247';
  ctx.fill(polygon(back));
  ctx.strokeStyle = '#ed9671';
  ctx.stroke(polygon(back));
  const colours = ['#f6c08d', '#e49468', '#f4a66f', '#a84447', '#72344b',
    '#b64b4c', '#e98054', '#f2a06a', '#7e374c', '#ce5d47', '#f1a16e',
    '#a24446', '#d66750', '#873f52', '#cb6e62', '#e79a7d', '#bc5557'];
  for (const [index, corner] of outline.entries()) {
    const next = (index + 1) % outline.length;
    const facet = polygon([corner, outline[next], crown[next], crown[index]]);
    ctx.fillStyle = colours[index];
    ctx.fill(facet);
    crystalTexture(facet, [-63, -185, 126, 142], index + 420, 570);
  }
  const table = polygon(crown);
  const face = ctx.createLinearGradient(-45, -174, 46, -64);
  face.addColorStop(0, '#ffb88c');
  face.addColorStop(.39, '#ab4c55');
  face.addColorStop(.66, '#ef9b62');
  face.addColorStop(1, '#802f43');
  ctx.fillStyle = face;
  ctx.fill(table);
  crystalTexture(table, [-49, -166, 91, 100], 72, 1900);
  ctx.strokeStyle = '#ffd6acaa';
  ctx.lineWidth = .85;
  ctx.stroke(polygon(outline));
  ctx.stroke(table);
  ctx.beginPath();
  ctx.moveTo(-59, -81);
  ctx.quadraticCurveTo(0, -60, 65, -84);
  ctx.strokeStyle = '#efc2f45c';
  ctx.stroke();
  ctx.restore();
}

function drawRing(x, y, scale) {
  const ctx = crystalInk;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  glow(0, -1, 88, '#da8b8d67');
  ctx.rotate(-.16);
  const stone = new Path2D();
  stone.moveTo(-54, -28);
  stone.lineTo(-35, -48);
  stone.lineTo(36, -48);
  stone.lineTo(56, -27);
  stone.bezierCurveTo(77, 18, 46, 44, 3, 47);
  stone.bezierCurveTo(-47, 48, -72, 24, -54, -28);
  stone.closePath();
  stone.ellipse(2, 12, 39, 17, 0, 0, 2 * Math.PI);
  const surface = ctx.createLinearGradient(-50, -44, 56, 47);
  surface.addColorStop(0, '#f3ab82');
  surface.addColorStop(.28, '#a74034');
  surface.addColorStop(.54, '#df7652');
  surface.addColorStop(.77, '#703044');
  surface.addColorStop(1, '#bc573d');
  ctx.fillStyle = surface;
  ctx.fill(stone, 'evenodd');
  ctx.strokeStyle = '#fbb894b8';
  ctx.stroke(stone);
  const face = polygon([[-54, -28], [-35, -48], [36, -48], [56, -27], [36, -19], [-38, -20]]);
  const edge = ctx.createLinearGradient(0, -50, 0, -20);
  edge.addColorStop(0, '#dc8564');
  edge.addColorStop(1, '#a94c45');
  ctx.fillStyle = edge;
  ctx.fill(face);
  crystalTexture(stone, [-66, -51, 132, 103], 54, 1350);
  ctx.strokeStyle = '#6b2f3e';
  ctx.beginPath();
  ctx.moveTo(-8, -48);
  ctx.lineTo(-4, -39);
  ctx.lineTo(-9, -33);
  ctx.lineTo(7, -20);
  ctx.stroke();
  ctx.restore();
}

function drawCrystals() {
  const {width, height} = crystalCanvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = Math.min(devicePixelRatio, 2);
  crystalCanvas.width = Math.round(width * ratio);
  crystalCanvas.height = Math.round(height * ratio);
  crystalInk.scale(ratio, ratio);
  const random = randomSequence(17);
  for (let index = 0; index < 104; index++) {
    const x = random() * width;
    const y = random() * height;
    const brightness = random();
    crystalInk.fillStyle = brightness > .86 ? '#fff2fa' : '#d4bcede0';
    crystalInk.globalAlpha = .18 + brightness * .5;
    const size = brightness > .92 ? 2 : 1;
    crystalInk.fillRect(x, y, size, size);
  }
  crystalInk.globalAlpha = 1;
  const compact = width < 550;
  const stoneScale = compact ? Math.min(width / 318, 1.22) : height / 320;
  drawStandingStone(width * (compact ? .26 : .39), height * .76, stoneScale);
  drawRing(width * (compact ? .75 : .78), height * .54, compact ? Math.min(width / 255, 1.1) : height / 285);
}

new ResizeObserver(drawCrystals).observe(crystalCanvas);
