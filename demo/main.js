// LookDev Demo v2 — malam neon jalan basah, chase-cam supercar kuning.
// Target kemiripan: video referensi Yoga (wet neon city, hero kuning).
import * as THREE from 'three';
import { LOOKDEV } from '../src/lookdev.config.js';
import { Materials, glowTex, streakTex } from '../src/materials.js';
import { createLighting, setupRenderer, applyEnvironment } from '../src/lighting.js';
import { PostStack } from '../src/post.js';
import { QualityManager } from '../src/quality.js';
import { instanced, contactShadow, ParticlePool, mergeByMaterial } from '../src/scene.js';
import { createSupercar, createTrafficCar, createVan } from '../src/hero-car.js';

const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
document.body.appendChild(renderer.domElement);
setupRenderer(renderer,LOOKDEV);
renderer.info.autoReset=false;
const scene=new THREE.Scene();
applyEnvironment(renderer,scene);           // IBL neon — wajib, bukan opsional
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,0.1,500);
Object.assign(LOOKDEV.palette,{skyTop:0x0d1b33,skyHorizon:0x2e4a68,fog:0x1a2942});
LOOKDEV.exposure=1.22; LOOKDEV.post.warmth=0; LOOKDEV.post.saturation=1.03;
renderer.toneMappingExposure=LOOKDEV.exposure;
const lighting=createLighting(scene,LOOKDEV);
lighting.sun.position.set(-30,42,-55);      // key hangat dari depan-kiri atas

const world=new THREE.Group(); scene.add(world);   // yang scroll (kecepatan)
const SCROLL=26, LOOP=180;

// jalan basah reflektif + trotoar + marka
const roadMat=Materials.wetRoad(); roadMat.transparent=true; roadMat.opacity=0.86;
const road=new THREE.Mesh(new THREE.PlaneGeometry(13.4,LOOP),roadMat);
road.rotation.x=-Math.PI/2; road.position.z=-LOOP/2+4; road.receiveShadow=true; road.renderOrder=1;
scene.add(road);
for(const sx of[-1,1]){
  const walk=new THREE.Mesh(new THREE.BoxGeometry(3.4,0.22,LOOP+40),
    new THREE.MeshStandardMaterial({color:0x2b323d,roughness:0.38,metalness:0.05,envMapIntensity:0.5}));
  walk.position.set(sx*8.4,0.11,-LOOP/2+30); walk.receiveShadow=true; scene.add(walk);
  const edge=new THREE.Mesh(new THREE.PlaneGeometry(0.14,LOOP),
    new THREE.MeshStandardMaterial({color:0x9aa6b4,roughness:0.35,emissive:0x11161c,emissiveIntensity:0.1}));
  edge.rotation.x=-Math.PI/2; edge.position.set(sx*6.15,0.02,-LOOP/2+2); scene.add(edge);
}
const dashMat=new THREE.MeshStandardMaterial({color:0x646e78,roughness:0.4,
  emissive:0x000000,emissiveIntensity:0});
const dashes=[];
for(let z=14;z>-LOOP;z-=7) for(const x of[-2.2,2.2]) dashes.push({p:[x,0.02,z],r:[-Math.PI/2,0,0]});
world.add(instanced(new THREE.PlaneGeometry(0.13,2.6),dashMat,dashes,{shadow:false}));

// gedung rapat dua sisi, fasad malam jendela menyala (3 varian instanced)
const bases=['#46536a','#554c42','#3d4c60'];
const mirrorSrc=[]; // mesh yang dicerminkan di bawah jalan basah
bases.forEach((base,v)=>{
  const t=[];
  for(let i=0;i<22;i++){ const side=i%2?1:-1;
    const z=16-Math.floor(i/2)*(LOOP/11)-v*5.5;
    const h=17+((i*11+v*17)%26), w=10+((i*7+v)%5);
    t.push({p:[side*(9.7+w/2),h/2,z],s:[w,h,13]}); } // dinding jalan sejajar
  const m=instanced(new THREE.BoxGeometry(1,1,1),Materials.facadeNight(base,0.20+v*0.03),t,{shadow:false});
  world.add(m); mirrorSrc.push(m);
});
// etalase lantai dasar menyala
const shopGlow=[];
for(let z=10;z>-LOOP;z-=15) for(const sx of[-1,1])
  shopGlow.push({p:[sx*9.55,1.55,z],r:[0,sx>0?-Math.PI/2:Math.PI/2,0],
    c:[0xffffff,0xd8e6ee,0xffe2c0][Math.abs(z/15)%3|0]});
