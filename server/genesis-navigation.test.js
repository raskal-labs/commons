import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { navigation as data, genesisNavigation, movementCredit, movementAuthority } from './genesis-navigation.js';
import { gardenFixture } from './garden-fixture.js';
import { roomOffer } from './rehearsal-rooms.js';
import { roomSpawn } from './room-spawns.js';
const nav=genesisNavigation(),pose=(x,z,yaw=0)=>({x,z,yaw});

test('navigation is pinned to the exact release scene and has supported connected expansion',()=>{
  assert.equal(createHash('sha256').update(readFileSync(new URL('../client/genesis-release/compatibility.pack',import.meta.url))).digest('hex'),data.packSha256);
  assert.equal(data.scene,'res://garden/summer_evening_review.tscn');
  assert.equal(data.step,.25);assert.equal(data.margin,.22);
  const room=gardenFixture(true),fixture=gardenFixture(false);
  assert.equal(room.scope.roomRevision,'server-export-1-compatibility');
  assert.equal(fixture.scope.roomRevision,'stephen-pr2-fixture-1');
  assert.equal(fixture.accepts(pose(8,0)),false);
  assert.throws(()=>roomOffer({...room,stone:{x:89,z:0},exit:fixture},'synthetic'),/supported ground/);
  assert.equal(room.accepts(pose(20.875,.125)),true);
  assert.equal(room.accepts(pose(-20.875,-.125)),true);
  assert.equal(room.accepts(pose(-.125,-27.875)),true);
  assert.deepEqual(roomSpawn(pose(20.875,.125),room.accepts,room.fallbacks),pose(20.875,.125));
  assert.deepEqual(roomSpawn(pose(88,0),room.accepts,room.fallbacks),room.fallbacks[0]);
});

test('all reachable cells have finite vertices, bounded slope and a path to arrival',()=>{
  const stride=data.width+1,seen=new Set(),seed=Math.floor((5.42-data.minZ)/data.step)*data.width+Math.floor((.93-data.minX)/data.step),queue=[seed];seen.add(seed);
  let count=0;
  for(let z=0;z<data.depth;z++)for(let x=0;x<data.width;x++)if(data.mask[z][x]==='1'){
    count++;const i=z*stride+x,ys=[data.heights[i],data.heights[i+1],data.heights[i+stride],data.heights[i+stride+1]];
    assert.ok(ys.every(Number.isFinite));assert.ok(Math.max(...ys)-Math.min(...ys)<=data.maxRise+1e-6);
    assert.ok(Math.hypot(ys[1]-ys[0],ys[2]-ys[0])/data.step<=data.maxSlope+1e-6);
    assert.ok(Math.hypot(ys[3]-ys[2],ys[3]-ys[1])/data.step<=data.maxSlope+1e-6);
    assert.ok(Number.isFinite(nav.ground(pose(data.minX+(x+.5)*data.step,data.minZ+(z+.5)*data.step))));
  }
  for(let q=0;q<queue.length;q++){
    const i=queue[q],x=i%data.width,z=Math.floor(i/data.width);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,nz=z+dz,n=nz*data.width+nx;
      if(nx>=0&&nz>=0&&nx<data.width&&nz<data.depth&&data.mask[nz][nx]==='1'&&!seen.has(n)){seen.add(n);queue.push(n);}
    }
  }
  assert.equal(seen.size,count);assert.ok(count*data.step**2>2000);
});

test('pool, actual ring stones, benches, spring, backdrop and unknown ground fail closed',()=>{
  for(const p of [pose(0,0),pose(0,19),pose(0,-19),pose(.18,3.48),pose(0,-2.69),pose(0,89),pose(36,36),pose(1e300,0),pose(NaN,0),pose(0,Infinity)]){
    assert.equal(nav.accepts(p),false,JSON.stringify(p));assert.equal(nav.ground(p),null);
  }
  assert.equal(nav.accepts(pose(.93,5.42,NaN)),false);
  for(const p of [pose(.93,5.42),pose(1.63,5.42),pose(.23,5.42),pose(3.5,0),pose(-3.5,0)])assert.equal(nav.accepts(p),true,JSON.stringify(p));
  const room=gardenFixture(true),seats=room.nearestSeat(pose(.93,4.3),new Set());
  assert.ok(seats);assert.ok(seats.distance<=1.25);
  const approaches=[[-4,1.75,'southwest/left'],[-3.875,-2.625,'northwest/right'],[-3.125,3.625,'southwest/right'],[-3,-3.625,'northwest/left'],[-1.375,3.375,'southeast/left'],[.25,4.375,'southeast/right'],[1,-2.875,'northeast/right'],[2.875,-1.375,'northeast/left']];
  for(const [x,z,id] of approaches){const p=pose(x,z);assert.ok(nav.accepts(p));assert.equal(room.nearestSeat(p,new Set()).seatId,id);assert.notEqual(room.nearestSeat(p,new Set([id]))?.seatId,id);}
});

test('continuous grid crossings reject corner grazing, holes and long/spoofed steps',()=>{
  const tiny={...data,minX:0,minZ:0,width:3,depth:3,step:1,mask:['111','101','111'],heights:Array(16).fill(0)};
  const grid=genesisNavigation(tiny);
  assert.equal(grid.step(pose(.1,.9),pose(1.9,.9),3),true);
  assert.equal(grid.step(pose(.1,.9),pose(1.9,1.01),3),false);
  assert.equal(grid.step(pose(.5,1.5),pose(2.5,1.5),3),false);
  assert.equal(grid.step(pose(.5,1.5),pose(1.5,.5),3),false);
  assert.equal(grid.step(pose(.5,1),pose(2.5,1),3),false);
  assert.equal(nav.step(pose(.93,5.42),pose(20.875,.125)),false);
  assert.equal(nav.step(pose(NaN,0),pose(.93,5.42)),false);
  assert.equal(nav.step(pose(.93,5.42),pose(.93,5.42)),true);
  assert.equal(nav.step(pose(0,19),pose(.93,5.42)),false);
});

test('server clock credit bounds bursts and sustained speed without trusting client time',()=>{
  let now=0;const spend=movementCredit(()=>now);
  assert.equal(spend(.8),true);assert.equal(spend(.001),false);
  now=100;assert.equal(spend(.36),true);assert.equal(spend(.01),false);
  now=100000;assert.equal(spend(.81),false);assert.equal(spend(.8),true);
  assert.equal(spend(NaN),false);assert.equal(spend(-1),false);
});

test('stable character credit survives reconnect and stays separate between players',()=>{
  let time=0;const spend=movementAuthority(()=>time);
  assert.equal(spend('synthetic-a',.8),true);
  assert.equal(spend('synthetic-a',.01),false); // replacement socket uses the same character
  assert.equal(spend('synthetic-b',.8),true);
  assert.equal(spend('',.1),false);
  time=100;assert.equal(spend('synthetic-a',.36),true);
  time=1100;assert.equal(spend('synthetic-a',.8),true);
});
