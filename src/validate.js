// Validator LookDev 0-7 + SOP Adaptive Rendering Pipeline 9 rules
// (RENDER_PIPELINE_SOP.md, Yoga 31 Des 2026). Tanpa dependensi.
// 1) 0_renderProfile diisi sebelum kode, fitur tak relevan = false eksplisit.
// 2) Post-off test tiap iterasi; bloom/grading dilarang menutupi kekurangan.
// 3) Veto mutlak pass/fail side-by-side targetImages: FAIL = stop, perbaiki modul.
const SECTIONS=['0_renderProfile','1_heroAsset','2_materials','3_lighting',
  '4_environment','5_postProcessing','6_qualityGate','7_performanceAndQuality'];
export function validateLookDev(p){
  const errors=[], vetoes=[];
  const err=(m)=>errors.push(m), veto=(m)=>vetoes.push(m);
  if(!p||typeof p!=='object') return {pass:false,errors:['profil bukan objek'],vetoes:[]};
  for(const s of SECTIONS) if(!p[s]) err(`section hilang: ${s}`);
  const r=p['0_renderProfile']||{};
  for(const k of ['genre','artStyle','setting','environment','timeOfDay','weather','cameraType']) if(!r[k]) err(`0_renderProfile.${k} kosong (isi sebelum kode)`);
  if(!r.camera?.type||!r.camera?.fov) err('0_renderProfile.camera.type/fov kosong');
  if(!Array.isArray(r.targetImages)||!r.targetImages.length) err('0_renderProfile.targetImages kosong (gate side-by-side mustahil)');
  if(!r.features||typeof r.features!=='object') err('0_renderProfile.features hilang');
  else for(const [k,v] of Object.entries(r.features))
    if(typeof v!=='boolean') err(`features.${k} harus boolean eksplisit (tak relevan=false)`);
  for(const sec of ['2_materials','3_lighting','5_postProcessing']){
    const f=p[sec]?.features;
    if(!f||typeof f!=='object'||!Object.keys(f).length) err(`${sec}.features hilang (toggle eksplisit Rule 1)`);
    else for(const [k,v] of Object.entries(f)) if(typeof v!=='boolean') err(`${sec}.features.${k} harus boolean`);
  }
  const hero=p['1_heroAsset']||{};
  if(hero.forbidPrimitiveBoxes!==true) veto('hero forbidPrimitiveBoxes != true (mobil/hero kotak)');
  if(!hero.subject) err('1_heroAsset.subject kosong');
  if(!Array.isArray(hero.detailChecklist)||hero.detailChecklist.length<4) err('1_heroAsset.detailChecklist <4');
  const light=p['3_lighting']||{};
  if(light.ibl!==true) veto('lighting tanpa IBL (material mati/lighting jelek)');
  if(light.rimLight!==true) veto('lighting tanpa rim (siluet tenggelam)');
  const post=p['5_postProcessing']||{};
  const po=post.postOffTest||{};
  if(po.required!==true||po.everyIteration!==true||po.mustPassWithoutPost!==true)
    veto('post-off test tidak wajib tiap iterasi (bloom/grading menutupi)');
  if((post.bloom?.strength??0)>1) veto('bloom strength >1 (highlight meledak)');
  const gate=p['6_qualityGate']||{};
  if(gate.similarity?.sideBySide!==true) veto('gate bukan side-by-side targetImages');
  if((gate.similarity?.minScore??0)<8) veto('gate minScore <8 (klaim mirip murah)');
  if(gate.veto?.absolute!==true||gate.veto?.stopAndFixModule!==true)
    veto('veto tidak mutlak/stop-and-fix-module');
  const perf=p['7_performanceAndQuality']||{};
  if((perf.maxDrawCalls?.mobile??999)>80) err('maxDrawCalls.mobile >80');
  if((perf.maxDrawCalls?.pc??999)>200) err('maxDrawCalls.pc >200 (SOP Rule 6)');
  if((perf.targetFps?.mobile??0)<30||(perf.targetFps?.pc??0)<60)
    err('targetFps <30 mobile/60 pc (SOP Rule 6)');
  // Blok 8_pipeline (SOP 9 rules) — wajib di config proyek baru.
  const pipe=p['8_pipeline'];
  if(!pipe) err('8_pipeline hilang (salin render-pipeline.config.json)');
  else{
    const mods=['scene','material','lighting','post','quality','qa'];
    if(JSON.stringify(pipe.modules)!==JSON.stringify(mods))
      err('8_pipeline.modules != scene/material/lighting/post/quality/qa');
    if(pipe.worldScaleUnitsPerMeter!==1) veto('skala dunia != 1 unit=1 meter (Rule 5)');
    const order=['bloom-off','shadow-map-down','reflection-to-cubemap','pixel-ratio-down'];
    if(JSON.stringify(pipe.degradationOrder)!==JSON.stringify(order))
      veto('urutan degradasi auto-quality menyimpang (Rule 6)');
    if(pipe.memoryDisposal?.onSceneChangeOrRestart!==true)
      veto('dispose saat pindah scene/restart tidak wajib (Rule 4)');
    if(pipe.assetBudget?.validateBeforeLoad!==true)
      err('assetBudget.validateBeforeLoad != true (Rule 4)');
    if(pipe.iteration?.maxModulesPerIteration!==1||pipe.iteration?.snapshotBeforeChange!==true)
      veto('iterasi >1 modul / tanpa snapshot rollback (Rule 8)');
    if(pipe.assetManifest?.paidAssetHardStop!==true)
      veto('aset berbayar tanpa HARD STOP (Rule 9)');
    const ab=pipe.assetBudget||{};
    if(!(ab.heroMaxTriangles?.mobile>0&&ab.heroMaxTriangles?.pc>=ab.heroMaxTriangles.mobile)) err('assetBudget.heroMaxTriangles tidak valid (Rule 4)');
    if(!['draco'].includes(ab.geometryCompression)||!['webp_or_ktx2','ktx2','webp'].includes(ab.textureCompression)) veto('kompresi aset bukan Draco+WebP/KTX2 (Rule 4)');
    if(pipe.viewports?.desktop!=='16:9'||!String(pipe.viewports?.mobile||'').includes('safe-area')) veto('viewport 16:9+mobile safe-area belum dikunci (Rule 5)');
    if(pipe.assetManifest?.file!=='asset-manifest.json') err('assetManifest.file != asset-manifest.json (Rule 9)');
    const hv=pipe.hardVetoChecklist||{};
    for(const k of ['noBoxyHeroAsset','silhouetteReadableInGrayscale','heroContrastClearFromBg',
      'contactShadowsVisible','noCrushedBlacksOrBlownHighlights','passesPostOffVisualCheck','meetsFpsTarget'])
      if(hv[k]!==true) veto(`hardVetoChecklist.${k} != true (Rule 3)`);
  }
  return {pass:errors.length===0&&vetoes.length===0,errors,vetoes};
}
// Gate hasil render: skor side-by-side + veto teramati -> pass/fail mutlak.
export function judgeRender(profile,{score,observedVetoes=[],postOffPass,evidence}={}){
  const v=validateLookDev(profile);
  const reasons=[...v.errors,...v.vetoes,...observedVetoes];
  const min=profile?.['6_qualityGate']?.similarity?.minScore??8;
  if(typeof score!=='number'||score<min) reasons.push(`skor kemiripan ${score} < ${min} (side-by-side)`);
  if(postOffPass!==true) reasons.push('post-off test belum lolos iterasi ini');
  // Rule 7 evidence-based: PASS wajib screenshot + metrik nyata.
  for(const k of ['screenshotDesktop','screenshotMobile','screenshotSideBySide',
    'screenshotPostOff','screenshotGrayscale','fpsAvg','frameTimeMs',
    'drawCalls','triangles','memoryEstimateMB'])
    if(evidence?.[k]===undefined||evidence?.[k]===null||evidence?.[k]==='')
      reasons.push(`evidence.${k} hilang (Rule 7 anti-halusinasi)`);
  const plat=evidence?.platform==='mobile'?'mobile':'pc';
  const perf=profile?.['7_performanceAndQuality']||{};
  if(evidence?.drawCalls>(perf.maxDrawCalls?.[plat]??(plat==='mobile'?80:200)))
    reasons.push(`drawCalls ${evidence.drawCalls} > budget ${plat} (Rule 6)`);
  if(evidence?.fpsAvg<(perf.targetFps?.[plat]??(plat==='mobile'?30:60)))
    reasons.push(`fpsAvg ${evidence.fpsAvg} < target ${plat} (Rule 6)`);
  const obs=evidence?.observedChecklist||{};
  for(const k of Object.keys(profile?.['8_pipeline']?.hardVetoChecklist||{}))
    if(obs[k]!==true) reasons.push(`observedChecklist.${k} belum PASS teramati (Rule 3)`);
  const dims=evidence?.dimensionScores||{};
  for(const [k,v] of Object.entries(dims)) if(!(v>0)) reasons.push(`dimensi ${k}=0 (veto kemiripan)`);
  return {pass:reasons.length===0,verdict:reasons.length===0?'PASS':'FAIL — STOP, perbaiki modul penyebab',reasons};
}

