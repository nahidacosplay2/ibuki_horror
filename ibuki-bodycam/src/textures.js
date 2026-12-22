// Procedural canvas textures — no external images needed for the house.
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function toTex(c, { repeat = true, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function speckle(g, w, h, r, n, alpha) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${alpha * r()})` : `rgba(0,0,0,${alpha * 1.4 * r()})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

function stains(g, w, h, r, n, rgb, maxR, alpha) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = 10 + r() * maxR;
    const gr = g.createRadialGradient(x, y, rad * 0.2, x, y, rad);
    gr.addColorStop(0, `rgba(${rgb},${alpha * r()})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

export function woodFloor(seed = 1, hue = 22, light = 17) {
  const r = rng(seed);
  const [c, g] = canvas(1024, 1024);
  const pw = 128;
  for (let i = 0; i < 8; i++) {
    let y = -r() * 500;
    while (y < 1024) {
      const len = 320 + r() * 420;
      const l = light + r() * 7;
      g.fillStyle = `hsl(${hue + r() * 8},${34 + r() * 12}%,${l}%)`;
      g.fillRect(i * pw, y, pw, len);
      g.save();
      g.beginPath();
      g.rect(i * pw, y, pw, len);
      g.clip();
      for (let k = 0; k < 22; k++) {
        const x = i * pw + r() * pw;
        const amp = 2 + r() * 8, freq = 0.004 + r() * 0.01, ph = r() * 7;
        g.strokeStyle = `rgba(${r() < 0.6 ? '15,8,4' : '190,140,90'},${0.08 + r() * 0.18})`;
        g.lineWidth = 0.6 + r() * 1.8;
        g.beginPath();
        for (let yy = y; yy < y + len; yy += 12) g.lineTo(x + Math.sin(yy * freq + ph) * amp, yy);
        g.stroke();
      }
      if (r() < 0.5) {
        const kx = i * pw + 20 + r() * 88, ky = y + r() * len;
        for (let q = 6; q > 0; q--) {
          g.strokeStyle = `rgba(20,10,5,${0.1 + q * 0.04})`;
          g.beginPath();
          g.ellipse(kx, ky, q * 2, q * 4, 0, 0, Math.PI * 2);
          g.stroke();
        }
      }
      g.restore();
      g.fillStyle = 'rgba(5,3,2,0.85)';
      g.fillRect(i * pw, y, pw, 3);
      g.fillStyle = 'rgba(10,8,6,0.7)';
      g.fillRect(i * pw + 10, y + 10, 4, 4);
      g.fillRect(i * pw + pw - 14, y + 10, 4, 4);
      y += len;
    }
    g.fillStyle = 'rgba(5,3,2,0.9)';
    g.fillRect(i * pw, 0, 2.5, 1024);
  }
  speckle(g, 1024, 1024, r, 9000, 0.07);
  stains(g, 1024, 1024, r, 25, '0,0,0', 120, 0.35);
  return toTex(c);
}

// 1.5 m x 2.7 m: wainscot panels below, patterned wallpaper above.
export function wallpaper(seed, { base = '#4d5a50', stripe = '#56645a', motif = '#8d7c55', wood = '#3a241a' } = {}) {
  const r = rng(seed);
  const W = 512, H = 922, px = H / 2.7;
  const [c, g] = canvas(W, H);
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 64) {
    g.fillStyle = stripe;
    g.fillRect(x + 18, 0, 28, H);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(x + 18, 0, 2, H);
    g.fillRect(x + 44, 0, 2, H);
  }
  g.fillStyle = motif;
  for (let y = 20; y < H; y += 92) {
    for (let x = 0; x < W; x += 64) {
      const ox = ((y / 92) | 0) % 2 ? 0 : 32;
      g.globalAlpha = 0.45 + r() * 0.2;
      g.beginPath();
      g.moveTo(x + ox, y - 13);
      g.quadraticCurveTo(x + ox + 12, y, x + ox, y + 13);
      g.quadraticCurveTo(x + ox - 12, y, x + ox, y - 13);
      g.fill();
      g.beginPath();
      g.arc(x + ox - 13, y, 3, 0, 7);
      g.arc(x + ox + 13, y, 3, 0, 7);
      g.arc(x + ox, y + 22, 2.4, 0, 7);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  stains(g, W, H * 0.7, r, 14, '40,25,8', 90, 0.45);
  stains(g, W, 60, r, 8, '20,12,0', 80, 0.6);
  // peeling strip
  const sx = 60 + r() * 380;
  g.fillStyle = '#8b826c';
  g.beginPath();
  g.moveTo(sx, 0);
  g.lineTo(sx + 26, 0);
  g.lineTo(sx + 12, 60 + r() * 80);
  g.closePath();
  g.fill();
  // wainscot
  const top = H - 0.95 * px;
  g.fillStyle = wood;
  g.fillRect(0, top, W, H - top);
  for (let x = 0; x < W; x += 128) {
    g.strokeStyle = 'rgba(0,0,0,0.6)';
    g.lineWidth = 6;
    g.strokeRect(x + 16, top + 40, 96, H - top - 92);
    g.strokeStyle = 'rgba(255,220,180,0.12)';
    g.lineWidth = 3;
    g.strokeRect(x + 22, top + 46, 84, H - top - 104);
  }
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(0,0,0,${r() * 0.2})`;
    g.lineWidth = 1;
    const x = r() * W, y = top + r() * (H - top);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + r() * 3 - 1.5, y + 20 + r() * 40);
    g.stroke();
  }
  g.fillStyle = '#4a2f22';
  g.fillRect(0, top, W, 16);
  g.fillStyle = 'rgba(255,230,200,0.2)';
  g.fillRect(0, top, W, 3);
  g.fillStyle = '#24150e';
  g.fillRect(0, H - 34, W, 34);
  speckle(g, W, H, r, 6000, 0.08);
  return toTex(c);
}

