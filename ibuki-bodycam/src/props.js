// Furniture, toys, pudding, the tree… everything that is not a wall.
import * as THREE from 'three';
import { surface } from './materials.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mesh } from './geo.js';
import { rng, glow } from './textures.js';

const box = (w, h, d, mat, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
const rbox = (w, h, d, r, mat, x, y, z, o) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, o);
const cyl = (rt, rb, h, mat, x, y, z, seg = 20, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, o);
const sph = (r, mat, x, y, z, seg = 16, o) => mesh(new THREE.SphereGeometry(r, seg, seg), mat, x, y, z, o);

export function teddy(M, { scale = 1, fur = M.fur, light = M.furLight, bow = M.red } = {}) {
  const g = new THREE.Group();
  const body = sph(0.14, fur, 0, 0.17, 0);
  body.scale.set(1, 1.18, 0.9);
  const belly = sph(0.085, light, 0, 0.16, 0.075);
  belly.scale.set(1, 1.15, 0.6);
  g.add(body, belly);
  const head = new THREE.Group();
  head.position.set(0, 0.39, 0.01);
  head.add(sph(0.12, fur, 0, 0, 0));
  for (const sx of [-1, 1]) {
    head.add(sph(0.047, fur, sx * 0.088, 0.092, 0));
    head.add(sph(0.026, light, sx * 0.085, 0.09, 0.03, 10, { cast: false }));
    head.add(sph(0.015, M.blackGloss, sx * 0.043, 0.028, 0.108, 10, { cast: false }));
  }
  const muzzle = sph(0.055, light, 0, -0.035, 0.095);
  muzzle.scale.set(1.15, 0.85, 0.8);
  head.add(muzzle, sph(0.018, M.black, 0, -0.012, 0.14, 8, { cast: false }));
  g.add(head);
  for (const sx of [-1, 1]) {
    const arm = sph(0.05, fur, sx * 0.14, 0.2, 0.04);
    arm.scale.set(0.9, 1.6, 0.9);
    arm.rotation.z = sx * 0.55;
    const leg = sph(0.055, fur, sx * 0.085, 0.045, 0.11);
    leg.scale.set(1, 0.9, 1.55);
    const pad = sph(0.035, light, sx * 0.085, 0.045, 0.195, 10, { cast: false });
    pad.scale.z = 0.25;
    g.add(arm, leg, pad);
    const loop = mesh(new THREE.ConeGeometry(0.03, 0.06, 8), bow, sx * 0.032, 0.29, 0.12);
    loop.rotation.z = sx * Math.PI / 2;
    g.add(loop);
  }
  g.add(sph(0.016, bow, 0, 0.29, 0.125, 8));
  g.scale.setScalar(scale);
  return { group: g, head };
}

export function pudding(M, { scale = 1, spoon = true } = {}) {
  const g = new THREE.Group();
  g.add(cyl(0.052, 0.04, 0.072, M.glass, 0, 0.038, 0, 20, { cast: false }));
  g.add(cyl(0.032, 0.043, 0.056, M.pudding, 0, 0.032, 0));
  g.add(cyl(0.033, 0.033, 0.01, M.caramel, 0, 0.065, 0));
  g.add(cyl(0.07, 0.07, 0.006, M.white, 0, 0.001, 0, 24));
  if (spoon) {
    const s = new THREE.Group();
    s.add(cyl(0.004, 0.004, 0.11, M.chrome, 0, 0.055, 0, 8));
    const bowl = sph(0.012, M.chrome, 0, 0.114, 0, 10);
    bowl.scale.z = 0.4;
    s.add(bowl);
    s.position.set(0.06, 0.012, 0.02);
    s.rotation.z = -1.35;
    g.add(s);
  }
  g.scale.setScalar(scale);
  return g;
}