// Rule 4: validasi aset SEBELUM load. asset={file,triangles,maxTextureSize,
// geometryCompression,textureCompression,license,source}
export function validateAsset(asset,profile,platform='mobile'){
  const ab=profile?.['8_pipeline']?.assetBudget||{}, reasons=[];
  if(!asset?.file||!asset?.source||!asset?.license) reasons.push('asset file/source/license wajib (manifest Rule 9)');
  if(!['CC0','MIT','procedural'].includes(asset?.license)) reasons.push(`lisensi ${asset?.license} bukan CC0/MIT/procedural — HARD STOP (Rule 9)`);
  if(asset?.triangles>(ab.heroMaxTriangles?.[platform]??15000)) reasons.push(`triangles ${asset.triangles} > budget hero ${platform} (Rule 4)`);
  if(asset?.maxTextureSize>(ab.maxTextureSize?.[platform]??1024)) reasons.push(`tekstur ${asset.maxTextureSize} > budget ${platform} (Rule 4)`);
  if(asset?.geometryCompression!=='draco') reasons.push('geometri wajib Draco (Rule 4)');
  if(!['webp_or_ktx2','ktx2','webp'].includes(asset?.textureCompression)) reasons.push('tekstur wajib WebP/KTX2 (Rule 4)');
  return {pass:reasons.length===0,reasons};
}
export function validateManifest(manifest,profile,platform='mobile'){
  const list=manifest?.assets; if(!Array.isArray(list)||!list.length)
    return {pass:false,reasons:['asset-manifest.json kosong (Rule 9)']};
  const reasons=list.flatMap(a=>validateAsset(a,profile,platform).reasons.map(r=>`${a.file||'?'}: ${r}`));
  return {pass:reasons.length===0,reasons};
}
// Rule 8: iterasi maks 1 modul + snapshot sebelum ubah.
export function validateIteration({changedModules=[],snapshotTaken=false}={}){
  const reasons=[];
  if(changedModules.length>1) reasons.push(`iterasi menyentuh ${changedModules.length} modul >1 (Rule 8)`);
  if(!snapshotTaken) reasons.push('snapshot/commit sebelum perubahan belum diambil (Rule 8)');
  return {pass:reasons.length===0,reasons};
}
