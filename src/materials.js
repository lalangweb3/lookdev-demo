// MaterialLibrary — tekstur prosedural canvas (anti-tiling: noise 2 skala + weathering)
import * as THREE from 'three';
function canvasTex(size, draw, repeat=1){
  const c=document.createElement('canvas'); c.width=c.height=size;
  draw(c.getContext('2d'), size);
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(repeat,repeat);
  t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
const rnd=(s=>()=> (s=(s*16807)%2147483647)/2147483647)(12345);
function noise(g,s,base,spots,n=9000,aMax=0.16){
  g.fillStyle=base; g.fillRect(0,0,s,s);
  for(let i=0;i<n;i++){ g.fillStyle=spots[i%spots.length];
    g.globalAlpha=0.04+rnd()*aMax; const r=1+rnd()*3;
    g.fillRect(rnd()*s, rnd()*s, r, r); }
  g.globalAlpha=1;
}
export function asphaltTex(repeat=8){ return canvasTex(512,(g,s)=>{
  noise(g,s,'#465262',['#333c4a','#5a6678','#6b5f4c'],14000,0.2);
  g.strokeStyle='rgba(0,0,0,.35)'; for(let i=0;i<14;i++){ g.beginPath();
    let x=rnd()*s,y=rnd()*s; g.moveTo(x,y);
    for(let j=0;j<5;j++){ x+=(rnd()-.5)*90; y+=(rnd()-.5)*90; g.lineTo(x,y);} g.stroke(); }
},repeat); }
export function facadeTex(base='#8a7a68', lit=0.35){ return canvasTex(512,(g,s)=>{
  noise(g,s,base,['#6e5f4f','#9c8a74','#7d6c5a'],6000,0.14);
  const cols=6, rows=10, ww=s/cols, hh=s/rows;
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
    const on=rnd()<lit;
    g.fillStyle=on?'#ffd98a':'#232b36';
    g.globalAlpha=on?0.75+rnd()*0.25:0.92;
    g.fillRect(x*ww+ww*0.22, y*hh+hh*0.2, ww*0.56, hh*0.58);
    g.globalAlpha=0.25; g.fillStyle='#000';
    g.fillRect(x*ww+ww*0.22, y*hh+hh*0.78, ww*0.56, 3); g.globalAlpha=1;
  }
  // weathering streaks
  for(let i=0;i<40;i++){ g.fillStyle='rgba(40,32,24,.18)';
    g.fillRect(rnd()*s, rnd()*s*0.5, 2+rnd()*4, 40+rnd()*140); }
}); }
export function foliageTex(){ return canvasTex(256,(g,s)=>{
  noise(g,s,'#2e4d26',['#1d3519','#47703a','#6b9a4a','#8fae4e'],16000,0.3);
}); }
export function barkTex(){ return canvasTex(256,(g,s)=>{
  noise(g,s,'#4a3826',['#33251a','#5f4930','#6e5a3d'],5000,0.25);
  g.strokeStyle='rgba(20,12,6,.5)';
  for(let i=0;i<60;i++){ const x=rnd()*s; g.beginPath(); g.moveTo(x,0);
    g.bezierCurveTo(x+8,s*0.33,x-8,s*0.66,x+4,s); g.stroke(); }
},2); }

export const Materials = {
  road: () => new THREE.MeshStandardMaterial({ map:asphaltTex(10),
    roughness:0.55, metalness:0.0, envMapIntensity:0.5 }), // basah = reflektif
  sidewalk: () => new THREE.MeshStandardMaterial({ color:0x8d8a84, roughness:0.92 }),
  facade: (base,lit) => new THREE.MeshStandardMaterial({ map:facadeTex(base,lit),
    emissive:0xffc978, emissiveMap:facadeTex(base,lit), emissiveIntensity:0.22, roughness:0.85 }),
  foliage: () => new THREE.MeshStandardMaterial({ map:foliageTex(), roughness:0.95 }),
  bark: () => new THREE.MeshStandardMaterial({ map:barkTex(), roughness:1 }),
  heroPaint: (color=0xb02020) => new THREE.MeshPhysicalMaterial({ color,
    metalness:0.15, roughness:0.24, clearcoat:1, clearcoatRoughness:0.08, envMapIntensity:1.35 }),
  glass: () => new THREE.MeshPhysicalMaterial({ color:0x9fc4d8, metalness:0, roughness:0.08,
    transmission:0.6, transparent:true, opacity:0.75, envMapIntensity:1.6 }),
  emissive: (color=0xffb347,i=2.2) => new THREE.MeshStandardMaterial({ color:0x111111,
    emissive:color, emissiveIntensity:i, roughness:0.4 }),
  metal: (color=0x9aa2ab) => new THREE.MeshStandardMaterial({ color, metalness:0.9, roughness:0.35 }),
};