export function sofa(M) {
  const g = new THREE.Group();
  g.add(rbox(2.1, 0.28, 0.9, 0.06, M.sofaDark, 0, 0.24, 0));
  for (const x of [-0.5, 0.5]) g.add(rbox(0.98, 0.16, 0.72, 0.07, M.sofa, x, 0.45, 0.07));
  g.add(rbox(2.1, 0.55, 0.22, 0.09, M.sofa, 0, 0.66, -0.36));
  for (const x of [-1.13, 1.13]) g.add(rbox(0.22, 0.48, 0.95, 0.09, M.sofa, x, 0.42, 0));
  for (const x of [-0.95, 0.95]) for (const z of [-0.36, 0.36]) g.add(cyl(0.035, 0.025, 0.1, M.woodDark, x, 0.05, z, 8));
  const c1 = rbox(0.42, 0.38, 0.14, 0.06, M.cushion, -0.74, 0.7, -0.19);
  c1.rotation.set(-0.2, 0.15, 0.12);
  g.add(c1);
  return g;
}

export function coffeeTable(M) {
  const g = new THREE.Group();
  g.add(rbox(1.1, 0.06, 0.62, 0.02, M.woodMid, 0, 0.45, 0));
  g.add(box(0.98, 0.04, 0.5, M.woodDark, 0, 0.18, 0));
  for (const x of [-0.48, 0.48]) for (const z of [-0.25, 0.25]) g.add(box(0.06, 0.43, 0.06, M.woodDark, x, 0.215, z));
  return g;
}

export function tvUnit(M, screenMat) {
  const g = new THREE.Group();
  g.add(box(1.3, 0.5, 0.45, M.woodDark, 0, 0.25, 0));
  for (const x of [-0.32, 0.32]) g.add(box(0.56, 0.34, 0.01, M.woodMid, x, 0.25, 0.23));
  g.add(rbox(0.96, 0.68, 0.46, 0.05, M.black, 0, 0.86, -0.02));
  const screen = mesh(new THREE.PlaneGeometry(0.72, 0.5), screenMat, -0.07, 0.88, 0.213, { cast: false, receive: false });
  g.add(screen);
  g.add(rbox(0.77, 0.55, 0.02, 0.008, M.blackGloss, -0.07, 0.88, 0.195));
  for (const y of [1.02, 0.92]) g.add(cyl(0.028, 0.028, 0.03, M.chrome, 0.38, y, 0.22, 12).rotateX(Math.PI / 2));
  for (const sx of [-1, 1]) {
    const a = cyl(0.004, 0.004, 0.55, M.chrome, sx * 0.14, 1.43, -0.05, 6);
    a.rotation.z = -sx * 0.55;
    g.add(a);
  }
  return { group: g, screen };
}

export function floorLamp(M) {
  const g = new THREE.Group();
  g.add(cyl(0.18, 0.2, 0.04, M.metal, 0, 0.02, 0));
  g.add(cyl(0.015, 0.015, 1.45, M.metal, 0, 0.74, 0, 10));
  const shadeMat = surface({ color: 0xd9b98a, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffa550, emissiveIntensity: 0.9 });
  const shade = mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.3, 24, 1, true), shadeMat, 0, 1.55, 0, { cast: false, receive: false });
  g.add(shade);
  return { group: g, shadeMat };
}

export function bookshelf(M, seed = 3) {
  const r = rng(seed);
  const g = new THREE.Group();
  g.add(box(0.95, 1.8, 0.02, M.woodDark, 0, 0.9, -0.14));
  for (const x of [-0.47, 0.47]) g.add(box(0.035, 1.8, 0.3, M.woodDark, x, 0.9, 0));
  const colors = [0x6b2a2a, 0x2a4a6b, 0x3c5a34, 0x8a6d2f, 0x553a63, 0xb6a58a, 0x222222];
  const bookMats = colors.map((c) => surface({ color: c, roughness: 0.75 }));
  for (let s = 0; s < 5; s++) {
    const y = 0.04 + s * 0.42;
    g.add(box(0.92, 0.035, 0.3, M.woodDark, 0, y, 0));
    if (s === 4) break;
    let x = -0.43;
    while (x < 0.38) {
      const w = 0.025 + r() * 0.04, h = 0.2 + r() * 0.13;
      if (r() < 0.12) { x += 0.08; continue; }
      const b = box(w, h, 0.2, bookMats[(r() * bookMats.length) | 0], x + w / 2, y + 0.02 + h / 2, 0.01);
      if (r() < 0.1) b.rotation.z = 0.25;
      g.add(b);
      x += w + 0.003;
    }
  }
  return g;
}

