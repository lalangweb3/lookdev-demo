// HeroCar — supercar prosedural detail (BUKAN kotak): bodi extrude profil wedge
// ber-bevel, haunch fender, kabin kaca, louver mesin, sayap, diffuser+fins,
// 4 lampu bulat, triple exhaust, roda ber-jari. Arah maju = -Z, belakang +Z.
import * as THREE from 'three';
import { Materials } from './materials.js';
import { mergeByMaterial } from './scene.js';

function profileBody(points, width, bevel=0.07){
  const s=new THREE.Shape();
  s.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i], [px,py]=points[i-1];
    s.quadraticCurveTo(px,py,(px+x)/2,(py+y)/2);
  }
  s.lineTo(points[points.length-1][0],points[points.length-1][1]);
  const g=new THREE.ExtrudeGeometry(s,{depth:width-bevel*2,bevelEnabled:true,
    bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,steps:1,curveSegments:10});
  g.translate(0,0,-(width-bevel*2)/2);
  g.rotateY(-Math.PI/2); // shape +X (belakang) -> +Z ; lebar -> X
  return g;
}
const box=(w,h,d,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z); m.rotation.set(rx,ry,rz); m.castShadow=true; return m; };
const cyl=(r1,r2,h,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,seg=20)=>{
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),mat);
  m.position.set(x,y,z); m.rotation.set(rx,ry,rz); m.castShadow=true; return m; };

const _matCache=new Map();
const sharedMat=(key,make)=>{ if(!_matCache.has(key)) _matCache.set(key,make()); return _matCache.get(key); };
function wheel(r=0.37,w=0.3){
  const g=new THREE.Group();
  const tire=new THREE.Mesh(new THREE.TorusGeometry(r-0.09,0.105,12,28),
    sharedMat('tire',()=>new THREE.MeshStandardMaterial({color:0x0c0d0f,roughness:0.92})));
  tire.castShadow=true; g.add(tire);
  const rim=cyl(r-0.13,r-0.13,w*0.7,sharedMat('rim',()=>Materials.metal(0x2a2e34)),0,0,0,Math.PI/2);
  g.add(rim);
  const spokeMat=sharedMat('spoke',()=>Materials.metal(0xb8c0c8));
  for(let i=0;i<5;i++){ const a=i/5*Math.PI*2;
    const sp=box(0.055,(r-0.12)*2,0.05,spokeMat,0,0,w*0.36,0,0,a); g.add(sp); }
  g.add(cyl(0.07,0.07,0.06,sharedMat('hub',()=>Materials.metal(0x111111)),0,0,w*0.38,Math.PI/2));
  return g; // sumbu roda = Z lokal; putar Y 90 saat pasang
}

