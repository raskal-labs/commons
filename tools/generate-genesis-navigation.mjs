// Offline geometry compiler. Input comes only from extract-genesis-navigation.gd.
// No dependencies; no source or scene mutation. Grid cells require complete triangle-union coverage.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createInterface } from 'node:readline';
import { createReadStream } from 'node:fs';
const [input, output, evidence] = process.argv.slice(2);
if (!input || !output || !evidence) throw Error('Usage: node tools/generate-genesis-navigation.mjs geometry.ndjson output.json evidence.json');
const pin = 'cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
if (sha(readFileSync('client/genesis-release/compatibility.pack')) !== pin) throw Error('Wrong pack');
const step = .25, margin = .22, maxSlope = Math.tan(Math.PI / 6), clearance = 2.2, maxRise = .18;
const steepGround = [], baseGround = [], ground = [], solids = [], boxes = []; let source, inventory;
// Polygon split by an oriented half-plane, keeping >= 0 on the inside.
const cross = (a,b,p) => (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function split(poly, a, b) {
  const inside=[], outside=[];
  for (let i=0; i<poly.length; i++) {
    const p=poly[i], q=poly[(i+1)%poly.length], dp=cross(a,b,p), dq=cross(a,b,q);
    (dp >= 0 ? inside : outside).push(p);
    if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) {
      const t=dp/(dp-dq), at=[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])];
      inside.push(at); outside.push(at);
    }
  }
  return [inside,outside];
}
const area = p => Math.abs(p.reduce((s,a,i) => {const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;
function subtract(poly, triangle) {
  let rest=poly; const pieces=[];
  for (let i=0; i<3 && rest.length>=3; i++) {
    const [inside,outside]=split(rest,triangle[i],triangle[(i+1)%3]);
    if (outside.length>=3 && area(outside)>1e-10) pieces.push(outside);
    rest=inside;
  }
  return pieces;
}
function clipY(poly, low, high) {
  for (const [bound, sign] of [[low,1],[high,-1]]) {
    const out=[];
    for (let i=0; i<poly.length; i++) {
      const p=poly[i],q=poly[(i+1)%poly.length],a=(p[1]-bound)*sign,b=(q[1]-bound)*sign;
      if (a>=0) out.push(p);
      if ((a>0&&b<0)||(a<0&&b>0)) {const t=a/(a-b); out.push(p.map((v,j)=>v+t*(q[j]-v)));}
    }
    poly=out;
  }
  return poly;
}
const bounds = points => [0,1,2].flatMap(i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]);
for await (const line of createInterface({input:createReadStream(input),crlfDelay:Infinity})) {
  const d=JSON.parse(line);
  if (d.kind==='source') {source=d;continue;}
  if (d.kind==='inventory') {inventory=d.meshes;continue;}
  const low=[];
  for(let i=0;i<d.triangles.length;i+=9) {
    const a=d.triangles.slice(i,i+3),b=d.triangles.slice(i+3,i+6),c=d.triangles.slice(i+6,i+9);
    if(d.kind==='ground' || d.kind==='base_ground') {
      let tri=[a,b,c].map(p=>[p[0],p[2]]), det=cross(tri[0],tri[1],tri[2]);
      if(Math.abs(det)<1e-10)continue;
      const gx=((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]))/det;
      const gz=((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/det;
      if(Math.hypot(gx,gz)>maxSlope) {
        if(d.path.endsWith('/Moss_cushions'))steepGround.push(bounds([a,b,c]));
        continue;
      }
      if(Math.max(a[1],b[1],c[1])<-.03)continue;
      if(det<0)tri=[tri[0],tri[2],tri[1]];
      (d.kind==='base_ground'?baseGround:ground).push({tri,gx,gz,k:a[1]-gx*a[0]-gz*a[2]});
    } else {
      const clipped=clipY([a,b,c],-.1,3.0);
      if(d.kind.startsWith('solid'))low.push(...clipped);
      else if(clipped.length)boxes.push(bounds(clipped));
    }
  }
  if(low.length)solids.push({path:d.path,bounds:bounds(low)});
}
if(source?.packSha256!==pin || !inventory)throw Error('Missing pinned source inventory');
// Extent comes from the supported moss mesh, never the 89m preview radius or backdrop.
const moss=inventory.find(m=>m.path.endsWith('/Moss_cushions'));
const minX=Math.floor(moss.min[0]/step)*step,minZ=Math.floor(moss.min[2]/step)*step;
const width=Math.ceil(moss.size[0]/step), depth=Math.ceil(moss.size[2]/step), stride=width+1;
const cellBins=Array.from({length:width*depth},()=>[]);
function range(box, pad=0) {
  return [Math.max(0,Math.floor((box[0]-pad-minX)/step)),Math.min(width-1,Math.floor((box[1]+pad-minX)/step)),
    Math.max(0,Math.floor((box[4]-pad-minZ)/step)),Math.min(depth-1,Math.floor((box[5]+pad-minZ)/step))];
}
for(const g of ground) {
  const [x0,x1,z0,z1]=range(bounds(g.tri.map(p=>[p[0],0,p[1]])));
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)cellBins[z*width+x].push(g);
}
function height(x,z,bin) {
  let y=-Infinity;
  for(const g of bin)if(g.tri.every((a,i)=>cross(a,g.tri[(i+1)%3],[x,z])>=-1e-8))y=Math.max(y,g.gx*x+g.gz*z+g.k);
  return Number.isFinite(y)?Math.round(y*1e5)/1e5:null;
}
const heights=Array(stride*(depth+1)).fill(null), raw=new Uint8Array(width*depth);
let covered=0;
for(let z=0;z<depth;z++)for(let x=0;x<width;x++) {
  const i=z*width+x,bin=cellBins[i],left=minX+x*step,top=minZ+z*step;
  if(!bin.length)continue;
  // Exact union coverage: subtract each triangle from remaining convex fragments.
  let uncovered=[[[left,top],[left+step,top],[left+step,top+step],[left,top+step]]];
  for(const g of bin) {uncovered=uncovered.flatMap(p=>subtract(p,g.tri));if(!uncovered.length)break;}
  if(uncovered.reduce((s,p)=>s+area(p),0)>1e-8)continue;
  const corners=[[left,top],[left+step,top],[left,top+step],[left+step,top+step]];
  const ys=corners.map(([cx,cz])=>height(cx,cz,bin));
  if(ys.some(y=>y===null)||Math.max(...ys)-Math.min(...ys)>maxRise)continue;
  // Do not interpolate across a discontinuity or a newly introduced excessive slope.
  if(Math.hypot(ys[1]-ys[0],ys[2]-ys[0])/step>maxSlope || Math.hypot(ys[3]-ys[2],ys[3]-ys[1])/step>maxSlope)continue;
  for(let k=0;k<4;k++) {
    const index=(z+(k>>1))*stride+x+(k%2);
    heights[index]=heights[index]===null?ys[k]:Math.max(heights[index],ys[k]);
  }
  raw[i]=1;covered++;
}
// The distant plane is usable ONLY as a seam under nearby detailed ground, never as an extent.
// Buffer by 0.5m (two cells); player erosion below removes at least 0.25m again.
const detailed=raw.slice();
for(let z=0;z<depth;z++)for(let x=0;x<width;x++)if(!raw[z*width+x]) {
  let near=false;
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++) {
    if(dx*dx+dz*dz>4)continue;
    const nx=x+dx,nz=z+dz;
    if(nx>=0&&nz>=0&&nx<width&&nz<depth&&detailed[nz*width+nx])near=true;
  }
  if(!near)continue;
  const left=minX+x*step,top=minZ+z*step;
  let uncovered=[[[left,top],[left+step,top],[left+step,top+step],[left,top+step]]];
  for(const g of [...cellBins[z*width+x],...baseGround]) {uncovered=uncovered.flatMap(p=>subtract(p,g.tri));if(!uncovered.length)break;}
  if(uncovered.reduce((s,p)=>s+area(p),0)>1e-8)continue;
  const bin=[...cellBins[z*width+x],...baseGround];
  for(let k=0;k<4;k++) {
    const index=(z+(k>>1))*stride+x+(k%2),y=height(left+(k%2)*step,top+(k>>1)*step,bin);
    if(y!==null)heights[index]=heights[index]===null?y:Math.max(heights[index],y);
  }
  raw[z*width+x]=1;
}
// Revalidate final shared vertices, including seam cells, for slope/rise and finite coverage.
for(let z=0;z<depth;z++)for(let x=0;x<width;x++)if(raw[z*width+x]) {
  const i=z*stride+x,ys=[heights[i],heights[i+1],heights[i+stride],heights[i+stride+1]];
  if(ys.some(y=>!Number.isFinite(y)) || Math.max(...ys)-Math.min(...ys)>maxRise ||
    Math.hypot(ys[1]-ys[0],ys[2]-ys[0])/step>maxSlope || Math.hypot(ys[3]-ys[2],ys[3]-ys[1])/step>maxSlope)raw[z*width+x]=0;
}
// Block all unsupported neighbours within the player's disc, conservatively using square cell overlap.
const safe=raw.slice(), reach=Math.ceil(margin/step);
for(let z=0;z<depth;z++)for(let x=0;x<width;x++)if(raw[z*width+x]) {
  const left=minX+x*step,top=minZ+z*step;
  // Pool/coping + body margin. No walking on water, even if hidden ground lies underneath.
  const px=Math.max(left,Math.min(0,left+step)),pz=Math.max(top,Math.min(0,top+step));
  if(Math.hypot(px,pz)<=2.52+margin) {safe[z*width+x]=0;continue;}
  for(let dz=-reach;dz<=reach;dz++)for(let dx=-reach;dx<=reach;dx++) {
    const nx=x+dx,nz=z+dz;
    if(nx<0||nz<0||nx>=width||nz>=depth||!raw[nz*width+nx])safe[z*width+x]=0;
  }
}
// Never let the seam floor reopen a rejected steep terrain face underneath it.
for(const box of steepGround) {
  const [x0,x1,z0,z1]=range(box,margin);
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)safe[z*width+x]=0;
}
let obstacleBoxes=0;
for(const box of [...solids.map(s=>s.bounds),...boxes]) {
  if(box[3]<=.04)continue;
  obstacleBoxes++;
  const [x0,x1,z0,z1]=range(box,margin);
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++) {
    const i=z*width+x;if(!safe[i])continue;
    const v=z*stride+x,lo=Math.min(heights[v],heights[v+1],heights[v+stride],heights[v+stride+1]);
    const hi=Math.max(heights[v],heights[v+1],heights[v+stride],heights[v+stride+1]);
    if(box[3]>lo+.04 && box[2]<hi+clearance)safe[i]=0;
  }
}
// One component from the existing authoritative arrival; no disconnected islands or shortcut spawns.
const seed=[Math.floor((.93-minX)/step),Math.floor((5.42-minZ)/step)],queue=[seed[1]*width+seed[0]], connected=new Uint8Array(safe.length);
if(!safe[queue[0]])throw Error('Existing Garden arrival obstructed');
connected[queue[0]]=1;
for(let q=0;q<queue.length;q++) {
  const i=queue[q],x=i%width,z=Math.floor(i/width);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const nx=x+dx,nz=z+dz,n=nz*width+nx;
    if(nx>=0&&nz>=0&&nx<width&&nz<depth&&safe[n]&&!connected[n]) {connected[n]=1;queue.push(n);}
  }
}
writeFileSync(evidence + ".raw",raw);
writeFileSync(evidence + ".safe",safe);
const mask=Array.from({length:depth},(_,z)=>Array.from(connected.slice(z*width,(z+1)*width)).join(''));
let xs=[],zs=[];for(let i=0;i<connected.length;i++)if(connected[i]){xs.push(i%width);zs.push(Math.floor(i/width));}
const allowedEnvelope={minX:minX+Math.min(...xs)*step,maxX:minX+(Math.max(...xs)+1)*step,minZ:minZ+Math.min(...zs)*step,maxZ:minZ+(Math.max(...zs)+1)*step};
// Measure height approximation against exact source triangle planes at subcell samples
// and every clipped source-triangle vertex (including mesh features inside a cell).
let maxAboveSource=0,maxBelowSource=0,heightChecks=0;
for(const i of queue) {
  const x=i%width,z=Math.floor(i/width),left=minX+x*step,top=minZ+z*step,v=z*stride+x;
  const bin=[...cellBins[i],...baseGround],points=[];
  for(const dx of [0,.25,.5,.75,1])for(const dz of [0,.25,.5,.75,1])points.push([left+dx*step,top+dz*step]);
  const square=[[left,top],[left+step,top],[left+step,top+step],[left,top+step]];
  for(const g of cellBins[i]) {
    let poly=g.tri;
    for(let e=0;e<4&&poly.length;e++)poly=split(poly,square[e],square[(e+1)%4])[0];
    points.push(...poly);
  }
  for(const [px,pz] of points) {
    const y=height(px,pz,bin);if(y===null)throw Error('Missing exact source support');
    const dx=Math.max(0,Math.min(1,(px-left)/step)),dz=Math.max(0,Math.min(1,(pz-top)/step));
    const a=heights[v],b=heights[v+1],c=heights[v+stride],e=heights[v+stride+1];
    const predicted=dx+dz<=1?(1-dx-dz)*a+dx*b+dz*c:(dx+dz-1)*e+(1-dz)*b+(1-dx)*c;
    maxAboveSource=Math.max(maxAboveSource,predicted-y);maxBelowSource=Math.max(maxBelowSource,y-predicted);heightChecks++;
  }
}
if(maxAboveSource>.05 || maxBelowSource>.05)throw Error('Height approximation exceeds 5cm; refine the grid or close affected cells');
const data={version:1,sourceAuthor:"Stephen",sourceInstancesSha256:source.instancesSha256,sourceGeometrySha256:sha(readFileSync(input)),seamReach:.5,heightTolerance:.05,revision:'genesis-walkable-1',packSha256:pin,scene:source.scene,
  minX,minZ,step,width,depth,margin,clearance,maxSlope,maxRise,maxSegment:.8,allowedEnvelope,heights,mask};
writeFileSync(output,JSON.stringify(data)+'\n');
writeFileSync(evidence,JSON.stringify({source,geometrySha256:sha(readFileSync(input)),navigationSha256:sha(readFileSync(output)),
  steepTerrainTriangles:steepGround.length,groundTriangles:ground.length,baseTriangles:baseGround.length,seamReach:.5,coveredCells:covered,obstacleBoxes,solidObjects:solids,inventory,
  heightChecks,maxAboveSource,maxBelowSource,reachableCells:queue.length,reachableArea:queue.length*step*step,allowedEnvelope,grid:{minX,minZ,step,width,depth},
  closedSafeCells:safe.reduce((s,v)=>s+v,0)-queue.length},null,2)+'\n');
console.log(JSON.stringify({heightChecks,maxAboveSource,maxBelowSource,reachableCells:queue.length,reachableArea:queue.length*step*step,allowedEnvelope,covered,obstacleBoxes}));