const shopMesh=instanced(new THREE.PlaneGeometry(14.5,3.1),
  Materials.shopfront(),shopGlow,{shadow:false});
world.add(shopMesh); mirrorSrc.push(shopMesh);
// awning + cornice etalase instanced (kedalaman lantai dasar)
const awnings=[];
for(let z=10;z>-LOOP;z-=15) for(const sx of[-1,1])
  awnings.push({p:[sx*9.05,2.72,z],r:[0,0,sx*0.32],c:[0x5a2e28,0x23404a,0x4a3a20][Math.abs(z/15)%3|0]});
world.add(instanced(new THREE.BoxGeometry(1.5,0.09,11),
  new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.8}),awnings,{shadow:false}));

// papan neon vertikal + glow sprite + streak pantulan di aspal
const glow=glowTex(), streak=streakTex();
const neonCols=['#19e3d2','#ff3b30','#ffb35c','#ff5fa2'];
const streakSets={};
function addStreak(x,z,color,w=1.1,len=9,op=0.5){
  const key=color; op=0.32;
  (streakSets[key]??={color,op,list:[]}).list.push(
    {p:[x,0.035,z+len/2],r:[-Math.PI/2,0,Math.PI],s:[w,len,1]});
}
function flushStreaks(){
  for(const {color,op,list} of Object.values(streakSets)){
    const m=instanced(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
      map:streak,color,transparent:true,opacity:op,
      blending:THREE.AdditiveBlending,depthWrite:false}),list,{shadow:false});
    m.renderOrder=2; world.add(m);
  }
}
const glowPlanes=[];
const signList=[];
for(let i=0;i<16;i++){
  const sx=i%2?1:-1, z=4-i*11.5, col=neonCols[i%4];
  signList.push({p:[sx*9.35,5.6,z],r:[0,sx>0?-0.42:0.42,0],c:new THREE.Color(col).getHex()});
  addStreak(sx*6.4,z,new THREE.Color(col).getHex(),1.15,12,0.55);
}
const signMesh=instanced(new THREE.PlaneGeometry(1.2,4.8),Materials.neon('#ffffff'),signList,{shadow:false});
world.add(signMesh); mirrorSrc.push(signMesh);

// lampu jalan: tiang+lengan instanced, bola+glow, cone volumetrik, streak
const lampPos=[];
for(let z=10;z>-LOOP;z-=18) for(const sx of[-1,1]) lampPos.push([sx*7.1,z+(sx>0?9:0)]);
world.add(instanced(new THREE.CylinderGeometry(0.06,0.09,6.4,6),
  Materials.metal(0x2c3138),lampPos.map(p=>({p:[p[0],3.2,p[1]]})),{shadow:false}));
world.add(instanced(new THREE.BoxGeometry(1.7,0.07,0.07),
  Materials.metal(0x2c3138),lampPos.map(p=>({p:[p[0]*0.9,6.35,p[1]]})),{shadow:false}));
const bulbMesh=instanced(new THREE.SphereGeometry(0.19,12,10),
  Materials.emissive(0xffc978,4.5),lampPos.map(p=>({p:[p[0]*0.8,6.3,p[1]]})),{shadow:false});
