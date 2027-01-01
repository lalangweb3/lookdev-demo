// Presets universal LookDev: genre x biome x waktu. Demo mobil = 1 kombinasi uji hero,
// BUKAN batas sistem. resolvePreset() -> config render + kerangka profil 0-7.
import { LOOKDEV } from './lookdev.config.js';

export const GENRES = {
  racing:        { camera:{type:'chase',fov:58}, hero:'kendaraan', post:{bloomStrength:0.62}, features:{wetReflections:true} },
  platformer:    { camera:{type:'side',fov:50}, hero:'karakter', post:{bloomStrength:0.35,saturation:1.12}, features:{parallaxLayers:true} },
  'rpg-openworld':{ camera:{type:'third-person',fov:55}, hero:'karakter', post:{bloomStrength:0.4}, features:{dayNightCycle:true,vegetation:true} },
  'shooter-fps': { camera:{type:'first-person',fov:75}, hero:'senjata+tangan', post:{bloomStrength:0.3,contrast:1.1}, features:{muzzleFlash:true} },
  horror:        { camera:{type:'first-person',fov:68}, hero:'creature/prop', post:{bloomStrength:0.25,vignette:0.55,saturation:0.82}, features:{flashlight:true,fogDense:true} },
  'cozy-farm':   { camera:{type:'isometric',fov:40}, hero:'bangunan+karakter', post:{bloomStrength:0.3,saturation:1.18,warmth:0.06}, features:{vegetation:true} },
  puzzle:        { camera:{type:'orbit',fov:45}, hero:'objek puzzle', post:{bloomStrength:0.45}, features:{} },
  space:         { camera:{type:'third-person',fov:62}, hero:'pesawat/stasiun', post:{bloomStrength:0.7}, features:{starfield:true,nebula:true} },
  sports:        { camera:{type:'third-person',fov:55}, hero:'atlet', post:{bloomStrength:0.35}, features:{crowd:true} },
  'tower-defense':{ camera:{type:'top-down',fov:45}, hero:'menara', post:{bloomStrength:0.4}, features:{gridGlow:true} },
};
export const BIOMES = {
  'neon-city': { palette:{skyTop:0x060b18,skyHorizon:0x54402c,fog:0x141a28,accent:0xffb347,accent2:0x19e3d2}, fog:{near:14,far:105}, features:{neonSigns:true,wetReflections:true} },
  forest:      { palette:{skyTop:0x2e5a7a,skyHorizon:0xcfe0b8,fog:0x9db894,accent:0xffd98a,accent2:0x4a7a3a}, fog:{near:25,far:180}, features:{vegetation:true,godRays:true} },
  desert:      { palette:{skyTop:0x3a6a9a,skyHorizon:0xf0c890,fog:0xe0c098,accent:0xff9a4d,accent2:0x8a5a34}, fog:{near:40,far:260}, features:{heatHaze:true,dunes:true} },
  snow:        { palette:{skyTop:0x4a6a94,skyHorizon:0xe8eef4,fog:0xc8d4e2,accent:0xffb37a,accent2:0x7fb4d8}, fog:{near:20,far:160}, features:{snow:true} },
  coast:       { palette:{skyTop:0x2a7ab8,skyHorizon:0xcfeaf2,fog:0xb8d8e2,accent:0xffd98a,accent2:0x1a9ab8}, fog:{near:35,far:240}, features:{water:true} },
  dungeon:     { palette:{skyTop:0x0a0a10,skyHorizon:0x241a12,fog:0x12100e,accent:0xff8a3a,accent2:0x5a7a9a}, fog:{near:6,far:60}, features:{torchLight:true} },
  'space-station':{ palette:{skyTop:0x02040a,skyHorizon:0x0e1830,fog:0x060a14,accent:0x4fd8e8,accent2:0xff8a4d}, fog:{near:30,far:300}, features:{starfield:true} },
  village:     { palette:{skyTop:0x3a6a9a,skyHorizon:0xf2d8a8,fog:0xd8c8a8,accent:0xffa64d,accent2:0x6a9a4a}, fog:{near:30,far:200}, features:{vegetation:true} },
};
export const TIMES = {
  dawn:        { sun:{elevationDeg:10,intensity:2.2}, hemi:{intensity:0.9}, exposure:1.1, post:{warmth:0.05} },
  day:         { sun:{elevationDeg:52,intensity:3.4}, hemi:{intensity:1.3}, exposure:1.05, post:{warmth:0.0} },
  golden:      { sun:{elevationDeg:14,intensity:3.0}, hemi:{intensity:1.0}, exposure:1.14, post:{warmth:0.07,saturation:1.12} },
  dusk:        { sun:{elevationDeg:6,intensity:1.6}, hemi:{intensity:0.75}, exposure:1.1, post:{warmth:0.04} },
  night:       { sun:{elevationDeg:35,intensity:0.7}, hemi:{intensity:0.5}, exposure:1.08, post:{saturation:1.05} },
  'night-neon':{ sun:{elevationDeg:26,intensity:1.15}, hemi:{intensity:0.85}, exposure:1.06, post:{bloomStrength:0.62,bloomThreshold:0.6,saturation:1.16} },
  storm:       { sun:{elevationDeg:30,intensity:1.2}, hemi:{intensity:0.7}, exposure:1.0, post:{saturation:0.88,contrast:1.1} },
  underwater:  { sun:{elevationDeg:60,intensity:1.4}, hemi:{intensity:0.8}, exposure:1.05, post:{saturation:1.05} },
};
const ALL_FEATURES=['wetReflections','neonSigns','rain','snow','vegetation','water',
  'dayNightCycle','starfield','torchLight','flashlight','godRays','heatHaze'];
