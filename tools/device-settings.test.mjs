import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function launcher(seed={}) {
  const values=new Map(Object.entries(seed)), elements=new Map(), handlers=new Map();
  function element(id){if(!elements.has(id))elements.set(id,{checked:false,dataset:{},setAttribute(){},focus(){}});return elements.get(id);}
  const window={addEventListener:(name,fn)=>handlers.set(name,fn)};
  const localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
  const document={getElementById:element,querySelectorAll:()=>[],addEventListener(){}};
  // No timers, sockets or remote fetch: this fixture exercises the actual launcher's local settings.
  runInNewContext(readFileSync(new URL('../client/web/launcher.js',import.meta.url),'utf8'),{
    window,document,localStorage,location:{pathname:'/tv/launcher'},navigator:{},performance:{now:()=>0},setTimeout(){},fetch:async()=>{throw Error('Fixture: no network');}
  });
  return {values,elements,window,handlers};
}

test('TV migrates one device record and preserves graphics, controls and unknown upgrade values',()=>{
  const f=launcher({'commons.tv.settings.james':JSON.stringify({motion:true,audio:false}),'commons.tv.settings.stephen':JSON.stringify({motion:false,audio:true})});
  assert.equal(f.elements.get('motion').checked,true);assert.equal(f.elements.get('audio').checked,false);
  let prefs=JSON.parse(f.values.get('commons.interface.v1'));
  assert.deepEqual(prefs,{motion:true,audio:false});
  f.values.set('commons.interface.v1',JSON.stringify({...prefs,graphics_profile:'Phone',graphics_scale:65,dual:true,'future-setting':'keep'}));
  f.elements.get('motion').checked=false;f.elements.get('audio').checked=true;f.elements.get('audio').onchange();
  prefs=JSON.parse(f.values.get('commons.interface.v1'));
  assert.equal(prefs.graphics_profile,'Phone');assert.equal(prefs.graphics_scale,65);assert.equal(prefs.dual,true);assert.equal(prefs['future-setting'],'keep');
  assert.equal(prefs.motion,false);assert.equal(prefs.audio,true);
  // A separate device receives none of the first device's values.
  const other=launcher();assert.equal(other.elements.get('motion').checked,false);assert.equal(other.elements.get('audio').checked,true);
  assert.deepEqual(JSON.parse(other.values.get('commons.interface.v1')),{});
});

test('existing interface values win over player legacy values and malformed legacy types are ignored',()=>{
  const f=launcher({'commons.interface.v1':JSON.stringify({motion:false,audio:true,graphics_fps:120}), 'commons.tv.settings.james':JSON.stringify({motion:true,audio:false})});
  assert.equal(f.elements.get('motion').checked,false);assert.equal(f.window.commonsTVSettings().graphics_fps,120);
  const malformed=launcher({'commons.interface.v1':JSON.stringify({motion:'false',audio:0})});
  assert.equal(malformed.elements.get('motion').checked,false);assert.equal(malformed.elements.get('audio').checked,true);
  const bad=launcher({'commons.interface.v1':'[]','commons.tv.settings.james':JSON.stringify({motion:'yes',audio:0})});
  assert.deepEqual(JSON.parse(bad.values.get('commons.interface.v1')),{});
  assert.equal(bad.elements.get('motion').checked,false);assert.equal(bad.elements.get('audio').checked,true);
});
