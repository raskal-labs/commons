// Actual server handlers + SQLite, with synthetic EventEmitter sockets and in-memory HTTP.
// Intentionally no listen/upgrade/transport claim; useful on an offline runner denying loopback.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { EventEmitter } from 'node:events';
import { Server } from 'node:http';
import { Readable } from 'node:stream';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { WebSocket, WebSocketServer } from 'ws';
import { navigation as data, genesisNavigation } from '../server/genesis-navigation.js';
import { DatabaseSync } from 'node:sqlite';
const childMode=process.argv[2]==='--resume-child';
const scratch=childMode?process.argv[3]:mkdtempSync('/tmp/commons-navigation-protocol-'),nav=genesisNavigation();
if(!scratch?.startsWith('/tmp/commons-navigation-protocol-') || scratch.includes('..'))throw Error('Synthetic scratch only');
const scouterMode=process.argv.includes('--scouter') || childMode && existsSync(scratch+'/scouter-fixture');
if(scouterMode&&!childMode)writeFileSync(scratch+'/scouter-fixture','synthetic rehearsal only');
if(childMode){if(!existsSync(scratch+'/synthetic-fixture'))throw Error('Missing synthetic fixture marker');}
else writeFileSync(scratch+'/synthetic-fixture','COM-genesis-navigation synthetic fixture\n');
for(const key of Object.keys(process.env))if(key.startsWith('COMMONS_'))delete process.env[key];
Object.assign(process.env,{
  COMMONS_HOST:'127.0.0.1',COMMONS_PORT:'0',COMMONS_DB:scratch+'/world.sqlite',COMMONS_TOKEN:'synthetic-offline',COMMONS_WEB_ROOT:scratch,
  COMMONS_PROXY_ONLY:'1',COMMONS_PROXY_ADDRESS:'127.0.0.1',COMMONS_PROXY_KEY:'synthetic-proxy',COMMONS_ORIGIN:'http://127.0.0.1',
  COMMONS_AUDITED_CHAIR_PREVIEW:'1',COMMONS_AUDITED_STARTUP:'1',COMMONS_STARTUP_SYSTEM_ACTOR_ID:'b1ed8608-f58d-4408-88f7-ac3fc5ed9d33',
  COMMONS_PREVIEW_WORLD_ID:'commons-transmission-review',COMMONS_PREVIEW_ENVIRONMENT_ID:'offline-navigation',COMMONS_PREVIEW_STREAM_ID:'offline-navigation',
  COMMONS_PREVIEW_ROOM_ID:'founding-hall',COMMONS_PREVIEW_LAYOUT_REVISION:'fixture-v1',COMMONS_PREVIEW_CHAIR_ID:'fixture-chair',
  COMMONS_COMPANION:'1',COMMONS_REVIEW_PROFILES:'1',COMMONS_REVIEW_ROOM_REHEARSAL:'1',COMMONS_REVIEW_GARDEN_FIXTURE:'1',COMMONS_REVIEW_TRANSMISSION:'1',COMMONS_REVIEW_GENESIS:'1',
  COMMONS_JAMES_ACCOUNT:'review-james',COMMONS_STEVE_ACCOUNT:'review-stephen',
});
if(scouterMode)Object.assign(process.env,{COMMONS_OPTICAL_ENABLED:'1',COMMONS_SCOUTER_SYNTHETIC:'1',COMMONS_PREVIEW_ENVIRONMENT_ID:'scouter-synthetic-fixture'});
let server,connection,worldSockets;
Server.prototype.listen=function(...args){server=this;this.address=()=>({port:1});queueMicrotask(()=>args.at(-1)());return this;};
const originalOn=WebSocketServer.prototype.on;
WebSocketServer.prototype.on=function(event,listener){if(event==='connection'&&this.options.path==='/world'){connection=listener;worldSockets=this;}return originalOn.call(this,event,listener);};
let time=0;const epoch=Date.now();Date.now=()=>epoch+time;performance.now=()=>time;
const tick=(ms=100)=>{time+=ms;};
class Socket extends EventEmitter {
  readyState=WebSocket.OPEN;messages=[];
  send(bytes){this.messages.push(JSON.parse(bytes));}
  close(){if(this.readyState!==WebSocket.OPEN)return;this.readyState=WebSocket.CLOSED;this.emit('close');}
  terminate(){this.close();}ping(){this.emit('pong');}
  intent(message){this.emit('message',Buffer.from(JSON.stringify(message)),false);}
  take(type,match=()=>true){const i=this.messages.findIndex(m=>m.type===type&&match(m));assert.ok(i>=0,'Missing '+type);return this.messages.splice(i,1)[0];}
}
const sockets=[];
function join(subject){const s=new Socket();sockets.push(s);connection(s,subject);s.intent({type:'join',name:subject});s.state=s.take('welcome');return s;}
function inRoom(s,message){s.intent({...message,visit:s.state.room.visit});}
function travel(s){inRoom(s,{type:'beginTransmission'});const {passage}=s.take('passageStarted');tick(1900);inRoom(s,{type:'changeRoom',roomId:s.state.room.exit.roomId,roomRevision:s.state.room.exit.roomRevision,passage});s.state=s.take('roomChanged');return s.state;}
function move(s,p){tick();inRoom(s,{type:'move',...p});const msg=s.take('player',m=>m.player.id===s.state.self.id);s.state.self=msg.player;return msg.player;}
function route(from,to){
  const w=data.width,center=i=>({x:data.minX+(i%w+.5)*data.step,z:data.minZ+(Math.floor(i/w)+.5)*data.step,yaw:0});
  const cell=p=>Math.floor((p.z-data.minZ)/data.step)*w+Math.floor((p.x-data.minX)/data.step),start=cell(from),end=cell(to),parent=new Int32Array(w*data.depth).fill(-1),q=[start];parent[start]=start;
  for(let k=0;k<q.length&&parent[end]===-1;k++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const i=q[k],x=i%w+dx,z=Math.floor(i/w)+dz,n=z*w+x;
    if(x>=0&&z>=0&&x<w&&z<data.depth&&parent[n]===-1&&nav.step(center(i),center(n))){parent[n]=i;q.push(n);}
  }
  assert.notEqual(parent[end],-1,'Route unavailable');const points=[];for(let i=end;;i=parent[i]){points.push(center(i));if(i===start)break;}return points.reverse();
}
async function request(subject,token,url,method='GET',body,extra={}){
  const req=Readable.from(body?[body]:[]);Object.assign(req,{url,method,headers:{host:'127.0.0.1',origin:'http://127.0.0.1','x-commons-proxy-key':'synthetic-proxy','remote-user':subject,authorization:'Bearer '+token,...extra},socket:{remoteAddress:'127.0.0.1'}});
  req.rawHeaders=Object.entries(req.headers).flat();
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('HTTP fixture timeout')),3000);
    const res={headers:{},setHeader(k,v){this.headers[k]=v;},writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);return this;},end(bytes){clearTimeout(timer);resolve({status:this.status,body:bytes?.toString().startsWith('{')||bytes?.toString().startsWith('[')?JSON.parse(bytes.toString()):bytes?.toString()??null});},destroy(){reject(Error('Destroyed response'));}};
    server.emit('request',req,res);
  });
}
try {
  console.log('OFFLINE FIXTURE: http.listen is intercepted; no TCP listener or WebSocket upgrade');
  await import('../server/index.js');assert.ok(connection);assert.ok(server);
  if(childMode){
    const expected=JSON.parse(readFileSync(scratch+'/expected.json','utf8')),s=join('review-stephen');
    assert.equal(s.state.room.roomId,'genesis-garden');assert.equal(s.state.self.characterId,expected.characterId);assert.equal(s.state.self.x,expected.x);assert.equal(s.state.self.z,expected.z);assert.ok(Number.isFinite(s.state.self.groundY));
    if(!scouterMode){
      assert.deepEqual(s.state.optical,{});
      const db=new DatabaseSync(scratch+'/world.sqlite',{readOnly:true});
      const before=JSON.parse(readFileSync(scratch+'/equipment-before.json','utf8'));
      for(const row of db.prepare('SELECT * FROM review_transmission ORDER BY character_id').all()){
        const original=before.find(value=>value.character_id===row.character_id);
        for(const key of ['item_id','item_name','offer_ack','receipt_ack','lowered'])assert.equal(row[key],original[key]);
      }db.close();
    }
    if(scouterMode){assert.equal(s.state.survey.complete,true);assert.equal(s.state.survey.photo.id,expected.surveyPhoto);}
    const db=new DatabaseSync(scratch+'/world.sqlite',{readOnly:true});const stored=db.prepare('SELECT asset FROM captures WHERE id = ?').get(expected.captureId);assert.ok(stored);assert.equal(createHash('sha256').update(readFileSync(scratch+'/captures/'+stored.asset)).digest('hex'),expected.captureSha256);db.close();s.close();
    writeFileSync(scratch+'/restart-result.json',JSON.stringify({verified:true,characterId:s.state.self.characterId,x:s.state.self.x,z:s.state.self.z}));
  } else {
  let a=join('review-james'),b=join('review-stephen');const hallId=a.state.self.characterId,bId=b.state.self.characterId;
  assert.equal(a.state.room.roomId,'founding-hall');
  if(!scouterMode){
    // Seed existing earned/pending equipment, never grant it through gameplay.
    const db=new DatabaseSync(scratch+'/world.sqlite');
    const insert=db.prepare('INSERT INTO review_transmission(character_id,garden,arrived,presented,item_id,item_name,offer_ack,receipt_ack,lowered) VALUES (?,0,1,1,?,?,1,?,1)');
    insert.run(hallId,'preserved-scouter','Scouter',0);insert.run(bId,'preserved-visor','Visor',1);
    const before=db.prepare('SELECT * FROM review_transmission ORDER BY character_id').all();
    for(const resident of [a,b]){
      const chatCount=db.prepare('SELECT count(*) n FROM chat').get().n;
      for(const type of ['transmissionPresented','receiveOptical','ackOpticalOffer','ackOptical','opticalLens','surveyStatus','surveyAccept','surveyDefer','surveyScan','surveyAttach']){
        inRoom(resident,{type,lowered:true});assert.match(resident.take('notice').reason,/suspended/i);
      }
      assert.equal(db.prepare('SELECT count(*) n FROM chat').get().n,chatCount);
      inRoom(resident,{type:'pairCompanion'});assert.match(resident.take('companionCode').code,/^\d{6}$/);
    }
    assert.deepEqual(db.prepare('SELECT * FROM review_transmission ORDER BY character_id').all(),before);
    writeFileSync(scratch+'/equipment-before.json',JSON.stringify(before));db.close();
    a.close();b.close();a=join('review-james');b=join('review-stephen');
    for(const resident of [a,b]){assert.deepEqual(resident.state.optical,{});assert.equal(resident.state.self.optical,undefined);}
    for(const path of ['/captures','/captures.html','/inbox.js','/%2fcaptures.html','/%2finbox.js'])assert.equal((await request('review-james','',path)).status,404);
    assert.equal((await request('','', '/session')).status,403,'Expired authentication must not silently resume');
    console.log(JSON.stringify({opticalSuspension:true,twoFounderEquipmentPreserved:true,pairingWithoutEquipment:true,expiredAuthRefused:true}));
  }
  travel(a);travel(b);
  assert.equal(a.state.room.roomId,'genesis-garden');assert.equal(a.state.room.navigation.revision,data.revision);
  if(!scouterMode){assert.equal(a.state.room.scouterFixture,undefined);assert.equal(a.state.survey,undefined);}
  assert.equal(a.state.self.characterId,hallId);assert.equal(b.state.players[0].id,a.state.self.id);
  a.messages=[];b.messages=[];
  const east={x:20.875,z:.125,yaw:0};
  let moves=0;for(const p of route(a.state.self,east)){const result=move(a,p);assert.ok(Number.isFinite(result.groundY));assert.ok(nav.accepts(result));moves++;}
  for(const p of route(b.state.self,{x:-20.875,z:-.125,yaw:0})){const result=move(b,p);assert.ok(Number.isFinite(result.groundY));moves++;}
  assert.ok(a.messages.some(m=>m.type==='player'&&m.player.id===b.state.self.id&&m.player.x < -20));
  const peer=b.take('player',m=>m.player.id===a.state.self.id&&m.player.x>20);assert.ok(peer.player.x>7);
  a.messages=[];const pose={...a.state.self};
  for(const p of [{x:-20.875,z:-.125,yaw:0},{x:0,z:19,yaw:0},{x:89,z:0,yaw:0}]){tick();inRoom(a,{type:'move',...p});assert.equal(a.take('poseCorrection').self.x,pose.x);}
  for(const p of [{x:1e99,z:0,yaw:0},{x:null,z:0,yaw:0},{x:'20',z:0,yaw:0},{x:pose.x,z:pose.z,yaw:null}]){tick();inRoom(a,{type:'move',...p});assert.ok(!a.messages.some(m=>m.type==='player'));}
  // A burst of individually short, valid moves cannot exceed server time credit.
  const direction=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dz])=>Array.from({length:6},(_,i)=>({x:pose.x+dx*.2*(i+1),z:pose.z+dz*.2*(i+1),yaw:0})).every(p=>nav.accepts(p)));
  assert.ok(direction);a.messages=[];let bursts=0;
  for(let i=1;i<=6;i++){
    inRoom(a,{type:'move',x:pose.x+direction[0]*.2*i,z:pose.z+direction[1]*.2*i,yaw:0});
    const event=a.messages.findLast(m=>m.type==='poseCorrection'||m.type==='player'&&m.player.id===a.state.self.id);
    assert.ok(event);if(event.type==='poseCorrection'){bursts++;a.state.self=event.self;}else a.state.self=event.player;
    a.messages=[];
  }
  assert.ok(bursts>0,'Speed credit was bypassed');tick(1000);
  a.intent({type:'move',visit:'stale',x:pose.x,z:pose.z,yaw:0});a.take('notice');
  // Return by valid contiguous movement, reserve a real bench, reject moves while seated, stand safely.
  for(const p of route(a.state.self,{x:.93,z:4.3,yaw:0})){move(a,p);moves++;}
  a.messages=[];inRoom(a,{type:'sit'});const seated=a.take('player').player;assert.equal(seated.seated,true);
  tick();inRoom(a,{type:'move',x:20,z:0,yaw:0});assert.ok(!a.messages.some(m=>m.type==='player'));
  inRoom(a,{type:'stand'});const stood=a.take('player').player;assert.equal(stood.seated,false);assert.ok(nav.accepts(stood));a.state.self=stood;
  a.messages=[];b.messages=[];inRoom(a,{type:'chat',text:'Synthetic expanded Garden chat'});assert.equal(b.take('chat').entry.text,'Synthetic expanded Garden chat');
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64');
  const shot=await request('review-james',a.state.captureToken,'/api/captures','POST',png,{'content-type':'image/png','x-commons-capture':encodeURIComponent(JSON.stringify({mode:'player',kind:'photo',position:{x:stood.x,y:nav.ground(stood)+1.62,z:stood.z}}))});
  assert.equal(shot.status,201);assert.equal(shot.body.room,'genesis-garden');
  assert.equal((await request('review-stephen',a.state.captureToken,'/api/captures')).status,403);
  // Persist an expanded pose, then reconnect through the real character/room resume path.
  for(const p of route(a.state.self,east)){move(a,p);moves++;}
  const saved={...a.state.self},expiredToken=a.state.captureToken,oldVisit=a.state.room.visit;a.close();
  assert.equal((await request('review-james',expiredToken,'/api/captures')).status,403,'Lost connection invalidates old visit token');const resumed=join('review-james');assert.equal(resumed.state.room.roomId,'genesis-garden');assert.equal(resumed.state.self.x,saved.x);assert.equal(resumed.state.self.characterId,hallId);
  resumed.intent({type:'chat',text:'MUST NOT REPLAY',visit:oldVisit});assert.match(resumed.take('notice').reason,/visit has ended/);assert.ok(!resumed.messages.some(message=>message.type==='chat'&&message.entry.text==='MUST NOT REPLAY'));
  for(const p of route(resumed.state.self,{x:.93,z:5.42,yaw:0})){move(resumed,p);moves++;}
  travel(resumed);assert.equal(resumed.state.room.roomId,'founding-hall');assert.equal(resumed.state.self.characterId,hallId);
  const db=new DatabaseSync(scratch+'/world.sqlite',{readOnly:true});assert.ok(db.prepare('SELECT COUNT(*) AS n FROM audit_events').get().n>0);db.close();
  let surveyPhoto;
  if(scouterMode){
    let previousPhoto;
    for(const [resident,subject] of [[resumed,'review-james'],[b,'review-stephen']]){
      if(resident.state.room.roomId==='founding-hall')travel(resident);
      assert.equal(resident.state.room.scouterFixture,true);assert.equal(resident.state.survey.specimen.id,'synthetic-calibration-block-v1');
      tick(1000);inRoom(resident,{type:'transmissionPresented'});resident.take('opticalState');
      inRoom(resident,{type:'receiveOptical'});const equipment=resident.take('opticalState').state;
      inRoom(resident,{type:'ackOpticalOffer',itemId:equipment.itemId});resident.take('opticalState');
      inRoom(resident,{type:'ackOptical',itemId:equipment.itemId});resident.take('opticalState');
      inRoom(resident,{type:'opticalLens',lowered:true});resident.take('opticalState');resident.messages=[];
      inRoom(resident,{type:'surveyAccept'});assert.equal(resident.take('surveyState').state.accepted,true);
      inRoom(resident,{type:'surveyScan'});resident.take('notice');
      for(const point of route(resident.state.self,{x:19.875,z:.125,yaw:-Math.PI/2})){move(resident,{...point,yaw:-Math.PI/2});moves++;}
      inRoom(resident,{type:'surveyScan'});assert.equal(resident.take('surveyState').state.scanned,true);
      inRoom(resident,{type:'surveyStatus'});assert.equal(resident.take('surveyState').state.complete,false);
      if(previousPhoto){inRoom(resident,{type:'surveyAttach',captureId:previousPhoto});resident.take('notice');}
      tick(1000);
      const captured=await request(subject,resident.state.captureToken,'/api/captures','POST',png,{'content-type':'image/png','x-commons-capture':encodeURIComponent(JSON.stringify({mode:'player',kind:'photo',requestId:subject==='review-james'?'36847b08-c555-4cc6-b25c-af38a36408d3':'46847b08-c555-4cc6-b25c-af38a36408d3'}))});
      assert.equal(captured.status,201);
      inRoom(resident,{type:'surveyAttach',captureId:captured.body.id});assert.equal(resident.take('surveyState').state.complete,true);
      inRoom(resident,{type:'surveyAttach',captureId:captured.body.id});assert.equal(resident.take('surveyState').state.photo.id,captured.body.id);
      previousPhoto=captured.body.id;
      if(subject==='review-stephen')surveyPhoto=captured.body.id;
    }
    console.log(JSON.stringify({syntheticSurvey:true,realNavigation:true,twoResidentsIndependent:true,durableAssociation:true,actualRenderedImage:false}));
  }
  const expected={surveyPhoto,characterId:bId,x:b.state.self.x,z:b.state.self.z,captureId:shot.body.id,captureSha256:createHash('sha256').update(png).digest('hex')};
  for(const s of sockets)s.close();writeFileSync(scratch+'/expected.json',JSON.stringify(expected));
  const restart=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'--resume-child',scratch],{encoding:'utf8',timeout:5000});
  assert.equal(restart.status,0,restart.stderr);assert.equal(JSON.parse(readFileSync(scratch+'/restart-result.json','utf8')).verified,true);
  console.log(JSON.stringify({freshProcessResume:true,result:'Verified',transport:'synthetic in-process; no TCP/WebSocket upgrade',moves,twoPlayer:true,seatStand:true,resumeExpanded:true,travelRoundtrip:true,chat:true,capture:true}));
  }
} finally {
  for(const s of sockets)s.close();if(!childMode)rmSync(scratch,{recursive:true,force:true});
}
