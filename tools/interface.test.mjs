import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url));

test('CSS logical coordinates, DPR backing store, portrait, landscape, keyboard and safe areas remain distinct', () => {
  const listeners = {};
  const canvas = {width:1179,height:2556,clientWidth:393,clientHeight:852};
  const viewport = {width:393,height:852,offsetTop:0,offsetLeft:0,
    addEventListener: (name, callback) => { listeners['visual-' + name] = callback; }};
  const context = {
    innerWidth:393,innerHeight:852,devicePixelRatio:3,
    navigator:{maxTouchPoints:5},visualViewport:viewport,
    matchMedia: () => ({matches:true}),
    getComputedStyle: () => ({paddingLeft:'0px',paddingTop:'47px',paddingRight:'0px',paddingBottom:'34px'}),
    document:{createElement: () => ({style:{}}),body:{append(){}},getElementById: () => canvas},
    addEventListener: (name, callback) => { listeners[name] = callback; },
  };
  context.window = context;
  runInNewContext(read('client/web/display.js').toString(), context);
  assert.deepEqual(Array.from(context.commonsDisplay.safeRect()), [12,47,369,771]);
  context.commonsDisplay.record({logical:[393,852],scale3d:.65,fov:76,touch:true});
  assert.equal(context.commonsViewportMeasurement.dpr, 3);
  assert.deepEqual(Array.from(context.commonsViewportMeasurement.canvas), [1179,2556]);
  // Native browser keyboard changes visual bounds without changing the CSS world aspect.
  viewport.height=430;
  listeners['visual-resize']();
  assert.deepEqual(Array.from(context.commonsDisplay.safeRect()), [12,47,369,349]);
  assert.deepEqual(Array.from(context.commonsViewportMeasurement.safe), [12,47,369,349]);
  context.innerWidth=852;context.innerHeight=393;viewport.width=852;viewport.height=393;
  listeners.resize();
  assert.deepEqual(Array.from(context.commonsDisplay.safeRect()), [12,47,828,312]);
});

test('accepted Pocket bytes and frozen positional symbol mapping are pinned', () => {
  const base='client/assets/pocket/v1.7/';
  const manifest=JSON.parse(read(base+'manifest.json'));
  for(const item of manifest.files) {
    assert.equal(createHash('sha256').update(read(base+item.file)).digest('hex'),item.sha256,item.file);
  }
  const map=JSON.parse(read(base+'controller-map.json'));
  assert.equal(map.find(item=>item.token==='[btn-b]').character,'\ue001');
  assert.equal(map.find(item=>item.token==='[analog]').character,'\ue028');
  const actions=JSON.parse(read('client/assets/pocket/actions.json'));
  assert.equal(actions.interact.gamepad,'south');
  assert.equal(actions.inventory.gamepad,'west');
  assert.equal(actions.chat.keyboard,'T');
});

test('runtime bench interaction targets preserve source seat identities and transforms', () => {
  const runtime = JSON.parse(read('client/interaction-seats.json'));
  const source = JSON.parse(read('client/garden-inspection/manifest.json'));
  assert.deepEqual(runtime.seats, source.seats);
  assert.deepEqual(runtime.seats.map(seat => seat.id), ['southeast', 'northeast', 'northwest', 'southwest']);
});
