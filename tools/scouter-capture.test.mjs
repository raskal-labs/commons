import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {Readable} from 'node:stream';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {captureRoutes} from '../server/captures.js';
import {runInNewContext} from 'node:vm';

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64');
test('existing capture authority saves and replays an identical manual shot without new schema or duplicate files', async t=>{
  const dir=mkdtempSync(join(tmpdir(),'commons-scouter-capture-'));
  const db=new DatabaseSync(join(dir,'fixture.sqlite'));
  const route=captureRoutes(db,join(dir,'captures'),()=>1);
  t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true});});
  const author={id:'synthetic-author',name:'Synthetic resident'};
  const metadata={mode:'player',kind:'photo',notes:'Synthetic review',requestId:'a6847b08-c555-4cc6-b25c-af38a36408d3'};
  async function request(meta,who=author) {
    const req=Readable.from([png]);Object.assign(req,{method:'POST',headers:{'content-type':'image/png','x-commons-capture':encodeURIComponent(JSON.stringify(meta))}});
    const res={writeHead(status){this.status=status;return this;},end(body){this.body=JSON.parse(body);}};
    await route(req,res,new URL('http://127.0.0.1/api/captures'),who);return res;
  }
  const saved=await request(metadata);assert.equal(saved.status,201);
  const repeated=await request(metadata);assert.equal(repeated.status,200);assert.equal(repeated.body.id,saved.body.id);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM captures').get().n,1);
  const row=db.prepare('SELECT * FROM captures').get();assert.deepEqual(readFileSync(join(dir,'captures',row.asset)),png);
  assert.equal((await request({...metadata,notes:'Changed intent'})).status,409);
  db.prepare('UPDATE captures SET notes=? WHERE id=?').run('Later author edit',saved.body.id);
  assert.equal((await request(metadata)).body.id,saved.body.id);
  const other=await request(metadata,{id:'synthetic-other',name:'Other resident'});assert.equal(other.status,201);assert.notEqual(other.body.id,saved.body.id);
  assert.equal((await request({...metadata,requestId:'../../escape'})).status,400);
});

