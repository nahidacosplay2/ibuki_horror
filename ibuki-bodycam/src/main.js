import * as THREE from 'three';
import { makeMaterials } from './materials.js';
import { buildWorld, BASEMENT_Y } from './world.js';
import { Ibuki, LiveSprite, sharedLight } from './sprite.js';
import { flashlightCookie } from './textures.js';
import { Post } from './post.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';
import { Player } from './player.js';
import { runStory } from './story.js';
import { subsFor, speakerOf } from './lines.js';
import { tr, applyLang, setLang, setText } from './i18n.js';
import { ART, VOICE, ART_INFO, DURATIONS } from './assets.gen.js';

const BY = BASEMENT_Y;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const $ = (id) => document.getElementById(id);

async function boot() {
  const canvas = $('gl');
  const ui = new UI();
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  } catch (e) {
    setText($('start'), 'НУЖЕН WEBGL 2', 'WEBGL 2 REQUIRED');
    throw e;
  }
  renderer.shadowMap.enabled = !window.__lowfx; // test hook for software rendering
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(1);

  const loader = new THREE.TextureLoader();
  const load = async (url) => {
    const t = await loader.loadAsync(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const names = Object.keys(ART);
  const tex = Object.fromEntries((await Promise.all(names.map((n) => load(ART[n])))).map((t, i) => [names[i], t]));

  // the name tag shown when you inspect the present
  const tagCanvas = document.createElement('canvas');
  tagCanvas.width = 512;
  tagCanvas.height = 144;
  tagCanvas.getContext('2d').drawImage(tex.labels.image, 0, 144, 256, 72, 0, 0, 512, 144);

  const labelsCanvas = document.createElement('canvas');
  labelsCanvas.width = 600;
  labelsCanvas.height = 330;
  const lc = labelsCanvas.getContext('2d');
  for (let i = 0; i < 6; i++) {
    lc.save();
    lc.translate(150 + (i % 2) * 300, 55 + Math.floor(i / 2) * 110);
    lc.rotate([-0.05, 0.04, 0.03, -0.04, -0.02, 0.05][i]);
    lc.shadowColor = 'rgba(0,0,0,.6)';
    lc.shadowBlur = 10;
    lc.drawImage(tex.labels.image, 0, i * 72, 256, 72, -128, -36, 256, 72);
    lc.restore();
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060912);
  scene.fog = new THREE.FogExp2(0x0a0f1c, 0.026);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 90);
  scene.add(camera);

  const materials = makeMaterials();
  const world = buildWorld(scene, materials, tex);

  const light = sharedLight();
  const ibuki = new Ibuki({ tex, info: ART_INFO }, scene, light);
  const victim = new LiveSprite({ map: tex.tied, height: 1.48, light, neck: 0.8 });
  victim.mesh.position.set(-0.75, BY, -19.2);
  victim.mesh.visible = false;
  victim.uniforms.uSway.value = 0.2;
  scene.add(victim.mesh);
  const officer = new LiveSprite({ map: tex.officer_back, height: 1.82, light, neck: 0.86 });
  officer.mesh.visible = false;
  officer.uniforms.uSway.value = 0;
  scene.add(officer.mesh);
  // stand-ins that only exist on the TV feed
  const feedOfficer = new LiveSprite({ map: tex.officer_back, height: 1.82, light, neck: 0.86 });
  const feedGhost = new LiveSprite({ map: tex.main, faces: tex.faces, info: ART_INFO.main, height: 1.36, light });
  feedGhost.uniforms.uFace.value = 4;
  feedGhost.uniforms.uEyeGlow.value = 1;
  for (const s of [feedOfficer, feedGhost]) {
    s.mesh.visible = false;
    scene.add(s.mesh);
  }

  // flashlight that lags slightly behind the camera, like a torch in your hand
  const flash = new THREE.SpotLight(0xfff0da, 0, 15, 0.52, 0.55, 1.45);
  flash.map = flashlightCookie();
  flash.castShadow = true;
  flash.shadow.mapSize.set(1024, 1024);
  flash.shadow.camera.near = 0.15;
  flash.shadow.camera.far = 15;
  flash.shadow.bias = -0.0006;
  flash.shadow.radius = 3;
  scene.add(flash, flash.target);
  const rig = new THREE.Quaternion();

  // jumpscare card, glued to the lens
  const scare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex.closeup, transparent: true, depthTest: false, depthWrite: false, fog: false }));
  scare.renderOrder = 999;
  scare.visible = false;
  camera.add(scare);

  const post = new Post(renderer);
  const sound = new Sound(VOICE);
  const player = new Player(camera, world, canvas, sound);
  const feedCam = new THREE.PerspectiveCamera(58, 480 / 334, 0.05, 30);
  const dummyTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  dummyTex.needsUpdate = true;

  let baseScale = 1, quality = 1;
  const resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    baseScale = Math.min(dpr, Math.sqrt(1.2e6 / (w * h)));
    const s = baseScale * quality;
    const W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s));
    renderer.setSize(W, H, false);
    post.setSize(W, H);
    camera.aspect = w / h;
    camera.fov = w > h ? 70 : 84;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();

  // precompile every lighting setup so zone changes never hitch
  for (const zone of ['basement', 'inside', 'outside']) {
    world.setZone(zone);
    renderer.compile(scene, camera);
  }

  const interacts = new Map();
  const tasks = [];
  const tweens = new Map();
  const followers = new Set();
  const fx = { fade: 0, static: 0, glitch: 0, sweet: 0, warp: 0, redPulse: 0, flash: 0 };
  let paused = false, started = false, current = null, flashOn = false;

  const g = {
    time: 0, renderer, scene, camera, world, player, ibuki, victim, officer, sound, ui, fx,
    flags: { caught: 0 },
    assets: { url: { note: ART.note, drawing1: ART.drawing1, label7: tagCanvas.toDataURL(), labels: labelsCanvas.toDataURL() } },
    talking: 0, busy: 0, chain: Promise.resolve(),
    reading: false, ended: false, expectUnlock: false, tvFeed: false, feedGhost: false,

    addInteract(id, o) {
      interacts.set(id, { id, radius: 2, cone: 0.85, ...o });
    },
    removeInteract(id) {
      interacts.delete(id);
    },
    until(fn, timeout) {
      return new Promise((resolve) => tasks.push({ fn, resolve, t0: this.time, timeout }));
    },
    wait(s) {
      return this.until(() => false, s);
    },
    tween(obj, key, to, dur) {
      let map = tweens.get(obj);
      if (!map) tweens.set(obj, (map = new Map()));
      const token = {};
      map.set(key, token);
      const from = obj[key], t0 = this.time;
      return this.until(() => {
        if (map.get(key) !== token) return true;
        const k = Math.min(1, (this.time - t0) / dur);
        obj[key] = from + (to - from) * k * k * (3 - 2 * k);
        return k >= 1;
      });
    },
    queue(fn) {
      this.busy++;
      this.chain = this.chain.then(fn).catch((e) => console.error(e)).finally(() => this.busy--);
      return this.chain;
    },

    async say(id, { rate = 1, pos = null, muffle = 0, radio = false, reverb = null, gain = 1, silent = false } = {}) {
      const who = speakerOf(id);
      const basement = player.level !== 'ground';
      let bus = 'voice', follow = null;
      if (who === 'ibuki') {
        bus = 'ibuki';
        if (!pos) {
          follow = () => V(ibuki.position.x, ibuki.position.y + 1.08, ibuki.position.z);
          pos = follow();
        }
        reverb ??= basement ? 0.45 : 0.18;
      }
      reverb ??= who === 'reed' ? (basement ? 0.22 : 0.06) : who === 'unknown' ? 0.3 : 0;
      const h = await sound.play(id, { bus, rate, gain, pos, muffle, radio, reverb });
      const S = subsFor(id);
      const timed = S && Array.isArray(S[0]);
      const line = !silent && S ? ui.subtitle(who, timed ? S[0][0] : S[0], who === 'ibuki' && !timed ? S[1] : null) : null;
      if (who === 'ibuki') this.talking++;
      const f = h?.panner && follow ? { p: h.panner, fn: follow } : null;
      if (f) followers.add(f);
      const total = (DURATIONS[id] || 2) / rate + (radio ? 0.45 : 0.18);
      const t0 = this.time;
      let next = 1;
      await this.until(() => {
        if (line && timed && next < S.length && this.time - t0 >= S[next][1] / rate) line.update(S[next++][0]);
        return this.time - t0 >= total;
      });
      line?.remove();
      if (who === 'ibuki') this.talking--;
      if (f) followers.delete(f);
    },

    looking(pos, cone = 0.85, maxDist = 6) {
      const d = pos.clone().sub(camera.position);
      return d.length() < maxDist && d.normalize().dot(player.forward()) > cone;
    },

    async choose(options) {
      const wasFrozen = player.frozen;
      player.frozen = true;
      this.expectUnlock = !!document.pointerLockElement;
      document.exitPointerLock?.();
      const id = await ui.choose(options);
      sound.click();
      player.requestLock();
      player.frozen = wasFrozen;
      return id;
    },

    async read(src, text, small = '', auto = 14) {
      const wasFrozen = player.frozen;
      player.frozen = true;
      this.reading = true;
      this.dismiss = false;
      ui.showNote(src, text, small);
      sound.burst({ type: 'highpass', freq: 2500, peak: 0.07, attack: 0.03, decay: 0.18 });
      const t0 = this.time;
      await this.until(() => this.dismiss && this.time - t0 > 0.6, auto);
      ui.hideNote();
      this.reading = false;
      player.frozen = wasFrozen;
    },

    setFlashlight(on, silent) {
      if (on !== flashOn && !silent) sound.click();
      flashOn = on;
    },

    touchBreath(show) {
      $('tBreath').classList.toggle('hidden', !show);
    },

    ribbons(show) {
      $('ribbons').classList.toggle('hidden', !show);
    },

    morning() {
      this.isMorning = true;
      scene.background.set(0x93b6e0);
      scene.fog.color.set(0xb4c8e4);
      scene.fog.density = 0.016;
      const L = world.lights;
      L.hemi.color.set(0xcfe0ff);
      L.hemi.groundColor.set(0x8b7a68);
      L.hemi.intensity = 2.5;
      L.moon.color.set(0xffdfb0);
      L.moon.intensity = 2.0;
      L.moon.position.set(6, 5, 8);
      world.police = false;
      world.stars.visible = false;
      world.moonSprite.visible = false;
      world.porchBulbMat.color.setRGB(0.9, 0.85, 0.75);
      L.porch.userData.base = 0;
      L.porch.intensity = 0;
      world.power = 1;
      world.flicker = 0;
      world.snapDoor('front', true);
      this.ribbons(false);
      this.setFlashlight(false, true);
      sound.mix('drone', 0);
      sound.mix('tv', 0);
      sound.musicBox(null, false);
    },

    async jumpscare() {
      const calm = world.calm;
      player.frozen = true;
      player.hidden = null;
      ui.count('');
      ui.breath('');
      ui.clearSubs();
      this.removeInteract('hide');
      this.touchBreath(false);
      scare.visible = true;
      this.scareT = 0;
      fx.glitch = calm ? 0.25 : 1;
      fx.redPulse = calm ? 0.2 : 0.7;
      fx.flash = calm ? 0 : 0.35;
      sound.sting(1);
      this.say('i_battle_tacticalaction_1', { rate: 0.88, gain: 1.8, pos: camera.position.clone(), reverb: 0.5 });
      player.shake = calm ? 0.25 : 1.3;
      await this.wait(1.5);
      await this.tween(fx, 'static', 1, 0.15);
      fx.fade = 1;
      scare.visible = false;
      await this.wait(0.6);
    },

    finish(n, title, text) {
      this.ended = true;
      this.expectUnlock = true;
      document.exitPointerLock?.();
      $('touch').classList.add('hidden');
      ui.prompt(null);
      ui.objective('');
      sound.musicBox(null, false);
      sound.mix('drone', 0, 3);
      const mm = Math.floor(this.time / 60), ss = String(Math.floor(this.time % 60)).padStart(2, '0');
      ui.end({
        num: tr(`КОНЦОВКА ${n} ИЗ 3`, `ENDING ${n} OF 3`),
        title: tr(`«${title}»`, `“${title}”`),
        text,
        stats: [
          tr(`Пудинг: ${this.flags.ate ? 'съеден' : 'не тронут'}`, `Pudding: ${this.flags.ate ? 'eaten' : 'untouched'}`),
          tr(`Номер Ирохи: ${this.flags.note ? 'найден' : 'не найден'}`, `Iroha’s number: ${this.flags.note ? 'found' : 'not found'}`),
          tr(`Нашли в прятках: ${this.flags.caught} раз`, `Caught at hide-and-seek: ${this.flags.caught}`),
          tr(`Длина записи: ${mm}:${ss}`, `Recording length: ${mm}:${ss}`),
        ],
      }, () => location.reload());
    },
  };
  window.__game = g; // handy for debugging / automated checks

  player.onAction = () => {
    if (!started || paused || g.ended) return;
    if (ui.choosing) return;
    if (g.reading) {
      g.dismiss = true;
      return;
    }
    if (current && !player.frozen) current.handler();
  };
  player.onLight = () => {
    if (!started || paused || g.ended || player.hidden || player.frozen) return;
    g.setFlashlight(!flashOn);
  };

  // ------------------------------------------------------------ pause
  const setPause = (p) => {
    if (!started || g.ended || p === paused) return;
    paused = p;
    player.paused = p;
    ui.paused = p;
    $('pause').classList.toggle('hidden', !p);
    sound.pause(p);
  };
  player.onPauseKey = () => setPause(!paused);
  $('pause').addEventListener('click', () => {
    setPause(false);
    player.requestLock();
  });
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (locked) {
      player.usedLock = true;
      setPause(false);
    } else if (player.usedLock && !g.expectUnlock && !ui.choosing) setPause(true);
    g.expectUnlock = false;
  });
  document.addEventListener('visibilitychange', () => document.hidden && setPause(true));

  // ------------------------------------------------------------ per-frame helpers
  let zone = '';
  const updateZone = () => {
    const z = g.isMorning ? 'outside' : player.level !== 'ground' ? 'basement' : player.pos.z > 0.25 ? 'outside' : 'inside';
    if (z !== zone) {
      zone = z;
      world.setZone(z);
    }
  };

  const c = (u, r, gg, b, k = 1) => u.value.setRGB(r * k, gg * k, b * k);
  const updateSpriteLight = () => {
    const u = light, P = world.power;
    const bulb = world.lights.bulb;
    u.uFogColor.value.copy(scene.fog.color);
    u.uFogDensity.value = scene.fog.density;
    u.uL2Color.value.setRGB(0, 0, 0);
    if (g.isMorning) {
      c(u.uAmbient, 1.0, 0.96, 0.92);
      c(u.uL1Color, 0, 0, 0);
    } else if (zone === 'basement') {
      c(u.uAmbient, 0.2, 0.15, 0.12);
      u.uL1Pos.value.copy(bulb.position);
      c(u.uL1Color, 1, 0.72, 0.45, 2.4 * (world.flicker > 0 ? Math.random() : 1));
      u.uL2Pos.value.set(-0.75, BY + 0.95, -18.2);
      c(u.uL2Color, 1, 0.55, 0.2, 0.9);
    } else if (P < 0.5) {
      c(u.uAmbient, 0.05, 0.065, 0.11);
      u.uL1Pos.value.set(5.0, 1.2, -5.0);
      c(u.uL1Color, 0.75, 0.88, 1, world.fridgeGlow * 0.5);
      u.uL2Pos.value.copy(ibuki.halo.group.position);
      c(u.uL2Color, 1, 0.74, 0.36, 0.34 * ibuki.haloAlpha);
    } else if (ibuki.position.z > -1.1) {
      c(u.uAmbient, 0.52, 0.48, 0.52);
      u.uL1Pos.value.copy(world.lights.porch.position);
      c(u.uL1Color, 1, 0.74, 0.48, 1.5);
    } else {
      const fl = world.flicker > 0 ? 0.3 + Math.random() * 0.7 : 1;
      c(u.uAmbient, 0.66, 0.58, 0.52, fl);
      u.uL1Pos.value.copy(world.lights.lamp.position);
      c(u.uL1Color, 1, 0.66, 0.36, 1.4 * fl);
      u.uL2Pos.value.copy(world.lights.kitchen.position);
      c(u.uL2Color, 0.95, 0.9, 0.82, 1.2 * fl);
    }
  };

  const updateFlashlight = (dt) => {
    rig.slerp(camera.quaternion, 1 - Math.exp(-dt * 11));
    const off = V(0.13, -0.17, -0.06).applyQuaternion(camera.quaternion);
    flash.position.copy(camera.position).add(off);
    const dir = V(0, 0, -1).applyQuaternion(rig);
    flash.target.position.copy(flash.position).addScaledVector(dir, 4);
    flash.intensity = flashOn ? (world.power < 0.5 || zone !== 'inside' ? 26 : 12) : 0;
    flash.shadow.autoUpdate = flashOn;
    light.uFlashPos.value.copy(flash.position);
    light.uFlashDir.value.copy(dir);
    if (flashOn) light.uFlashColor.value.setRGB(1.15, 1.07, 0.95);
    else light.uFlashColor.value.setRGB(0, 0, 0);
  };

  let bulbFrame = 0;
  const updateInteract = () => {
    let best = null, score = -1e9;
    if (!g.reading && !ui.choosing && !player.frozen && !g.ended) {
      const fwd = player.forward();
      for (const it of interacts.values()) {
        if (it.enabled && !it.enabled()) continue;
        const d = it.pos().clone().sub(camera.position);
        const dist = d.length();
        if (dist > it.radius) continue;
        const dot = d.normalize().dot(fwd);
        if (dot < it.cone - Math.max(0, 1.3 - dist) * 0.12) continue;
        const s = dot - dist * 0.06;
        if (s > score) {
          score = s;
          best = it;
        }
      }
    }
    current = best;
    ui.prompt(g.reading ? null : best?.label || null);
    $('cross').style.visibility = player.frozen || player.hidden || g.reading || g.ended ? 'hidden' : '';
    $('tUse').style.opacity = best || g.reading ? 1 : 0.35;
  };

  const updateTasks = () => {
    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i];
      let done = false;
      try {
        done = t.fn() || (t.timeout !== undefined && g.time - t.t0 >= t.timeout);
      } catch (e) {
        console.error(e);
        done = true;
      }
      if (done) {
        tasks.splice(i--, 1);
        t.resolve();
      }
    }
  };

  const updateScare = (dt) => {
    if (!scare.visible) return;
    g.scareT += dt;
    const d = 0.45;
    const vh = 2 * d * Math.tan((camera.fov * Math.PI) / 360);
    const vw = vh * camera.aspect;
    const img = tex.closeup.image;
    const h = Math.max(vh * 1.08, (vw / (img.width / img.height)) * 0.82) * (0.75 + Math.min(1, g.scareT / 0.12) * 0.3 + g.scareT * 0.06);
    const k = world.calm ? 0.004 : 0.018;
    scare.scale.set((h * img.width) / img.height, h, 1);
    scare.position.set((Math.random() - 0.5) * k, -0.02 * h + (Math.random() - 0.5) * k, -d);
    scare.rotation.z = (Math.random() - 0.5) * k * 2 + 0.05;
  };

  let feedTick = 0;
  const renderFeed = () => {
    const tvAt = world.tvGroup.position;
    const p = player.pos;
    const dir = V(tvAt.x - p.x, 0, tvAt.z - p.z).normalize();
    const clampX = (x) => THREE.MathUtils.clamp(x, -4.3, 2.3), clampZ = (z) => THREE.MathUtils.clamp(z, -5.0, -0.2);
    feedCam.position.set(clampX(p.x - dir.x * 1.9), 2.05, clampZ(p.z - dir.z * 1.9));
    feedCam.lookAt(p.x + dir.x * 1.2, 0.85, p.z + dir.z * 1.2);
    feedOfficer.mesh.visible = true;
    feedOfficer.mesh.position.set(p.x, 0, p.z);
    feedOfficer.face(feedCam);
    feedGhost.mesh.visible = g.feedGhost;
    const side = V(-dir.z, 0, dir.x);
    feedGhost.mesh.position.set(p.x - dir.x * 0.45 + side.x * 0.52, 0, p.z - dir.z * 0.45 + side.z * 0.52);
    feedGhost.face(feedCam);
    feedGhost.animate(g.time);
    const vis = [ibuki.main.mesh, ibuki.pudding.mesh, ibuki.halo.group, ibuki.shadow].map((o) => [o, o.visible]);
    for (const [o] of vis) o.visible = false;
    const u = world.tv.material.uniforms;
    const keep = u.uFeed.value;
    u.uFeed.value = dummyTex;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(world.tv.target);
    renderer.render(scene, feedCam);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    u.uFeed.value = keep;
    for (const [o, v] of vis) o.visible = v;
    feedOfficer.mesh.visible = feedGhost.mesh.visible = false;
    world.tv.drawOverlay(ui.stampText());
  };

  const updateAmbience = () => {
    const outside = zone === 'outside';
    sound.mix('wind', zone === 'basement' ? 0 : outside ? 0.3 : 0.05, 1.5);
    sound.mix('room', zone === 'inside' && world.power > 0.5 ? 0.14 : zone === 'basement' ? 0.2 : 0, 1.5);
  };

  let ambT = 0, dripT = 3, frames = 0, ft = 0;
  const step = (dt) => {
    g.time += dt;
    const t = g.time;
    player.update(dt, t);
    world.lights.bulb.shadow.autoUpdate = false;
    if (zone === 'basement' && bulbFrame++ % 2 === 0) world.lights.bulb.shadow.needsUpdate = true;
    world.update(dt, t, camera);
    if (Object.values(world.doors).some((d) => d.k !== d.target)) world.lights.key.shadow.needsUpdate = true;
    updateTasks();
    ibuki.talking = g.talking > 0;
    ibuki.update(dt, t, camera, sound.level());
    for (const s of [victim, officer]) {
      s.animate(t);
      s.face(camera);
    }
    updateZone();
    updateSpriteLight();
    updateFlashlight(dt);
    updateInteract();
    updateScare(dt);
    ambT -= dt;
    if (ambT <= 0 && sound.ready) {
      ambT = 0.5;
      if (!g.isMorning) updateAmbience();
    }
    if (zone === 'basement') {
      dripT -= dt;
      if (dripT <= 0) {
        dripT = 1.5 + Math.random() * 4;
        sound.drip(V(-3.5, BY + 0.2, -15 - Math.random() * 5));
      }
    }
    for (const f of followers) sound.setPos(f.p, f.fn());
    sound.listener(camera.position, player.forward());
    ui.tickClock(dt);
    fx.glitch *= Math.exp(-dt * 2.6);
    fx.redPulse *= Math.exp(-dt * 3.2);
    fx.flash *= Math.exp(-dt * 3.5);
  };

  const draw = () => {
    if (g.tvFeed && feedTick++ % 2 === 0) renderFeed();
    const u = post.u;
    const calm = world.calm;
    u.uTime.value = g.time;
    u.uFade.value = fx.fade;
    u.uStatic.value = calm ? fx.static * 0.5 : fx.static;
    u.uGlitch.value = Math.max(calm ? fx.glitch * 0.3 : fx.glitch, g.tvFeed ? 0.02 : 0);
    u.uSweet.value = fx.sweet;
    u.uWarp.value = fx.warp;
    u.uRedPulse.value = fx.redPulse;
    u.uFlash.value = calm ? 0 : fx.flash;
    u.uTint.value.set(...(g.isMorning ? [1.08, 1.0, 0.92] : [1, 1, 1]));
    u.uExposure.value = g.isMorning ? 1.35 : zone === 'basement' || world.power < 0.5 ? 1.18 : 1.05;
    post.meter.uniforms.uKey.value = g.isMorning ? 0.6 : 0.17;
    u.uNoise.value = g.isMorning ? 0.55 : world.power < 0.5 || zone === 'basement' ? 1.25 : 0.85;
    u.uRoll.value = THREE.MathUtils.clamp(player.yawVel * 0.006, -0.03, 0.03);
    const vx = THREE.MathUtils.clamp(player.yawVel * 0.0045, -0.025, 0.025), vy = THREE.MathUtils.clamp(-player.pitchVel * 0.0045, -0.02, 0.02);
    u.uVel.value.set(Math.abs(vx) > 0.0015 ? vx : 0, Math.abs(vy) > 0.0015 ? vy : 0);
    post.render(scene, camera);
  };

  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (paused || g.manual) return;
    if (!started) {
      // slow orbit of the house behind the title card
      g.time += dt;
      camera.position.set(Math.sin(g.time * 0.09) * 1.6, 1.6, 8.6 + Math.cos(g.time * 0.13) * 0.5);
      camera.lookAt(0.1, 1.35, 0);
      world.update(dt, g.time, camera);
      updateZone();
      draw();
      return;
    }
    step(dt);
    draw();
    // adapt resolution to the machine
    frames++;
    ft += dt;
    if (ft > 2.5) {
      const avg = ft / frames;
      const q = avg > 0.03 ? Math.max(0.55, quality * 0.85) : avg < 0.0145 ? Math.min(1, quality * 1.1) : quality;
      if (Math.abs(q - quality) > 0.01) {
        quality = q;
        resize();
      }
      frames = 0;
      ft = 0;
    }
  };
  g.step = step;
  g.draw = draw;
  requestAnimationFrame(frame);

  const start = $('start');
  start.disabled = false;
  setText(start, 'НАЧАТЬ СМЕНУ', 'START SHIFT');
  start.addEventListener('click', async () => {
    if (started) return;
    start.disabled = true;
    world.calm = $('calm').checked;
    await sound.start();
    player.requestLock();
    $('title').classList.add('hidden');
    $('hud').classList.remove('hidden');
    if (matchMedia('(pointer: coarse)').matches) $('touch').classList.remove('hidden');
    started = true;
    g.time = 0;
    ui.drawClock();
    fx.fade = 1;
    fx.static = 1;
    sound.play('i_title', { bus: 'ibuki', gain: 0.85, reverb: 0.3 });
    runStory(g).catch((e) => console.error(e));
  });
}

applyLang();
for (const b of document.querySelectorAll('[data-lang]')) b.addEventListener('click', () => setLang(b.dataset.lang));

boot().catch((e) => {
  console.error(e);
  const b = $('start');
  if (b) setText(b, 'ОШИБКА ЗАГРУЗКИ', 'LOADING FAILED');
});