function deepMerge(base,over){
  const out=Array.isArray(base)?[...base]:{...base};
  for(const [k,v] of Object.entries(over||{})){
    out[k]=(v&&typeof v==='object'&&!Array.isArray(v)&&base?.[k])?deepMerge(base[k],v):v;
  } return out;
}
export function resolvePreset({genre='racing',biome='neon-city',time='night-neon',artStyle='stylized-realistic',targetImages=[],weather='clear',environment='outdoor'}={}){
  const g=GENRES[genre], b=BIOMES[biome], t=TIMES[time];
  if(!g||!b||!t) throw new Error(`preset tak dikenal: ${genre}/${biome}/${time}`);
  let config=deepMerge(LOOKDEV,b); config=deepMerge(config,t);
  config=deepMerge(config,{post:g.post||{}});
  // fitur: yang tak relevan genre/biome dimatikan eksplisit (aturan eksekusi 1)
  const on={...(b.features||{}),...(g.features||{})};
  const features=Object.fromEntries(ALL_FEATURES.map(f=>[f,!!on[f]]));
  // Profil LENGKAP 0-8 valid validator (kecuali targetImages wajib diisi
  // pemanggil sebelum kode — Rule 1/3, sengaja tidak dikarang).
  const profile={
    '0_renderProfile':{genre,artStyle,setting:`${biome}-${time}`,environment,
      timeOfDay:time,weather,cameraType:g.camera.type,
      camera:{...g.camera,heroFraming:'hero terbaca siluetnya'},targetImages,features},
    '1_heroAsset':{subject:g.hero,forbidPrimitiveBoxes:true,source:'procedural-detailed',
      detailChecklist:['siluet khas terbaca','detail permukaan/weathering','material PBR per peran','contact shadow+grounding']},
    '2_materials':{features:{pbr:true,clearcoat:genre==='racing',weathering:true,toonRamp:false,unlitBaked:false}},
    '3_lighting':{ibl:true,rimLight:true,features:{ibl:true,rimLight:true,fog:true,volumetricFake:!!features.godRays,planarReflection:false,cubemapReflection:true}},
    '4_environment':{biome,timeOfDay:time},
    '5_postProcessing':{bloom:{enabled:true,strength:config.post.bloomStrength??0.4},
      features:{bloom:true,colorGrading:true,vignette:(config.post.vignette??0)>0,dof:false,motionBlur:false},
      postOffTest:{required:true,everyIteration:true,mustPassWithoutPost:true}},
    '6_qualityGate':{similarity:{sideBySide:true,minScore:8},
      veto:{absolute:true,stopAndFixModule:true}},
    '7_performanceAndQuality':{targetFps:{mobile:30,pc:60},maxDrawCalls:{mobile:80,pc:200}},
    '8_pipeline':{modules:['scene','material','lighting','post','quality','qa'],
      worldScaleUnitsPerMeter:1,viewports:{desktop:'16:9',mobile:'portrait+safe-area-hud-touch'},
      assetBudget:{heroMaxTriangles:{mobile:15000,pc:50000},maxTextureSize:{mobile:1024,pc:2048},
        geometryCompression:'draco',textureCompression:'webp_or_ktx2',validateBeforeLoad:true},
      memoryDisposal:{onSceneChangeOrRestart:true},
      degradationOrder:['bloom-off','shadow-map-down','reflection-to-cubemap','pixel-ratio-down'],
      iteration:{maxModulesPerIteration:1,snapshotBeforeChange:true},
      assetManifest:{file:'asset-manifest.json',paidAssetHardStop:true},
      hardVetoChecklist:{noBoxyHeroAsset:true,silhouetteReadableInGrayscale:true,
        heroContrastClearFromBg:true,contactShadowsVisible:true,
        noCrushedBlacksOrBlownHighlights:true,passesPostOffVisualCheck:true,meetsFpsTarget:true}},
  };
  return {config,profile,genre,biome,time};
}
