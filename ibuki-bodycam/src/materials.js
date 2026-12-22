import * as THREE from 'three';
import * as T from './textures.js';

// Full PBR is wasted on a noisy bodycam and makes very large shaders with this many lights,
// so matte surfaces use Lambert and glossy ones Blinn-Phong.
export function surface({ roughness = 0.8, metalness = 0, ...opts } = {}) {
  if (roughness >= 0.45 && metalness < 0.5) return new THREE.MeshLambertMaterial(opts);
  const m = new THREE.MeshPhongMaterial({ ...opts, shininess: roughness < 0.2 ? 90 : 40, specular: 0x222222 });
  if (metalness >= 0.5) {
    m.specular.copy(m.color);
    m.color.multiplyScalar(0.6);
  }
  return m;
}

const std = (color, roughness = 0.8, metalness = 0, extra = {}) => surface({ color, roughness, metalness, ...extra });

function textured(map, tile, roughness = 0.85, bumpScale = 1.2, extra = {}) {
  const m = surface({ map, bumpMap: map, bumpScale, roughness, ...extra });
  m.userData.tile = tile;
  return m;
}

export function makeMaterials() {
  return {
    floor: textured(T.woodFloor(1), [2, 2], 0.55, 1.4),
    porchFloor: textured(T.woodFloor(4, 18, 14), [2, 2], 0.8, 2),
    wallLiving: textured(T.wallpaper(2), [1.5, 2.7], 0.92, 0.6),
    wallHall: textured(T.wallpaper(3, { base: '#574044', stripe: '#614a4d', motif: '#9a7f62' }), [1.5, 2.7], 0.92, 0.6),
    wallKitchen: textured(T.wallpaper(6, { base: '#8a7f62', stripe: '#928769', motif: '#5c6a58', wood: '#56604f' }), [1.5, 2.7], 0.85, 0.6),
    ceiling: textured(T.plaster(5), [2.4, 2.4], 0.95, 0.5),
    tiles: textured(T.tiles(7), [1.6, 1.6], 0.35, 0.8),
    concrete: textured(T.concrete(9), [2.2, 2.2], 0.95, 2),
    brick: textured(T.brick(11), [1.6, 1.6], 0.92, 4),
    siding: textured(T.siding(13), [2, 2], 0.85, 3),
    sidingAlt: textured(T.siding(31, [30, 14, 30]), [2, 2], 0.85, 3),
    snow: textured(T.snow(15), [5, 5], 0.75, 2),
    asphalt: textured(T.asphalt(17), [4, 4], 0.7, 1),
    roof: textured(T.snow(33), [3, 3], 0.9, 1),

    woodDark: std(0x2f1c12, 0.55),
    woodMid: std(0x6a452b, 0.6),
    woodPale: std(0xa77a4f, 0.65),
    sofa: std(0x3f4b5a, 0.95),
    sofaDark: std(0x333d4a, 0.95),
    cushion: std(0x8c2e3a, 0.95),
    white: std(0xd9d7cf, 0.32),
    whiteMatte: std(0xcfccc4, 0.9),
    metal: std(0x8e9296, 0.35, 0.85),
    black: std(0x0f0f11, 0.5),
    blackGloss: std(0x08080a, 0.12, 0.2),
    red: std(0x8c1a20, 0.6),
    redRibbon: std(0xc21f2e, 0.35, 0.15),
    green: std(0x1c4a2b, 0.9),
    greenDark: std(0x143720, 0.9),
    fur: std(0x8a5a35, 1),
    furLight: std(0xc79d6e, 1),
    furPink: std(0xc7798a, 1),
    gold: std(0xc9a24a, 0.28, 0.8),
    blue: std(0x2b4f9e, 0.3, 0.6),
    paper: std(0xe6dfce, 0.95),
    pudding: std(0xf0c84e, 0.25, 0, { emissive: 0x2a1c00 }),
    caramel: std(0x5b2a0a, 0.18),
    glass: surface({ color: 0xcfe8f0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }),
    windowGlass: surface({ color: 0x8aa0c0, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.16, depthWrite: false }),
    chrome: std(0xd0d4da, 0.15, 1),
  };
}
