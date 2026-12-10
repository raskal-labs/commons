// Metres. Each object is an editable primitive shared by the browser and Godot.
const rooms = {};
let room;
function start(id, name, spawn, bounds, spots, walls) {
  room = rooms[id] = { name, spawn, bounds, spots, walls, walkSurfaces: [], objects: [], lights: [] };
}
function solid(type, x, y, z, sx, sy, sz, color, glow = 0, yaw = 0, pitch = 0) {
  room.objects.push({ type, at: [x,y,z], size: [sx,sy,sz], color, glow, yaw, pitch });
}
const box = (...args) => solid("box", ...args);
const tube = (...args) => solid("tube", ...args);
function blockWalk(x,z,width,depth) {
  room.walls.push([x-width/2,x+width/2,z-depth/2,z+depth/2]);
}
function raisedFloor(x,y,z,width,height,depth,color) {
  box(x,y,z,width,height,depth,color);
  room.walkSurfaces.push({
    bounds: [x-width/2,x+width/2,z-depth/2,z+depth/2],
    top: y+height/2,
  });
}
function light(x,y,z,color,power) { room.lights.push({ at:[x,y,z], color,power }); }
function guidedStone(x,z) {
  tube(x,.08,z,.76,.16,.76,"#3b474e");
  tube(x,.45,z,.31,.67,.31,"#62727a");
  solid("stone",x,1.34,z,.72,.95,.72,"#a2c8cb",.38);
  for (let i=0;i<3;i++) box(x,1.22+i*.09,z+.32,.15-i*.037,.012,.014,"#e4ffff",1);
  light(x,1.5,z,"#79cdd7",.74);
}
function chair(x,z,yaw,palette) {
  const transform=(dx,dz)=>[x+dx*Math.cos(yaw)+dz*Math.sin(yaw),z-dx*Math.sin(yaw)+dz*Math.cos(yaw)];
  const part=(dx,y,dz,sx,sy,sz,color)=>{
    const [px,pz]=transform(dx,dz);
    box(px,y,pz,sx,sy,sz,color,0,yaw);
  };
  part(0,.48,0,.83,.19,.75,palette);
  part(0,.84,.35,.83,.55,.17,palette);
  for (const dx of [-.33,.33]) {
    for (const dz of [-.28,.28]) part(dx,.2,dz,.075,.41,.075,"#534238");
    part(dx,.68,0,.11,.11,.73,"#805f46");
  }
}
start("skye","Skye’s Room",[0,1.66,5.3,0,0],[-5.65,5.65,-5.1,5.65],{
  "Worktable": [1.8,1.64,1.85,-.63,-.23],
  "Window seats": [3.20,1.18,-3.11,-.26,.15],
  "Guidestone": [4.0,1.64,4.4,.76,-.11]
},[
  [-3.5,1.2,1.30,2.52], [-5.25,-3.45,-1.8,4.6],
  [1.55,2.73,-3.65,-2.42], [3.64,4.83,-3.66,-2.47], [4.49,5.38,2.92,3.9]
]);
box(0,-.16,0,12,.32,12,"#46444a");
box(0,4.57,0,12,.27,12,"#31373f");
box(-6,2.3,0,.24,4.6,12,"#444a50");
box(6,2.3,0,.24,4.6,12,"#4b535a");
box(0,2.3,6,12,4.6,.24,"#444a50");
box(0,.55,-5.6,12,1.10,.37,"#363e48");
box(0,4.22,-5.6,12,.72,.37,"#424c56");
for (const x of [-5.75,5.75]) box(x,2.45,-5.6,.5,3,.38,"#414852");
for (const x of [-3.75,0,3.75]) box(x,2.43,-5.67,.06,2.78,.14,"#8695a0");
box(0,3.84,-5.48,11.24,.028,.06,"#a7d8e0",.78);
box(0,1.14,-5.45,11.42,.09,.32,"#6f6c6a");
for (let i=0;i<18;i++) box(-5.7+i*.67,.004,0,.009,.008,12,"#37383e");
box(-.95,.016,.15,4.42,.028,3.12,"#535b69");
box(-.95,.033,.15,4.34,.005,2.99,"#465361");
box(-1.05,.9,1.9,4.35,.16,1.17,"#896345");
for (const x of [-2.99,.88]) for (const z of [1.49,2.30]) box(x,.42,z,.16,.84,.16,"#53433c");
box(-1.75,.992,1.92,.74,.027,.46,"#d8c4a5",0,.08);
for (let i=0;i<6;i++) box(-1.75,1.01,1.78+i*.044,.45,.003,.011,"#8c8b81",0,.08);
box(.17,1.01,2.0,.48,.05,.34,"#344349",0,-.09);
box(.17,1.045,2.0,.37,.01,.016,"#8dc5bf",.35,-.09);
tube(-2.81,1.005,1.59,.39,.055,.39,"#57554b");
tube(-2.81,1.23,1.59,.055,.47,.055,"#d0a067");
tube(-2.81,1.49,1.59,.42,.15,.42,"#d0a067");
tube(-2.81,1.424,1.59,.29,.025,.29,"#ffe6b3",1);
light(-2.81,1.4,1.63,"#ffd19a",1.30);
chair(-.92,.58,Math.PI,"#4b786c");
chair(2.1,-3.08,.13,"#516f71");
chair(4.25,-3.08,-.13,"#9a6955");
tube(3.19,.51,-3.3,.72,.10,.72,"#8c684b");
tube(3.19,.25,-3.3,.13,.50,.13,"#64544a");
tube(3.13,.63,-3.31,.14,.12,.14,"#c9b9a0");
guidedStone(4.95,3.41);
tube(4.95,4.33,3.41,.71,.18,.71,"#46515b");
tube(4.95,4.231,3.41,.47,.018,.47,"#d1f5ff",.85);
light(4.95,3.55,3.41,"#b5dff0",.65);
// A small brass refractor with a walnut stand.
tube(-3.65,.13,-3.61,.69,.17,.69,"#5e4639");
tube(-3.65,.67,-3.61,.19,1.0,.19,"#7a5c48");
tube(-3.65,1.16,-3.61,.42,.21,.42,"#a78658");
const scopeYaw=.29, scopePitch=-1.18;
function scopePart(offset,diameter,length,color,glow=0) {
  const offsetZ=offset*Math.sin(scopePitch);
  tube(-3.65+offsetZ*Math.sin(scopeYaw),1.48+offset*Math.cos(scopePitch),
    -3.61+offsetZ*Math.cos(scopeYaw),diameter,length,diameter,color,glow,scopeYaw,scopePitch);
}
scopePart(0,.28,1.40,"#a3835e");
scopePart(.59,.38,.27,"#cba16a");
scopePart(.742,.26,.025,"#7894a4",.24);
scopePart(-.70,.15,.25,"#6d5951");
room.walls.push([-4.05,-3.22,-4.11,-3.21]);
// A brass-framed chart opposite the books.
box(5.85,2.34,-.44,.08,1.42,2.50,"#9d7955");
box(5.798,2.34,-.44,.028,1.34,2.41,"#344355");
for(let j=0;j<38;j++){
  const starY=1.77+((j*23)%37)/33,starZ=-1.56+((j*17)%41)/18.6;
  const size=j%7===0?.043:.017;
  box(5.779,starY,starZ,.012,size,size,"#dfd4ad",.55);
}

