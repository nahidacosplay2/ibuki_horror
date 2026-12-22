// Bodycam look: cheap bloom, wide-angle lens, rolling shutter, motion smear, sensor noise, over-sharpening, glitches.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const BRIGHT = `
uniform sampler2D tMap; uniform vec2 uTexel; varying vec2 vUv;
void main(){
  vec3 c = vec3(0.0);
  c += texture2D(tMap, vUv + uTexel*vec2(-1.0,-1.0)).rgb; c += texture2D(tMap, vUv + uTexel*vec2(1.0,-1.0)).rgb;
  c += texture2D(tMap, vUv + uTexel*vec2(-1.0,1.0)).rgb;  c += texture2D(tMap, vUv + uTexel*vec2(1.0,1.0)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  c *= smoothstep(0.9, 1.7, l);
  gl_FragColor = vec4(min(c, vec3(8.0)), 1.0);
}`;

const BLUR = `
uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tMap, vUv).rgb * 0.227;
  vec2 o1 = uDir * 1.385, o2 = uDir * 3.231;
  c += (texture2D(tMap, vUv + o1).rgb + texture2D(tMap, vUv - o1).rgb) * 0.316;
  c += (texture2D(tMap, vUv + o2).rgb + texture2D(tMap, vUv - o2).rgb) * 0.070;
  gl_FragColor = vec4(c, 1.0);
}`;

// Camera auto-exposure: a 1x1 centre-weighted meter that only ever darkens (close-ups, open fridge).
const METER = `
uniform sampler2D tMap, tPrev; uniform float uAdapt, uKey; varying vec2 vUv;
void main(){
  float sum = 0.0, wsum = 0.0;
  for (int i = 0; i < 8; i++) for (int j = 0; j < 8; j++) {
    vec2 d = (vec2(float(i), float(j)) + 0.5) / 8.0 - 0.5;
    float w = exp(-dot(d, d) * 7.0);
    vec3 c = texture2D(tMap, 0.5 + d * 0.9).rgb;
    sum += w * log(dot(min(c, vec3(4.0)), vec3(0.2126, 0.7152, 0.0722)) + 0.004);
    wsum += w;
  }
  float target = clamp(pow(uKey / max(exp(sum / wsum), uKey), 0.85), 0.36, 1.0);
  gl_FragColor = vec4(mix(texture2D(tPrev, vec2(0.5)).r, target, uAdapt), 0.0, 0.0, 1.0);
}`;

const FINAL = `
uniform sampler2D tScene, tBloom1, tBloom2, tAE;
uniform vec2 uRes;
uniform float uTime, uExposure, uFish, uGlitch, uStatic, uFade, uFlash, uWarp, uSweet, uDesat, uNoise, uRoll, uBloom, uRedPulse;
uniform vec2 uVel;
uniform vec3 uTint;
varying vec2 vUv;

float hash(vec2 p){ p = fract(p*vec2(443.897, 441.423)); p += dot(p, p.yx+19.19); return fract((p.x+p.y)*p.x); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }

// Khronos PBR neutral: keeps the flat anime colours intact below the shoulder.
vec3 neutral(vec3 color){
  const float start = 0.8 - 0.04; const float desat = 0.15;
  float x = min(color.r, min(color.g, color.b));
  float offset = x < 0.08 ? x - 6.25*x*x : 0.04;
  color -= offset;
  float peak = max(color.r, max(color.g, color.b));
  if (peak < start) return color;
  float d = 1.0 - start;
  float newPeak = 1.0 - d*d/(peak + d - start);
  color *= newPeak / peak;
  float g = 1.0 - 1.0/(desat*(peak - newPeak) + 1.0);
  return mix(color, newPeak*vec3(1.0), g);
}
vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }

