import assert from 'node:assert/strict';
import {test} from 'node:test';
import {EventEmitter} from 'node:events';
import {WebSocketServer,WebSocket} from 'ws';
import {companion,semanticActions} from '../server/companion.js';

// Actual paired protocol handlers, synthetic upgrade/socket adapter. No real transport claim.
class Phone extends EventEmitter {
  readyState=WebSocket.OPEN;messages=[];
  send(bytes){this.messages.push(typeof bytes==='string'?JSON.parse(bytes):bytes);}
  close(code,reason){this.closed={code,reason};this.readyState=WebSocket.CLOSED;this.emit('close');}
  terminate(){this.close(1008,'Terminated');}
  ping(){}
  intent(packet){this.emit('message',Buffer.from(JSON.stringify(packet)),false);}
}
function fixture(t,{actions=true,opticalEnabled=true}={}) {
  let time=1000,valid=true;const relayed=[],controls=[],chat=[];const game={};
  const old=WebSocketServer.prototype.handleUpgrade;
  WebSocketServer.prototype.handleUpgrade=function(req,socket,head,callback){callback(socket);};
  t.after(()=>{WebSocketServer.prototype.handleUpgrade=old;relay.close();});
  const relay=companion({origin:'http://127.0.0.1',authenticated:req=>req.headers['remote-user']==='synthetic-owner',now:()=>time,opticalEnabled,send:(socket,data)=>socket.send(data)});
  function pair() {
    const code=relay.issue('synthetic-owner',game,()=>valid?[]:null,text=>chat.push(text),state=>controls.push(state),actions?value=>relayed.push(value):undefined);
    const phone=new Phone();relay.upgrade({headers:{origin:'http://127.0.0.1','remote-user':'synthetic-owner'}},phone,Buffer.alloc(0));phone.intent({type:'pair',code});return phone;
  }
  return {relay,game,pair,relayed,controls,chat,tick:ms=>time+=ms,invalidate:()=>valid=false};
}
test('same paired sequence authorizes semantic actions, legacy axes and chat, with bounded applied acknowledgement',t=>{
  const f=fixture(t),phone=f.pair();assert.deepEqual(phone.messages[0].semanticActions,semanticActions);
  phone.intent({type:'controls',sequence:1,axes:[0,0,0,0,0,0],buttons:0});
  phone.intent({type:'action',sequence:2,action:'launcher'});assert.deepEqual(f.relayed,[{action:'launcher',sequence:2}]);
  assert.equal(phone.messages.at(-1).status,'relayed');f.relay.acknowledge('synthetic-owner',f.game,2,'applied');assert.equal(phone.messages.at(-1).status,'applied');
  const count=phone.messages.length;f.relay.acknowledge('synthetic-owner',f.game,2,'applied');assert.equal(phone.messages.length,count);
  phone.intent({type:'chat',sequence:3,text:'Synthetic same-owner message'});assert.deepEqual(f.chat,['Synthetic same-owner message']);
  phone.intent({type:'controls',sequence:4,axes:null,buttons:0});assert.equal(f.controls.at(-1),null);
  phone.intent({type:'action',sequence:5,action:'lens'});f.tick(2100);f.relay.acknowledge('synthetic-owner',f.game,5,'applied');assert.equal(phone.messages.at(-1).status,'relayed');
  phone.close();
});
test('stale/replayed, unadvertised or shaped semantic commands never dispatch',t=>{
  const f=fixture(t);let phone=f.pair();phone.intent({type:'action',sequence:1,action:'back'});phone.intent({type:'action',sequence:1,action:'inventory'});assert.ok(phone.closed);assert.equal(f.relayed.length,1);
  for(const packet of [{type:'action',sequence:1,action:'grant'},{type:'action',sequence:1,action:'lock',target:'invented'},{type:'action',sequence:2,action:'back'}]){
    phone=f.pair();phone.intent(packet);assert.ok(phone.closed);assert.equal(f.relayed.length,1);
  }
});
test('legacy-only pairing advertises no semantic capability and keeps old controls',t=>{
  const f=fixture(t,{actions:false});let phone=f.pair();assert.equal(phone.messages[0].semanticActions,undefined);
  phone.intent({type:'controls',sequence:1,axes:[.5,0,0,0,0,0],buttons:1});assert.equal(f.controls.at(-1).buttons,1);
  phone.intent({type:'action',sequence:2,action:'back'});assert.ok(phone.closed);assert.equal(f.relayed.length,0);
});
test('expired context and excessive command rate release paired movement and refuse commands',t=>{
  const f=fixture(t);let phone=f.pair();f.invalidate();phone.intent({type:'action',sequence:1,action:'back'});assert.ok(phone.closed);assert.equal(f.relayed.length,0);assert.equal(f.controls.at(-1),null);
});
test('semantic command bursts are bounded independently of continuous controls',t=>{
  const f=fixture(t),phone=f.pair();for(let i=1;i<=13;i++)phone.intent({type:'action',sequence:i,action:'back'});assert.ok(phone.closed);assert.equal(f.relayed.length,12);
});

test('ordinary Commons pairing advertises menu, settings and chat while refusing optical commands',t=>{
  const f=fixture(t,{opticalEnabled:false}),phone=f.pair();
  const actions=phone.messages[0].semanticActions;
  for(const action of ['launcher','settings','chat','interact','back'])assert.ok(actions.includes(action));
  for(const action of ['lens','inventory','navigation','camera','scanner'])assert.ok(!actions.includes(action));
  phone.intent({type:'action',sequence:1,action:'settings'});assert.equal(f.relayed[0].action,'settings');
  phone.intent({type:'action',sequence:2,action:'lens'});assert.ok(phone.closed);assert.equal(f.relayed.length,1);
});

// A real socket can finish its closing handshake after a replacement has paired.
test('delayed close of the old phone cannot revoke its replacement',t=>{
  const f=fixture(t),old=f.pair();
  old.close=function(code,reason){this.closed={code,reason};this.readyState=WebSocket.CLOSING;};
  const replacement=f.pair();
  assert.equal(replacement.messages[0].type,'paired');
  old.readyState=WebSocket.CLOSED;old.emit('close');
  replacement.intent({type:'controls',sequence:1,axes:[.5,0,0,0,0,0],buttons:1});
  assert.equal(replacement.closed,undefined);assert.equal(f.controls.at(-1).buttons,1);
  replacement.close();
});
