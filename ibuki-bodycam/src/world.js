// The house at 414 Gehenna Lane: porch, living room, kitchen, hallway, stairs, basement, street.
import * as THREE from 'three';
import { surface } from './materials.js';
import { Builder, mesh } from './geo.js';
import * as T from './textures.js';
import * as P from './props.js';

const H = 2.7;
export const BASEMENT_Y = -3.2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Wall running along X (at fixed z) or along Z (at fixed x) with rectangular openings.
function wall(B, mat, axis, at, from, to, openings = [], t = 0.12, y0 = 0, y1 = H) {
  const put = (a, b, lo, hi) => {
    if (b - a < 0.001 || hi - lo < 0.001) return;
    const mid = (a + b) / 2, len = b - a;
    if (axis === 'x') B.box(mat, len, hi - lo, t, mid, (lo + hi) / 2, at);
    else B.box(mat, t, hi - lo, len, at, (lo + hi) / 2, mid);
  };
  let cur = from;
  for (const o of [...openings].sort((p, q) => p.a - q.a)) {
    put(cur, o.a, y0, y1);
    put(o.a, o.b, y0, o.bottom ?? y0);
    put(o.a, o.b, o.top ?? y1, y1);
    cur = o.b;
  }
  put(cur, to, y0, y1);
}

