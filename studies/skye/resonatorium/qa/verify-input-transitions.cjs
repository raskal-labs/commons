'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const page = fs.readFileSync(process.argv[2], 'utf8');
const data = JSON.parse(page.match(/<script>const ROOMS = ([^\n]+);<\/script>/)[1]);
const start = page.indexOf('const keys=new Set();');
const end = page.indexOf('function frame(now)', start);
assert.ok(start >= 0 && end > start);
const node = data => ({
  dataset:data, setPointerCapture(){}, focus(){}, setAttribute(){},
  querySelector(){return null;}, append(){}, replaceChildren(...children){this.children=children;},
});
function harness() {
  const windowEvents = {}, documentEvents = {};
  const east = node({walk:'d'}), north = node({walk:'w'});
  const roomButtons = Object.keys(data).map(room=>node({room}));
  const elements = Object.fromEntries(['player','note','title','spots','reset'].map(k=>['#'+k,node()]));
  const canvas = node();
  const document = {
    hidden:false,
    addEventListener:(name,fn)=>{documentEvents[name]=fn;},
    querySelector:key=>elements[key],
    querySelectorAll:key=>key==='[data-walk]'?[north,east]:roomButtons,
    createElement:()=>node(),
  };
  const context = vm.createContext({
    canvas, document, ROOMS:data, state:{}, performance,
    window:{addEventListener:(name,fn)=>{windowEvents[name]=fn;}},
  });
  const runtime = vm.runInContext(page.slice(start,end)+
    'openRoom("skye"); ({step:()=>walk(1/60, ROOMS[id]), pose:()=>Array.from(pose)});',context);
  return {runtime,windowEvents,documentEvents,document,roomButtons,east,north,canvas,elements};
}
const key=(key,repeat=false)=>({key,repeat,target:{tagName:'BODY'},preventDefault(){}});
const pointer=(pointerId,clientX=20,clientY=30)=>({pointerId,clientX,clientY});
const stopped=({runtime})=>{
  const before=runtime.pose(); runtime.step(); assert.deepEqual(runtime.pose(),before);
};
const tests = {
  'room switch clears a held key and suppresses repeat until a fresh press'() {
    const h=harness(); h.windowEvents.keydown(key('w')); h.roomButtons[1].onclick();
    h.windowEvents.keydown(key('w',true)); stopped(h);
    h.windowEvents.keyup(key('w')); h.windowEvents.keydown(key('w'));
    const before=h.runtime.pose(); h.runtime.step(); assert.notDeepEqual(h.runtime.pose(),before);
  },
  'viewpoint change clears a held walk pointer and ignores a late drag'() {
    const h=harness(); h.north.onpointerdown(pointer(1)); h.canvas.onpointerdown(pointer(2));
    h.elements['#spots'].children[0].onclick();
    const before=h.runtime.pose(); h.canvas.onpointermove(pointer(2,80,70));
    assert.deepEqual(h.runtime.pose(),before); stopped(h);
  },
  'releasing a touch does not clear a separate keyboard hold'() {
    const h=harness(); h.windowEvents.keydown(key('w')); h.north.onpointerdown(pointer(1));
    h.north.onlostpointercapture(pointer(1));
    const before=h.runtime.pose(); h.runtime.step(); assert.ok(h.runtime.pose()[2]<before[2]);
  },
  'cancelling one direction keeps another independent hold'() {
    const h=harness(); h.north.onpointerdown(pointer(1)); h.east.onpointerdown(pointer(2));
    h.north.onpointercancel?.(pointer(1));
    const before=h.runtime.pose(); h.runtime.step();
    assert.ok(h.runtime.pose()[0]>before[0]); assert.equal(h.runtime.pose()[2],before[2]);
  },
  'focus loss and hidden document clear both drag and walking'() {
    for (const byVisibility of [false,true]) {
      const h=harness(); h.north.onpointerdown(pointer(1)); h.canvas.onpointerdown(pointer(2));
      if(byVisibility){h.document.hidden=true;h.documentEvents.visibilitychange?.();}
      else h.windowEvents.blur();
      const before=h.runtime.pose(); h.canvas.onpointermove(pointer(2,80,70));
      assert.deepEqual(h.runtime.pose(),before); stopped(h);
    }
  },
};
let failures=0;
for (const [name,run] of Object.entries(tests)) {
  try {run();console.log('PASS '+name);}
  catch(error){failures++;console.log('FAIL '+name+' · '+error.message.split('\n')[0]);}
}
process.exitCode=failures?1:0;