world.add(bulbMesh); mirrorSrc.push(bulbMesh);
for(const [x,z] of lampPos){
  glowPlanes.push({p:[x*0.8,6.3,z],s:[2.5,2.5,1],c:0xffb35c});
  addStreak(x*0.78,z,0xffa64d,1.2,13,0.65);
}
const coneMat=new THREE.MeshBasicMaterial({color:0xffc978,transparent:true,opacity:0.018,
  blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
// cone volumetrik dimatikan: hemat draw, bloom cukup

const vista=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xffb35c,
  transparent:true,opacity:0.45,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
vista.scale.set(95,38,1); vista.position.set(0,10,-125); vista.material.opacity=0.28; scene.add(vista);
const skyline=[];
for(let i=0;i<9;i++){ const h=20+((i*13)%22);
  skyline.push({p:[-24+i*6,h/2,-116-((i*7)%12)],s:[5.6,h,7]}); }
scene.add(instanced(new THREE.BoxGeometry(1,1,1),
  Materials.facadeNight('#3d4a63',0.5),skyline,{shadow:false}));
for(const [x,h] of [[-16,30],[16,34]]){
  const b=new THREE.Mesh(new THREE.BoxGeometry(15,h,8),Materials.facadeNight('#46536a',0.45));
  b.position.set(x,h/2,-136); scene.add(b);
}
const gantry=[];
for(const z of[-58,-112]){ gantry.push({p:[0,7.4,z],s:[19,0.35,0.35]});
  for(const sx of[-1,1]) gantry.push({p:[sx*9.2,3.7,z],s:[0.32,7.4,0.32]}); }
world.add(instanced(new THREE.BoxGeometry(1,1,1),Materials.metal(0x39424e),gantry,{shadow:false}));
const roadSigns=[];
for(const z of[-58,-112]) for(const x of[-4.5,3.8])
  roadSigns.push({p:[x,6.2,z-0.25]});
world.add(instanced(new THREE.PlaneGeometry(3.6,1.3),
  Materials.roadSign(),roadSigns,{shadow:false}));
flushStreaks();
// Pantulan planar nyata (mobile): geometri dicerminkan di bawah jalan
// semi-transparan — bukan streak palsu. Sync scroll di loop.
const mirror=new THREE.Group(); mirror.scale.y=-1; scene.add(mirror);
for(const m of mirrorSrc.slice(3,4)){ const c=m.clone(); c.castShadow=false;
  if(c.material) c.material.side=THREE.DoubleSide; mirror.add(c); }
// pool cahaya lampu+etalase di aspal basah (instanced, 1 draw)
const pools=[];
for(const [x,z] of lampPos) pools.push({p:[x*0.72,0.025,z+2],r:[-Math.PI/2,0,0],s:[3.4,8,1]});
for(let z=4;z>-LOOP;z-=15) for(const sx of[-1,1])
  pools.push({p:[sx*7.6,0.025,z],r:[-Math.PI/2,0,0],s:[2.6,12,1]});
const poolMesh=instanced(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map:glow,color:0xffa64d,transparent:true,opacity:0.11,
  blending:THREE.AdditiveBlending,depthWrite:false}),pools,{shadow:false});
poolMesh.renderOrder=2; world.add(poolMesh);
const glowMesh=instanced(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map:glow,transparent:true,opacity:0.2,blending:THREE.AdditiveBlending,depthWrite:false}),
  glowPlanes,{shadow:false});
glowMesh.renderOrder=3; // tidak ditambah: hemat draw, bloom cukup
// Ribbon pantulan: streak vertikal jendela/neon/lampu di aspal basah,
// memanjang ke kamera seperti planar reflection referensi. 1 draw instanced.
function reflectionTex(){
  const c=document.createElement('canvas'); c.width=256; c.height=512;
  const g=c.getContext('2d'); g.clearRect(0,0,256,512);
  const cols=['255,176,92','255,210,140','120,180,220','150,190,255'];
  let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<340;i++){
    const x=rnd()*256, y=rnd()*512, len=26+rnd()*130, w=1.5+rnd()*5;
    const col=cols[(rnd()*cols.length)|0];
    const gr=g.createLinearGradient(0,y,0,y+len);
    gr.addColorStop(0,`rgba(${col},${0.4+rnd()*0.6})`);
    gr.addColorStop(1,`rgba(${col},0)`);
    g.fillStyle=gr; g.fillRect(x,y,w,len);
  }
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(1,7); return t;
}
const ribbons=[];
for(const sx of[-1,1]) ribbons.push({p:[sx*4.55,0.03,-LOOP/2+6],r:[-Math.PI/2,0,0],s:[3.9,LOOP,1]});
ribbons.push({p:[0,0.028,-LOOP/2+6],r:[-Math.PI/2,0,0],s:[7.2,LOOP,1],c:0xaebdd4});
const ribbonMesh=instanced(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map:reflectionTex(),transparent:true,opacity:0.14,
  blending:THREE.AdditiveBlending,depthWrite:false}),ribbons,{shadow:false});
