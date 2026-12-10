'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const filename = process.argv[2] || path.join(__dirname, '..', 'index.html');
const script = readFileSync(filename, 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];

function harness({ local = false, blockedStorage = false, fetch } = {}) {
  class Element {
    value = '';
    children = [];
    style = {};
    classList = { remove() {} };
    scrollTop = 0;
    scrollHeight = 0;
    clientHeight = 0;
    add() {}
    append(...children) { this.children.push(...children); }
    replaceChildren() { this.children = []; }
  }

  let writesBlocked = blockedStorage;
  const elements = new Map();
  const storage = new Map();
  const events = new Map();
  let id = 0;
  const element = key => {
    if (!elements.has(key)) elements.set(key, new Element());
    return elements.get(key);
  };
  const context = vm.createContext({
    location: { protocol: local ? 'file:' : 'http:' },
    document: { getElementById: element, createElement: () => new Element() },
    Option: class {},
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem(key, value) {
        if (writesBlocked) throw Error('Storage unavailable');
        storage.set(key, value);
      },
    },
    crypto: { randomUUID: () => String(++id) },
    window: { addEventListener: (name, listener) => events.set(name, listener) },
    setInterval() {},
    fetch,
  });
  vm.runInContext(script, context);
  element('speaker').value = 'Steve';
  return {
    element, events, storage,
    allowWrites: () => { writesBlocked = false; },
    messages: () => JSON.parse(vm.runInContext('JSON.stringify(messages)', context)),
    async send(text) {
      element('message').value = text;
      await element('send').onclick();
    },
  };
}

const storageKey = 'commons-intercom-v1-history';
const response = messages => ({ ok: true, json: async () => ({ messages }) });

test('offline messages survive repeated storage failures', async () => {
  const app = harness({ local: true, blockedStorage: true });
  await app.send('First message');
  await app.send('Second message');
  assert.deepEqual(app.messages().map(message => message.text), ['First message', 'Second message']);
  assert.match(app.element('error').textContent, /export before closing/);
});

test('storage recovery keeps unsaved messages and additions from another tab', async () => {
  const app = harness({ local: true, blockedStorage: true });
  await app.send('Unsaved message');
  app.storage.set(storageKey, JSON.stringify([
    { id: 'other-tab', text: 'Other tab', speaker: 'James', to: '', time: '2026-12-10T09:00:00.000Z' },
  ]));
  app.events.get('storage')({ key: storageKey });
  app.allowWrites();
  await app.send('Saved message');
  assert.deepEqual(JSON.parse(app.storage.get(storageKey)).map(message => message.text),
    ['Unsaved message', 'Other tab', 'Saved message']);
});

test('successful shared send preserves a new draft typed while waiting', async () => {
  let finishPost;
  const app = harness({
    fetch: async (_url, { method }) => method === 'GET'
      ? response([])
      : new Promise(resolve => { finishPost = resolve; }),
  });
  app.element('roomKey').value = 'fixture';
  await app.element('connect').onclick();
  const handled = app.send('Sent message');
  app.element('message').value = 'New draft';
  finishPost(response([{ id: 'sent', speaker: 'Steve', text: 'Sent message', time: '2026-12-10T09:00:00.000Z' }]));
  await handled;
  assert.equal(app.element('message').value, 'New draft');
  assert.equal(app.messages()[0].text, 'Sent message');
});

test('shared send failure leaves the current draft available', async () => {
  const app = harness({
    fetch: async (_url, { method }) => method === 'GET' ? response([]) : { ok: false, status: 500 },
  });
  app.element('roomKey').value = 'fixture';
  await app.element('connect').onclick();
  await app.send('Retry me');
  assert.equal(app.element('message').value, 'Retry me');
  assert.match(app.element('error').textContent, /message retained/);
});

test('an unchanged shared draft clears after a confirmed send', async () => {
  const app = harness({ fetch: async () => response([]) });
  app.element('roomKey').value = 'fixture';
  await app.element('connect').onclick();
  await app.send('Sent message');
  assert.equal(app.element('message').value, '');
});
