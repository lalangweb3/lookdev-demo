// LightingRig — matahari→langit→exposure→haze; 1 shadow light saja.
import * as THREE from 'three';
export function skyDome(cfg){
  const geo=new THREE.SphereGeometry(600,24,12);
  const mat=new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false,
    uniforms:{ top:{value:new THREE.Color(cfg.palette.skyTop)},
               hor:{value:new THREE.Color(cfg.palette.skyHorizon)} },
    vertexShader:`varying vec3 vP; void main(){ vP=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vP; uniform vec3 top,hor;
      void main(){ float h=clamp(normalize(vP).y*1.6+0.12,0.,1.);
        gl_FragColor=vec4(mix(hor,top,pow(h,0.75)),1.);}`});
  return new THREE.Mesh(geo,mat);
}
export function createLighting(scene, cfg){
  scene.fog=new THREE.Fog(cfg.palette.fog, cfg.fog.near, cfg.fog.far);
  scene.add(skyDome(cfg));
  const hemi=new THREE.HemisphereLight(cfg.hemi.sky, cfg.hemi.ground, cfg.hemi.intensity);
  scene.add(hemi);
  const sun=new THREE.DirectionalLight(cfg.palette.sun, cfg.sun.intensity);
  const el=THREE.MathUtils.degToRad(cfg.sun.elevationDeg),
        az=THREE.MathUtils.degToRad(cfg.sun.azimuthDeg);
  sun.position.set(Math.cos(el)*Math.sin(az), Math.sin(el), Math.cos(el)*Math.cos(az))
     .multiplyScalar(120);
  sun.castShadow=true;
  sun.shadow.mapSize.set(cfg.sun.shadowMap, cfg.sun.shadowMap);
  const c=cfg.sun.shadowCam;
  Object.assign(sun.shadow.camera,{left:-c,right:c,top:c,bottom:-c,near:10,far:300});
  sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.02; sun.shadow.radius=4;
  scene.add(sun); scene.add(sun.target);
  // rim/fill dingin dari belakang — pisahkan siluet dari latar
  const rim=new THREE.DirectionalLight(0x7fb4ff,0.85);
  rim.position.set(-40,30,-60); scene.add(rim);
  return { sun, hemi, rim,
    setShadowSize(px){ sun.shadow.mapSize.set(px,px);
      if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } } };
}
export function setupRenderer(renderer, cfg){
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=cfg.exposure;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
}

// IBL prosedural: env scene kecil (langit gelap + strip neon hangat/dingin)
// -> PMREM. Tanpa ini clearcoat/kaca/jalan basah mati (veto lighting jelek).
export function applyEnvironment(renderer, scene){
  const env=new THREE.Scene();
  env.background=new THREE.Color(0x0a101e);
  const strip=(color,i,x,y,z,w,h)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(i)}));
    m.position.set(x,y,z); m.lookAt(0,0,0); env.add(m); };
  strip(0xffb35c,3.6,-14,7,-6,20,5);   // neon/lampu hangat kiri
  strip(0x19e3d2,1.5,15,5,-2,14,4);    // neon teal kanan
  strip(0xff3b30,1.4,0,3,16,16,3);     // pantulan lampu belakang
  strip(0x8fb8ff,1.9,0,16,0,26,10);  // langit malam
  strip(0xffd9a0,3.2,4,6,-16,18,4);    // cahaya kota depan
  const pm=new THREE.PMREMGenerator(renderer);
  scene.environment=pm.fromScene(env,0.06).texture;
  pm.dispose();
}
