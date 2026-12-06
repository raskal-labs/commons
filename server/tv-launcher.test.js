import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { tvLauncher } from './tv-launcher.js';

test('TV requires exact trusted route, host, credential and explicit two-resident selection; cookie scope, switch and expiry', () => {
  let time = 100;
  const tv = tvLauncher({ enabled:true, peer:'edge', key:'private-test-key', origin:'https://commons.rsk.al', now:()=>time });
  function req(path, extra = {}) { return Object.assign(new EventEmitter(), { url:path, method:'GET', socket:{remoteAddress:'edge'}, headers:{host:'commons.rsk.al','x-commons-proxy-key':'private-test-key','x-commons-tv':'1', ...extra} }); }
  function res() { return { writeHead(code, headers) { this.code=code;this.headers=headers;return this; }, end(body) { this.body=body; } }; }
  for (const headers of [{host:'commons.raskal.io'}, {'x-commons-tv':'0'}, {'x-commons-proxy-key':'wrong'}]) {
    const response=res(); assert.equal(tv.prepare(req('/tv/launcher',headers),response),true);assert.equal(response.code,403);
  }
  const direct=req('/tv/launcher');direct.socket.remoteAddress='outside';const denied=res();tv.prepare(direct,denied);assert.equal(denied.code,403);
  const asset=req('/tv/launcher',{'remote-user':'skye'});assert.equal(tv.prepare(asset,res()),false);assert.equal(asset.headers['remote-user'],undefined);assert.equal(asset.tvAsset,true);
  const unsigned=res();tv.prepare(req('/tv/world',{'remote-user':'raskal'}),unsigned);assert.equal(unsigned.code,403);
  function select(player,cookie) { const request=req('/tv/player',{origin:'https://commons.rsk.al','content-type':'application/json',cookie});request.method='POST';const response=res();tv.prepare(request,response);request.emit('data',JSON.stringify({player}));request.emit('end');return response; }
  for (const player of ['debug','skye','raskal','__proto__','other']) assert.equal(select(player).code,400);
  const first=select('james');assert.equal(first.code,200);assert.match(first.headers['Set-Cookie'],/Path=\/tv\/; HttpOnly; Secure; SameSite=Strict/);
  const cookie=first.headers['Set-Cookie'].split(';')[0];const game=req('/tv/world',{cookie,'remote-user':'silvratik'});tv.prepare(game);assert.equal(game.url,'/world');assert.equal(game.headers['remote-user'],'raskal');
  let closed=false;const ws=new EventEmitter();ws.close=()=>{closed=true;ws.emit('close');};tv.track(game,ws);
  const next=select('stephen',cookie);assert.equal(next.code,200);assert.equal(closed,true);
  const old=res();tv.prepare(req('/tv/world',{cookie}),old);assert.equal(old.code,403);
  const nextCookie=next.headers['Set-Cookie'].split(';')[0];const stephen=req('/tv/session',{cookie:nextCookie});tv.prepare(stephen,res());assert.equal(stephen.headers['remote-user'],'silvratik');
  time+=12*3600_000+1;const expired=res();tv.prepare(req('/tv/world',{cookie:nextCookie}),expired);assert.equal(expired.code,403);
  const normal=req('/session',{'remote-user':'debug',cookie:nextCookie});assert.equal(tv.prepare(normal,res()),false);assert.equal(normal.headers['remote-user'],'debug');
  const cross=req('/tv/player', {origin:'https://other.example','content-type':'application/json'});cross.method='POST';const crossRes=res();tv.prepare(cross,crossRes);assert.equal(crossRes.code,403);
});