for (let i=0;i<5;i++) {
  const y=.42+i*.52;
  box(-5.57,y,1.29,.60,.07,5.75,"#795a45");
  for(let j=0;j<19;j++) {
    if((j+i*3)%8>=5) continue;
    const colors=["#53616c","#956952","#728679","#ad9874","#504e64"];
    box(-5.56,y+.12+(j%3)*.023,-1.35+j*.28,.29,.23+(j%3)*.047,.11+(j%2)*.053,colors[(j*3+i)%5]);
  }
}
for(const z of [-1.57,4.18]) box(-5.71,1.42,z,.54,2.8,.09,"#684e41");
for(const x of [-4.4,4.4]) {
  box(x,4.40,.20,.035,.05,8.2,"#c0d6d8",.55);
  light(x,3.7,.2,"#b8d5e8",.73);
}
light(0,2.65,-4.98,"#afcbf4",2.30);
light(1.7,2.6,2.6,"#f6c79d",1.55);
light(3.7,1.75,-3.2,"#ffd4b0",.48);
let rand = 71427;
function random() { rand=(Math.imul(1664525,rand)+1013904223)>>>0; return rand/4294967296; }
for(let i=0;i<235;i++) {
  const x=(random()-.5)*48, y=random()*14-3, z=-16-random()*17;
  const side=.012+random()**5*.075;
  box(x,y,z,side,side,side,["#94abc9","#e0ebff","#b2d4db","#d9c5b4"][i%4],.77+(i%6)*.045);
}
// Low silhouettes frame the view below the stars.
for(let i=0;i<32;i++) {
  const x=(i-16)*1.7, y=-1.74+Math.sin(i*.7)*.53;
  solid("ridge",x,y,-15-i%4,4.9,2.5+(i%7)*.18,2.4,i%2?"#162539":"#1b2d43",.21,i*.31);
}
for(let i=0;i<14;i++){
  const t=i/13;
  solid("stone",-2.4+t*.93,1.06,-1.78+t*.22,.11,.09+(i%3)*.038,.10,
    ["#8bada5","#b8c5cf","#b7a7bd"][i%3],.22,i*.83);
}
box(-1.94,.98,-1.68,1.27,.05,.55,"#5c4d45");
box(-1.94,.71,-1.68,1.19,.48,.39,"#493d38");
room.walls.push([-2.63,-1.24,-2.09,-1.24]);

