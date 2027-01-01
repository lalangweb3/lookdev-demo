// Runtime config TURUNAN single-source render-pipeline.config.json (SOP Rule:
// satu sumber). Proyek baru: salin config JSON itu, panggil
// applyPipelineConfig(json) sebelum modul lain; jangan edit angka di dua tempat.
export function applyPipelineConfig(json){
  const l=json?.['3_lighting']||{}, post=json?.['5_postProcessing']||{},
        perf=json?.['7_performanceAndQuality']||{};
  if(l.exposure) LOOKDEV.exposure=l.exposure;
  if(l.fog) LOOKDEV.fog={...l.fog};
  if(post.bloom) { LOOKDEV.post.bloomStrength=post.bloom.strength??LOOKDEV.post.bloomStrength;
    LOOKDEV.post.bloomThreshold=post.bloom.threshold??LOOKDEV.post.bloomThreshold; }
  if(post.grading) Object.assign(LOOKDEV.post,post.grading);
  if(perf.targetFps){ LOOKDEV.targets.mobileFps=perf.targetFps.mobile;
    LOOKDEV.targets.pcFps=perf.targetFps.pc; }
  if(perf.maxDrawCalls){ LOOKDEV.targets.maxDrawCallsMobile=perf.maxDrawCalls.mobile;
    LOOKDEV.targets.maxDrawCallsPc=perf.maxDrawCalls.pc; }
  return LOOKDEV;
}
export const LOOKDEV = {
  palette: { skyTop:0x16263f, skyHorizon:0x9a6a3e, fog:0x2a3448, sun:0xffd2a0,
             ground:0x3a3f46, accent:0xffb347, accent2:0x4fd8e8 },
  sun: { elevationDeg:26, azimuthDeg:-38, intensity:1.55, shadowMap:2048, shadowCam:95 },
  hemi: { sky:0x4a6a9a, ground:0x4a3420, intensity:1.4 },
  fog: { near:18, far:138 },
  exposure: 1.38,
  post: { bloomStrength:0.48, bloomThreshold:0.52, vignette:0.26,
          saturation:1.1, contrast:1.04, warmth:0.05 },
  quality: { // tier: pixelRatio, shadow, post, density (instancing), planar
    low:    { pixelRatio:1.0,  shadow:1024, post:false, density:0.45, planar:false },
    medium: { pixelRatio:1.5,  shadow:2048, post:true,  density:0.75, planar:false },
    high:   { pixelRatio:2.0,  shadow:2048, post:true,  density:1.0,  planar:true  },
    ultra:  { pixelRatio:2.0,  shadow:4096, post:true,  density:1.0,  planar:true  },
  },
  targets: { mobileFps:30, pcFps:60, maxDrawCallsMobile:80, maxDrawCallsPc:200 },
};
export const isMobile = () => matchMedia('(pointer:coarse)').matches || innerWidth < 820;
export const defaultTier = () => isMobile() ? 'medium' : 'high';
