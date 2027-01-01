// SceneAssembly — instancing 3 lapis (fg/mg/bg), grounding y=0, contact shadow.
// SOP Rule 4: disposeScene wajib tiap pindah scene/restart (anti leak/OOM).
import * as THREE from 'three';
export function disposeScene(root,extras=[]){
  for(const x of extras){ x?.dispose?.(); } // render target/post/env di luar tree
  root?.traverse?.((o)=>{
    o.skeleton?.dispose?.();
    o.geometry?.dispose?.();
    const mats=Array.isArray(o.material)?o.material:(o.material?[o.material]:[]);
    for(const m of mats){
      for(const v of Object.values(m)) if(v?.isTexture) v.dispose();
      m.dispose?.();
    }
    if(o.isWebGLRenderTarget) o.dispose?.();
  });
}
const dummy=new THREE.Object3D();
export function instanced(geo, mat, transforms, {shadow=true}={}){
  const m=new THREE.InstancedMesh(geo,mat,transforms.length);
  transforms.forEach((t,i)=>{
    dummy.position.set(...(t.p||[0,0,0]));
    dummy.rotation.set(...(t.r||[0,0,0]));
    dummy.scale.set(...(t.s||[1,1,1]));
    dummy.updateMatrix(); m.setMatrixAt(i,dummy.matrix);
    if(t.c) m.setColorAt(i,new THREE.Color(t.c));
  });
  m.castShadow=shadow; m.receiveShadow=true; m.instanceMatrix.needsUpdate=true;
  return m;
}
export function contactShadow(radius=1, opacity=0.42){
  const c=document.createElement('canvas'); c.width=c.height=128;
  const g=c.getContext('2d');
  const gr=g.createRadialGradient(64,64,4,64,64,62);
  gr.addColorStop(0,'rgba(0,0,0,0.85)'); gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr; g.fillRect(0,0,128,128);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(radius*2,radius*2),
    new THREE.MeshBasicMaterial({ map:new THREE.CanvasTexture(c),
      transparent:true, opacity, depthWrite:false }));
  m.rotation.x=-Math.PI/2; m.position.y=0.02; m.renderOrder=1; return m;
}
// partikel pool tetap (debu/daun/kunang) — tanpa alokasi per frame
export class ParticlePool{
  constructor(n=300,{color=0xffd9a0,size=0.06,area=[40,8,80],opacity=0.55}={}){
    this.n=n; this.area=area;
    this.pos=new Float32Array(n*3); this.seed=new Float32Array(n);
    for(let i=0;i<n;i++){ this.pos.set([(Math.random()-.5)*area[0],
      Math.random()*area[1],(Math.random()-.5)*area[2]],i*3);
      this.seed[i]=Math.random()*100; }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(this.pos,3));
    this.points=new THREE.Points(geo,new THREE.PointsMaterial({ color,size,
      transparent:true,opacity,depthWrite:false,
      blending:THREE.AdditiveBlending }));
  }
  update(t){
    for(let i=0;i<this.n;i++){
      this.pos[i*3+1]+=Math.sin(t*0.7+this.seed[i])*0.0016;
      this.pos[i*3]+=Math.cos(t*0.4+this.seed[i])*0.0022;
    }
    this.points.geometry.attributes.position.needsUpdate=true;
  }
  setDensity(d){ this.points.geometry.setDrawRange(0,Math.floor(this.n*d)); }
}

// Gabung mesh per material -> draw calls runtuh (hero detail tetap).
export function mergeByMaterial(group){
  group.updateMatrixWorld(true);
  const byMat=new Map();
  group.traverse(o=>{
    if(!o.isMesh) return;
    let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    g=g.clone(); g.applyMatrix4(o.matrixWorld);
    for(const k of Object.keys(g.attributes))
      if(!['position','normal','uv'].includes(k)) g.deleteAttribute(k);
    if(!g.attributes.uv) g.setAttribute('uv',
      new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    if(!byMat.has(o.material)) byMat.set(o.material,[]);
    byMat.get(o.material).push(g);
  });
  const out=new THREE.Group();
  for(const [mat,geos] of byMat){
    let total=0; geos.forEach(g=>total+=g.attributes.position.count);
    const pos=new Float32Array(total*3),nor=new Float32Array(total*3),uv=new Float32Array(total*2);
    let o3=0,o2=0;
    for(const g of geos){
      pos.set(g.attributes.position.array,o3);
      nor.set(g.attributes.normal.array,o3);
      uv.set(g.attributes.uv.array,o2);
      o3+=g.attributes.position.count*3; o2+=g.attributes.position.count*2;
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    const m=new THREE.Mesh(geo,mat); m.castShadow=true; m.receiveShadow=true;
    out.add(m);
  }
  return out;
}