export function createSupercar({color=0xf2b705,stripe=0x14161a,accent=0xd8232a,
  detail=true}={}){
  const car=new THREE.Group();
  const paint=Materials.heroPaint(color);
  const black=sharedMat('black',()=>new THREE.MeshStandardMaterial({color:0x101216,roughness:0.55,metalness:0.35}));
  const carbon=sharedMat('carbon',()=>new THREE.MeshStandardMaterial({color:0x171a1f,roughness:0.38,metalness:0.55}));
  const stripeMat=sharedMat('stripe'+stripe,()=>new THREE.MeshStandardMaterial({color:stripe,roughness:0.35,metalness:0.3}));
  const accentMat=sharedMat('accent'+accent,()=>Materials.emissive(accent,1.6));

  // bodi utama wedge: hidung rendah -> atap -> dek belakang landai
  const body=new THREE.Mesh(profileBody([
    [-2.32,0.30],[-2.28,0.46],[-1.75,0.60],[-1.05,0.68],[-0.45,0.86],
    [0.25,0.92],[1.05,0.90],[1.80,0.86],[2.26,0.80],[2.32,0.55],
    [2.30,0.26],[1.2,0.16],[-1.2,0.16],[-2.25,0.20]],1.94,0.075),paint);
  body.castShadow=true; body.receiveShadow=true; car.add(body);

  // kabin kaca teardrop
  const cabin=new THREE.Mesh(profileBody([
    [-1.05,0.66],[-0.62,1.02],[-0.05,1.13],[0.55,1.10],[1.05,0.94],
    [1.15,0.80],[-0.9,0.72]],1.42,0.09),sharedMat('glassDark',()=>Materials.glassDark()));
  cabin.castShadow=true; car.add(cabin);
  // pilar/atap cat di atas kaca (strip tengah)
  car.add(box(0.72,0.05,1.15,paint,0,1.225,0.28,0.03));

  // haunch fender belakang + depan (bola gepeng) — siluet berotot
  for(const sx of[-1,1]){
    const h=new THREE.Mesh(new THREE.SphereGeometry(0.62,20,14),paint);
    h.scale.set(0.42,0.62,1.25); h.position.set(sx*0.88,0.62,1.42);
    h.castShadow=true; car.add(h);
    const f=new THREE.Mesh(new THREE.SphereGeometry(0.52,18,12),paint);
    f.scale.set(0.38,0.55,1.15); f.position.set(sx*0.86,0.56,-1.48);
    f.castShadow=true; car.add(f);
    // intake samping hitam di belakang pintu
    car.add(box(0.06,0.34,0.85,black,sx*0.99,0.66,0.72,0,0,sx*0.06));
    car.add(box(0.05,0.05,0.8,accentMat,sx*1.0,0.46,0.72));
    // skirt + garis pintu
    car.add(box(0.07,0.16,2.5,carbon,sx*0.96,0.24,0.1));
    car.add(box(0.02,0.42,0.03,black,sx*0.985,0.62,-0.55,0.25));
    // spion
    car.add(box(0.2,0.05,0.05,black,sx*0.86,0.94,-0.62));
    car.add(box(0.07,0.13,0.2,paint,sx*0.99,0.97,-0.62));
  }

  // dek mesin: panel louver hitam + slat instanced
  const deck=box(1.28,0.06,1.25,paint,0,0.93,1.28,0.045); car.add(deck);
  if(detail){
    const slat=new THREE.InstancedMesh(new THREE.BoxGeometry(1.08,0.035,0.09),
      black,7); const d=new THREE.Object3D();
    for(let i=0;i<7;i++){ d.position.set(0,0.975,0.82+i*0.155);
      d.rotation.set(0.5,0,0); d.updateMatrix(); slat.setMatrixAt(i,d.matrix); }
    car.add(slat);
  }
  // strip balap ganda: atap -> dek -> fascia belakang + pinstripe merah
  for(const sx of[-1,1]){
    car.add(box(0.17,0.025,1.2,stripeMat,sx*0.19,1.26,0.28,0.03));
    car.add(box(0.17,0.025,1.35,stripeMat,sx*0.19,0.985,1.32,0.045));
    car.add(box(0.17,0.5,0.03,stripeMat,sx*0.19,0.58,2.455));
    car.add(box(0.035,0.025,2.5,accentMat,sx*0.315,1.02,0.85,0.04));
  }

  // fascia belakang hitam + grille + 4 lampu bulat
  car.add(box(1.78,0.34,0.07,paint,0,0.64,2.405));
  car.add(box(1.3,0.2,0.075,black,0,0.62,2.41));
  for(let i=0;i<3;i++) car.add(box(0.72,0.035,0.03,carbon,0,0.52+i*0.11,2.45));
  const ringMat=sharedMat('ring',()=>Materials.metal(0x3a3f46)), lampMat=sharedMat('lamp',()=>Materials.emissive(0xff2213,4.2));
  for(const sx of[-1,1]) for(const dx of[0.52,0.78]){
    car.add(cyl(0.085,0.085,0.05,ringMat,sx*dx,0.66,2.445,Math.PI/2));
    const lamp=cyl(0.064,0.064,0.055,lampMat,sx*dx,0.66,2.455,Math.PI/2);
    lamp.castShadow=false; car.add(lamp);
  }
  car.add(box(1.5,0.035,0.03,accentMat,0,0.405,2.455)); // light bar bawah

  // diffuser + fins + triple exhaust tengah
  car.add(box(1.72,0.3,0.34,carbon,0,0.22,2.38,0.18));
  if(detail) for(let i=0;i<6;i++)
    car.add(box(0.035,0.26,0.4,black,-0.68+i*0.27,0.2,2.44,0.18));
  for(const dx of[-0.17,0,0.17]){
    car.add(cyl(0.075,0.085,0.22,sharedMat('exhaust',()=>Materials.metal(0x8a929c)),dx,0.34,2.5,Math.PI/2));
    car.add(cyl(0.055,0.055,0.23,black,dx,0.34,2.51,Math.PI/2));
  }

  // sayap belakang lebar: airfoil miring + endplate + pylon
  const wing=box(2.15,0.045,0.42,carbon,0,1.24,2.18,-0.16); car.add(wing);
  car.add(box(2.15,0.03,0.1,accentMat,0,1.205,2.36,-0.16));
  for(const sx of[-1,1]){
    car.add(box(0.05,0.3,0.5,carbon,sx*1.06,1.22,2.18,-0.1));
    car.add(box(0.06,0.42,0.12,black,sx*0.42,1.02,2.12,0.25));
  }

  // depan: splitter + lampu sipit (untuk sudut 3/4)
  car.add(box(1.9,0.09,0.42,carbon,0,0.2,-2.3));
  for(const sx of[-1,1]){
    const hl=box(0.52,0.09,0.06,sharedMat('headlamp',()=>Materials.emissive(0xd8ecff,3.4)),sx*0.58,0.55,-2.3,0,sx*-0.18);
    hl.castShadow=false; car.add(hl);
  }

  // roda
  const wr=wheel(0.39,0.34), wf=wheel(0.36,0.3);
  for(const [base,x,z] of [[wr,-0.88,1.45],[wr,0.88,1.45],[wf,-0.86,-1.5],[wf,0.86,-1.5]]){
    const w=base.clone(); w.rotation.y=Math.PI/2;
    w.position.set(x,base===wr?0.39:0.36,z); car.add(w);
  }
  return mergeByMaterial(car); // ~12 draw, bukan ~90
}

