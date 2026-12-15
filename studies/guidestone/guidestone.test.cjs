const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function element() {
  const handlers = new Map();
  const attributes = new Map();
  const classes = new Set();
  return {
    dataset: {},
    classList: {
      add: value => classes.add(value),
      remove: value => classes.delete(value),
      toggle: (value, enabled) => enabled ? classes.add(value) : classes.delete(value),
      contains: value => classes.has(value),
    },
    setAttribute: (key, value) => attributes.set(key, value),
    removeAttribute: key => attributes.delete(key),
    getAttribute: key => attributes.get(key),
    addEventListener: (name, callback) => handlers.set(name, callback),
    emit(name) { handlers.get(name)?.({ target: this }); },
    showModal() { this.open = true; },
    close(value) { this.open = false; this.returnValue = value; this.emit('close'); },
    focus() { this.focused = true; },
  };
}

function preview(reduce = false) {
  const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
  const script = fs.readFileSync(__dirname + '/guidestone.js', 'utf8');
  const elements = Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)]
    .map(([, id]) => [id, element()]));
  const rooms = Object.fromEntries([...html.matchAll(/data-room="([^"]+)"/g)]
    .map(([, room]) => [room, Object.assign(element(), { dataset: { room }, querySelector: () => element() })]));
  const sections = Object.fromEntries([...html.matchAll(/data-panel="([^"]+)"/g)]
    .map(([, panel]) => [panel, Object.assign(element(), { dataset: { panel } })]));
  const body = element();
  vm.runInNewContext(script, {
    document: { body, getElementById: id => elements[id], querySelectorAll: selector =>
      Object.values(selector === '[data-room]' ? rooms : sections) },
    matchMedia: () => ({ matches: reduce }),
    ResizeObserver: class { observe() {} },
    requestAnimationFrame: callback => callback(),
  });
  return { elements, rooms, sections, body };
}

test('marks the current room and disables travel to it', () => {
  const { elements, rooms } = preview();
  assert.equal(rooms.hall.getAttribute('aria-current'), 'location');
  assert.equal(elements.destination.textContent, 'Genesis Garden');
  rooms.hall.emit('click');
  assert.equal(elements.travel.disabled, true);
  elements.travel.emit('click');
  assert.ok(!elements.confirm.open);
});

test('the Guidestone and ring open the same interface and restore focus on close', () => {
  const { elements, sections } = preview();
  for (const source of ['touch-stone', 'use-ring']) {
    const control = elements[source];
    control.emit('click');
    assert.equal(elements.interface.hidden, false);
    assert.equal(control.getAttribute('aria-expanded'), 'true');
    assert.equal(sections.map.focused, true);
    assert.match(elements['access-source'].textContent, source === 'use-ring' ? /ring/ : /Guidestone/);
    elements['close-interface'].emit('click');
    assert.equal(elements.interface.hidden, true);
    assert.equal(control.getAttribute('aria-expanded'), 'false');
    assert.equal(control.focused, true);
  }
});

test('cancel preserves location, confirmation supports both directions', () => {
  const { elements, rooms } = preview();
  elements.travel.emit('click');
  assert.equal(elements.confirm.open, true);
  assert.match(elements['confirm-title'].textContent, /Genesis Garden/);
  elements['cancel-travel'].emit('click');
  assert.equal(rooms.hall.getAttribute('aria-current'), 'location');
  elements.travel.emit('click');
  elements['confirm-travel'].emit('click');
  assert.equal(rooms.garden.getAttribute('aria-current'), 'location');
  assert.equal(rooms.garden.focused, true);
  assert.equal(elements.travel.disabled, true);
  rooms.hall.emit('click');
  elements.travel.emit('click');
  elements['confirm-travel'].emit('click');
  assert.equal(rooms.hall.getAttribute('aria-current'), 'location');
  assert.equal(rooms.garden.getAttribute('aria-current'), undefined);
});

test('options and Guide remain reachable, and reduced motion suppresses the arrival effect', () => {
  const { elements, sections, body } = preview(true);
  sections.options.emit('click');
  assert.equal(elements.options.hidden, false);
  assert.equal(elements.map.hidden, true);
  elements.type.checked = true;
  elements.type.emit('change');
  assert.ok(body.classList.contains('large'));
  sections.guide.emit('click');
  assert.equal(elements.guide.hidden, false);
  sections.map.emit('click');
  assert.equal(elements.map.hidden, false);
  elements.travel.emit('click');
  elements['confirm-travel'].emit('click');
  assert.equal(elements.chart.classList.contains('arrival'), false);
});