export function plaster(seed = 5, base = '#8b877d', stain = '90,70,40') {
  const r = rng(seed);
  const [c, g] = canvas(512, 512);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  speckle(g, 512, 512, r, 14000, 0.12);
  stains(g, 512, 512, r, 9, stain, 110, 0.45);
  g.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 4; i++) {
    let x = r() * 512, y = r() * 512;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 16; k++) {
      x += r() * 30 - 12;
      y += r() * 24 - 8;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return toTex(c);
}

export function tiles(seed = 7, a = '#9a958a', b = '#3f4a48') {
  const r = rng(seed);
  const [c, g] = canvas(512, 512);
  const s = 64;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? a : b;
      g.fillRect(x * s, y * s, s, s);
      g.fillStyle = `rgba(0,0,0,${r() * 0.14})`;
      g.fillRect(x * s, y * s, s, s);
    }
  }
  g.strokeStyle = 'rgba(30,25,20,0.8)';
  g.lineWidth = 2.5;
  for (let i = 0; i <= 8; i++) {
    g.beginPath();
    g.moveTo(i * s, 0);
    g.lineTo(i * s, 512);
    g.moveTo(0, i * s);
    g.lineTo(512, i * s);
    g.stroke();
  }
  stains(g, 512, 512, r, 16, '40,28,10', 80, 0.4);
  speckle(g, 512, 512, r, 5000, 0.08);
  return toTex(c);
}

export function concrete(seed = 9) {
  const r = rng(seed);
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#5c5a56';
  g.fillRect(0, 0, 512, 512);
  speckle(g, 512, 512, r, 24000, 0.14);
  stains(g, 512, 512, r, 30, '10,10,8', 90, 0.45);
  stains(g, 512, 512, r, 8, '80,60,30', 60, 0.3);
  g.strokeStyle = 'rgba(10,10,10,0.6)';
  for (let i = 0; i < 6; i++) {
    let x = r() * 512, y = r() * 512, ang = r() * 7;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 24; k++) {
      ang += r() - 0.5;
      x += Math.cos(ang) * 11;
      y += Math.sin(ang) * 11;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return toTex(c);
}

export function brick(seed = 11) {
  const r = rng(seed);
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#4b4640';
  g.fillRect(0, 0, 512, 512);
  const bh = 32, bw = 96;
  for (let row = 0; row < 16; row++) {
    for (let col = -1; col < 6; col++) {
      const x = col * bw + (row % 2) * (bw / 2);
      g.fillStyle = `hsl(${8 + r() * 14},${24 + r() * 16}%,${18 + r() * 12}%)`;
      g.fillRect(x + 3, row * bh + 3, bw - 6, bh - 6);
    }
  }
  speckle(g, 512, 512, r, 16000, 0.16);
  stains(g, 512, 512, r, 16, '0,0,0', 110, 0.5);
  stains(g, 512, 512, r, 6, '200,200,190', 50, 0.18);
  return toTex(c);
}

export function siding(seed = 13, color = [205, 10, 34]) {
  const r = rng(seed);
  const [c, g] = canvas(512, 512);
  const bh = 46.5;
  for (let i = 0; i < 11; i++) {
    g.fillStyle = `hsl(${color[0]},${color[1]}%,${color[2] + r() * 5}%)`;
    g.fillRect(0, i * bh, 512, bh);
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect(0, i * bh + bh - 7, 512, 7);
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.fillRect(0, i * bh, 512, 3);
  }
  speckle(g, 512, 512, r, 9000, 0.12);
  stains(g, 512, 512, r, 14, '0,0,0', 80, 0.35);
  return toTex(c);
}

export function snow(seed = 15) {
  const r = rng(seed);
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#c3cad6';
  g.fillRect(0, 0, 512, 512);
  stains(g, 512, 512, r, 90, '110,125,160', 60, 0.35);
  stains(g, 512, 512, r, 90, '255,255,255', 40, 0.6);
  speckle(g, 512, 512, r, 9000, 0.1);
  return toTex(c);
}

export function asphalt(seed = 17) {
  const r = rng(seed);
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#2a2b2e';
  g.fillRect(0, 0, 512, 512);
  speckle(g, 512, 512, r, 22000, 0.2);
  stains(g, 512, 512, r, 30, '190,200,220', 70, 0.18);
  return toTex(c);
}

export function door(seed, base = '#4a2a1d') {
  const r = rng(seed);
  const [c, g] = canvas(256, 512);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 200; i++) {
    g.strokeStyle = `rgba(${r() < 0.6 ? '0,0,0' : '255,210,170'},${r() * 0.14})`;
    g.lineWidth = 0.5 + r() * 2;
    const x = r() * 256;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + r() * 14 - 7, 170, x + r() * 14 - 7, 340, x + r() * 10 - 5, 512);
    g.stroke();
  }
  const panel = (x, y, w, h) => {
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(x, y, w, h);
    g.fillStyle = base;
    g.fillRect(x + 8, y + 8, w - 16, h - 16);
    g.fillStyle = 'rgba(255,220,180,0.13)';
    g.fillRect(x + 8, y + h - 10, w - 16, 3);
    g.fillRect(x + w - 10, y + 8, 3, h - 16);
  };
  panel(30, 40, 84, 190);
  panel(142, 40, 84, 190);
  panel(30, 280, 84, 190);
  panel(142, 280, 84, 190);
  speckle(g, 256, 512, r, 3000, 0.08);
  return toTex(c, { repeat: false });
}

