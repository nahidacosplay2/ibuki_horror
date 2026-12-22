// First-person bodycam: mouse / drag / touch look, WASD, collisions, stairs, head bob, footsteps.
import * as THREE from 'three';
import { BASEMENT_Y } from './world.js';

const R = 0.24;
const EYE = 1.46; // chest-mounted camera
const RUN = 3.48 / 16;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Player {
  constructor(camera, world, canvas, sound) {
    this.camera = camera;
    this.world = world;
    this.canvas = canvas;
    this.sound = sound;
    this.pos = new THREE.Vector3(0.15, -0.07, 7.6);
    this.floor = -0.07;
    this.yaw = 0;
    this.pitch = -0.04;
    this.lookX = 0;
    this.lookY = 0;
    this.keys = new Set();
    this.stick = new THREE.Vector2();
    this.level = 'ground';
    this.frozen = true;
    this.hidden = null; // {yaw, spread} while inside a wardrobe
    this.cine = null;
    this.bobPhase = 0;
    this.stepAcc = 0;
    this.moveAmt = 0;
    this.shake = 0;
    this.yawVel = 0;
    this.pitchVel = 0;
    this.prevYaw = 0;
    this.prevPitch = 0;
    this.onAction = () => {};
    this.onLight = () => {};
    this.onPauseKey = () => {};
    this.eyeOverride = null;
    this.usedLock = false;
    this.bind();
  }

  bind() {
    const c = this.canvas;
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'KeyE' || e.code === 'Enter') this.onAction();
      if (e.code === 'KeyF') this.onLight();
      if (e.code === 'KeyP' || (e.code === 'Escape' && !document.pointerLockElement)) this.onPauseKey();
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    let drag = null;
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === c) this.look(e.movementX, e.movementY, 0.0022);
    });
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      if (document.pointerLockElement === c) {
        if (e.button === 0) this.onAction();
        return;
      }
      drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
      this.requestLock();
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id || document.pointerLockElement === c) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      this.look(dx, dy, 0.0042);
    });
    window.addEventListener('pointerup', (e) => {
      if (drag && e.pointerId === drag.id) {
        if (drag.moved < 6 && !document.pointerLockElement) this.onAction();
        drag = null;
      }
    });
    this.bindTouch();
  }

  requestLock() {
    if (matchMedia('(pointer: coarse)').matches) return;
    try {
      const p = this.canvas.requestPointerLock();
      if (p?.catch) p.catch(() => {});
    } catch {}
  }

  bindTouch() {
    const c = this.canvas;
    const stickEl = document.getElementById('stick');
    const knob = stickEl.querySelector('i');
    let moveId = null, lookId = null, origin = null, last = null, moved = 0, downAt = 0;
    const show = () => document.getElementById('touch').classList.remove('hidden');
    c.addEventListener('touchstart', (e) => {
      show();
      for (const t of e.changedTouches) {
        if (t.clientX < window.innerWidth * 0.45 && moveId === null) {
          moveId = t.identifier;
          origin = { x: t.clientX, y: t.clientY };
          stickEl.style.left = `${t.clientX}px`;
          stickEl.style.top = `${t.clientY}px`;
          stickEl.classList.remove('hidden');
        } else if (lookId === null) {
          lookId = t.identifier;
          last = { x: t.clientX, y: t.clientY };
          moved = 0;
          downAt = performance.now();
        }
      }
      e.preventDefault();
    }, { passive: false });
    c.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === moveId) {
          const dx = t.clientX - origin.x, dy = t.clientY - origin.y;
          const len = Math.hypot(dx, dy), k = Math.min(len, 50) / (len || 1);
          this.stick.set((dx * k) / 50, (dy * k) / 50);
          knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        } else if (t.identifier === lookId) {
          const dx = t.clientX - last.x, dy = t.clientY - last.y;
          last = { x: t.clientX, y: t.clientY };
          moved += Math.abs(dx) + Math.abs(dy);
          this.look(dx, dy, 0.005);
        }
      }
      e.preventDefault();
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === moveId) {
          moveId = null;
          this.stick.set(0, 0);
          knob.style.transform = '';
          stickEl.classList.add('hidden');
        } else if (t.identifier === lookId) {
          lookId = null;
          if (moved < 10 && performance.now() - downAt < 350) this.onAction();
        }
      }
    };
    c.addEventListener('touchend', end);
    c.addEventListener('touchcancel', end);
    const btn = (id, fn) => document.getElementById(id).addEventListener('pointerdown', (e) => {
      e.preventDefault();
      fn();
    });
    btn('tUse', () => this.onAction());
    btn('tLight', () => this.onLight());
    btn('tPause', () => this.onPauseKey());
    const breath = document.getElementById('tBreath');
    breath.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.keys.add('Space');
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) breath.addEventListener(ev, () => this.keys.delete('Space'));
  }

  look(dx, dy, s) {
    if (this.cine || this.paused) return;
    this.yaw -= dx * s;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * s, -1.25, 1.1);
    if (this.hidden) {
      const d = wrap(this.yaw - this.hidden.yaw);
      this.yaw = this.hidden.yaw + THREE.MathUtils.clamp(d, -0.55, 0.55);
      this.pitch = THREE.MathUtils.clamp(this.pitch, -0.45, 0.3);
    }
  }

  // Turn the camera towards a world point (cutscenes). Resolves once it arrives.
  lookAt(target, speed = 4, hold = false) {
    return new Promise((resolve) => {
      this.cine = { target: target.clone(), speed, resolve, hold, t: 0 };
    });
  }

  release() {
    this.cine = null;
  }

  faceYawTo(x, z) {
    return Math.atan2(-(x - this.pos.x), -(z - this.pos.z));
  }

  forward(out = new THREE.Vector3()) {
    return out.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
  }

  teleport(x, floor, z, yaw, pitch = 0) {
    this.pos.set(x, floor, z);
    this.floor = floor;
    this.yaw = this.prevYaw = yaw;
    this.pitch = this.prevPitch = pitch;
    this.level = floor < -2 ? 'basement' : 'ground';
    this.hidden = null;
    this.cine = null;
  }

  surface() {
    const { x, z } = this.pos;
    if (this.level !== 'ground') return this.level === 'basement' ? 'concrete' : 'wood';
    if (z > 2.45) return Math.abs(x) < 0.65 || z > 9.9 ? 'concrete' : 'snow';
    if (x > 2.5 && z < 0) return 'concrete';
    return 'wood';
  }

  floorAt(x, z) {
    if (this.level === 'basement') return BASEMENT_Y;
    if (this.level === 'stairs') {
      const i = Math.floor((-11.12 - z) / RUN) + 1;
      return -0.2 * THREE.MathUtils.clamp(i, 0, 16);
    }
    if (z > 2.45 || Math.abs(x) > 2.55 && z > 0.05) return -0.07;
    return 0;
  }

  blocked(list, ox, oz, nx, nz) {
    for (const c of list) {
      if (!c.on) continue;
      const dn = Math.hypot(nx - THREE.MathUtils.clamp(nx, c.x0, c.x1), nz - THREE.MathUtils.clamp(nz, c.z0, c.z1));
      if (dn >= R) continue;
      const dOld = Math.hypot(ox - THREE.MathUtils.clamp(ox, c.x0, c.x1), oz - THREE.MathUtils.clamp(oz, c.z0, c.z1));
      if (dn < dOld - 1e-6 || dn === 0) return true;
    }
    return false;
  }

  tryMove(dx, dz) {
    const p = this.pos;
    const step = (nx, nz) => {
      if (this.level === 'stairs') {
        nx = THREE.MathUtils.clamp(nx, -0.9 + R, 0.7 - R);
        if (nz < -14.6 && this.world.colliders.basement.some((c) => c.tag === 'stairGate' && c.on)) return;
      } else {
        const list = this.world.colliders[this.level];
        if (this.blocked(list, p.x, p.z, nx, nz)) return;
      }
      p.x = nx;
      p.z = nz;
      if (this.level === 'ground' && p.z < -11.08 && p.x > -0.9 && p.x < 0.7) this.level = 'stairs';
      else if (this.level === 'stairs' && p.z > -11.08) this.level = 'ground';
      else if (this.level === 'stairs' && p.z < -14.6) this.level = 'basement';
      else if (this.level === 'basement' && p.z > -14.6 && p.x > -0.9 + R && p.x < 0.7 - R) this.level = 'stairs';
    };
    step(p.x + dx, p.z);
    step(p.x, p.z + dz);
  }

  update(dt, t) {
    const k = this.keys;
    let mx = 0, mz = 0;
    if (!this.frozen && !this.hidden && !this.cine) {
      if (k.has('KeyW') || k.has('ArrowUp')) mz += 1;
      if (k.has('KeyS') || k.has('ArrowDown')) mz -= 1;
      if (k.has('KeyA')) mx -= 1;
      if (k.has('KeyD')) mx += 1;
      mx += this.stick.x;
      mz -= this.stick.y;
    }
    if (k.has('ArrowLeft')) this.look(-700 * dt, 0, 0.003);
    if (k.has('ArrowRight')) this.look(700 * dt, 0, 0.003);
    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }
    const run = k.has('ShiftLeft') || k.has('ShiftRight');
    const speed = run ? 2.9 : 1.85;
    const amt = Math.min(1, len);
    this.moveAmt += (amt - this.moveAmt) * Math.min(1, dt * 8);
    if (amt > 0.05) {
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
      const dx = (-s * mz + c * mx) * speed * dt, dz = (-c * mz - s * mx) * speed * dt;
      const ox = this.pos.x, oz = this.pos.z;
      this.tryMove(dx, dz);
      const moved = Math.hypot(this.pos.x - ox, this.pos.z - oz);
      this.bobPhase += (moved / 0.72) * Math.PI;
      this.stepAcc += moved;
      if (this.stepAcc > (run ? 0.92 : 0.72)) {
        this.stepAcc = 0;
        this.sound.step(this.surface(), run ? 1.2 : 0.85);
      }
    }

    if (this.cine) {
      const ci = this.cine;
      const eye = this.camera.position;
      const d = ci.target.clone().sub(eye);
      const ty = Math.atan2(-d.x, -d.z);
      const tp = Math.atan2(d.y, Math.hypot(d.x, d.z));
      const a = 1 - Math.exp(-ci.speed * dt);
      this.yaw += wrap(ty - this.yaw) * a;
      this.pitch += (tp - this.pitch) * a;
      ci.t += dt;
      if (Math.abs(wrap(ty - this.yaw)) < 0.04 && Math.abs(tp - this.pitch) < 0.04 || ci.t > 2.5) {
        ci.resolve?.();
        ci.resolve = null;
        if (!ci.hold) this.cine = null;
      }
    }

    // camera
    const floor = this.floorAt(this.pos.x, this.pos.z);
    this.floor += (floor - this.floor) * Math.min(1, dt * 12);
    this.pos.y = this.floor;
    const bob = Math.sin(this.bobPhase * 2) * 0.03 * this.moveAmt;
    const sway = Math.cos(this.bobPhase) * 0.022 * this.moveAmt;
    const breathe = Math.sin(t * 1.7) * 0.0045;
    const eye = this.eyeOverride ?? EYE;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    this.camera.position.set(this.pos.x + cy * sway, this.floor + eye + bob + breathe, this.pos.z - sy * sway);
    const sh = this.shake;
    const nx = (Math.sin(t * 2.3) + Math.sin(t * 3.7)) * 0.0022 + (Math.random() - 0.5) * sh * 0.05;
    const ny = (Math.sin(t * 1.9 + 1) + Math.sin(t * 3.1)) * 0.002 + (Math.random() - 0.5) * sh * 0.05;
    const roll = Math.sin(this.bobPhase) * 0.008 * this.moveAmt - mx * 0.012 + (Math.random() - 0.5) * sh * 0.03;
    this.camera.rotation.set(this.pitch + ny + bob * 0.12, this.yaw + nx, roll, 'YXZ');
    this.shake *= Math.exp(-dt * 3);

    const yv = wrap(this.yaw - this.prevYaw) / Math.max(dt, 1e-3);
    const pv = (this.pitch - this.prevPitch) / Math.max(dt, 1e-3);
    this.yawVel += (yv - this.yawVel) * Math.min(1, dt * 14);
    this.pitchVel += (pv - this.pitchVel) * Math.min(1, dt * 14);
    this.prevYaw = this.yaw;
    this.prevPitch = this.pitch;
  }
}
