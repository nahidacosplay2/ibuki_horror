// Geometry helpers: static boxes with world-space UVs, merged per material to keep draw calls low.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export class Builder {
  constructor() {
    this.buckets = new Map();
  }

  add(mat, geo, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, cast = true, receive = true } = {}) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz)
    );
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m);
    for (const name of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    }
    const key = `${mat.uuid}:${+cast}${+receive}`;
    if (!this.buckets.has(key)) this.buckets.set(key, { mat, cast, receive, geos: [] });
    this.buckets.get(key).geos.push(g);
  }

  box(mat, w, h, d, x, y, z, opts = {}) {
    const tile = mat.userData.tile || [1, 1];
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const faces = [
      [d, h, z, y], [d, h, z, y],
      [w, d, x, z], [w, d, x, z],
      [w, h, x, y], [w, h, x, y],
    ];
    for (let f = 0; f < 6; f++) {
      const [du, dv, ou, ov] = faces[f];
      for (let i = 0; i < 4; i++) {
        const k = f * 4 + i;
        uv.setXY(k, (uv.getX(k) * du + ou - du / 2) / tile[0], (uv.getY(k) * dv + ov - dv / 2) / tile[1]);
      }
    }
    this.add(mat, g, { x, y, z, ...opts });
  }

  flush(parent) {
    for (const b of this.buckets.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(b.geos, false), b.mat);
      mesh.castShadow = b.cast;
      mesh.receiveShadow = b.receive;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.buckets.clear();
  }
}

export function mesh(geo, mat, x = 0, y = 0, z = 0, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}
