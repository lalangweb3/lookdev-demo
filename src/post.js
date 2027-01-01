// PostStack — bloom selektif (bright-pass blur) + grading ACES-friendly + vignette.
// Tanpa addon eksternal: render target + 2 pass shader. Uji post-off wajib.
import * as THREE from 'three';
const VERT=`varying vec2 vUv; void main(){ vUv=uv;
  gl_Position=vec4(position.xy,0.,1.);}`;
export class PostStack{
  constructor(renderer, cfg){
    this.renderer=renderer; this.cfg=cfg; this.enabled=true; this.bloomEnabled=true;
    const size=renderer.getDrawingBufferSize(new THREE.Vector2());
    this.rt=new THREE.WebGLRenderTarget(size.x,size.y,{samples:4});
    this.rtBlur=new THREE.WebGLRenderTarget(size.x>>2,size.y>>2);
    this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);
    this.scene=new THREE.Scene(); this.scene.add(this.quad);
    this.blurMat=new THREE.ShaderMaterial({ vertexShader:VERT,
      uniforms:{ t:{value:null}, thr:{value:cfg.post.bloomThreshold},
                 texel:{value:new THREE.Vector2(1/(size.x>>2),1/(size.y>>2))} },
      fragmentShader:`varying vec2 vUv; uniform sampler2D t; uniform float thr;
        uniform vec2 texel;
        vec3 bright(vec2 uv){ vec3 c=texture2D(t,uv).rgb;
          float l=dot(c,vec3(.2126,.7152,.0722));
          return c*smoothstep(thr,thr+0.35,l); }
        void main(){ vec3 s=bright(vUv)*0.25;
          for(int i=0;i<8;i++){ float a=float(i)*0.785398;
            vec2 o=vec2(cos(a),sin(a))*texel*3.0;
            s+=bright(vUv+o)*0.09375; }
          gl_FragColor=vec4(s,1.); }`});
    this.compMat=new THREE.ShaderMaterial({ vertexShader:VERT,
      uniforms:{ t:{value:null}, bloom:{value:null},
        strength:{value:cfg.post.bloomStrength}, vig:{value:cfg.post.vignette},
        sat:{value:cfg.post.saturation}, con:{value:cfg.post.contrast},
        warm:{value:cfg.post.warmth}, bloomOn:{value:1} },
      fragmentShader:`varying vec2 vUv; uniform sampler2D t,bloom;
        uniform float strength,vig,sat,con,warm,bloomOn;
        void main(){ vec3 c=texture2D(t,vUv).rgb
            + texture2D(bloom,vUv).rgb*strength;
          float l=dot(c,vec3(.2126,.7152,.0722));
          c=mix(vec3(l),c,sat);
          c=(c-0.5)*con+0.5;
          c+=vec3(warm,warm*0.35,-warm);
          float d=distance(vUv,vec2(0.5));
          c*=1.0-vig*smoothstep(0.45,0.95,d);
          gl_FragColor=vec4(c,1.); }`});
  }
  setBloomEnabled(on){ this.bloomEnabled=!!on;
    this.compMat.uniforms.bloomOn.value=on?1:0; }
  dispose(){ this.rt.dispose(); this.rtBlur.dispose();
    this.blurMat.dispose(); this.compMat.dispose(); this.quad.geometry.dispose(); }
  resize(w,h){ this.rt.setSize(w,h); this.rtBlur.setSize(w>>2,h>>2);
    this.blurMat.uniforms.texel.value.set(1/(w>>2),1/(h>>2)); }
  render(scene,camera){
    if(!this.enabled){ this.renderer.setRenderTarget(null);
      this.renderer.render(scene,camera); return; }
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(scene,camera);
    this.quad.material=this.blurMat;
    this.blurMat.uniforms.t.value=this.rt.texture;
    this.renderer.setRenderTarget(this.rtBlur);
    this.renderer.render(this.scene,this.cam);
    this.quad.material=this.compMat;
    this.compMat.uniforms.t.value=this.rt.texture;
    this.compMat.uniforms.bloom.value=this.rtBlur.texture;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene,this.cam);
  }
}
