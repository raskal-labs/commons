'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const [file = path.join(root, 'Commons-Skye-and-Resonatorium.html')] = process.argv.slice(2);
const html = fs.readFileSync(file, 'utf8');
const roomMatch = html.match(/<script>const ROOMS = ([^\n]+);<\/script>/);
const walk = html.match(/function walk\(dt,room\)\{[\s\S]*?\n\}(?=\nfunction frame)/);
assert.ok(roomMatch && walk, 'Generated HTML must contain the room data and walking function.');
const room = JSON.parse(roomMatch[1]).resonatorium;
const cases = [
  {name:'left speaker',  x:-3.45, z:-4.8, boundary:-5.56},
  {name:'right speaker', x: 3.45, z:-4.8, boundary:-5.56},
  {name:'microphone stand', x:0, z:-3.85, boundary:-4.42},
  {name:'stage access', x:0, z:6.65, stop:-3.55, min:-3.8, max:-3.5},
  {name:'left aisle bypass', x:-1, z:-3.85, stop:-5.5, min:-5.72, max:-5.45},
];
let failed = 0;
for (const test of cases) {
  const context = vm.createContext({
    room, pose:[test.x,1.66,test.z,0,0], keys:new Set(['w']), id:'resonatorium', held:key=>key==='w',
    steps: test.stop === undefined ? 240 : Math.ceil((test.z-test.stop)/(2.75/120)),
  });
  vm.runInContext(walk[0]+'\nfor(let i=0;i<steps;i++)walk(1/120,room);',context);
  const z = context.pose[2];
  const passed = test.boundary === undefined ? z >= test.min && z <= test.max : z >= test.boundary - 0.003 && z <= test.boundary + 0.035;
  failed += Number(!passed);
  console.log(`${passed?'PASS':'FAIL'} ${test.name}: z=${z.toFixed(3)} m`);
}
assert.equal(failed, 0);