export function christmasTree(M) {
  const r = rng(41);
  const g = new THREE.Group();
  g.add(cyl(0.07, 0.09, 0.3, M.woodDark, 0, 0.15, 0, 10));
  g.add(cyl(0.2, 0.17, 0.2, M.red, 0, 0.1, 0, 16));
  const tiers = [[0.62, 0.62, 0.5], [0.5, 0.56, 0.84], [0.38, 0.5, 1.16], [0.26, 0.42, 1.45]];
  for (const [rad, h, y] of tiers) {
    const geo = new THREE.ConeGeometry(rad, h, 26, 4, true);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + (r() - 0.5) * 0.22;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) + (r() - 0.5) * 0.05, p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    const m = mesh(geo, M.greenDark, 0, y, 0);
    m.material = M.greenDark;
    g.add(m);
    const inner = mesh(new THREE.ConeGeometry(rad * 0.82, h * 0.86, 18), M.green, 0, y - 0.03, 0);
    g.add(inner);
  }
  const surface = (y) => {
    let rad = 0;
    for (const [tr, h, ty] of tiers) {
      const bottom = ty - h / 2;
      if (y >= bottom && y <= ty + h / 2) rad = Math.max(rad, tr * (1 - (y - bottom) / h));
    }
    return rad;
  };
  const balls = [M.redRibbon, M.gold, M.blue, M.chrome];
  for (let i = 0; i < 34; i++) {
    const y = 0.26 + r() * 1.3, a = r() * Math.PI * 2, rad = surface(y) * 1.02;
    if (rad < 0.08) continue;
    g.add(sph(0.034, balls[i % balls.length], Math.cos(a) * rad, y, Math.sin(a) * rad, 12));
  }
  const lightColors = [0xff4b3a, 0xffd14a, 0x52d36a, 0x4aa8ff];
  const lightMats = lightColors.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  for (let i = 0; i < 46; i++) {
    const t = i / 46, y = 0.24 + t * 1.38, a = t * 26, rad = surface(y) * 1.06 + 0.015;
    g.add(sph(0.014, lightMats[i % 4], Math.cos(a) * rad, y, Math.sin(a) * rad, 8, { cast: false, receive: false }));
  }
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.05 : 0.12;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    i ? star.lineTo(x, y) : star.moveTo(x, y);
  }
  const starMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.3, 0.4) });
  g.add(mesh(new THREE.ExtrudeGeometry(star, { depth: 0.02, bevelEnabled: false }), starMat, 0, 1.72, -0.01, { cast: false }));
  return { group: g, lightMats, lightColors, starMat };
}

export function present(M, w, h, d, paper, ribbon) {
  const g = new THREE.Group();
  g.add(box(w, h, d, paper, 0, h / 2, 0));
  g.add(box(w + 0.006, h + 0.006, 0.04, ribbon, 0, h / 2, 0));
  g.add(box(0.04, h + 0.008, d + 0.006, ribbon, 0, h / 2, 0));
  for (const sx of [-1, 1]) {
    const t = mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 16), ribbon, sx * 0.04, h + 0.03, 0);
    t.rotation.set(0.3, 0, sx * 0.5);
    g.add(t);
  }
  return g;
}

export function chair(M, seatH = 0.46, mat = M.woodMid) {
  const g = new THREE.Group();
  g.add(box(0.42, 0.04, 0.4, mat, 0, seatH, 0));
  for (const x of [-0.18, 0.18]) for (const z of [-0.17, 0.17]) g.add(box(0.04, seatH, 0.04, mat, x, seatH / 2, z));
  for (const x of [-0.18, 0.18]) g.add(box(0.04, 0.5, 0.04, mat, x, seatH + 0.25, -0.17));
  g.add(box(0.4, 0.1, 0.03, mat, 0, seatH + 0.42, -0.17));
  g.add(box(0.4, 0.05, 0.03, mat, 0, seatH + 0.22, -0.17));
  return g;
}

export function table(M, w, d, h, mat = M.woodMid, legs = M.woodDark) {
  const g = new THREE.Group();
  g.add(rbox(w, 0.05, d, 0.02, mat, 0, h, 0));
  for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) for (const z of [-d / 2 + 0.07, d / 2 - 0.07]) g.add(box(0.06, h, 0.06, legs, x, h / 2, z));
  return g;
}