void main(){
  float aspect = uRes.x / uRes.y;
  vec2 c = vUv - 0.5;
  vec2 ca = c * vec2(aspect, 1.0) / max(aspect, 1.0);
  float r2 = dot(ca, ca);
  vec2 corner = 0.5 * vec2(aspect, 1.0) / max(aspect, 1.0);
  float rc2 = dot(corner, corner);
  // fisheye: centre magnified, edges squeezed
  float k = uFish;
  float zoom = 1.0 / (1.0 + k*rc2 + k*0.4*rc2*rc2);
  vec2 uv = 0.5 + c * (1.0 + k*r2 + k*0.4*r2*r2) * zoom * 1.035;

  // rolling shutter skew while turning
  uv.x += uRoll * (vUv.y - 0.5);
  // pudding warp
  uv += uWarp * 0.008 * vec2(sin(uv.y*13.0 + uTime*2.3), cos(uv.x*11.0 + uTime*1.9));

  // glitch: torn rows and displaced macroblocks
  if (uGlitch > 0.001) {
    float row = floor(uv.y * 56.0);
    float t = floor(uTime * 18.0);
    if (hash(vec2(row, t)) > 1.0 - uGlitch*0.45) uv.x += (hash(vec2(t, row)) - 0.5) * uGlitch * 0.16;
    vec2 block = floor(uv * vec2(32.0, 18.0));
    if (hash(block + t*3.1) > 1.0 - uGlitch*0.12) uv += (vec2(hash(block+1.0), hash(block+2.0)) - 0.5) * 0.08;
  }
  vec2 off = c * (0.0032 + uGlitch*0.012) * (r2*3.0 + 0.25);
  vec2 vel = uVel;
  vec3 col = vec3(0.0);
  float moving = step(0.0012, length(vel));
  if (moving > 0.5) {
    for (int i = 0; i < 5; i++) {
      vec2 s = uv + vel * (float(i)/4.0 - 0.5);
      col.r += texture2D(tScene, s + off).r;
      col.g += texture2D(tScene, s).g;
      col.b += texture2D(tScene, s - off).b;
    }
    col /= 5.0;
  } else {
    col = vec3(texture2D(tScene, uv + off).r, texture2D(tScene, uv).g, texture2D(tScene, uv - off).b);
    // bodycam over-sharpening
    vec2 px = 1.0 / uRes;
    vec3 n = texture2D(tScene, uv + vec2(px.x, 0)).rgb + texture2D(tScene, uv - vec2(px.x, 0)).rgb
           + texture2D(tScene, uv + vec2(0, px.y)).rgb + texture2D(tScene, uv - vec2(0, px.y)).rgb;
    col = max(col + (col - n*0.25) * 0.35, 0.0);
  }
  col += (texture2D(tBloom1, uv).rgb * 0.6 + texture2D(tBloom2, uv).rgb * 0.8) * uBloom;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) col = vec3(0.0);

  col *= uExposure * uTint * texture2D(tAE, vec2(0.5)).r;
  col = neutral(col);
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col, vec3(luma), uDesat);
  col = toSRGB(clamp(col, 0.0, 1.0));

  // sensor noise: luma grain plus blotchy chroma noise in the shadows
  luma = dot(col, vec3(0.299, 0.587, 0.114));
  float dark = 1.0 - smoothstep(0.02, 0.55, luma);
  vec2 gp = vUv * uRes * 0.75;
  float g1 = hash(gp + fract(uTime*7.13)*517.0) - 0.5;
  col += g1 * (0.035 + 0.085*dark) * uNoise;
  float t2 = floor(uTime*24.0);
  vec3 blot = vec3(noise(gp*0.22 + t2*1.7), noise(gp*0.22 + t2*3.1 + 31.0), noise(gp*0.22 + t2*5.3 + 77.0)) - 0.5;
  col += blot * 0.09 * dark * uNoise;
  // faint interlace
  col *= 0.975 + 0.025*step(0.5, fract(vUv.y*uRes.y*0.5));
  // lens vignette
  float v = smoothstep(1.15, 0.28, length(ca / max(corner, vec2(0.001))) * 0.95);
  col *= mix(0.25, 1.0, v);
  // sweet dream (pudding)
  if (uSweet > 0.001) col = mix(col, col * vec3(1.12, 0.93, 1.02) + vec3(0.05, 0.015, 0.03), uSweet * (0.75 + 0.25*sin(uTime*3.0)));
  // heartbeat red edges
  col.r += uRedPulse * smoothstep(0.25, 0.75, length(c)) * 0.55;
  col.gb *= 1.0 - uRedPulse * smoothstep(0.3, 0.75, length(c)) * 0.5;

  if (uStatic > 0.001) {
    float s = hash(floor(vUv*uRes*0.5) + floor(uTime*30.0)*13.0);
    col = mix(col, vec3(s * (0.8 + 0.2*step(0.5, fract(vUv.y*3.0 - uTime*2.0)))), uStatic);
  }
  col += uFlash;
  col *= 1.0 - uFade;
  gl_FragColor = vec4(col, 1.0);
}`;

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    this.quad = new THREE.Mesh(new THREE.BufferGeometry(), null);
    this.quad.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rtScene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.rtA = new THREE.WebGLRenderTarget(4, 4, rtOpts);
    this.rtB = new THREE.WebGLRenderTarget(4, 4, rtOpts);
    this.rtC = new THREE.WebGLRenderTarget(4, 4, rtOpts);
    this.rtD = new THREE.WebGLRenderTarget(4, 4, rtOpts);
    const mk = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.bright = mk(BRIGHT, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.blur = mk(BLUR, { tMap: { value: null }, uDir: { value: new THREE.Vector2() } });
    this.final = mk(FINAL, {
      tScene: { value: null }, tBloom1: { value: null }, tBloom2: { value: null }, uRes: { value: new THREE.Vector2() },
      uTime: { value: 0 }, uExposure: { value: 1 }, uFish: { value: 0.42 }, uGlitch: { value: 0 }, uStatic: { value: 0 },
      uFade: { value: 1 }, uFlash: { value: 0 }, uWarp: { value: 0 }, uSweet: { value: 0 }, uDesat: { value: 0.16 },
      uNoise: { value: 1 }, uRoll: { value: 0 }, uBloom: { value: 0.75 }, uRedPulse: { value: 0 },
      uVel: { value: new THREE.Vector2() }, uTint: { value: new THREE.Vector3(1, 1, 1) },
    });
    this.u = this.final.uniforms;
    this.u.tAE = { value: null };
    this.ae = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, rtOpts));
    this.meter = mk(METER, { tMap: { value: null }, tPrev: { value: null }, uAdapt: { value: 1 }, uKey: { value: 0.17 } });
    this.lastT = 0;
  }

  setSize(w, h) {
    this.rtScene.setSize(w, h);
    const w4 = Math.max(2, w >> 2), h4 = Math.max(2, h >> 2), w8 = Math.max(2, w >> 3), h8 = Math.max(2, h >> 3);
    this.rtA.setSize(w4, h4);
    this.rtB.setSize(w4, h4);
    this.rtC.setSize(w8, h8);
    this.rtD.setSize(w8, h8);
    this.u.uRes.value.set(w, h);
    this.bright.uniforms.uTexel.value.set(1 / w, 1 / h);
  }

  pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quad, this.cam);
  }

  render(scene, camera) {
    const r = this.renderer;
    r.setRenderTarget(this.rtScene);
    r.render(scene, camera);
    this.bright.uniforms.tMap.value = this.rtScene.texture;
    this.pass(this.bright, this.rtA);
    const blur = (src, tmp, scale) => {
      this.blur.uniforms.tMap.value = src.texture;
      this.blur.uniforms.uDir.value.set(scale / src.width, 0);
      this.pass(this.blur, tmp);
      this.blur.uniforms.tMap.value = tmp.texture;
      this.blur.uniforms.uDir.value.set(0, scale / src.height);
      this.pass(this.blur, src);
    };
    blur(this.rtA, this.rtB, 1);
    this.blur.uniforms.tMap.value = this.rtA.texture;
    this.blur.uniforms.uDir.value.set(1 / this.rtC.width, 0);
    this.pass(this.blur, this.rtC);
    blur(this.rtC, this.rtD, 1.6);
    const now = performance.now() / 1000;
    this.meter.uniforms.uAdapt.value = 1 - Math.exp(-Math.min(now - this.lastT, 10) * 3.5);
    this.lastT = now;
    this.meter.uniforms.tMap.value = this.rtScene.texture;
    this.meter.uniforms.tPrev.value = this.ae[0].texture;
    this.pass(this.meter, this.ae[1]);
    this.ae.reverse();
    this.u.tAE.value = this.ae[0].texture;
    this.u.tScene.value = this.rtScene.texture;
    this.u.tBloom1.value = this.rtA.texture;
    this.u.tBloom2.value = this.rtC.texture;
    this.pass(this.final, null);
  }
}
