// "Live2D" billboards: deformed grid sprites lit by the flashlight, with blink / lip-sync atlas and a 3D halo.
import * as THREE from 'three';
import { glow, softShadow } from './textures.js';

const VERT = `
uniform float uTime, uBreath, uTilt, uBounce, uNeck, uHeight, uWidth, uSway;
varying vec2 vUv; varying vec3 vWorld;
void main() {
  vUv = uv;
  vec3 p = position;
  float v = uv.y;
  float head = smoothstep(uNeck - 0.035, uNeck + 0.06, v);
  vec2 piv = vec2(0.0, uNeck * uHeight);
  float a = uTilt * head;
  vec2 q = p.xy - piv;
  p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * q + piv;
  float chest = smoothstep(0.38, 0.56, v) * (1.0 - smoothstep(0.66, 0.74, v));
  p.x *= 1.0 + uBreath * 0.014 * chest;
  p.y += uBreath * 0.005 * smoothstep(0.45, 0.72, v) * uHeight;
  float side = smoothstep(0.34, 0.8, abs(p.x) / (uWidth * 0.5)) * smoothstep(0.3, 0.55, v) * (1.0 - smoothstep(0.8, 0.9, v));
  p.x += sin(uTime * 1.9 + v * 11.0) * 0.009 * side * uSway;
  p.x += sin(uTime * 0.8) * 0.008 * v * uSway;
  p.y += uBounce * head * 0.012;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = `
