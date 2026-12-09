import { writeFileSync, readFileSync } from 'node:fs';
import { navigation as d, genesisNavigation, navigationHash } from '../server/genesis-navigation.js';
const [output] = process.argv.slice(2);
if (!output) throw Error('Pass an evidence directory');
const nav=genesisNavigation(),pose=(x,z)=>({x,z,yaw:0});
const center=i=>pose(d.minX+(i%d.width+.5)*d.step,d.minZ+(Math.floor(i/d.width)+.5)*d.step);
const seed=Math.floor((5.42-d.minZ)/d.step)*d.width+Math.floor((.93-d.minX)/d.step);
const parent=new Int32Array(d.width*d.depth).fill(-1),queue=[seed];parent[seed]=seed;
for(let q=0;q<queue.length;q++) {
  const i=queue[q],x=i%d.width,z=Math.floor(i/d.width);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const nx=x+dx,nz=z+dz,n=nz*d.width+nx;
    if(nx>=0&&nz>=0&&nx<d.width&&nz<d.depth&&parent[n]===-1&&nav.step(center(i),center(n))) {parent[n]=i;queue.push(n);}
  }
}
const requests=[['east-ring',[21,0]],['west-ring',[-21,0]],['north-bank',[0,-28]],['south-bank',[0,28]],['northeast-bank',[25,-20]],['southwest-bank',[-25,20]],['east-path',[20,-4]],['northwest-path',[-17,-13]],['south-path',[1,21]]];
const routes=requests.map(([name,[x,z]])=>{
  let end=queue[0];for(const i of queue)if(Math.hypot(center(i).x-x,center(i).z-z)<Math.hypot(center(end).x-x,center(end).z-z))end=i;
  const route=[];for(let i=end;;i=parent[i]){route.push(center(i));if(i===seed)break;}
  route.reverse();route.unshift(pose(.93,5.42));
  if(!route.every((p,i)=>nav.accepts(p)&&Number.isFinite(nav.ground(p))&&(i===0||nav.step(route[i-1],p))))throw Error('Invalid route');
  return {name,requested:[x,z],end:center(end),length:route.reduce((s,p,i)=>s+(i?Math.hypot(p.x-route[i-1].x,p.z-route[i-1].z):0),0),minY:Math.min(...route.map(nav.ground)),maxY:Math.max(...route.map(nav.ground)),points:route};
});
// Annular checks are constrained to radius 16..26m, so a court shortcut cannot pass.
const annular=queue.filter(i=>{const p=center(i),r=Math.hypot(p.x,p.z);return r>=16&&r<=26;}),allowed=new Set(annular);
const ringEnds=Array.from({length:8},(_,k)=>{const t=k*Math.PI/4,x=21*Math.cos(t),z=21*Math.sin(t);return annular.reduce((a,i)=>Math.hypot(center(i).x-x,center(i).z-z)<Math.hypot(center(a).x-x,center(a).z-z)?i:a,annular[0]);});
const sectors=[];
for(let k=0;k<8;k++) {
  const start=ringEnds[k],end=ringEnds[(k+1)%8],q=[start],parents=new Map([[start,start]]);
  for(let j=0;j<q.length&&!parents.has(end);j++)for(const next of [q[j]-1,q[j]+1,q[j]-d.width,q[j]+d.width])if(allowed.has(next)&&!parents.has(next)&&nav.step(center(q[j]),center(next))){parents.set(next,q[j]);q.push(next);}
  const points=[];
  if(parents.has(end)){for(let i=end;;i=parents.get(i)){points.push(center(i));if(i===start)break;}points.reverse();}
  sectors.push({sector:k,status:points.length?'Verified':'Blocked',start:center(start),end:center(end),points,
    reason:points.length?'Connected measured annular route':'No supported connected route within the 16..26m annulus; use a court detour'});
}
let state=123456789;const rand=()=>{state=(1664525*state+1013904223)>>>0;return state/2**32;};
const samples=[];
for(let i=0;i<4000;i++) {
  const p=i<2000?center(queue[Math.floor(rand()*queue.length)]):pose(-38+rand()*76,-38+rand()*76);
  const to=pose(p.x+(rand()-.5)*2,p.z+(rand()-.5)*2);
  samples.push({from:p,to,accepts:nav.accepts(p),height:nav.ground(p),step:nav.step(p,to)});
}
// Explicit grid edge/corner sweeps catch floating point drift and diagonal squeezing.
for(let i=0;i<queue.length;i+=43){const p=center(queue[i]);p.x-=.125;p.z-=.125;const to=pose(p.x+.5,p.z+.5);samples.push({from:p,to,accepts:nav.accepts(p),height:nav.ground(p),step:nav.step(p,to)});}
writeFileSync(output+'/parity.json',JSON.stringify({revision:d.revision,sha256:navigationHash,samples,routes,sectors})+'\n');
let minY=Infinity,maxY=-Infinity;
for(const i of queue){const y=nav.ground(center(i));if(!Number.isFinite(y))throw Error('Nonfinite reachable height');minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
const summary={revision:d.revision,sha256:navigationHash,reachableCells:queue.length,area:queue.length*d.step**2,envelope:d.allowedEnvelope,minY,maxY,routes:routes.map(({points,...r})=>({...r,steps:points.length-1})),annularSectors:sectors.map(({points,...s})=>({...s,steps:Math.max(0,points.length-1)}))};
writeFileSync(output+'/routes.json',JSON.stringify(summary,null,2)+'\n');
let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${d.width+135} ${d.depth+55}"><rect width="100%" height="100%" fill="#17212c"/><g transform="translate(20 25)"><rect width="${d.width}" height="${d.depth}" fill="#39424a"/>`;
for(let z=0;z<d.depth;z++){let start=-1;for(let x=0;x<=d.width;x++){if(x<d.width&&d.mask[z][x]==='1'){if(start<0)start=x;}else if(start>=0){svg+=`<rect x="${start}" y="${z}" width="${x-start}" height="1" fill="#89ae84"/>`;start=-1;}}}
const colors=['#ffd166','#ef767a','#66c7f4','#c5a0e5','#e4a865','#00dec5','#ffffff','#b2e859','#ed95de'];
for(let r=0;r<routes.length;r++)svg+=`<polyline fill="none" stroke="${colors[r]}" stroke-width=".65" points="${routes[r].points.map(p=>[(p.x-d.minX)/d.step,(p.z-d.minZ)/d.step].join(',')).join(' ')}"/>`;
for(const sector of sectors)if(sector.points.length)svg+=`<polyline fill="none" stroke="#ffafcc" stroke-width="1" points="${sector.points.map(p=>[(p.x-d.minX)/d.step,(p.z-d.minZ)/d.step].join(',')).join(' ')}"/>`;
for(let value=-30;value<=30;value+=10){
  const x=(value-d.minX)/d.step,z=(value-d.minZ)/d.step;
  svg+=`<text x="${x}" y="${d.depth+6}" fill="#cbd5e1" font-size="3.8" text-anchor="middle">${value}</text><text x="-3" y="${z}" fill="#cbd5e1" font-size="3.8" text-anchor="end">${value}</text>`;
}
for(let r=0;r<routes.length;r++)svg+=`<text x="${d.width+8}" y="${12+r*9}" fill="${colors[r]}" font-size="5">${r+1}. ${routes[r].name}</text>`;
svg+=`<text x="${d.width+8}" y="110" fill="white" font-size="4">X: ${d.allowedEnvelope.minX} … ${d.allowedEnvelope.maxX} m</text><text x="${d.width+8}" y="118" fill="white" font-size="4">Z: ${d.allowedEnvelope.minZ} … ${d.allowedEnvelope.maxZ} m</text><text x="${d.width+8}" y="126" fill="white" font-size="4">Area: ${summary.area} m²</text>`;
svg+=`<circle cx="${-d.minX/d.step}" cy="${-d.minZ/d.step}" r="${19/d.step}" fill="none" stroke="#b1b9c6" stroke-width=".35" stroke-dasharray="2 2"/><text x="2" y="-8" fill="white" font-size="6">Genesis navigation v1 · N ↑ · 0.25 m cells</text><text x="2" y="${d.depth+18}" fill="white" font-size="5">Green: connected support · grey: closed · dashed: 19m ring</text></g></svg>`;
writeFileSync(output+'/walkable-map.svg',svg+'\n');
console.log(JSON.stringify(summary));