// Real browser bridge evaluated with small DOM/URL/HTTP doubles. No browser rendering claim.
function bridgeFixture() {
  const nodes=new Map();
  function node(selector='') {
    if(nodes.has(selector))return nodes.get(selector);
    const result={children:[],append(...children){this.children.push(...children);},replaceChildren(...children){this.children=children;},hidden:true,disabled:false,value:selector==='.photo-mode'?'player':selector==='.photo-kind'?'photo':'',checked:false,style:{setProperty(){}},classList:{toggle(){}},addEventListener(){},removeAttribute(name){delete this[name];},querySelector:node,querySelectorAll:()=>[],contains:()=>false,click(){this.onclick?.();}};
    nodes.set(selector,result);return result;
  }
  const root=node('root');let fetches=[];let fail=false;let handler=null;let created=0;
  const context={location:{pathname:'/'},document:{createElement:type=>type==='section'?root:node('element:'+ ++created),body:{append(){}},querySelector:()=>null},window:{},URL:{createObjectURL:()=> 'blob:synthetic-preview',revokeObjectURL(){}},crypto:{randomUUID:()=> 'a6847b08-c555-4cc6-b25c-af38a36408d3'},Blob,Uint8Array,atob,innerHeight:852,
    fetch:async(url,options)=>{fetches.push({url,options});if(handler)return handler(url,options);if(fail)throw Error('Synthetic upload failure');return {ok:true,json:async()=>({id:'saved-synthetic'})};}};
  context.window=context;runInNewContext(readFileSync(new URL('../client/web/capture.js',import.meta.url),'utf8'),context);
  const commands=[];const bridge=context.commonsCapture;bridge.bind((...args)=>commands.push(args));bridge.show(true,'synthetic-visit');bridge.openBasic();
  return {bridge,node,commands,fetches,setFail:value=>fail=value,setFetch:value=>handler=value};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('manual clean preview protects drafts, retries identical bytes, and requires explicit retake/discard',async()=>{
  const f=bridgeFixture();f.node('.photo-save').click();assert.equal(f.commands.at(-1)[0],'capture');
  f.bridge.upload(png.toString('base64'),'image/png','{}');
  assert.equal(f.fetches.length,0);assert.equal(f.bridge.reviewing(),true);assert.equal(f.node('.photo-preview').src,'blob:synthetic-preview');
  f.node('.photo-close').click();assert.equal(f.node('.photo-panel').hidden,false);assert.match(f.node('.photo-message').textContent,/Unsaved photo/);
  f.setFail(true);f.node('.photo-accept').click();await flush();
  assert.equal(f.node('.photo-retry').hidden,false);const first=f.fetches[0].options;
  f.setFail(false);f.node('.photo-retry').click();await flush();
  assert.equal(f.fetches[1].options.body,first.body);assert.equal(f.fetches[1].options.headers['X-Commons-Capture'],first.headers['X-Commons-Capture']);
  assert.equal(f.bridge.hasDraft(),false);assert.equal(f.node('.photo-preview').hidden,true);
  f.node('.photo-save').click();f.bridge.upload(png.toString('base64'),'image/png','{}');f.node('.photo-retake').click();
  assert.equal(f.bridge.hasDraft(),false);assert.equal(f.fetches.length,2);
  f.node('.photo-save').click();f.bridge.upload(png.toString('base64'),'image/png','{}');f.bridge.endVisit();
  f.node('.photo-accept').click();await flush();assert.equal(f.fetches.length,2);assert.equal(f.bridge.hasDraft(),true);
  f.node('.photo-discard').click();assert.equal(f.bridge.hasDraft(),false);
});

const {openEventLog}=await import('../server/event-log.js');
const {openSyntheticSurvey,syntheticSpecimen}=await import('../server/scouter-survey.js');
const {genesisNavigation,navigation}=await import('../server/genesis-navigation.js');
test('synthetic assignment uses real navigation, durable authority photos and independent idempotent resident audit progress',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'commons-scouter-survey-'));let db=new DatabaseSync(join(dir,'fixture.sqlite'));
  const scope={worldId:'commons-scouter-synthetic',environmentId:'isolated-fixture',streamId:'synthetic-review'};
  const nav=genesisNavigation();let visible=true;
  let captures=captureRoutes(db,join(dir,'captures'),()=>1);
  let log=openEventLog(db,scope);
  const options=()=>({db,log,scope,capturesDirectory:join(dir,'captures'),navigation:nav,observe:()=>visible,fixture:true});
  let survey=openSyntheticSurvey(options());
  t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true});});
  const james={actorId:'synthetic-james',characterId:'synthetic-char-james',captureAuthorId:'author-james',roomId:'genesis-garden',roomRevision:'server-export-1-compatibility'};
  const stephen={...james,actorId:'synthetic-stephen',characterId:'synthetic-char-stephen',captureAuthorId:'author-stephen'};
  assert.throws(()=>openSyntheticSurvey({...options(),fixture:false}));assert.throws(()=>openSyntheticSurvey({...options(),scope:{...scope,worldId:'live-world'}}));
  // Walk the actual immutable navigation graph to the explicitly synthetic observation site.
  const w=navigation.width,center=i=>({x:navigation.minX+(i%w+.5)*navigation.step,z:navigation.minZ+(Math.floor(i/w)+.5)*navigation.step,yaw:0});
  const cell=p=>Math.floor((p.z-navigation.minZ)/navigation.step)*w+Math.floor((p.x-navigation.minX)/navigation.step);
  const start=cell({x:.93,z:4.3}),end=cell(syntheticSpecimen.position),parent=new Int32Array(w*navigation.depth).fill(-1),queue=[start];parent[start]=start;
  for(let k=0;k<queue.length&&parent[end]===-1;k++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const i=queue[k],x=i%w+dx,z=Math.floor(i/w)+dz,n=z*w+x;
    if(x>=0&&x<w&&z>=0&&z<navigation.depth&&parent[n]===-1&&nav.step(center(i),center(n))){parent[n]=i;queue.push(n);}
  }
  assert.notEqual(parent[end],-1);let routeLength=0;for(let i=end;i!==start;i=parent[i]){assert.ok(nav.step(center(parent[i]),center(i)));routeLength++;}assert.ok(routeLength>20);
  const pose={...syntheticSpecimen.position,yaw:0};assert.throws(()=>survey.scan(james,pose));
  survey.defer(james);assert.equal(survey.state(james).deferred,true);survey.accept(james);survey.accept(james);
  visible=false;assert.throws(()=>survey.scan(james,pose));visible=true;
  assert.throws(()=>survey.scan(james,{x:0,z:0,yaw:0}));survey.scan(james,pose);survey.scan(james,pose);
  assert.equal(survey.state(james).complete,false);assert.equal(survey.state(stephen).scanned,false);assert.throws(()=>survey.attach(james,'missing'));
  async function save(who,key){
    const req=Readable.from([png]);Object.assign(req,{method:'POST',headers:{'content-type':'image/png','x-commons-capture':encodeURIComponent(JSON.stringify({mode:'player',kind:'photo',requestId:key}))}});
    const res={writeHead(status){this.status=status;return this;},end(body){this.body=JSON.parse(body);}};
    await captures(req,res,new URL('http://127.0.0.1/api/captures'),{id:who.captureAuthorId,name:who.actorId,room:{roomId:who.roomId}});assert.equal(res.status,201);return res.body.id;
  }
  const photo=await save(james,'16847b08-c555-4cc6-b25c-af38a36408d3');assert.equal(survey.attach(james,photo).complete,true);
  const watermark=log.watermark();survey.attach(james,photo);assert.equal(log.watermark(),watermark);
  assert.throws(()=>survey.attach(stephen,photo));survey.accept(stephen);survey.scan(stephen,pose);assert.throws(()=>survey.attach(stephen,photo));
  const otherPhoto=await save(stephen,'26847b08-c555-4cc6-b25c-af38a36408d3');assert.equal(survey.attach(stephen,otherPhoto).complete,true);
  db.close();db=new DatabaseSync(join(dir,'fixture.sqlite'));log=openEventLog(db,scope);survey=openSyntheticSurvey(options());
  assert.equal(survey.state(james).photo.id,photo);assert.equal(survey.state(stephen).photo.id,otherPhoto);
  assert.equal(log.read().filter(row=>row.type==='specimen.scanned').length,2);
});


