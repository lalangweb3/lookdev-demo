// QualityManager — auto-quality hysteresis 5 dtk; identitas visual tidak hilang.
// SOP Rule 6 urutan degradasi baku, jangan melompat: bloom -> shadow ->
// reflection cubemap -> pixel ratio. Tier kit menerapkan urutan ini bertahap.
import { LOOKDEV, defaultTier } from './lookdev.config.js';
export const DEGRADATION_ORDER=['bloom-off','shadow-map-down',
  'reflection-to-cubemap','pixel-ratio-down'];
const ORDER=['low','medium','high','ultra'];
export class QualityManager{
  constructor(renderer, { post=null, lighting=null, onDensity=null, onReflection=null }={}){
    this.renderer=renderer; this.post=post; this.lighting=lighting;
    this.onDensity=onDensity; this.onReflection=onReflection; this.manual=false; this.degradation=0; this.basePixelRatio=null;
    this.tier=defaultTier(); this.frames=[]; this.lastChange=performance.now();
    this.apply(this.tier);
  }
  apply(tier){
    this.tier=tier; const q=LOOKDEV.quality[tier];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1, q.pixelRatio));
    if(this.post) this.post.enabled=q.post;
    if(this.lighting) this.lighting.setShadowSize(q.shadow);
    if(this.onDensity) this.onDensity(q.density);
    this.lastChange=performance.now(); this.frames.length=0;
    dispatchEvent(new CustomEvent('lookdev-tier',{detail:tier}));
  }
  setManual(tier){ this.manual=true; this.apply(tier); }
  // panggil tiap frame dgn dt ms; target dari config
  update(dtMs){
    this.frames.push(dtMs); if(this.frames.length>240) this.frames.shift();
    if(this.manual || performance.now()-this.lastChange<5000) return;
    if(this.frames.length<120) return;
    const sorted=[...this.frames].sort((a,b)=>a-b);
    const p95=sorted[Math.floor(sorted.length*0.95)];
    const target=1000/(innerWidth<820?LOOKDEV.targets.mobileFps:LOOKDEV.targets.pcFps);
    const i=ORDER.indexOf(this.tier);
    if(p95>target*1.25) this.degrade();        // 1 langkah urutan baku Rule 6
    else if(p95<target*0.55 && this.degradation>0) this.recover();
  }
  // Rule 6 bertahap, jangan lompat: bloom->shadow->cubemap->pixel ratio.
  degrade(){ if(this.degradation>=4) return DEGRADATION_ORDER[3];
    const step=DEGRADATION_ORDER[this.degradation++];
    if(step==='bloom-off') this.post?.setBloomEnabled?.(false);
    if(step==='shadow-map-down') this.lighting?.setShadowSize?.(1024);
    if(step==='reflection-to-cubemap') this.onReflection?.('cubemap');
    if(step==='pixel-ratio-down'){ this.basePixelRatio??=this.renderer.getPixelRatio?.()??1;
      this.renderer.setPixelRatio(Math.max(1,this.basePixelRatio*0.75)); }
    this.lastChange=performance.now(); this.frames.length=0; return step; }
  recover(){ if(this.degradation<=0) return null;
    const step=DEGRADATION_ORDER[--this.degradation];
    if(step==='bloom-off') this.post?.setBloomEnabled?.(true);
    if(step==='shadow-map-down') this.lighting?.setShadowSize?.(LOOKDEV.quality[this.tier].shadow);
    if(step==='reflection-to-cubemap') this.onReflection?.('planar');
    if(step==='pixel-ratio-down'&&this.basePixelRatio) this.renderer.setPixelRatio(this.basePixelRatio);
    this.lastChange=performance.now(); this.frames.length=0; return step; }
  stats(){
    const f=this.frames; if(!f.length) return {fps:0,avgMs:0,p95Ms:0};
    const avg=f.reduce((a,b)=>a+b,0)/f.length;
    const s=[...f].sort((a,b)=>a-b);
    return { fps:Math.round(1000/avg), avgMs:+avg.toFixed(2),
             p95Ms:+s[Math.floor(s.length*0.95)].toFixed(2) };
  }
}