uniform sampler2D uMap, uFaces;
uniform float uUseFace, uFace, uOpacity, uEyeGlow, uAspect, uDissolve, uTime;
uniform vec4 uFaceRect;
uniform vec2 uEye0, uEye1;
uniform vec3 uAmbient, uFlashPos, uFlashDir, uFlashColor, uFogColor, uRim;
uniform float uCosInner, uCosOuter, uFogDensity;
uniform vec3 uL1Pos, uL1Color, uL2Pos, uL2Color;
varying vec2 vUv; varying vec3 vWorld;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec4 c = texture2D(uMap, vUv);
  if (uUseFace > 0.5) {
    vec2 f = (vUv - uFaceRect.xy) / (uFaceRect.zw - uFaceRect.xy);
    vec4 fc = texture2D(uFaces, vec2((uFace + clamp(f.x, 0.003, 0.997)) / 6.0, clamp(f.y, 0.003, 0.997)));
    if (f.x > 0.0 && f.x < 1.0 && f.y > 0.0 && f.y < 1.0) c = fc;
  }
  if (c.a < 0.35) discard;
  if (uDissolve > 0.0) {
    float n = hash(floor(vUv * vec2(90.0, 140.0)));
    if (n < uDissolve) discard;
    float row = hash(vec2(floor(vUv.y * 60.0), floor(uTime * 20.0)));
    if (row < uDissolve * 0.6) discard;
  }
  vec3 light = uAmbient;
  vec3 L = vWorld - uFlashPos;
  float d = length(L);
  float cone = smoothstep(uCosOuter, uCosInner, dot(L / max(d, 1e-3), uFlashDir));
  light += uFlashColor * cone / (1.0 + 0.16 * d * d);
  vec3 a = uL1Pos - vWorld, b = uL2Pos - vWorld;
  light += uL1Color / (1.0 + dot(a, a)) + uL2Color / (1.0 + dot(b, b));
  light = min(light, vec3(1.12));
  vec3 col = c.rgb * light;
  if (uEyeGlow > 0.0) {
    vec2 s = vec2(uAspect, 1.0);
    float e = min(distance(vUv * s, uEye0 * s), distance(vUv * s, uEye1 * s));
    float inEye = 1.0 - smoothstep(0.022, 0.03, e);
    float yellow = smoothstep(0.08, 0.45, (c.r + c.g) * 0.5 - c.b * 1.25) * smoothstep(0.18, 0.4, c.g);
    col += vec3(1.0, 0.66, 0.08) * yellow * inEye * uEyeGlow * 1.8;
  }
  col += uRim * c.rgb * smoothstep(0.72, 1.0, vUv.y);
  float dist = length(vWorld - cameraPosition);
  float fog = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
  col = mix(col, uFogColor, fog);
  gl_FragColor = vec4(col, c.a * uOpacity);
}`;

export function sharedLight() {
  return {
    uAmbient: { value: new THREE.Color(0.8, 0.75, 0.7) },
    uFlashPos: { value: new THREE.Vector3() },
    uFlashDir: { value: new THREE.Vector3(0, 0, -1) },
    uFlashColor: { value: new THREE.Color(0, 0, 0) },
    uCosInner: { value: Math.cos(0.18) },
    uCosOuter: { value: Math.cos(0.52) },
    uFogColor: { value: new THREE.Color(0, 0, 0) },
    uFogDensity: { value: 0.02 },
    uL1Pos: { value: new THREE.Vector3() },
    uL1Color: { value: new THREE.Color(0, 0, 0) },
    uL2Pos: { value: new THREE.Vector3() },
    uL2Color: { value: new THREE.Color(0, 0, 0) },
  };
}

export class LiveSprite {
  constructor({ map, faces = null, info = null, height, light, neck = 0.73 }) {
    const img = map.image;
    const width = (height * img.width) / img.height;
    const geo = new THREE.PlaneGeometry(width, height, 28, 56);
    geo.translate(0, height / 2, 0);
    const tl = (p) => new THREE.Vector2(p[0], 1 - p[1]);
    const rect = info?.face ? new THREE.Vector4(info.face[0], 1 - info.face[3], info.face[2], 1 - info.face[1]) : new THREE.Vector4(0, 0, 0, 0);
    this.uniforms = {
      ...light,
      uMap: { value: map }, uFaces: { value: faces || map }, uUseFace: { value: faces ? 1 : 0 },
      uFace: { value: 0 }, uFaceRect: { value: rect }, uOpacity: { value: 1 }, uDissolve: { value: 0 },
      uEye0: { value: info?.eyes ? tl(info.eyes[0]) : new THREE.Vector2(-9, -9) },
      uEye1: { value: info?.eyes ? tl(info.eyes[1]) : new THREE.Vector2(-9, -9) },
      uEyeGlow: { value: 0 }, uAspect: { value: width / height },
      uTime: { value: 0 }, uBreath: { value: 0 }, uTilt: { value: 0 }, uBounce: { value: 0 }, uSway: { value: 1 },
      uNeck: { value: info?.neck ? 1 - info.neck : neck }, uHeight: { value: height }, uWidth: { value: width },
      uRim: { value: new THREE.Color(0, 0, 0) },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.width = width;
    this.height = height;
    this.seed = Math.random() * 10;
  }

  face(camera) {
    const p = this.mesh.getWorldPosition(new THREE.Vector3());
    this.mesh.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) - (this.mesh.parent?.rotation.y || 0);
  }

  animate(t) {
    const u = this.uniforms;
    u.uTime.value = t + this.seed;
    u.uBreath.value = (Math.sin((t + this.seed) * 2.1) + 1) / 2;
    u.uTilt.value = Math.sin((t + this.seed) * 0.73) * 0.022 + Math.sin((t + this.seed) * 1.9) * 0.006;
  }
}

export function makeHalo() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.75, 0.45), side: THREE.DoubleSide, fog: false, transparent: true });
  const inner = new THREE.Group();
  const ring = new THREE.Shape();
  ring.absellipse(0, 0, 0.165, 0.085, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, 0.147, 0.071, 0, Math.PI * 2, true, 0);
  ring.holes.push(hole);
  inner.add(new THREE.Mesh(new THREE.ShapeGeometry(ring, 48), mat));
  const spike = (ang, len, wid, notch) => {
    const a = THREE.MathUtils.degToRad(ang);
    const rx = 0.165, ry = 0.085;
    const base = new THREE.Vector2(Math.cos(a) * (rx + 0.02), Math.sin(a) * (ry + 0.02));
    const dir = new THREE.Vector2(Math.cos(a), Math.sin(a));
    const n = new THREE.Vector2(-dir.y, dir.x);
    const s = new THREE.Shape();
    const p = (along, across) => base.clone().addScaledVector(dir, along).addScaledVector(n, across);
    const tip = p(len, 0), l = p(0, wid / 2), r = p(0, -wid / 2), m = p(notch ? len * 0.36 : 0, 0);
    s.moveTo(l.x, l.y);
    s.lineTo(tip.x, tip.y);
    s.lineTo(r.x, r.y);
    s.lineTo(m.x, m.y);
    s.closePath();
    inner.add(new THREE.Mesh(new THREE.ShapeGeometry(s), mat));
  };
  spike(98, 0.17, 0.08, true);
  spike(152, 0.17, 0.045, false);
  spike(28, 0.15, 0.045, false);
  spike(-58, 0.12, 0.055, true);
  spike(213, 0.09, 0.035, false);
  const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glow('rgba(255,210,120,1)', 'rgba(255,180,60,0)'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35, fog: false,
  }));
  glowSprite.scale.set(0.75, 0.55, 1);
  g.add(inner, glowSprite);
  return {
    group: g,
    set opacity(v) {
      mat.opacity = v;
      glowSprite.material.opacity = 0.35 * v;
      g.visible = v > 0.01;
    },
    update(t, camera) {
      g.quaternion.copy(camera.quaternion);
      inner.rotation.z = -0.12 + Math.sin(t * 0.9) * 0.05;
    },
  };
}

export class Ibuki {
  constructor(assets, scene, light) {
    this.group = new THREE.Group();
    scene.add(this.group);
    const info = assets.info.main;
    this.main = new LiveSprite({ map: assets.tex.main, faces: assets.tex.faces, info, height: 1.36, light });
    this.pudding = new LiveSprite({ map: assets.tex.pudding, height: 1.36, light, neck: 0.73 });
    this.pudding.uniforms.uEye0.value.copy(this.main.uniforms.uEye0.value);
    this.pudding.uniforms.uEye1.value.copy(this.main.uniforms.uEye1.value);
    this.group.add(this.main.mesh, this.pudding.mesh);
    this.halo = makeHalo();
    this.haloY = 1.36 * (1 - info.halo[1]) + 0.1;
    scene.add(this.halo.group);
    this.haloLight = new THREE.PointLight(0xffc050, 0.35, 2.4, 2);
    scene.add(this.haloLight);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.45), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.008;
    this.group.add(this.shadow);
    this.expression = 'smile';
    this.blinkT = 2;
    this.talking = false;
    this.mouth = false;
    this.mouthHold = 0;
    this.opacity = 1;
    this.visible = false;
    this.pose = 'main';
    this.walk = null;
    this.haloMode = 'follow'; // follow | free | off
    this.haloFree = new THREE.Vector3();
    this.haloAlpha = 0;
    this.bounce = 0;
    this.scale = 1;
  }

  get position() {
    return this.group.position;
  }

  place(x, y, z) {
    this.group.position.set(x, y, z);
    this.walk = null;
  }

  show(x, y, z, expression = 'smile') {
    this.place(x, y, z);
    this.visible = true;
    this.opacity = 1;
    this.expression = expression;
    this.pose = 'main';
    this.haloMode = 'follow';
    this.scale = 1;
    this.main.uniforms.uDissolve.value = 0;
  }

  hide(keepHalo = false) {
    this.visible = false;
    this.walk = null;
    this.haloMode = keepHalo ? 'free' : 'off';
    this.haloFree.set(this.position.x, this.position.y + this.haloY, this.position.z);
  }

  walkTo(points, speed = 1.0, onStep) {
    return new Promise((resolve) => {
      this.walk = { points: points.map(([x, z]) => new THREE.Vector2(x, z)), speed, step: 0, onStep, resolve };
    });
  }

  update(dt, t, camera, voiceLevel) {
    if (this.walk) {
      const w = this.walk;
      const target = w.points[0];
      const pos = new THREE.Vector2(this.position.x, this.position.z);
      const d = target.distanceTo(pos);
      const step = w.speed * dt;
      if (d <= step) {
        this.position.x = target.x;
        this.position.z = target.y;
        w.points.shift();
        if (!w.points.length) {
          this.walk = null;
          w.resolve();
        }
      } else {
        pos.lerp(target, step / d);
        this.position.x = pos.x;
        this.position.z = pos.y;
      }
      w.step += dt * w.speed * 2.6;
      if (w.step >= 1) {
        w.step = 0;
        w.onStep?.(this.position);
      }
      this.bounce = Math.abs(Math.sin(t * w.speed * 8)) * 0.035;
    } else this.bounce *= 0.85;

    // blink + lip-sync
    this.blinkT -= dt;
    if (this.blinkT < -0.13) this.blinkT = 1.8 + Math.random() * 3.5;
    const blink = this.blinkT < 0;
    this.mouthHold -= dt;
    if (this.talking && this.mouthHold <= 0) {
      const open = voiceLevel > 0.045;
      if (open !== this.mouth) {
        this.mouth = open;
        this.mouthHold = 0.07;
      }
    } else if (!this.talking) this.mouth = false;
    let face;
    if (this.expression === 'creepy') face = this.mouth ? 5 : 4;
    else if (this.expression === 'happy') face = this.mouth ? 3 : 1;
    else face = (blink ? 1 : 0) + (this.mouth ? 2 : 0);
    this.main.uniforms.uFace.value = face;

    for (const s of [this.main, this.pudding]) {
      s.animate(t);
      s.uniforms.uOpacity.value = this.opacity;
      s.uniforms.uBounce.value = this.talking ? voiceLevel * 4 : 0;
      s.face(camera);
    }
    this.main.mesh.visible = this.visible && this.pose === 'main';
    this.pudding.mesh.visible = this.visible && this.pose === 'pudding';
    this.shadow.visible = this.visible;
    this.main.mesh.position.y = this.bounce;
    this.pudding.mesh.position.y = this.bounce;
    this.group.scale.setScalar(this.scale);

    const haloTarget = this.haloMode === 'follow'
      ? new THREE.Vector3(this.position.x + 0.04, this.position.y + this.haloY * this.scale + this.bounce + Math.sin(t * 1.6) * 0.012, this.position.z)
      : this.haloFree;
    // push the halo slightly behind her head, away from the camera
    const back = haloTarget.clone().sub(camera.position).setY(0).normalize().multiplyScalar(this.haloMode === 'follow' ? 0.08 : 0);
    this.halo.group.position.copy(haloTarget).add(back);
    const want = this.haloMode === 'off' ? 0 : this.haloMode === 'free' ? 1 : this.visible ? this.opacity : 0;
    this.haloAlpha += (want - this.haloAlpha) * Math.min(1, dt * 7);
    this.halo.opacity = this.haloAlpha;
    this.halo.update(t, camera);
    this.haloLight.position.copy(this.halo.group.position);
    this.haloLight.intensity = 0.45 * this.haloAlpha;
  }
}