// --- malam neon basah (referensi chase-cam kota hujan) ---
export function facadeNightTex(base='#3a3f4a', lit=0.24){
  // Fasad arsitektural: pier batu, band lantai, jendela tinggi berbingkai.
  // Bukan confetti: mayoritas kaca gelap biru-abu, lit hangat jarang.
  const W=512,H=1024;
  const c=document.createElement('canvas'); c.width=W; c.height=H;
  const e=document.createElement('canvas'); e.width=W; e.height=H;
  const g=c.getContext('2d'), ge=e.getContext('2d');
  noise(g,W,base,['#2c313c','#4a4f5a','#3d3833'],5000,0.12);
  g.fillStyle=base; g.globalAlpha=0.55; g.fillRect(0,0,W,H); g.globalAlpha=1;
  ge.fillStyle='#000'; ge.fillRect(0,0,W,H);
  const cols=5, rows=13, ww=W/cols, hh=H/rows;
  for(let y=0;y<rows;y++){
    // band lantai + cornice tipis
    g.fillStyle='rgba(12,14,18,.55)'; g.fillRect(0,y*hh,W,3);
    g.fillStyle='rgba(210,190,160,.16)'; g.fillRect(0,y*hh+3,W,2);
    for(let x=0;x<cols;x++){
      const px=x*ww, py=y*hh;
      // pier vertikal batu
      g.fillStyle='rgba(215,200,175,.13)'; g.fillRect(px,py,5,hh);
      g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(px+5,py,3,hh);
      const wx=px+ww*0.24, wy=py+hh*0.14, wwid=ww*0.52, wh=hh*0.68;
      const on=rnd()<lit, warm=rnd()<0.86;
      // bingkai + ambang
      g.fillStyle='#14181f'; g.fillRect(wx-4,wy-4,wwid+8,wh+8);
      g.fillStyle='rgba(220,205,180,.28)'; g.fillRect(wx-5,wy+wh+4,wwid+10,4);
      const col=on?(warm?'#e8b878':'#b9d2de'):'#202a38';
      g.globalAlpha=on?0.88:0.96; g.fillStyle=col; g.fillRect(wx,wy,wwid,wh);
      // gradasi kaca + mullion + tirai sebagian
      const gr=g.createLinearGradient(wx,wy,wx+wwid,wy+wh);
      gr.addColorStop(0,'rgba(255,255,255,.20)'); gr.addColorStop(0.45,'rgba(255,255,255,0)');
      gr.addColorStop(1,'rgba(0,0,0,.28)'); g.globalAlpha=1; g.fillStyle=gr;
      g.fillRect(wx,wy,wwid,wh);
      if(on && rnd()<0.55){ g.fillStyle='rgba(70,45,25,.35)';
        g.fillRect(wx,wy,wwid*(0.3+rnd()*0.4),wh); }
      g.fillStyle='rgba(8,10,14,.75)';
      g.fillRect(wx+wwid/2-1,wy,2,wh); g.fillRect(wx,wy+wh*0.42,wwid,2);
      if(on){ ge.globalAlpha=0.5+rnd()*0.4; ge.fillStyle=col;
        ge.fillRect(wx,wy,wwid,wh); ge.globalAlpha=1; }
    }
  }
  // pijar etalase dari bawah + weathering vertikal halus
  const grd=g.createLinearGradient(0,H,0,H*0.55);
  grd.addColorStop(0,'rgba(255,176,102,.20)'); grd.addColorStop(1,'rgba(255,176,102,0)');
  g.fillStyle=grd; g.fillRect(0,0,W,H);
  for(let i=0;i<34;i++){ g.fillStyle='rgba(8,10,16,.16)';
    g.fillRect(rnd()*W,rnd()*H*0.5,2+rnd()*4,60+rnd()*180); }
  const mk=cv=>{ const t=new THREE.CanvasTexture(cv);
    t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(1,1.5); // jendela besar terbaca (analisa video)
    t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; };
  return { map:mk(c), emissiveMap:mk(e) };
}
export function shopfrontTex(){
  const c=document.createElement('canvas'); c.width=512; c.height=160;
  const g=c.getContext('2d');
  g.fillStyle='#191410'; g.fillRect(0,0,512,160);
  for(let i=0;i<4;i++){ const x=14+i*126;
    const gr=g.createLinearGradient(x,20,x,140);
    gr.addColorStop(0,'#ffe0ae'); gr.addColorStop(0.55,'#c98d4e'); gr.addColorStop(1,'#6e4a28');
    g.fillStyle=gr; g.fillRect(x,22,108,118);
    g.fillStyle='rgba(40,24,12,.55)';
    for(let j=0;j<5;j++) g.fillRect(x+8+j*20,86+((j*13)%22),12,54);
    g.fillStyle='#0d0f13'; g.fillRect(x+52,22,4,118); g.fillRect(x,22,108,5);
  }
  g.fillStyle='#0d0f13'; g.fillRect(0,0,512,16);
  g.fillStyle='rgba(255,210,140,.9)'; g.fillRect(0,16,512,3);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8;
  return t;
}
export function neonSignTex(color='#19e3d2'){
  return canvasTex(128,(g,s)=>{
    g.fillStyle='#0b0e14'; g.fillRect(0,0,s,s*2);
    g.strokeStyle=color; g.lineWidth=5; g.shadowColor=color; g.shadowBlur=16;
    g.strokeRect(10,10,s-20,s*2-20);
    g.lineWidth=7; g.lineCap='round';
    // glyph neon abstrak vertikal (bukan teks merek)
    for(let r=0;r<3;r++){ const y=42+r*78;
      g.beginPath(); g.moveTo(34,y); g.lineTo(94,y);
      g.moveTo(64,y-16); g.lineTo(64,y+22);
      g.moveTo(40,y+22); g.lineTo(88,y+22); g.stroke(); }
  });
}
export function roadSignTex(){
  const c=document.createElement('canvas'); c.width=256; c.height=96;
  const g=c.getContext('2d'); g.fillStyle='#1d6b4a'; g.fillRect(0,0,256,96);
  g.strokeStyle='#e8f2ec'; g.lineWidth=4; g.strokeRect(6,6,244,84);
  g.fillStyle='#e8f2ec';
  for(let i=0;i<3;i++) g.fillRect(22,22+i*24,110-(i*22),9);
  g.beginPath(); g.moveTo(196,70); g.lineTo(196,34); g.lineTo(182,48);
  g.moveTo(196,34); g.lineTo(210,48); g.lineWidth=9; g.stroke();
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
export function glowTex(){
  const c=document.createElement('canvas'); c.width=c.height=128;
  const g=c.getContext('2d');
  const gr=g.createRadialGradient(64,64,2,64,64,62);
  gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.25,'rgba(255,255,255,.45)');
  gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr; g.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(c);
}
export function streakTex(){
  const c=document.createElement('canvas'); c.width=64; c.height=256;
  const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(0.2,'rgba(255,255,255,.8)'); gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;
  for(let i=0;i<26;i++){ const x=6+rnd()*52;
    g.globalAlpha=0.25+rnd()*0.75; g.fillRect(x,rnd()*40,1.5+rnd()*3,120+rnd()*136); }
  const t=new THREE.CanvasTexture(c); return t;
}
Object.assign(Materials,{
  facadeNight:(base,lit=0.55)=>{ const t=facadeNightTex(base,lit);
    return new THREE.MeshStandardMaterial({ map:t.map, emissive:0xffffff,
      emissiveMap:t.emissiveMap, emissiveIntensity:1.15, roughness:0.5, metalness:0.06, envMapIntensity:1.45 }); },
  glassDark:()=>new THREE.MeshPhysicalMaterial({ color:0x0e1622, metalness:0.1,
    roughness:0.06, clearcoat:1, clearcoatRoughness:0.05, envMapIntensity:2.2 }),
  wetRoad:()=>{ const map=asphaltTex(1); map.repeat.set(2,30);
    const rough=asphaltTex(1); rough.repeat.set(2,30);
    // jalan basah biru-abu terang memantulkan langit+neon (bukan hitam)
    return new THREE.MeshStandardMaterial({ map, roughnessMap:rough,
      color:0xd6e2f2, roughness:0.14, metalness:0.12, envMapIntensity:1.45,
      emissive:0x2c3e5e, emissiveMap:map, emissiveIntensity:0.55 }); },
  shopfront:()=>new THREE.MeshBasicMaterial({ map:shopfrontTex() }),
  roadSign:()=>new THREE.MeshBasicMaterial({ map:roadSignTex() }),
  neon:(color)=>new THREE.MeshBasicMaterial({ map:neonSignTex(color) }),
});