export function rug(seed = 19) {
  const r = rng(seed);
  const [c, g] = canvas(512, 384);
  g.fillStyle = '#4e1418';
  g.fillRect(0, 0, 512, 384);
  const frame = (m, col, w) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.strokeRect(m, m, 512 - 2 * m, 384 - 2 * m);
  };
  frame(12, '#a9854d', 6);
  frame(30, '#1d2338', 18);
  frame(48, '#a9854d', 3);
  for (let x = 40; x < 480; x += 26) {
    g.fillStyle = '#b79560';
    g.beginPath();
    g.arc(x, 30, 4, 0, 7);
    g.arc(x, 354, 4, 0, 7);
    g.fill();
  }
  g.save();
  g.translate(256, 192);
  for (let k = 5; k > 0; k--) {
    g.fillStyle = k % 2 ? '#a9854d' : '#1d2338';
    g.beginPath();
    g.moveTo(0, -k * 24);
    g.lineTo(k * 34, 0);
    g.lineTo(0, k * 24);
    g.lineTo(-k * 34, 0);
    g.closePath();
    g.fill();
  }
  g.restore();
  speckle(g, 512, 384, r, 12000, 0.2);
  stains(g, 512, 384, r, 12, '0,0,0', 80, 0.45);
  return toTex(c, { repeat: false });
}

// Flashlight beam pattern: hot spot, soft rings, faint dirt.
export function flashlightCookie() {
  const r = rng(23);
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 256, 256);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.2, '#f4f1e8');
  gr.addColorStop(0.3, '#a9a79f');
  gr.addColorStop(0.45, '#bcb9b0');
  gr.addColorStop(0.62, '#6f6d68');
  gr.addColorStop(0.82, '#3c3b38');
  gr.addColorStop(1, '#000000');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  stains(g, 256, 256, r, 18, '0,0,0', 30, 0.18);
  return toTex(c, { repeat: false });
}

export function glow(inner = 'rgba(255,220,140,1)', outer = 'rgba(255,200,90,0)') {
  const [c, g] = canvas(128, 128);
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.35)'));
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return toTex(c, { repeat: false });
}

export function softShadow() {
  const [c, g] = canvas(128, 128);
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(0,0,0,0.75)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return toTex(c, { repeat: false });
}

export function houseNumber(text) {
  const [c, g] = canvas(256, 128);
  g.fillStyle = '#1b1b1d';
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#b89b55';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 240, 112);
  g.fillStyle = '#e8d9a8';
  g.font = 'bold 74px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 68);
  return toTex(c, { repeat: false });
}

export function doormat() {
  const r = rng(29);
  const [c, g] = canvas(384, 224);
  g.fillStyle = '#5a4126';
  g.fillRect(0, 0, 384, 224);
  speckle(g, 384, 224, r, 9000, 0.35);
  g.strokeStyle = '#22150a';
  g.lineWidth = 12;
  g.strokeRect(14, 14, 356, 196);
  g.fillStyle = '#1d1208';
  g.font = 'bold 62px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('WELCOME', 192, 112);
  return toTex(c, { repeat: false });
}