export function buildWorld(scene, M, tex) {
  const root = new THREE.Group();
  scene.add(root);
  const B = new Builder();
  const colliders = { ground: [], basement: [] };
  const block = (level, x0, x1, z0, z1, tag) => {
    const c = { x0, x1, z0, z1, on: true, tag };
    colliders[level].push(c);
    return c;
  };
  const add = (obj, x = 0, y = 0, z = 0, ry = 0) => {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    root.add(obj);
    return obj;
  };
  const flat = (map, w, h, opts = {}) =>
    mesh(new THREE.PlaneGeometry(w, h), surface({ map, roughness: 0.95, ...opts }), 0, 0, 0, { cast: false });

  // ---------------------------------------------------------------- shell
  const door = { a: -0.55, b: 0.55, top: 2.15 };
  const win1 = { a: -3.6, b: -1.8, bottom: 0.9, top: 2.1 };
  const win2 = { a: 3.4, b: 4.8, bottom: 1.1, top: 2.0 };
  wall(B, M.wallLiving, 'x', -0.03, -4.56, 2.5, [win1, door], 0.06);
  wall(B, M.wallKitchen, 'x', -0.03, 2.5, 6.0, [win2], 0.06);
  wall(B, M.siding, 'x', 0.031, -4.62, 6.12, [win1, door, win2], 0.06);
  const winL = { a: -3.8, b: -2.2, bottom: 0.9, top: 2.1 };
  wall(B, M.wallLiving, 'z', -4.53, -6, 0, [winL], 0.06);
  wall(B, M.siding, 'z', -4.59, -11.2, 0, [winL], 0.06);
  wall(B, M.wallLiving, 'x', -6.06, -4.56, 2.5, [{ a: -0.9, b: 0.7, top: 2.25 }]);
  wall(B, M.wallKitchen, 'x', -6.06, 2.5, 6.06);
  wall(B, M.wallLiving, 'z', 2.47, -6, 0, [{ a: -4.3, b: -2.9, top: 2.25 }], 0.06);
  wall(B, M.wallKitchen, 'z', 2.53, -6, 0, [{ a: -4.3, b: -2.9, top: 2.25 }], 0.06);
  wall(B, M.wallKitchen, 'z', 6.03, -6, 0, [], 0.06);
  wall(B, M.siding, 'z', 6.09, -11.2, 0, [], 0.06);
  // hallway + wardrobe alcove
  wall(B, M.wallHall, 'z', -0.96, -11, -6.12, [{ a: -9.3, b: -8.1, top: 2.25 }]);
  wall(B, M.wallHall, 'z', 0.76, -11, -6.12);
  wall(B, M.wallHall, 'z', -1.53, -9.36, -8.04, [], 0.06);
  wall(B, M.wallHall, 'x', -9.33, -1.5, -1.02, [], 0.06);
  wall(B, M.wallHall, 'x', -8.07, -1.5, -1.02, [], 0.06);
  wall(B, M.wallHall, 'x', -11.06, -1.02, 0.82, [{ a: -0.6, b: 0.4, top: 2.1 }]);

  // floors & ceilings
  B.box(M.floor, 7.0, 0.1, 6, -1.0, -0.05, -3);
  B.box(M.tiles, 3.5, 0.1, 6, 4.25, -0.05, -3);
  B.box(M.floor, 1.6, 0.1, 5.12, -0.1, -0.05, -8.56);
  B.box(M.floor, 0.6, 0.1, 1.2, -1.2, -0.05, -8.7);
  B.box(M.ceiling, 10.6, 0.1, 6, 0.75, H + 0.05, -3);
  B.box(M.ceiling, 2.3, 0.1, 5.0, -0.45, H + 0.05, -8.5);

  // door frames & baseboards
  const frame = (x0, x1, z, top, mat = M.woodDark, depth = 0.18) => {
    B.box(mat, 0.08, top, depth, x0 - 0.02, top / 2, z);
    B.box(mat, 0.08, top, depth, x1 + 0.02, top / 2, z);
    B.box(mat, x1 - x0 + 0.2, 0.09, depth, (x0 + x1) / 2, top + 0.03, z);
  };
  frame(-0.55, 0.55, 0, 2.15, M.white, 0.2);
  frame(-0.9, 0.7, -6.06, 2.25);
  frame(-0.6, 0.4, -11.06, 2.1);
  B.box(M.woodDark, 0.18, 2.25, 0.08, 2.5, 1.125, -4.32);
  B.box(M.woodDark, 0.18, 2.25, 0.08, 2.5, 1.125, -2.88);
  B.box(M.woodDark, 0.18, 0.09, 1.52, 2.5, 2.28, -3.6);
  for (const [x, z, w, d] of [[-4.49, -3, 0.02, 6], [-2.7, -5.99, 3.6, 0.02], [1.6, -5.99, 1.8, 0.02], [-2.55, -0.07, 3.9, 0.02], [1.5, -0.07, 1.9, 0.02], [-0.89, -10.15, 0.02, 1.7], [-0.89, -7.1, 0.02, 2], [0.69, -8.5, 0.02, 5]]) {
    B.box(M.woodDark, w, 0.1, d, x, 0.05, z);
  }
  // windows: frames, mullions, glass, curtains
  const windowX = (x0, x1, y0, y1, z) => {
    for (const x of [x0, x1]) B.box(M.white, 0.07, y1 - y0 + 0.07, 0.18, x, (y0 + y1) / 2, z);
    for (const y of [y0, y1]) B.box(M.white, x1 - x0 + 0.07, 0.07, 0.18, (x0 + x1) / 2, y, z);
    B.box(M.white, 0.035, y1 - y0, 0.05, (x0 + x1) / 2, (y0 + y1) / 2, z);
    B.box(M.white, x1 - x0, 0.035, 0.05, (x0 + x1) / 2, (y0 + y1) / 2, z);
    root.add(mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), M.windowGlass, (x0 + x1) / 2, (y0 + y1) / 2, z, { cast: false }));
    B.box(M.roof, x1 - x0 + 0.2, 0.05, 0.14, (x0 + x1) / 2, y0 - 0.04, z + 0.1);
  };
  windowX(-3.6, -1.8, 0.9, 2.1, 0);
  windowX(3.4, 4.8, 1.1, 2.0, 0);
  for (const x of [-3.75, -1.65]) B.box(M.cushion, 0.3, 1.45, 0.05, x, 1.5, -0.13);
  B.box(M.woodDark, 2.4, 0.04, 0.05, -2.7, 2.24, -0.13);
  for (const z of [-3.8, -2.2]) B.box(M.white, 0.18, 1.27, 0.07, -4.53, 1.5, z);
  for (const y of [0.9, 2.1]) B.box(M.white, 0.18, 0.07, 1.67, -4.53, y, -3);
  B.box(M.white, 0.05, 1.2, 0.035, -4.53, 1.5, -3);
  const gl = mesh(new THREE.PlaneGeometry(1.6, 1.2), M.windowGlass, -4.53, 1.5, -3, { cast: false });
  gl.rotation.y = Math.PI / 2;
  root.add(gl);
  for (const z of [-3.95, -2.05]) B.box(M.cushion, 0.05, 1.45, 0.3, -4.4, 1.5, z);

  // ---------------------------------------------------------------- front door + number
  const frontPivot = add(new THREE.Group(), -0.55, 0, -0.035);
  const doorMat = surface({ map: T.door(3, '#5a1f1c'), roughness: 0.55 });
  frontPivot.add(mesh(new THREE.BoxGeometry(1.1, 2.14, 0.055), doorMat, 0.55, 1.07, 0));
  for (const z of [0.05, -0.05]) frontPivot.add(mesh(new THREE.SphereGeometry(0.032, 12, 12), M.gold, 0.96, 1.02, z));
  const wreath = mesh(new THREE.TorusGeometry(0.17, 0.05, 10, 24), M.greenDark, 0.55, 1.58, 0.05);
  frontPivot.add(wreath);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    frontPivot.add(mesh(new THREE.SphereGeometry(0.018, 8, 8), M.redRibbon, 0.55 + Math.cos(a) * 0.17, 1.58 + Math.sin(a) * 0.17, 0.095));
  }
  frontPivot.add(mesh(new THREE.BoxGeometry(0.1, 0.06, 0.03), M.redRibbon, 0.55, 1.41, 0.09));
  const frontCol = block('ground', -0.58, 0.58, -0.1, 0.03, 'frontDoor');
  const num = flat(T.houseNumber('414'), 0.34, 0.17);
  add(num, -0.82, 1.75, 0.066);

  // ---------------------------------------------------------------- exterior
  const gable = new THREE.Shape();
  gable.moveTo(-4.62, H);
  gable.lineTo(6.12, H);
  gable.lineTo(0.75, 4.6);
  gable.closePath();
  const gg = new THREE.ShapeGeometry(gable);
  const uv = gg.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2);
  root.add(mesh(gg, M.siding, 0, 0, 0.061));
  const slope = Math.atan2(2.0, 5.62);
  for (const sx of [-1, 1]) {
    const roof = mesh(new THREE.BoxGeometry(6.1, 0.14, 11.9), M.roof, 0.75 + sx * 2.82, 3.7, -5.55);
    roof.rotation.z = -sx * slope;
    root.add(roof);
  }
  const attic = mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.55, 0.15) }), 0.75, 3.45, 0.075, { cast: false });
  root.add(attic);
  B.box(M.white, 0.04, 0.66, 0.02, 0.75, 3.45, 0.09);
  B.box(M.white, 0.66, 0.04, 0.02, 0.75, 3.45, 0.09);
  const atticShadow = mesh(new THREE.CircleGeometry(0.11, 20), new THREE.MeshBasicMaterial({ color: 0x000000 }), 0.88, 3.38, 0.08, { cast: false });
  root.add(atticShadow);

  // porch
  B.box(M.porchFloor, 5.2, 0.22, 2.4, 0, -0.11, 1.26);
  B.box(M.roof, 5.5, 0.14, 2.75, 0, 2.72, 1.3);
  B.box(M.white, 5.5, 0.1, 0.08, 0, 2.62, 2.64);
  for (const x of [-2.45, 2.45]) B.box(M.white, 0.12, 2.65, 0.12, x, 1.32, 2.36);
  for (const [a, b] of [[-2.45, -0.95], [0.95, 2.45]]) {
    B.box(M.white, b - a, 0.06, 0.07, (a + b) / 2, 0.86, 2.32);
    for (let x = a + 0.15; x < b; x += 0.19) B.box(M.white, 0.035, 0.84, 0.035, x, 0.42, 2.32);
  }
  for (const x of [-2.5, 2.5]) {
    B.box(M.white, 0.07, 0.06, 2.3, x, 0.86, 1.2);
    for (let z = 0.25; z < 2.3; z += 0.19) B.box(M.white, 0.035, 0.84, 0.035, x, 0.42, z);
    block('ground', x - 0.08, x + 0.08, 0, 2.4);
  }
  block('ground', -2.55, -0.9, 2.24, 2.42);
  block('ground', 0.9, 2.55, 2.24, 2.42);
  const mat = flat(T.doormat(), 0.8, 0.48);
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(0, 0.004, 0.42);
  root.add(mat);
  const porchBulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 1.1) });
  add(mesh(new THREE.SphereGeometry(0.055, 12, 12), porchBulbMat, 0, 0, 0, { cast: false }), 0.86, 1.95, 0.15);
  B.box(M.black, 0.16, 0.05, 0.14, 0.86, 2.04, 0.13);
  B.box(M.black, 0.1, 0.18, 0.04, 0.86, 1.95, 0.08);

  // yard, path, street
  const ground = (mat, x0, x1, z0, z1, y = -0.12) => B.box(mat, x1 - x0, 0.1, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2);
  ground(M.snow, -26, 26, 0.0, 9.9);
  ground(M.snow, -26, -4.65, -26, 0);
  ground(M.snow, 6.15, 26, -26, 0);
  ground(M.asphalt, -26, 26, 9.9, 16, -0.125);
  ground(M.snow, -26, 26, 16, 34);
  ground(M.concrete, -0.65, 0.65, 2.45, 9.9, -0.105);
  for (let x = -10; x <= 10; x += 0.28) {
    if (Math.abs(x) < 0.9) continue;
    B.box(M.whiteMatte, 0.07, 0.82 + (Math.round(x * 7) % 3) * 0.02, 0.03, x, 0.34, 9.2);
  }
  for (const [a, b] of [[-10, -0.9], [0.9, 10]]) B.box(M.whiteMatte, b - a, 0.06, 0.04, (a + b) / 2, 0.55, 9.18);
  block('ground', -10, -0.82, 9.08, 9.32);
  block('ground', 0.82, 10, 9.08, 9.32);
  block('ground', -8.3, -8, 0, 10.6);
  block('ground', 8, 8.3, 0, 10.6);
  block('ground', -10, 10, 10.4, 10.7);
  block('ground', -9, -4.62, -0.2, 0.05);
  block('ground', 6.1, 9, -0.2, 0.05);
  // mailbox
  B.box(M.woodDark, 0.09, 1.0, 0.09, 1.2, 0.45, 9.45);
  B.box(M.blue, 0.3, 0.24, 0.45, 1.2, 1.05, 9.45);
  const mnum = flat(T.houseNumber('414'), 0.22, 0.11);
  add(mnum, 1.2, 1.06, 9.68);
  const snowman = add(P.snowman(M), 2.1, -0.06, 4.6, -0.5);
  block('ground', 1.82, 2.38, 4.32, 4.88);
  // neighbours
  const winLit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.72, 0.36) });
  const house = (x, z, w, h, seed, ry = 0) => {
    const g = new THREE.Group();
    const r = T.rng(seed);
    g.add(mesh(new THREE.BoxGeometry(w, h, 4), seed % 2 ? M.sidingAlt : M.siding, 0, h / 2, 0, { cast: false }));
    for (const sx of [-1, 1]) {
      const rf = mesh(new THREE.BoxGeometry(w * 0.6, 0.15, 4.3), M.roof, sx * w * 0.25, h + w * 0.13, 0, { cast: false });
      rf.rotation.z = -sx * 0.48;
      g.add(rf);
    }
    for (let i = 0; i < 3; i++) {
      if (r() < 0.55) {
        const wx = -w / 3 + i * (w / 3);
        g.add(mesh(new THREE.PlaneGeometry(0.7, 0.8), winLit, wx, 1.3 + (r() < 0.4 ? 1.5 : 0), 2.01, { cast: false }));
      }
    }
    add(g, x, -0.1, z, ry);
  };
  house(-13, 23, 7, 3.6, 4, Math.PI);
  house(-3, 24, 6, 3.2, 7, Math.PI);
  house(7, 23, 7, 4.2, 9, Math.PI);
  house(16, 22, 6, 3.0, 12, Math.PI);
  house(-14, 0, 6, 3.4, 15, Math.PI / 2);
  house(15.5, -1, 6, 3.6, 18, -Math.PI / 2);
  // bare trees
  const bark = surface({ color: 0x1b1410, roughness: 1 });
  const tree = (x, z, seed) => {
    const r = T.rng(seed);
    const branch = (from, dir, len, rad, depth) => {
      const to = from.clone().addScaledVector(dir, len);
      const g = new THREE.CylinderGeometry(rad * 0.65, rad, len, 6);
      const m = mesh(g, bark, 0, 0, 0, { cast: false });
      m.position.copy(from).add(to).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir);
      root.add(m);
      if (depth > 0) {
        for (let i = 0; i < 3; i++) {
          const d = dir.clone().add(V3(r() - 0.5, r() * 0.4, r() - 0.5).multiplyScalar(1.5)).normalize();
          branch(to, d, len * (0.62 + r() * 0.15), rad * 0.55, depth - 1);
        }
      }
    };
    branch(V3(x, -0.1, z), V3(0, 1, 0), 1.6, 0.16, 3);
    block('ground', x - 0.2, x + 0.2, z - 0.2, z + 0.2);
  };
  tree(-5.6, 6.2, 5);
  tree(6.3, 7.4, 8);
  // street lamp
  B.box(M.metal, 0.1, 4.2, 0.1, 4.2, 2.0, 9.75);
  B.box(M.metal, 0.5, 0.06, 0.1, 3.98, 4.12, 9.75);
  add(mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 0.9) }), 0, 0, 0, { cast: false }), 3.75, 4.02, 9.75);
  const car = P.policeCar(M);
  add(car.group, -3.6, -0.07, 11.55);
  // moon + stars
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow('rgba(225,235,255,1)', 'rgba(160,180,255,0)'), fog: false, depthWrite: false }));
  moon.scale.set(7, 7, 1);
  add(moon, 13, 15, -34);
  const starGeo = new THREE.BufferGeometry();
  const sr = T.rng(99), stars = [];
  for (let i = 0; i < 500; i++) {
    const a = sr() * Math.PI * 2, e = 0.12 + sr() * 1.3;
    stars.push(Math.cos(a) * Math.cos(e) * 60, Math.sin(e) * 60, Math.sin(a) * Math.cos(e) * 60);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  const starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x9fb0d0, size: 1.2, sizeAttenuation: false, fog: false }));
  root.add(starField);
  // falling snow
  const flakes = 900, sp = new Float32Array(flakes * 3), sv = new Float32Array(flakes);
  const fr = T.rng(7);
  for (let i = 0; i < flakes; i++) {
    sp[i * 3] = -12 + fr() * 24;
    sp[i * 3 + 1] = fr() * 6;
    sp[i * 3 + 2] = 2.7 + fr() * 13;
    sv[i] = 0.35 + fr() * 0.45;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const flakeTex = T.glow('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const snowPts = new THREE.Points(snowGeo, new THREE.PointsMaterial({ map: flakeTex, color: 0xdfe8ff, size: 0.04, transparent: true, depthWrite: false, opacity: 0.9 }));
  snowPts.frustumCulled = false;
  root.add(snowPts);

  // ---------------------------------------------------------------- living room
  const sofa = add(P.sofa(M), -3.93, 0, -3.0, Math.PI / 2);
  block('ground', -4.45, -3.42, -4.22, -1.78);
  const rug = flat(T.rug(), 2.5, 1.9);
  rug.rotation.x = -Math.PI / 2;
  rug.rotation.z = Math.PI / 2;
  add(rug, -2.7, 0.006, -3.0);
  rug.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  add(P.coffeeTable(M), -2.62, 0, -3.0, Math.PI / 2);
  block('ground', -2.95, -2.3, -3.56, -2.44);
  const tvScreen = makeTvScreen();
  const tv = P.tvUnit(M, tvScreen.material);
  add(tv.group, -2.6, 0, -5.68);
  block('ground', -3.3, -1.9, -5.95, -5.42);
  const tree2 = P.christmasTree(M);
  add(tree2.group, -3.85, 0, -5.3);
  block('ground', -4.45, -3.35, -5.95, -4.8);
  const gifts = [
    [0.34, 0.22, 0.3, M.blue, M.gold, -3.2, -5.45, 0.3],
    [0.24, 0.3, 0.24, M.red, M.paper, -3.62, -4.66, -0.2],
    [0.3, 0.16, 0.22, M.green, M.redRibbon, -4.2, -4.55, 0.5],
  ];
  for (const [w, h, d, pm, rm, x, z, ry] of gifts) add(P.present(M, w, h, d, pm, rm), x, 0, z, ry);
  const tagGift = add(P.present(M, 0.4, 0.3, 0.34, M.white, M.redRibbon), -3.05, 0, -4.85, -0.35);
  const tagTex = tex.labels.clone();
  tagTex.needsUpdate = true;
  tagTex.repeat.set(1, 1 / 6);
  tagTex.offset.set(0, 1 - 3 / 6);
  const tag = flat(tagTex, 0.2, 0.056, { transparent: true });
  tag.position.set(0, 0.16, 0.176);
  tagGift.add(tag);
  const lamp = P.floorLamp(M);
  add(lamp.group, -4.12, 0, -0.55);
  block('ground', -4.32, -3.92, -0.75, -0.35);
  add(P.bookshelf(M), 1.78, 0, -0.22, Math.PI);
  block('ground', 1.28, 2.3, -0.42, 0);

  // pudding table
  add(P.table(M, 0.8, 0.8, 0.56, M.woodPale), 1.45, 0, -5.12);
  const tablePuddings = [];
  for (const [dx, dz] of [[-0.2, 0.14], [0.18, 0.18], [0.02, -0.2]]) tablePuddings.push(add(P.pudding(M, { scale: 1.3 }), 1.45 + dx, 0.587, -5.12 + dz, dx * 4));
  add(P.chair(M, 0.3, M.woodMid), 1.45, 0, -5.68);
  add(P.chair(M, 0.3, M.woodMid), 2.06, 0, -5.1, -Math.PI / 2);
  block('ground', 1.0, 2.44, -5.95, -4.7);

  // crayon drawings
  const drawing = flat(tex.drawing1, 0.62, 0.62 * (tex.drawing1.image.height / tex.drawing1.image.width));
  add(drawing, 2.43, 1.33, -1.72, -Math.PI / 2);
  for (const [dy, dz] of [[0.3, -0.27], [0.3, 0.27]]) B.box(M.furLight, 0.008, 0.05, 0.12, 2.425, 1.33 + dy, -1.72 + dz);
  const extra = (t, x, y, z, ry, s) => {
    const d = flat(t, s, s * (t.image.height / t.image.width), { color: 0xd8d4cc });
    d.rotation.z = (x + z) % 0.2 - 0.1;
    add(d, x, y, z, ry);
    d.rotation.z = ((x * 7 + z * 3) % 0.24) - 0.12;
  };
  extra(tex.drawing2, -4.485, 1.45, -1.1, Math.PI / 2, 0.42);
  extra(tex.drawing1, -4.485, 1.62, -4.55, Math.PI / 2, 0.34);
  extra(tex.drawing2, -1.45, 1.55, -5.985, 0, 0.36);

  // ---------------------------------------------------------------- bears that watch you
  const bears = [];
  const bear = (x, y, z, ry, opts) => {
    const b = P.teddy(M, opts);
    add(b.group, x, y, z, ry);
    bears.push(b);
    return b;
  };
  bear(-3.92, 0.53, -2.35, Math.PI / 2, { scale: 0.95 });
  bear(-3.95, 0.53, -3.65, Math.PI / 2 - 0.2, { scale: 0.7, fur: M.furPink });
  bear(-1.98, 0.5, -5.55, 0, { scale: 0.62, fur: M.furLight, light: M.fur });
  bear(1.78, 1.73, -0.25, Math.PI, { scale: 0.55 });
  bear(0.45, 0, -10.6, -0.3, { scale: 0.8, bow: M.blue });

  // ---------------------------------------------------------------- kitchen
  B.box(M.woodMid, 1.8, 0.86, 0.58, 3.55, 0.43, -5.7);
  B.box(M.white, 1.86, 0.05, 0.64, 3.55, 0.885, -5.68);
  for (let x = 2.95; x < 4.4; x += 0.45) {
    B.box(M.woodDark, 0.4, 0.62, 0.02, x, 0.42, -5.4);
    B.box(M.chrome, 0.1, 0.02, 0.02, x, 0.68, -5.38);
  }
  B.box(M.black, 0.55, 0.02, 0.45, 4.05, 0.92, -5.68);
  for (const [dx, dz] of [[-0.13, -0.1], [0.13, -0.1], [-0.13, 0.12], [0.13, 0.12]]) B.box(M.metal, 0.14, 0.012, 0.14, 4.05 + dx, 0.935, -5.68 + dz);
  B.box(M.metal, 0.5, 0.012, 0.36, 3.05, 0.915, -5.68);
  B.box(M.chrome, 0.03, 0.26, 0.03, 3.05, 1.03, -5.92);
  B.box(M.chrome, 0.03, 0.03, 0.2, 3.05, 1.16, -5.83);
  B.box(M.woodMid, 1.8, 0.66, 0.34, 3.55, 1.86, -5.83);
  for (let x = 2.95; x < 4.4; x += 0.45) B.box(M.woodDark, 0.4, 0.56, 0.02, x, 1.86, -5.65);
  block('ground', 2.56, 4.48, -6, -5.36);
  const fridge = P.fridge(M, tex.labels);
  add(fridge.group, 5.4, 0, -5.62);
  block('ground', 4.94, 5.94, -6, -5.24);
  const note = flat(tex.note, 0.2, 0.25);
  note.position.set(0.28, 1.34, 0.072);
  fridge.door.add(note);
  const drawing2 = flat(tex.drawing2, 0.34, 0.34 * (tex.drawing2.image.height / tex.drawing2.image.width));
  drawing2.position.set(0.56, 1.02, 0.072);
  drawing2.rotation.z = -0.06;
  fridge.door.add(drawing2);
  for (const [x, y, m] of [[0.28, 1.47, M.redRibbon], [0.56, 1.16, M.blue], [0.7, 1.55, M.gold]]) fridge.door.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 12), m, x, y, 0.08).rotateX(Math.PI / 2));
  add(P.table(M, 1.0, 0.7, 0.75), 4.25, 0, -2.4);
  add(P.chair(M), 4.25, 0, -3.0);
  add(P.chair(M), 4.95, 0, -2.3, -Math.PI / 2 + 0.3);
  add(P.pudding(M, { scale: 1.2 }), 4.1, 0.776, -2.35);
  add(P.pudding(M, { scale: 1.2 }), 4.45, 0.776, -2.5, 2);
  block('ground', 3.72, 4.78, -2.78, -2.02);
  B.box(M.white, 0.5, 0.05, 0.5, 4.25, 2.66, -3);
  const kitchenBulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.45, 1.1) });
  add(mesh(new THREE.BoxGeometry(0.36, 0.03, 0.36), kitchenBulb, 0, 0, 0, { cast: false }), 4.25, 2.62, -3);

  // ---------------------------------------------------------------- hallway
  const hallWardrobe = P.wardrobe(M, { w: 1.14, h: 2.1, d: 0.56 });
  add(hallWardrobe.group, -1.22, 0, -8.7, Math.PI / 2);
  // its louvres catch a little cold light so you can tell what you are hiding behind
  const louvre = M.woodMid.clone();
  louvre.emissive.setHex(0x231a13);
  louvre.emissiveIntensity = 0;
  hallWardrobe.group.traverse((o) => o.material === M.woodMid && (o.material = louvre));
  block('ground', -1.55, -0.9, -9.34, -8.06);
  const frameMat = M.gold;
  for (const [z, t, s] of [[-6.9, tex.drawing1, 0.3], [-7.9, tex.drawing2, 0.36], [-9.9, tex.drawing1, 0.26]]) {
    B.box(frameMat, 0.015, s * 0.82 + 0.06, s + 0.06, 0.695, 1.5, z);
    const p = flat(t, s, s * 0.8, { color: 0xc8c2b8 });
    add(p, 0.685, 1.5, z, -Math.PI / 2);
  }
  const hallShade = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.75, 0.4) });
  add(mesh(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), hallShade, 0, 0, 0, { cast: false }), -0.1, 2.7, -8.4);

  // basement door
  const basePivot = add(new THREE.Group(), -0.6, 0, -11.04);
  const bdMat = surface({ map: T.door(8, '#46362a'), roughness: 0.75 });
  basePivot.add(mesh(new THREE.BoxGeometry(1.0, 2.09, 0.05), bdMat, 0.5, 1.045, 0));
  basePivot.add(mesh(new THREE.SphereGeometry(0.03, 12, 12), M.metal, 0.88, 1.0, 0.045));
  basePivot.add(mesh(new THREE.BoxGeometry(0.07, 0.11, 0.015), M.metal, 0.88, 0.88, 0.035));
  const signM = flat(tex.sign, 0.46, 0.29);
  signM.position.set(0.48, 1.52, 0.032);
  signM.rotation.z = 0.05;
  basePivot.add(signM);
  const baseCol = block('ground', -0.62, 0.42, -11.14, -11.0, 'basementDoor');

  // colliders for walls
  block('ground', -4.64, -0.55, -0.1, 0.08);
  block('ground', 0.55, 6.12, -0.1, 0.08);
  block('ground', -4.66, -4.44, -6, 0);
  block('ground', -4.56, -0.9, -6.12, -5.94);
  block('ground', 0.7, 2.5, -6.12, -5.94);
  block('ground', 2.5, 6.06, -6.12, -5.94);
  block('ground', 2.42, 2.58, -6, -4.3);
  block('ground', 2.42, 2.58, -2.9, 0);
  block('ground', 5.96, 6.14, -6, 0);
  block('ground', -1.02, -0.9, -11.1, -9.3);
  block('ground', -1.02, -0.9, -8.1, -6);
  block('ground', 0.7, 0.82, -11.1, -6);
  block('ground', -1.02, -0.6, -11.14, -11);
  block('ground', 0.4, 0.82, -11.14, -11);

  // ---------------------------------------------------------------- stairs
  const run = 3.48 / 16;
  for (let i = 0; i < 16; i++) {
    const top = -(i + 1) * 0.2;
    B.box(M.porchFloor, 1.6, top - BASEMENT_Y + 0.1, run, -0.1, (top + BASEMENT_Y - 0.1) / 2, -11.12 - run * (i + 0.5));
    B.box(M.woodDark, 1.6, 0.03, 0.04, -0.1, top, -11.12 - run * i - 0.02);
  }
  for (const x of [-0.96, 0.76]) B.box(M.brick, 0.12, H - BASEMENT_Y, 3.5, x, (H + BASEMENT_Y) / 2, -12.87);
  const ceilS = mesh(new THREE.BoxGeometry(1.72, 0.1, 4.7), M.concrete, -0.1, 1.1, -12.9);
  ceilS.rotation.x = -0.72;
  root.add(ceilS);
  const rail = mesh(new THREE.BoxGeometry(0.05, 0.06, 4.6), M.woodDark, -0.83, -0.75, -12.87);
  rail.rotation.x = -0.745;
  root.add(rail);

  // ---------------------------------------------------------------- basement
  const BY = BASEMENT_Y, CY = -0.6;
  B.box(M.concrete, 7.2, 0.1, 6.1, -0.5, BY - 0.05, -17.55);
  B.box(M.concrete, 7.2, 0.1, 6.1, -0.5, CY + 0.05, -17.55);
  wall(B, M.brick, 'x', -20.56, -4.12, 3.12, [], 0.12, BY, CY);
  wall(B, M.brick, 'z', -4.06, -20.5, -14.6, [], 0.12, BY, CY);
  wall(B, M.brick, 'z', 3.06, -20.5, -14.6, [], 0.12, BY, CY);
  wall(B, M.brick, 'x', -14.54, -4.12, 3.12, [{ a: -0.9, b: 0.7, top: CY }], 0.12, BY, CY);
  for (let z = -15.4; z > -20.4; z -= 1.25) B.box(M.woodDark, 7, 0.14, 0.12, -0.5, CY - 0.07, z);
  const pipe = (x, y, z, len, axis) => {
    const p = mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 10), M.metal, x, y, z);
    if (axis === 'x') p.rotation.z = Math.PI / 2;
    if (axis === 'z') p.rotation.x = Math.PI / 2;
    root.add(p);
  };
  pipe(-0.5, -0.82, -20.38, 7, 'x');
  pipe(-3.85, -0.9, -17.5, 6, 'z');
  pipe(-3.85, -1.9, -20.2, 2.2, 'y');
  // washer, shelves, boxes, old presents
  B.box(M.white, 0.65, 0.9, 0.65, -3.66, BY + 0.45, -16.2);
  const drum = mesh(new THREE.TorusGeometry(0.19, 0.035, 10, 28), M.chrome, -3.32, BY + 0.45, -16.2);
  drum.rotation.y = Math.PI / 2;
  root.add(drum);
  for (const y of [0.4, 1.0, 1.6]) {
    B.box(M.woodDark, 0.45, 0.05, 2.4, -3.78, BY + y, -18.6);
    for (let k = 0; k < 4; k++) {
      const s = 0.24 + ((k * 7 + y * 10) % 3) * 0.05;
      B.box(k % 2 ? M.furLight : M.woodPale, 0.34, s, 0.4, -3.78, BY + y + 0.025 + s / 2, -19.5 + k * 0.57);
    }
  }
  for (const z of [-19.8, -17.4]) B.box(M.woodDark, 0.48, 1.9, 0.05, -3.78, BY + 0.95, z);
  const old = [[M.red, M.gold], [M.green, M.redRibbon], [M.blue, M.paper], [M.white, M.redRibbon]];
  [[2.55, -19.95, 0.55], [2.0, -20.1, 0.4], [2.6, -19.3, 0.35], [-3.6, -15.1, 0.5]].forEach(([x, z, s], i) => {
    add(P.present(M, s, s * 0.8, s, old[i][0], old[i][1]), x, BY, z, i);
  });
  block('basement', -4.3, -3.25, -16.6, -15.75);
  block('basement', -4.3, -3.5, -19.85, -17.3);
  block('basement', 1.7, 3.1, -20.6, -19.0);
  block('basement', -4.3, -3.2, -15.4, -14.6);
  // tea party
  add(P.table(M, 1.25, 0.75, 0.52, M.woodPale), -0.75, BY, -18.25);
  block('basement', -1.45, -0.05, -18.7, -17.8);
  const vchair = add(P.chair(M, 0.34, M.woodPale), -0.75, BY, -19.2);
  block('basement', -1.2, -0.3, -19.6, -18.7);
  for (const [dx, dz, r] of [[-0.42, 0.1, 0.3], [0.0, 0.18, -0.2], [0.42, 0.05, 1.4], [-0.3, -0.2, 2], [0.28, -0.22, 0]]) add(P.pudding(M, { scale: 1.2 }), -0.75 + dx, BY + 0.547, -18.25 + dz, r);
  for (const [dx, dz] of [[-0.55, -0.26], [0.55, -0.24], [0.02, -0.04]]) {
    const c = P.candle(M, 0.12);
    add(c.group, -0.75 + dx, BY + 0.545, -18.25 + dz);
    (vchair.userData.flames ||= []).push(c.flame);
  }
  add(P.chair(M, 0.3), -1.75, BY, -18.25, Math.PI / 2);
  add(P.chair(M, 0.3), 0.25, BY, -18.25, -Math.PI / 2);
  bear(-1.75, BY + 0.32, -18.25, Math.PI / 2, { scale: 0.85 });
  bear(0.25, BY + 0.32, -18.25, -Math.PI / 2, { scale: 0.85, fur: M.furLight, light: M.fur });
  bear(-1.45, BY, -19.6, 0.4, { scale: 1.1, fur: M.furPink, bow: M.blue });
  bear(0.55, BY, -19.3, -0.5, { scale: 0.7 });
  bear(-3.75, BY + 1.62, -18.0, Math.PI / 2, { scale: 0.7 });
  block('basement', -2.0, -1.5, -18.5, -18.0);
  block('basement', 0.0, 0.5, -18.5, -18.0);
  const banner = flat(tex.banner, 2.9, 2.9 * (220 / 1600), { transparent: true, emissive: 0x222222, emissiveMap: tex.banner });
  add(banner, -0.7, -1.18, -20.49);
  const dotMats = [0xff4b3a, 0xffd14a, 0x52d36a, 0x4aa8ff].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  for (let i = 0; i < 40; i++) {
    const x = -3.6 + i * 0.16;
    add(mesh(new THREE.SphereGeometry(0.018, 8, 8), dotMats[i % 4], 0, 0, 0, { cast: false }), x, -0.82 - Math.abs(Math.sin(i * 0.55)) * 0.14, -20.45);
  }
  // hanging bulb
  const bulbPivot = add(new THREE.Group(), -0.55, CY, -17.35);
  bulbPivot.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 6), M.black, 0, -0.25, 0, { cast: false }));
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.9, 1.5) });
  bulbPivot.add(mesh(new THREE.SphereGeometry(0.05, 14, 14), bulbMat, 0, -0.54, 0, { cast: false, receive: false }));
  // hiding wardrobe
  const cellarWardrobe = P.wardrobe(M, { w: 1.12, h: 1.98, d: 0.66 });
  add(cellarWardrobe.group, 2.66, BY, -17.0, -Math.PI / 2);
  block('basement', 2.3, 3.1, -17.6, -16.42);
  block('basement', -4.3, -4, -20.5, -14.6);
  block('basement', 3, 3.3, -20.5, -14.6);
  block('basement', -4.2, 3.2, -20.8, -20.5);
  block('basement', -4.2, -0.9, -14.7, -14.45);
  block('basement', 0.7, 3.2, -14.7, -14.45);
  const stairGate = block('basement', -0.9, 0.7, -14.66, -14.5, 'stairGate');
  stairGate.on = false;

  B.flush(root);

  // ---------------------------------------------------------------- lights
  const L = {};
  const point = (name, color, intensity, dist, x, y, z, zone) => {
    const l = new THREE.PointLight(color, intensity, dist, 2);
    l.position.set(x, y, z);
    l.userData = { base: intensity, zone };
    root.add(l);
    L[name] = l;
    return l;
  };
  L.hemi = new THREE.HemisphereLight(0x3a4c70, 0x14100c, 0.55);
  root.add(L.hemi);
  L.moon = new THREE.DirectionalLight(0x8ea8e0, 0.45);
  L.moon.position.set(-5, 9, 7);
  root.add(L.moon);
  point('porch', 0xffb76a, 7, 8, 0.82, 1.92, 0.42, ['outside']);
  point('cop', 0xff1a1a, 0, 16, -3.85, 1.85, 11.55, ['outside']);
  point('street', 0xffc27a, 16, 11, 3.7, 3.8, 9.7, ['outside']);
  point('lamp', 0xffa55a, 6, 8, -4.05, 1.55, -0.62, ['outside', 'inside']);
  point('kitchen', 0xf2e6c8, 6, 7, 4.25, 2.35, -3.0, ['inside']);
  point('hall', 0xffa860, 1.6, 5, -0.1, 2.45, -8.4, ['inside']);
  point('tree', 0xff6040, 1.6, 4.5, -3.45, 1.0, -4.95, ['inside']);
  point('accent', 0xcfe6ff, 0, 3.5, 5.35, 1.5, -5.2, ['outside', 'inside']); // TV or open fridge
  point('bulb', 0xffb060, 9, 10, -0.55, -1.16, -17.35, ['basement']);
  point('candles', 0xff8c30, 2.2, 4.5, -0.75, BY + 0.95, -18.2, ['basement']);
  L.bulb.castShadow = true;
  L.bulb.shadow.mapSize.set(512, 512);
  L.bulb.shadow.bias = -0.004;
  L.bulb.shadow.radius = 4;
  L.key = new THREE.SpotLight(0xffc48a, 26, 9, 1.32, 0.85, 1.8);
  L.key.position.set(-1.1, 2.66, -2.9);
  L.key.target.position.set(-1.25, 0, -3.1);
  L.key.userData = { base: 26, zone: ['outside', 'inside'] };
  L.key.castShadow = true;
  L.key.shadow.mapSize.set(1024, 1024);
  L.key.shadow.bias = -0.0008;
  L.key.shadow.radius = 5;
  L.key.shadow.autoUpdate = false;
  L.key.shadow.needsUpdate = true;
  root.add(L.key, L.key.target);

  // ---------------------------------------------------------------- doors & state
  const doors = {
    front: { k: 0, target: 0, speed: 1.1, apply: (k) => (frontPivot.rotation.y = k * 1.85), col: frontCol },
    basement: { k: 0, target: 0, speed: 0.8, apply: (k) => (basePivot.rotation.y = k * 1.65), col: baseCol },
    fridge: { k: 0, target: 0, speed: 1.3, apply: (k) => (fridge.door.rotation.y = -k * 2.0) },
    hallWardrobe: { k: 0, target: 0, speed: 3.5, apply: (k) => hallWardrobe.setOpen(k) },
    cellarWardrobe: { k: 0, target: 0, speed: 2.2, apply: (k) => cellarWardrobe.setOpen(k) },
  };

  const world = {
    root, colliders, lights: L, doors, bears, tv: tvScreen, tvGroup: tv.group,
    drawing, note, drawing2, tagGift, tablePuddings, fridge, car, porchBulbMat, snowman,
    lamp, kitchenBulb, hallShade, bulbPivot, vchair, banner, stairGate,
    stars: starField, snowPoints: snowPts, moonSprite: moon, police: true,
    power: 1, flicker: 0, fridgeGlow: 0, slatLight: false, zone: 'outside',
    setDoor(name, open, speed) {
      const d = doors[name];
      d.target = +open;
      if (speed) d.speed = speed;
      if (d.col) d.col.on = !(open >= 1);
    },
    snapDoor(name, open) {
      const d = doors[name];
      d.k = d.target = open ? 1 : 0;
      d.apply(d.k);
      if (d.col) d.col.on = !open;
    },
    setZone(zone) {
      this.zone = zone;
      for (const l of Object.values(L)) {
        if (l.userData.zone) l.visible = l.userData.zone.includes(zone);
      }
      L.moon.visible = zone !== 'basement';
    },
    update(dt, t, camera) {
      for (const d of Object.values(doors)) {
        if (d.k !== d.target) {
          d.k += Math.sign(d.target - d.k) * Math.min(Math.abs(d.target - d.k), dt * d.speed);
          d.apply(d.k);
        }
      }
      const P0 = this.power;
      let fl = 1;
      if (this.flicker > 0) {
        this.flicker -= dt;
        fl = this.calm ? 0.75 + Math.sin(t * 9) * 0.1 : Math.random() < 0.5 ? 0.08 : 0.9 + Math.random() * 0.3;
      }
      const house = P0 * fl;
      for (const n of ['lamp', 'kitchen', 'hall', 'key']) L[n].intensity = L[n].userData.base * house;
      // while you hide, cold moonlight in the hallway lets you see out between the slats
      L.hall.color.setHex(this.slatLight ? 0x6f8ed8 : 0xffa860);
      if (this.slatLight) L.hall.intensity = 10;
      louvre.emissiveIntensity = this.slatLight ? 1 : 0;
      lamp.shadeMat.emissiveIntensity = 0.9 * house;
      kitchenBulb.color.setRGB(1.6 * house, 1.45 * house, 1.1 * house);
      hallShade.color.setRGB(1.1 * house + 0.02, 0.75 * house + 0.012, 0.4 * house + 0.006);
      const tc = tree2.lightColors[Math.floor(t * 1.3) % 4];
      L.tree.color.setHex(tc);
      L.tree.intensity = 1.6 * house;
      tree2.lightMats.forEach((m, i) => {
        const on = house > 0.5 && Math.sin(t * 2.6 + i * 1.9) > -0.35;
        m.color.setHex(tree2.lightColors[i]).multiplyScalar(on ? 2.4 : 0.06);
      });
      tree2.starMat.color.setRGB(1.8 * house + 0.03, 1.3 * house + 0.02, 0.4 * house);
      const phase = (t * 1.6) % 1;
      const redOn = phase < 0.5 && (t * 9) % 1 < 0.6, blueOn = phase >= 0.5 && (t * 9) % 1 < 0.6;
      const cop = this.police ? (this.calm ? 14 : 40) : 0;
      L.cop.color.setHex(blueOn ? 0x1a46ff : 0xff1a1a);
      L.cop.intensity = redOn || blueOn ? cop : 0;
      car.red.color.setRGB(redOn && this.police ? 6 : 0.15, 0, 0);
      car.blue.color.setRGB(0, blueOn && this.police ? 0.6 : 0, blueOn && this.police ? 6 : 0.15);
      for (let i = 0; i < flakes; i++) {
        let y = sp[i * 3 + 1] - sv[i] * dt;
        sp[i * 3] += Math.sin(t * 0.7 + i) * dt * 0.12;
        if (y < -0.05) y += 6;
        sp[i * 3 + 1] = y;
      }
      snowGeo.attributes.position.needsUpdate = true;
      const flick = 0.85 + Math.sin(t * 23) * 0.07 + Math.random() * 0.1;
      L.candles.intensity = 2.2 * flick;
      (vchair.userData.flames || []).forEach((f, i) => f.scale.set(1, 1.9 + Math.sin(t * 17 + i * 2) * 0.4, 1));
      bulbPivot.rotation.z = Math.sin(t * 1.35) * 0.16;
      bulbPivot.rotation.x = Math.sin(t * 0.9 + 1) * 0.05;
      L.bulb.position.set(-0.55 + Math.sin(bulbPivot.rotation.z) * 0.54, CY - 0.54 * Math.cos(bulbPivot.rotation.z), -17.35 - Math.sin(bulbPivot.rotation.x) * 0.54);
      tvScreen.update(dt, t);
      const tvOn = tvScreen.mode !== 0, a = L.accent;
      a.position.set(tvOn ? -2.65 : 5.35, tvOn ? 0.95 : 1.55, tvOn ? -5.1 : -4.9);
      a.color.setHex(tvOn ? 0x7fa8ff : 0xcfe6ff);
      a.distance = tvOn ? 4.5 : 3.5;
      a.intensity = tvOn ? (tvScreen.mode === 3 ? 0.9 : 2.2) * (0.75 + Math.random() * 0.35) : this.fridgeGlow;
      fridge.glint.material.opacity = 0.45 + 0.45 * Math.sin(t * 5.5);
      // the bears only turn their heads while you are not looking
      const fwd = V3(0, 0, -1).applyQuaternion(camera.quaternion);
      const bp = V3(0, 0, 0);
      for (const b of bears) {
        b.group.getWorldPosition(bp);
        const to = bp.clone().add(V3(0, 0.3, 0)).sub(camera.position);
        const dist = to.length();
        if (dist > 7 || to.normalize().dot(fwd) > 0.62) continue;
        const local = b.group.worldToLocal(camera.position.clone());
        b.head.rotation.y = THREE.MathUtils.clamp(Math.atan2(local.x, local.z), -1.35, 1.35);
        b.head.rotation.x = THREE.MathUtils.clamp(-Math.atan2(local.y - 0.39, Math.hypot(local.x, local.z)), -0.5, 0.4);
      }
    },
  };
  return world;
}