export function candle(M, h = 0.14) {
  const g = new THREE.Group();
  g.add(cyl(0.022, 0.024, h, M.paper, 0, h / 2, 0, 12));
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, 0.35) });
  const flame = mesh(new THREE.SphereGeometry(0.012, 10, 10), flameMat, 0, h + 0.022, 0, { cast: false, receive: false });
  flame.scale.set(1, 2.1, 1);
  g.add(flame);
  return { group: g, flame };
}

// Two-door wardrobe with louvred doors so you can peek out from inside.
export function wardrobe(M, { w = 1.0, h = 1.95, d = 0.6, mat = M.woodDark, slats = true } = {}) {
  const g = new THREE.Group();
  g.add(box(w, h, 0.03, mat, 0, h / 2, -d / 2 + 0.015));
  for (const sx of [-1, 1]) g.add(box(0.035, h, d, mat, sx * (w / 2 - 0.0175), h / 2, 0));
  g.add(box(w, 0.05, d, mat, 0, h - 0.025, 0));
  g.add(box(w, 0.08, d, mat, 0, 0.04, 0));
  g.add(box(w + 0.08, 0.06, d + 0.06, M.woodMid, 0, h + 0.03, 0));
  const doors = [];
  const dw = (w - 0.07) / 2;
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * (w / 2 - 0.035), 0, d / 2 - 0.02);
    const panel = new THREE.Group();
    panel.position.x = (-sx * dw) / 2;
    for (const ex of [-1, 1]) panel.add(box(0.05, h - 0.13, 0.03, M.woodMid, ex * (dw / 2 - 0.025), h / 2 + 0.015, 0));
    panel.add(box(dw, 0.08, 0.03, M.woodMid, 0, h - 0.09, 0));
    panel.add(box(dw, 0.5, 0.03, M.woodMid, 0, 0.33, 0));
    if (slats) {
      for (let y = 0.6; y < h - 0.14; y += 0.082) {
        const s = box(dw - 0.09, 0.05, 0.012, M.woodMid, 0, y, 0);
        s.rotation.x = 0.62;
        panel.add(s);
      }
    } else {
      panel.add(box(dw - 0.09, h - 0.7, 0.02, mat, 0, (h + 0.5) / 2, 0));
    }
    panel.add(sph(0.02, M.gold, -sx * (dw / 2 - 0.07), 1.0, 0.035, 10));
    pivot.add(panel);
    g.add(pivot);
    doors.push({ pivot, sx });
  }
  const setOpen = (k) => doors.forEach(({ pivot, sx }) => (pivot.rotation.y = sx * k * 1.9));
  return { group: g, setOpen };
}

export function fridge(M, labelsTex) {
  const g = new THREE.Group();
  const w = 0.85, h = 1.85, d = 0.68;
  g.add(box(w, h, 0.05, M.white, 0, h / 2, -d / 2 + 0.025));
  for (const sx of [-1, 1]) g.add(box(0.05, h, d, M.white, sx * (w / 2 - 0.025), h / 2, 0));
  g.add(box(w, 0.06, d, M.white, 0, h - 0.03, 0));
  g.add(box(w, 0.1, d, M.white, 0, 0.05, 0));
  const inner = surface({ color: 0xe8f1f5, roughness: 0.4, emissive: 0x9fc4d8, emissiveIntensity: 0 });
  g.add(box(w - 0.1, h - 0.18, 0.01, inner, 0, h / 2, -d / 2 + 0.056, { cast: false }));
  const shelfY = [0.45, 0.85, 1.22, 1.55];
  for (const y of shelfY) g.add(box(w - 0.1, 0.02, d - 0.12, M.white, 0, y, -0.02));
  // pudding army with masking-tape names
  const r = rng(61);
  let label = 0;
  for (const y of shelfY.slice(0, 3)) {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        if (y === 0.85 && j === 1 && i === 1) continue;
        const p = pudding(M, { scale: 1.05, spoon: false });
        p.position.set(-0.26 + i * 0.175 + (r() - 0.5) * 0.02, y + 0.012, -0.16 + j * 0.24);
        g.add(p);
        if (j === 1 && labelsTex) {
          const tex = labelsTex.clone();
          tex.needsUpdate = true;
          tex.repeat.set(1, 1 / 6);
          tex.offset.set(0, 1 - ((label % 6) + 1) / 6);
          label++;
          const l = mesh(new THREE.PlaneGeometry(0.11, 0.031), surface({ map: tex, transparent: true, roughness: 0.9 }), p.position.x, y - 0.002, d / 2 - 0.074, { cast: false });
          g.add(l);
        }
      }
    }
  }
  const key = new THREE.Group();
  const ring = mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 20), M.gold, -0.045, 0, 0);
  key.add(ring, box(0.085, 0.012, 0.01, M.gold, 0.025, 0, 0), box(0.012, 0.028, 0.01, M.gold, 0.06, -0.016, 0), box(0.012, 0.02, 0.01, M.gold, 0.038, -0.012, 0));
  key.position.set(-0.26 + 0.175, 0.93, 0.1);
  key.rotation.z = 0.2;
  const keyPudding = pudding(M, { scale: 1.5, spoon: false });
  keyPudding.position.set(-0.085, 0.862, 0.08);
  // dark saucer so the key reads against all that cream, plus a little glint
  g.add(cyl(0.085, 0.085, 0.008, M.red, -0.085, 0.922, 0.09));
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow('rgba(255,236,170,1)', 'rgba(255,190,60,0)'), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glint.scale.setScalar(0.11);
  glint.position.set(-0.045, 0.012, 0.03);
  key.add(glint);
  g.add(keyPudding, key);

  const door = new THREE.Group();
  door.position.set(-w / 2, 0, d / 2);
  door.add(rbox(w, h - 0.02, 0.07, 0.025, M.white, w / 2, h / 2, 0.035));
  door.add(rbox(0.04, 0.55, 0.04, 0.015, M.chrome, w - 0.09, 1.2, 0.1));
  g.add(door);
  return { group: g, door, key, glint, inner, size: { w, h, d } };
}