test('Gallery reads ownership-filtered and shared records through current capture authorization',async()=>{
  const f=bridgeFixture();
  f.setFetch(async(url,options)=>url.includes('/image')?{ok:true,blob:async()=>new Blob([png])}:{ok:true,json:async()=>({items:[
    {id:'own',author:'Owner',created:'synthetic-time',image:'/api/captures/own/image',canEditNotes:true},
    {id:'shared',author:'Other',created:'synthetic-time',image:'/api/captures/shared/image',canEditNotes:false},
  ]})});
  f.node('.photo-my-gallery').click();await flush();
  assert.equal(f.bridge.reviewing(),true);assert.match(f.node('.photo-gallery-title').textContent,/not privacy/);
  const list=f.node('.photo-gallery-items');assert.equal(list.children.length,1);
  const row=list.children[0];row.children[0].click();await flush();
  const request=f.fetches.at(-1);assert.equal(request.options.headers.Authorization,'Bearer synthetic-visit');assert.equal(request.url,'/api/captures/own/image');
  assert.equal(row.children[1].src,'blob:synthetic-preview');
  f.node('.photo-gallery-close').click();assert.equal(f.bridge.reviewing(),false);
  f.node('.photo-shared-gallery').click();await flush();assert.equal(list.children.length,2);assert.match(f.node('.photo-gallery-title').textContent,/Shared capture inbox/);
  f.node('.photo-close').click();assert.equal(f.bridge.reviewing(),false);
});
test('notes and a frame arriving after visit end remain local until explicit discard',()=>{
  const f=bridgeFixture();f.node('textarea').value='Unsent synthetic note';f.node('.photo-close').click();
  assert.equal(f.node('.photo-panel').hidden,false);assert.equal(f.bridge.hasDraft(),true);assert.equal(f.node('textarea').value,'Unsent synthetic note');
  f.node('.photo-discard').click();assert.equal(f.node('textarea').value,'');
  f.node('.photo-save').click();f.bridge.endVisit();f.bridge.upload(png.toString('base64'),'image/png','{}');
  assert.equal(f.bridge.hasDraft(),true);assert.equal(f.fetches.length,0);f.node('.photo-accept').click();assert.equal(f.fetches.length,0);
  f.node('.photo-discard').click();assert.equal(f.bridge.hasDraft(),false);
});