// CRT: off / static / "bodycam feed" / cartoon.
function makeTvScreen() {
  const [c, g] = T.canvas(160, 112);
  const cartoon = T.toTex(c, { repeat: false });
  const [oc, og] = T.canvas(512, 356);
  const overlay = T.toTex(oc, { repeat: false });
  const target = new THREE.WebGLRenderTarget(480, 334, { type: THREE.HalfFloatType });
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uMode: { value: 0 }, uTime: { value: 0 }, uFeed: { value: target.texture },
      uCartoon: { value: cartoon }, uOverlay: { value: overlay }, uGain: { value: 1.6 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      uniform float uMode, uTime, uGain; uniform sampler2D uFeed, uCartoon, uOverlay; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec2 c = vUv - 0.5; vec2 uv = 0.5 + c*(1.0 + 0.12*dot(c,c));
        vec3 col = vec3(0.004,0.006,0.006);
        float n = hash(floor(uv*vec2(160.0,112.0)) + floor(uTime*24.0)*1.37);
        if (uMode > 0.5 && uMode < 1.5) col = vec3(n*n)*0.55 + 0.06*step(0.9, fract(uv.y*2.0 - uTime*0.8));
        else if (uMode > 1.5 && uMode < 2.5) {
          vec3 f = texture2D(uFeed, uv + vec2(0.004*step(0.97, fract(uv.y*3.0+uTime*1.7)),0.0)).rgb;
          float l = dot(f, vec3(0.3,0.55,0.15));
          col = mix(f, vec3(l)*vec3(0.85,1.05,0.95), 0.65)*uGain + (n-0.5)*0.05;
          vec4 o = texture2D(uOverlay, uv); col = mix(col, o.rgb*0.9, o.a);
        }
        else if (uMode > 2.5) col = texture2D(uCartoon, uv).rgb * 0.9;
        col *= 0.82 + 0.18*step(0.35, fract(uv.y*112.0*0.5));
        col *= smoothstep(0.75, 0.35, length(c));
        col += vec3(0.01,0.012,0.014);
        gl_FragColor = vec4(col,1.0);
      }`,
  });
  let acc = 1, drawn = '';
  const tv = {
    material, target, mode: 0,
    set(mode) {
      this.mode = mode;
      material.uniforms.uMode.value = mode;
    },
    drawOverlay(stamp) {
      if (stamp === drawn) return;
      drawn = stamp;
      og.clearRect(0, 0, 512, 356);
      og.font = 'bold 22px monospace';
      og.fillStyle = '#fff';
      og.shadowColor = '#000';
      og.shadowBlur = 3;
      og.textAlign = 'right';
      og.fillText(stamp, 496, 34);
      og.fillText('REED  BWC 07', 496, 60);
      og.textAlign = 'left';
      og.fillStyle = '#ff4040';
      og.beginPath();
      og.arc(26, 26, 8, 0, 7);
      og.fill();
      og.fillStyle = '#fff';
      og.fillText('LIVE', 42, 34);
      overlay.needsUpdate = true;
    },
    update(dt, t) {
      material.uniforms.uTime.value = t;
      acc += dt;
      if (this.mode !== 3 || acc < 0.1) return;
      acc = 0;
      // a little cartoon: a pudding bouncing over hills
      g.fillStyle = '#7ec8f2';
      g.fillRect(0, 0, 160, 112);
      g.fillStyle = '#62b95a';
      for (let i = -1; i < 5; i++) {
        g.beginPath();
        g.arc(((i * 56 - t * 14) % 280 + 280) % 280 - 40, 118, 40, 0, 7);
        g.fill();
      }
      const y = 72 - Math.abs(Math.sin(t * 3.4)) * 30, x = 80 + Math.sin(t * 0.8) * 22;
      g.fillStyle = '#ffd75a';
      g.beginPath();
      g.moveTo(x - 24, y + 24);
      g.lineTo(x - 15, y - 12);
      g.lineTo(x + 15, y - 12);
      g.lineTo(x + 24, y + 24);
      g.fill();
      g.fillStyle = '#7a3b12';
      g.fillRect(x - 16, y - 16, 32, 9);
      g.fillStyle = '#20100a';
      g.fillRect(x - 9, y + 2, 4, 6);
      g.fillRect(x + 6, y + 2, 4, 6);
      g.beginPath();
      g.arc(x + 0.5, y + 10, 5, 0, Math.PI);
      g.fill();
      g.fillStyle = '#fff';
      g.font = 'bold 16px sans-serif';
      g.fillText('★', 18 + Math.sin(t * 2) * 6, 28);
      g.fillText('★', 130, 20 + Math.cos(t * 1.7) * 6);
      cartoon.needsUpdate = true;
    },
  };
  return tv;
}