export function snowman(M) {
  const g = new THREE.Group();
  const snowMat = surface({ color: 0xdfe6f0, roughness: 0.8 });
  g.add(sph(0.26, snowMat, 0, 0.23, 0), sph(0.18, snowMat, 0, 0.6, 0));
  for (const sx of [-1, 1]) g.add(sph(0.022, M.black, sx * 0.06, 0.65, 0.165, 8));
  const nose = mesh(new THREE.ConeGeometry(0.025, 0.12, 8), surface({ color: 0xe07a28 }), 0, 0.6, 0.22);
  nose.rotation.x = Math.PI / 2;
  g.add(nose);
  const halo = mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.3, 0.35) }), 0.04, 0.9, 0, { cast: false });
  halo.rotation.x = Math.PI / 2.4;
  g.add(halo);
  return g;
}

export function policeCar(M) {
  const g = new THREE.Group();
  const paint = surface({ color: 0x0e1420, roughness: 0.2, metalness: 0.6 });
  const door = surface({ color: 0xdde1e8, roughness: 0.25, metalness: 0.3 });
  g.add(rbox(4.4, 0.6, 1.85, 0.2, paint, 0, 0.66, 0));
  g.add(rbox(2.3, 0.62, 1.72, 0.25, paint, -0.25, 1.18, 0));
  g.add(box(1.0, 0.34, 1.74, M.windowGlass, 0.35, 1.22, 0));
  g.add(box(1.7, 0.42, 1.87, door, -0.1, 0.66, 0));
  for (const x of [-1.45, 1.45]) {
    for (const z of [-0.86, 0.86]) {
      const wheel = cyl(0.34, 0.34, 0.25, M.black, x, 0.34, z, 24);
      wheel.rotation.x = Math.PI / 2;
      const hub = cyl(0.16, 0.16, 0.27, M.chrome, x, 0.34, z, 16);
      hub.rotation.x = Math.PI / 2;
      g.add(wheel, hub);
    }
  }
  const red = new THREE.MeshBasicMaterial({ color: 0x330000 });
  const blue = new THREE.MeshBasicMaterial({ color: 0x000033 });
  g.add(box(0.3, 0.09, 0.55, red, -0.25, 1.55, -0.33, { cast: false }), box(0.3, 0.09, 0.55, blue, -0.25, 1.55, 0.33, { cast: false }));
  const head = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.1, 1.8) });
  for (const z of [-0.6, 0.6]) g.add(box(0.04, 0.13, 0.32, head, 2.2, 0.72, z, { cast: false }));
  return { group: g, red, blue };
}