start("resonatorium","Resonatorium",[0,1.66,6.65,0,0],[-6.65,6.65,-6.25,7.05],{
  "Listening seats": [0,1.14,.6,0,.035],
  "Stage edge": [0,1.67,-2.75,0,.08],
  "Guidestone": [4.38,1.65,5.6,.84,-.095]
},[]);
const chairRows=[-1.1,1.0,3.1];
for(const z of chairRows) for(const x of [-3.05,-1.85,1.85,3.05]) room.walls.push([x-.49,x+.49,z-.44,z+.45]);
room.walls.push([5.07,5.98,4.13,5.09]);
box(0,-.18,0,14,.36,15,"#574541");
box(0,5.48,0,14,.28,15,"#393641");
box(0,2.7,-7.48,14,5.4,.28,"#493d42");
box(0,2.7,7.48,14,5.4,.28,"#514345");
for(const side of [-1,1]) {
  box(side*6.96,2.7,0,.2,5.4,15,"#4f4146");
  for(let i=0;i<26;i++) {
    const z=-7.11+i*.55;
    box(side*(6.77+(i%3)*.036),2.47,z,.31,4.7,.24,i%5?"#73564f":"#956f60");
  }
  box(side*6.53,.21,0,.04,.034,14.3,"#ffb178",.82);
  for(const z of [-5,0,5]) light(side*5.45,2.5,z,"#eac5b5",.71);
}
for(let i=0;i<15;i++) {
  const x=(i-7)*.68;
  box(x,2.72,-7.13,.20,4.56,.42,i%3?"#735347":"#a0775d");
  if(i%3===1) box(x,2.8,-6.898,.031,3.78,.009,"#e6af83",.71);
}
for(const x of [-4.6,-2.3,0,2.3,4.6]) box(x,5.18,0,.19,.22,14.38,"#68504a");
for(const z of [-4.6,.0,4.8]) {
  box(0,5.025,z,9.30,.04,.075,"#ffe4b7",.86);
  light(0,4.18,z,"#ffe2b6",1.35);
}
raisedFloor(0,.14,-4.97,8.5,.28,4.22,"#8f6a54");
raisedFloor(0,.038,-2.57,3.6,.076,.57,"#906b55");
box(0,.083,-2.56,3.6,.014,.025,"#efae76",.76);
box(0,.293,-2.88,8.4,.018,.026,"#efae76",.66);
box(0,.299,-5.12,4.13,.008,2.59,"#635965");
tube(0,.324,-5.11,2.05,.018,2.05,"#756978");
for(const x of [-3.45,3.45]){
  box(x,.77,-5.97,.68,.96,.55,"#4d464e");
  blockWalk(x,-5.97,.68,.55);
  for(const y of [.64,.99]) box(x,y,-5.676,.32,.22,.025,"#776975");
}
tube(0,.36,-4.78,.44,.08,.44,"#655963");
blockWalk(0,-4.78,.44,.44);
tube(0,.78,-4.78,.042,.82,.042,"#aa9490");
tube(0,1.21,-4.78,.088,.14,.088,"#baaaa6");
light(0,2.5,-4.67,"#ffe4c5",2.35);
box(0,.014,2,2.29,.028,8.22,"#65505a");
for(const x of [-1.14,1.14]) box(x,.034,1.92,.018,.009,7.81,"#946a60");
for (const z of chairRows) for(const x of [-3.05,-1.85,1.85,3.05]) chair(x,z,0,x<0?"#736675":"#896767");
guidedStone(5.52,4.6);
module.exports=rooms;