ribbonMesh.renderOrder=2; world.add(ribbonMesh);
// hero supercar kuning — pusat frame bawah, chase-cam
const hero=mergeByMaterial(createSupercar({color:0xf2b705}));
hero.position.set(0,0,0); hero.scale.setScalar(1.02); hero.traverse(o=>{o.castShadow=false;}); scene.add(hero); // contact shadow saja: hemat shadow draw
const heroShadow=contactShadow(2.2,0.65); heroShadow.scale.set(1,1.9,1);
heroShadow.position.set(0,0.015,0.2); scene.add(heroShadow);
// pantulan lampu belakang + bodi di aspal basah
const tailStreak=(x,color,w,len,op)=>{
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,len),new THREE.MeshBasicMaterial({
    map:streak,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.rotation.x=-Math.PI/2; m.rotation.z=Math.PI;
  m.position.set(x,0.04,2.4+len/2); m.renderOrder=3; scene.add(m); };
tailStreak(-0.65,0xff2a18,0.5,6.5,0.55); tailStreak(0.65,0xff2a18,0.5,6.5,0.55);
tailStreak(0,0xffb705,1.6,5,0.18);
const reflMat=new THREE.MeshBasicMaterial({color:0xd88a3a,transparent:true,
  opacity:0.07,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending});
const heroReflRaw=hero.clone(true);
heroReflRaw.traverse(o=>{ if(o.isMesh){ o.castShadow=false; o.receiveShadow=false;
  o.material=reflMat; }});
const heroRefl=mergeByMaterial(heroReflRaw);
heroRefl.scale.set(1,-0.5,1.35); heroRefl.position.set(0,0.03,-0.4);
heroRefl.renderOrder=2; scene.add(heroRefl);
// cahaya lokal hero: hangat atas + merah belakang + teal samping
const heroKey=new THREE.PointLight(0xffc98a,5.5,22,1.7); heroKey.position.set(-4,7,-4); scene.add(heroKey);
const tailLight=new THREE.PointLight(0xff2a18,1.8,11,1.9); tailLight.position.set(0,0.8,3.4); scene.add(tailLight);
const neonSide=new THREE.PointLight(0x2fb7c9,6,20,1.9); neonSide.position.set(8,5,-6); scene.add(neonSide);

// traffic: biru kiri depan, van teal kanan, polisi putih jauh
const traffic=[];
const tBlue=mergeByMaterial(createTrafficCar(0x2b63ff)); tBlue.position.set(-3.5,0,-18); scene.add(tBlue);
const tVan=mergeByMaterial(createVan(0x35c8bd)); tVan.position.set(3.7,0,-26); scene.add(tVan);
const tRed=mergeByMaterial(createTrafficCar(0xe8edf4)); tRed.position.set(3.6,0,-12.5); tRed.rotation.y=0.03; scene.add(tRed);
traffic.push([tBlue,0.32],[tVan,0.45],[tRed,0.22]);
for(const [car] of traffic){
  car.traverse(o=>{o.castShadow=false;});
  const s=contactShadow(2,0.55); s.scale.set(1,1.8,1);
  s.position.set(car.position.x,0.015,car.position.z); scene.add(s); car.userData.shadow=s;
}

// hujan halus + kabut partikel
const rain=new ParticlePool(700,{color:0xbcd4e8,size:0.032,area:[24,12,54],opacity:0.3});
rain.points.position.z=-27; scene.add(rain.points);

const post=new PostStack(renderer,LOOKDEV);
const quality=new QualityManager(renderer,{post,lighting,
  onDensity:d=>rain.setDensity(d)});
post.resize(renderer.domElement.width,renderer.domElement.height);
const tiersEl=document.getElementById('tiers');
for(const t of ['low','medium','high','ultra']){
  const b=document.createElement('button'); b.textContent=t; b.dataset.t=t;
  b.onclick=()=>quality.setManual(t); tiersEl.appendChild(b);
}
const mark=()=>tiersEl.querySelectorAll('button')
  .forEach(b=>b.classList.toggle('on',b.dataset.t===quality.tier));
addEventListener('lookdev-tier',mark); mark();
let postOn=true;
document.getElementById('postBtn').onclick=e=>{
  postOn=!postOn; post.enabled=postOn;
  e.target.textContent='Post: '+(postOn?'ON':'OFF'); };
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  post.resize(renderer.domElement.width,renderer.domElement.height);
});