// mobil traffic: profil sama, detail dikurangi, warna bebas
export function createTrafficCar(color=0x2456c8){
  const car=new THREE.Group();
  const paint=Materials.heroPaint(color);
  const black=sharedMat('black',()=>new THREE.MeshStandardMaterial({color:0x101216,roughness:0.55,metalness:0.35}));
  const body=new THREE.Mesh(profileBody([
    [-2.3,0.3],[-2.25,0.5],[-1.4,0.64],[-0.4,0.88],[0.4,0.92],
    [1.6,0.88],[2.3,0.78],[2.32,0.3],[1,0.16],[-1.4,0.16]],1.9,0.07),paint);
  body.castShadow=true; car.add(body);
  const cabin=new THREE.Mesh(profileBody([
    [-1.0,0.68],[-0.5,1.04],[0.3,1.12],[1.0,0.92],[1.1,0.8],[-0.85,0.72]],
    1.4,0.09),sharedMat('glassDark',()=>Materials.glassDark()));
  car.add(cabin);
  car.add(box(1.7,0.32,0.07,black,0,0.6,2.36));
  const lampMat=sharedMat('lamp',()=>Materials.emissive(0xff2213,4.2));
  for(const sx of[-1,1]) car.add(cyl(0.075,0.075,0.05,lampMat,sx*0.62,0.64,2.4,Math.PI/2));
  car.add(box(2.0,0.04,0.36,black,0,1.14,2.12,-0.14));
  const wr=wheel(0.37,0.32), wf=wheel(0.35,0.3);
  for(const [base,x,z] of [[wr,-0.86,1.42],[wr,0.86,1.42],[wf,-0.84,-1.48],[wf,0.84,-1.48]]){
    const w=base.clone(); w.rotation.y=Math.PI/2;
    w.position.set(x,base===wr?0.37:0.35,z); car.add(w);
  }
  return mergeByMaterial(car);
}
export function createVan(color=0x2fb7c9){
  const v=new THREE.Group();
  const paint=Materials.heroPaint(color);
  const body=new THREE.Mesh(profileBody([
    [-2.1,0.35],[-2.05,0.8],[-1.55,1.05],[-1.2,1.62],[1.9,1.66],
    [2.12,1.6],[2.12,0.3],[1,0.2],[-1.6,0.22]],1.86,0.08),paint);
  body.castShadow=true; v.add(body);
  v.add(box(1.6,0.55,0.06,sharedMat('glassDark',()=>Materials.glassDark()),0,1.28,2.1));
  for(const sx of[-1,1]){
    v.add(box(0.3,0.34,0.06,Materials.emissive(0xff2213,3),sx*0.68,0.62,2.13));
    v.add(box(0.05,0.5,2.6,sharedMat('glassDark',()=>Materials.glassDark()),sx*0.94,1.3,0.35));
  }
  for(const [x,z] of [[-0.85,1.35],[0.85,1.35],[-0.85,-1.4],[0.85,-1.4]]){
    const w=wheel(0.36,0.28); w.rotation.y=Math.PI/2; w.position.set(x,0.36,z); v.add(w);
  }
  return mergeByMaterial(v);
}