const statsEl=document.getElementById('stats');
const speedEl=document.getElementById('speed');
let last=performance.now(), t=0, hudT=0, scroll=0;
const params=new URLSearchParams(location.search);
const QA=params.has('qa');
if(params.get('post')==='off'){ post.enabled=false; postOn=false; }
if(params.has('gray')) renderer.domElement.style.filter='grayscale(1)';
if(QA){ quality.setManual(innerWidth<innerHeight?'medium':'high');
  renderer.setPixelRatio(1); post.resize(innerWidth,innerHeight); t=2.4; scroll=24; }
window.__lookdev={renderer,scene,camera,quality,post,hero};
let qaFrames=0;
function loop(now){
  if(QA && ++qaFrames>5) return;
  requestAnimationFrame(loop);
  const dt=QA?16.7:Math.max(0.1,Math.min(now-last,100)); last=now; if(!QA)t+=dt/1000;
  quality.update(dt);
  if(!QA)scroll=(scroll+SCROLL*dt/1000)%LOOP;
  world.position.z=scroll; mirror.position.z=scroll;               // kota mengalir ke kamera, loop mulus
  const portrait=innerWidth<innerHeight;
  camera.fov=portrait?62:54; camera.updateProjectionMatrix();
  camera.position.set(Math.sin(t*0.35)*0.35,portrait?3.0:2.7,portrait?10.2:9.4);
  camera.lookAt(0,0.8,-12);
  hero.position.x=Math.sin(t*0.35)*0.22;
  hero.position.y=Math.abs(Math.sin(t*17))*0.012;
  hero.rotation.z=Math.sin(t*0.35+0.4)*0.012;
  hero.rotation.y=-Math.sin(t*0.35)*0.03;
  for(const [car,rel] of traffic){
    if(!QA)car.position.z+=SCROLL*rel*dt/1000;
    if(car.position.z>16) car.position.z-=95;
    car.userData.shadow.position.z=car.position.z;
  }
  rain.update(t);
  rain.points.position.y=-((t*7)%13)+6;
  renderer.info.reset();
  post.render(scene,camera);
  if(QA||now-hudT>400){ hudT=now; const s=quality.stats();
    const info=renderer.info.render;
    statsEl.textContent=`${quality.tier} · ${s.fps} FPS · p95 ${s.p95Ms}ms · draw ${info.calls} · tris ${(info.triangles/1000).toFixed(1)}k`;
    if(speedEl) speedEl.innerHTML=`${196+Math.round(Math.sin(t*0.6)*12)} <small>km/h</small>`;
    window.__lookdevStats={tier:quality.tier,fpsAvg:s.fps,frameTimeMs:s.avgMs,p95Ms:s.p95Ms,
      drawCalls:info.calls,triangles:info.triangles,
      memoryEstimateMB:Math.round((renderer.info.memory.geometries*0.2+renderer.info.memory.textures*2)*10)/10,
      geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};
  }
}
requestAnimationFrame(loop);
