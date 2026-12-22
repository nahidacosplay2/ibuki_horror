// The script. Every beat awaits voice lines, player actions or positions.
import * as THREE from 'three';
import { BASEMENT_Y } from './world.js';
import { tr } from './i18n.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BY = BASEMENT_Y;

export async function runStory(g) {
  const { player, ibuki, victim, officer, world, ui, sound, fx, flags, assets } = g;
  const wait = (s) => g.wait(s);
  const until = (f, timeout) => g.until(f, timeout);
  const say = (id, o) => g.say(id, o);
  const tween = (o, k, to, dur) => g.tween(o, k, to, dur);
  const use = (id, o) => new Promise((res) => g.addInteract(id, { ...o, handler: () => { g.removeInteract(id); res(); } }));
  const inLiving = () => player.pos.z < -0.4 && player.pos.z > -5.9 && player.pos.x < 2.4;
  const steps = (pos) => sound.step('wood', 0.7, V(pos.x, 0.1, pos.z));
  const glow = (to, dur) => tween(ibuki.main.uniforms.uEyeGlow, 'value', to, dur);
  const headOf = (s = ibuki) => V(s.position.x, s.position.y + 1.08 * (s.scale || 1), s.position.z);
  const behindPlayer = (d = 0.9) => {
    const f = player.forward();
    f.y = 0;
    f.normalize();
    return V(player.pos.x - f.x * d, player.floor + 1.0, player.pos.z - f.z * d);
  };
  const clampRoom = (x, z) => [THREE.MathUtils.clamp(x, -2.1, 1.9), THREE.MathUtils.clamp(z, -4.4, -0.9)];
  const fridgePos = V(5.35, 1.1, -5.4);
  const basementDoorPos = V(0.25, 1.05, -11.02);
  const belowPos = V(-0.6, -2.2, -16.5);
  const BOX = V(-0.6, -2.4, -18.2);

  // ------------------------------------------------------------ always-available things
  g.addInteract('note', {
    pos: () => world.note.getWorldPosition(V(0, 0, 0)),
    label: tr('Прочитать записку', 'Read the note'), radius: 2.0, cone: 0.9,
    handler: async () => {
      flags.note = true;
      await g.read(assets.url.note, tr('«Если что-то случилось — позвони старшей из „Пандемониума“! Ироха-сэмпай: 414-0722. (Сразу приедет!)»', '“If something happens, call my senior from Pandemonium! Iroha-senpai: 414-0722. (She’ll come right away!)”'), 'こまったときは イロハせんぱいに でんわ');
      sound.chime();
    },
  });
  g.addInteract('snowman', {
    pos: () => V(2.1, 0.55, 4.6), label: tr('Осмотреть снеговика', 'Look at the snowman'), radius: 2.0, cone: 0.85,
    enabled: () => !flags.entered,
    handler: async () => {
      g.removeInteract('snowman');
      await g.read(null, tr('Свежий снеговик. Над головой — проволочный нимб, покрашенный жёлтым. Слеплен явно сегодня.', 'A fresh snowman. A wire halo, painted yellow, sits over its head. Clearly built today.'));
    },
  });

  // ------------------------------------------------------------ intro
  player.frozen = true;
  fx.fade = 1;
  fx.static = 1;
  sound.mix('wind', 0.32, 0.5);
  sound.burst({ type: 'highpass', freq: 1800, peak: 0.25, decay: 0.7 });
  sound.tone({ freq: 880, peak: 0.08, decay: 0.12, t: 0.3 });
  sound.tone({ freq: 1320, peak: 0.08, decay: 0.18, t: 0.48 });
  await wait(0.7);
  tween(fx, 'fade', 0.25, 0.8);
  await wait(2.3);
  sound.squelch(sound.ctx?.currentTime || 0);
  tween(fx, 'static', 0, 1.1);
  tween(fx, 'fade', 0, 2.6);
  const call = say('d_call', { radio: true });
  await wait(3.5);
  player.frozen = false;
  await call;
  await say('o_scene');
  ui.objective(tr('Подойти к дому 414 и постучать', 'Go to house 414 and knock'));

  // ------------------------------------------------------------ porch
  await use('knock', { pos: () => V(0, 1.15, 0.02), label: tr('Постучать в дверь', 'Knock on the door'), radius: 2.0, cone: 0.72 });
  player.frozen = true;
  ui.objective('');
  player.lookAt(V(0.08, 1.05, -0.4), 4, true);
  sound.knock(3, V(0, 1.2, 0));
  await wait(1.3);
  await say('o_knock');
  await wait(0.8);
  for (let i = 0; i < 5; i++) {
    sound.step('wood', 0.8, V(0.15, 0, -3.4 + i * 0.55));
    await wait(0.22 + Math.random() * 0.05);
  }
  await wait(0.6);
  await say('i_giggle', { pos: V(0, 1, -1.2), muffle: 1500, gain: 1.3 });
  await wait(0.8);
  ibuki.show(0.12, 0, -0.62, 'smile');
  world.setDoor('front', 0.62, 0.5);
  sound.click();
  sound.creak(1.3, 0.14, V(-0.3, 1.2, -0.3));
  await wait(1.1);
  await say('i_login_1');
  await wait(0.35);
  await say('o_sensei');
  await wait(0.3);
  await say('i_lobby_3');
  await say('o_grownup');
  await wait(0.5);
  ibuki.expression = 'smile';
  await say('i_cafe_monolog_5');
  await say('o_glass');
  await wait(0.3);
  await say('i_battle_retire');
  await wait(0.2);
  await say('o_inside');
  await wait(0.45);
  ibuki.expression = 'happy';
  await say('i_eventshop_login_1');
  ibuki.expression = 'smile';
  world.setDoor('front', true, 0.55);
  sound.creak(1.7, 0.1, V(-0.4, 1, -0.6));
  await ibuki.walkTo([[0.1, -1.7], [-0.9, -2.55]], 0.95, steps);
  player.release();
  player.frozen = false;
  ui.objective(tr('Войти в дом', 'Enter the house'));

  // ------------------------------------------------------------ living room
  await until(() => player.pos.z < -1.25);
  flags.entered = true;
  g.removeInteract('snowman');
  ui.objective(tr('Осмотреть гостиную: рисунок на стене и подарки под ёлкой', 'Check the living room: the drawing on the wall and the presents under the tree'));
  wait(2.2).then(async () => {
    await until(() => player.pos.z < -1.6 || player.pos.x > 0.9 || player.pos.x < -0.9);
    world.setDoor('front', false, 0.9);
    sound.creak(1.0, 0.09, V(0, 1, 0));
    await wait(1.05);
    sound.slam(V(0, 1, 0), 0.45);
    sound.click();
    flags.doorShut = true;
    g.addInteract('frontLocked', {
      pos: () => V(0.35, 1.05, -0.05), label: tr('Открыть дверь', 'Open the door'), radius: 1.6, cone: 0.85,
      handler: () => g.queue(async () => {
        sound.click();
        sound.knock(2, V(0.3, 1, 0), 0.35);
        await say('o_locked');
      }),
    });
  });

  const talkLines = ['i_growup_1', 'i_login_2', 'i_exskill_2', 'i_exskill_1'];
  let talkIdx = 0;
  g.addInteract('ibuki', {
    pos: () => headOf(), label: tr('Поговорить', 'Talk'), radius: 1.7, cone: 0.93,
    enabled: () => flags.entered && !flags.pudding && ibuki.visible && !ibuki.walk && !g.talking,
    handler: () => g.queue(async () => {
      ibuki.expression = 'happy';
      await say(talkLines[talkIdx++ % talkLines.length]);
      ibuki.expression = 'smile';
    }),
  });
  g.addInteract('tvSwitch', {
    pos: () => V(-2.66, 0.9, -5.45), label: tr('Телевизор', 'TV'), radius: 2.1, cone: 0.9,
    enabled: () => flags.entered && !flags.tvScare,
    handler: () => {
      sound.click();
      const on = world.tv.mode === 0;
      world.tv.set(on ? 3 : 0);
      sound.mix('tv', on ? 0.012 : 0, 0.1);
      if (on && !flags.tvTalk) {
        flags.tvTalk = true;
        g.queue(async () => say('i_cafe_monolog_4'));
      }
    },
  });
  g.addInteract('drawing', {
    pos: () => V(2.4, 1.33, -1.72), label: tr('Рассмотреть рисунок', 'Look at the drawing'), radius: 2.2, cone: 0.88,
    handler: () => {
      g.removeInteract('drawing');
      g.queue(async () => {
        await g.read(assets.url.drawing1, tr('Рисунок мелками: «Сегодняшний друг. 22 декабря». Полицейский с цифрой 7 держит девочку за руку.', 'A crayon drawing: “Tonight’s friend. December 22nd.” A policeman with a number 7 is holding a little girl’s hand.'), 'こんやの おともだち · １２がつ２２にち');
        await say('o_drawing');
        ibuki.expression = 'happy';
        await say('i_exskill_level_1');
        ibuki.expression = 'smile';
        flags.drawing = true;
      });
    },
  });
  g.addInteract('gift', {
    pos: () => world.tagGift.position.clone().add(V(0, 0.22, 0)), label: tr('Осмотреть подарок', 'Look at the present'), radius: 2.1, cone: 0.88,
    handler: () => {
      g.removeInteract('gift');
      g.queue(async () => {
        await g.read(assets.url.label7, tr('Бирка на подарке: «Господину Седьмому».', 'The gift tag says: “To Mr. Seven.”'), '７ばんさん');
        await say('i_eventshop_buy_2');
        await say('o_santa');
        await say('i_season_xmas');
        flags.gift = true;
      });
    },
  });
  await until(() => flags.drawing && flags.gift && !g.busy);

  // ------------------------------------------------------------ pudding
  flags.pudding = true;
  ui.objective('');
  g.removeInteract('ibuki');
  await wait(1.0);
  await until(inLiving);
  ibuki.expression = 'happy';
  await say('i_lobby_1_2');
  ibuki.expression = 'smile';
  await ibuki.walkTo([[0.2, -3.7], [1.15, -4.35]], 1.15, steps);
  await wait(0.3);
  ibuki.pose = 'pudding';
  sound.chime();
  await until(inLiving);
  {
    const d = V(ibuki.position.x - player.pos.x, 0, ibuki.position.z - player.pos.z).normalize();
    const [x, z] = clampRoom(player.pos.x + d.x * 1.05, player.pos.z + d.z * 1.05);
    await ibuki.walkTo([[x, z]], 0.9, steps);
  }
  player.frozen = true;
  player.lookAt(headOf().add(V(0, -0.15, 0)), 4, true);
  await say('i_growup_4');
  const pud = await g.choose([
    { id: 'no', label: tr('«Нет, спасибо. Я на службе»', '“No thanks. I’m on duty.”') },
    { id: 'yes', label: tr('Попробовать один кусочек', 'Try just one bite') },
  ]);
  if (pud === 'no') {
    await say('o_nothanks');
    await wait(0.7);
    ibuki.pose = 'main';
    ibuki.expression = 'creepy';
    glow(1, 0.4);
    world.flicker = 1.1;
    fx.glitch = 0.5;
    sound.burst({ type: 'lowpass', freq: 200, peak: 0.5, decay: 0.8 });
    await say('i_tactic_defeat_2', { rate: 0.96 });
    await wait(0.6);
    ibuki.expression = 'smile';
    glow(0, 0.8);
  } else {
    flags.ate = true;
    await say('o_onebite');
    sound.chime();
    tween(fx, 'sweet', 1, 1.4);
    tween(fx, 'warp', 1, 1.6);
    await wait(0.7);
    sound.heartbeat(0.8);
    await wait(0.75);
    sound.heartbeat(0.9);
    await wait(0.6);
    fx.glitch = 1;
    ui.clock += 13 * 60e3 + 4e3;
    ui.drawClock();
    ibuki.pose = 'main';
    const d = V(ibuki.position.x - player.pos.x, 0, ibuki.position.z - player.pos.z).normalize();
    ibuki.place(player.pos.x + d.x * 0.6, 0, player.pos.z + d.z * 0.6);
    player.lookAt(headOf(), 6, true);
    ibuki.expression = 'happy';
    await say('i_battle_buffed_1');
    ibuki.expression = 'smile';
    tween(fx, 'sweet', 0.22, 5);
    tween(fx, 'warp', 0.12, 5);
  }
  ibuki.pose = 'main';
  player.release();
  player.frozen = false;
  ui.objective('');
  ibuki.walkTo([[-0.4, -3.6], [-1.0, -4.3]], 0.8, steps);

  // ------------------------------------------------------------ the TV looks at you
  await wait(2.6);
  await until(() => inLiving() && player.pos.distanceTo(V(-2.66, 0, -5.6)) > 1.6, 25);
  flags.tvScare = true;
  g.removeInteract('tvSwitch');
  world.tv.set(1);
  sound.mix('tv', 0.09, 0.05);
  sound.click();
  sound.burst({ type: 'highpass', freq: 2000, peak: 0.4, decay: 0.5, pos: V(-2.6, 0.9, -5.6) });
  await wait(1.5);
  world.tv.set(2);
  g.tvFeed = true;
  sound.mix('tv', 0.02, 0.3);
  const tvAt = V(-2.67, 0.88, -5.46);
  await until(() => g.looking(tvAt, 0.9, 6.5), 10);
  ibuki.hide();
  g.feedGhost = true;
  sound.riser(2.4);
  await wait(2.7);
  fx.glitch = 0.4;
  await until(() => !g.looking(tvAt, 0.8, 8), 3.5);
  g.tvFeed = false;
  g.feedGhost = false;
  world.tv.set(1);
  sound.mix('tv', 0.05, 0.05);
  const ghost = behindPlayer(1.1);
  ibuki.haloMode = 'free';
  ibuki.haloFree.set(ghost.x, player.floor + 1.45, ghost.z);
  ibuki.haloAlpha = 1;
  await wait(1.2);
  ibuki.haloMode = 'off';
  world.tv.set(0);
  sound.mix('tv', 0);
  await wait(0.6);

  // ------------------------------------------------------------ somebody downstairs, power cut
  await say('v_help', { pos: belowPos, muffle: 480, gain: 2.2 });
  await wait(0.25);
  await say('o_hear');
  await wait(0.35);
  await say('i_battle_covered_1', { pos: behindPlayer(1.3), reverb: 0.35 });
  await wait(0.2);
  world.power = 0;
  sound.powerDown();
  fx.glitch = 1;
  fx.sweet = 0;
  fx.warp = 0;
  sound.mix('drone', 0.05, 2);
  await wait(1.2);
  g.setFlashlight(true);
  await wait(0.9);
  sound.squelch(sound.ctx?.currentTime || 0);
  await say('o_backup');
  await wait(0.4);
  await say('d_loop', { radio: true });
  ui.objective(tr('Найти, кто зовёт. Подвал — в конце коридора', 'Find who is calling. The basement is at the end of the hall'));

  // ------------------------------------------------------------ locked basement
  await use('basement', { pos: () => basementDoorPos, label: tr('Открыть подвал', 'Open the basement'), radius: 1.9, cone: 0.75 });
  sound.click();
  sound.knock(2, basementDoorPos, 0.3);
  await wait(0.5);
  await say('o_locked');
  await wait(0.5);
  await say('v_help', { pos: V(-0.3, -1.6, -15), muffle: 900, gain: 1.7 });
  ui.objective(tr('Найти ключ от подвала', 'Find the basement key'));
  await wait(1.8);
  sound.creak(1.8, 0.16, fridgePos);
  world.setDoor('fridge', true, 0.5);
  world.fridgeGlow = 1.1;
  world.fridge.inner.emissiveIntensity = 0.12;
  sound.mix('fridge', 0.12, 1);
  await wait(1.6);
  await say('i_giggle', { pos: V(4.4, 1, -4.4), reverb: 0.5 });
  ui.objective(tr('Что-то открылось на кухне', 'Something just opened in the kitchen'));
  await until(() => player.pos.distanceTo(V(5.2, 0, -5.2)) < 2.3 && g.looking(V(5.35, 1.0, -5.5), 0.8, 3));
  g.queue(async () => {
    await say('o_hell');
    await g.read(assets.url.labels, tr('Пудинги с бирками: «Почтальон», «Доставщик пиццы», «Господин Седьмой», «Разносчик газет», «Господин Седьмой», «Электрик»…', 'Puddings with name tags: “Mailman”, “Pizza guy”, “Mr. Seven”, “Paperboy”, “Mr. Seven”, “Electrician”…'));
  });
  await use('key', { pos: () => world.fridge.key.getWorldPosition(V(0, 0, 0)), label: tr('Взять ключ', 'Take the key'), radius: 2.0, cone: 0.9 });
  sound.keys();
  world.fridge.key.visible = false;
  flags.key = true;
  ui.objective('');
  await until(() => !g.busy);

  // ------------------------------------------------------------ hide and seek
  player.frozen = true;
  await wait(0.4);
  world.setDoor('fridge', false, 3.5);
  await wait(0.3);
  sound.slam(fridgePos, 0.8);
  world.fridgeGlow = 0;
  world.fridge.inner.emissiveIntensity = 0;
  sound.mix('fridge', 0);
  await wait(0.5);
  ibuki.show(2.75, 0, -3.6, 'creepy');
  ibuki.main.uniforms.uEyeGlow.value = 1;
  sound.sting(0.45);
  fx.glitch = 0.6;
  await player.lookAt(V(2.75, 1.05, -3.6), 6, true);
  await say('i_formation_select', { rate: 0.95 });
  await say('i_tactic_in_1');
  ibuki.hide(true);
  ibuki.main.uniforms.uEyeGlow.value = 0;
  await wait(0.3);
  ibuki.haloMode = 'off';
  await say('v_counting', { pos: belowPos, muffle: 900, gain: 2.2 });
  player.release();

  let first = true;
  for (;;) {
    const ok = await seekRound(first);
    first = false;
    if (ok) break;
    flags.caught++;
    await g.jumpscare();
    // back to the kitchen
    world.snapDoor('hallWardrobe', false);
    world.slatLight = false;
    ibuki.hide();
    ibuki.main.uniforms.uEyeGlow.value = 0;
    player.teleport(4.6, 0, -4.0, Math.PI / 2, -0.05);
    player.eyeOverride = null;
    g.setFlashlight(true);
    await wait(0.6);
    tween(fx, 'static', 0, 0.8);
    tween(fx, 'fade', 0, 0.8);
  }

  async function seekRound(isFirst) {
    let inside = false;
    let finished = false;
    player.frozen = false;
    ui.objective(tr('СПРЯЧЬТЕСЬ, пока она считает! Шкаф в коридоре', 'HIDE while she is counting! The wardrobe in the hall'));
    if (isFirst) say('v_hide', { pos: V(-0.4, -1.5, -14), muffle: 1400, gain: 2.4 });
    else say('v_hide', { pos: V(-0.4, -1.5, -14), muffle: 1400, gain: 1.8 });
    g.addInteract('hide', {
      pos: () => V(-0.95, 1.1, -8.7), label: tr('Спрятаться в шкафу', 'Hide in the wardrobe'), radius: 2.0, cone: 0.66,
      handler: () => {
        g.removeInteract('hide');
        inside = true;
        flags.hidden = true;
        sound.creak(0.5, 0.12, V(-0.95, 1, -8.7));
        player.teleport(-1.43, 0, -8.56, -Math.PI / 2, -0.06);
        player.hidden = { yaw: -Math.PI / 2 };
        player.eyeOverride = 1.2;
        player.floor = 0;
        world.snapDoor('hallWardrobe', true);
        world.setDoor('hallWardrobe', false, 2.6);
        world.slatLight = true;
        g.setFlashlight(false, true);
        wait(0.45).then(() => sound.click());
        ui.objective(tr('Тихо. Не выходите…', 'Quiet. Stay inside…'));
      },
    });
    // the counting voice, slower and lower every time
    (async () => {
      const rates = [1, 0.93, 0.86, 0.8, 0.75, 0.7];
      for (let i = 0; !finished; i++) {
        const near = inside ? V(1.0, 1.1, -6.6) : V(2.6, 1.1, -3.6);
        await say('i_cafe_monolog_1', { rate: rates[Math.min(i, rates.length - 1)], pos: near, reverb: 0.45, silent: i > 0 });
        await wait(0.35);
      }
    })();
    let beat = 0;
    for (let n = 1; n <= 10; n++) {
      ui.count(`7 × ${n} = ${7 * n}`);
      sound.tick();
      const step = n < 7 ? 2.0 : 1.7;
      let t = 0;
      while (t < step) {
        await wait(0.1);
        t += 0.1;
        beat += 0.1;
        const every = 1.15 - n * 0.055;
        if (beat >= every) {
          beat = 0;
          sound.heartbeat(0.3 + n * 0.06);
          fx.redPulse = 0.1 + n * 0.028;
        }
      }
    }
    finished = true;
    ui.count('');
    g.removeInteract('hide');
    if (!inside) return false;

    await say('i_battle_in_2', { pos: V(2.0, 1.1, -4.2), reverb: 0.5, rate: 0.92 });
    ibuki.show(0.35, 0, -6.45, 'creepy');
    ibuki.main.uniforms.uEyeGlow.value = 1;
    sound.creak(0.8, 0.08, V(0.3, 0, -6.4));
    await wait(0.4);
    say('i_eventshop_login_2', { rate: 0.9, reverb: 0.3 });
    await ibuki.walkTo([[-0.1, -7.3], [-0.2, -8.55]], 0.55, (p) => sound.step('wood', 1.1, V(p.x, 0, p.z)));
    await wait(0.8);
    sound.heartbeat(0.8);
    await ibuki.walkTo([[-0.55, -8.57]], 0.3, (p) => sound.step('wood', 0.7, V(p.x, 0, p.z)));

    // hold your breath
    let held = 0, idle = 0, released = 0, ok = true;
    const need = 4.2;
    const talk = wait(0.8).then(() => say('i_cafe_monolog_3', { rate: 0.85 }));
    g.touchBreath(true);
    let prevT = g.time;
    while (held < need) {
      await wait(0.05);
      const el = g.time - prevT; // real game time, so it takes as long on a slow machine
      prevT = g.time;
      if (player.keys.has('Space')) {
        held += el;
        released = 0;
        ui.breath(tr('Не дышите…', 'Don’t breathe…'), 1 - held / need);
        fx.redPulse = 0.18;
        if (Math.random() < 0.02) sound.heartbeat(0.9);
      } else {
        if (held > 0) released += el;
        else idle += el;
        ui.breath(tr('Зажмите ПРОБЕЛ, чтобы не дышать', 'Hold SPACE to stop breathing'), held > 0 ? 1 - held / need : 1 - idle / 2);
        if (idle > 2 || released > 0.55) {
          ok = false;
          break;
        }
      }
    }
    g.touchBreath(false);
    ui.breath('');
    if (!ok) {
      world.setDoor('hallWardrobe', true, 6);
      return false;
    }
    await talk;
    await wait(0.5);
    sound.breath(1.4);
    ibuki.main.uniforms.uEyeGlow.value = 0;
    ibuki.expression = 'smile';
    await ibuki.walkTo([[-0.1, -9.6], [-0.1, -10.7]], 0.7, (p) => sound.step('wood', 0.9, V(p.x, 0, p.z)));
    ibuki.hide();
    await wait(0.8);
    await say('i_tactic_defeat_1', { pos: V(-0.3, -1.5, -15), muffle: 1100, gain: 2.2, reverb: 0.6 });
    await wait(0.4);
    ui.objective('');
    let out = false;
    g.addInteract('leaveWardrobe', { pos: () => V(-0.95, 1.2, -8.6), label: tr('Выйти из шкафа', 'Leave the wardrobe'), radius: 3, cone: -1, handler: () => (out = true) });
    await until(() => out, 6);
    g.removeInteract('leaveWardrobe');
    flags.hidden = false;
    world.slatLight = false;
    sound.creak(0.6, 0.12, V(-0.95, 1, -8.7));
    world.setDoor('hallWardrobe', true, 3);
    await wait(0.35);
    player.teleport(-0.4, 0, -8.7, -Math.PI / 2, -0.05);
    player.eyeOverride = null;
    player.yaw = player.prevYaw = 0;
    g.setFlashlight(true);
    player.frozen = false;
    wait(1.5).then(() => world.setDoor('hallWardrobe', false, 1));
    return true;
  }

  // ------------------------------------------------------------ down the stairs
  ui.objective(tr('Отпереть подвал', 'Unlock the basement'));
  await use('unlock', { pos: () => basementDoorPos, label: tr('Отпереть ключом', 'Unlock with the key'), radius: 1.9, cone: 0.72 });
  sound.keys();
  await wait(0.7);
  sound.click();
  await wait(0.35);
  sound.creak(2.2, 0.2, basementDoorPos);
  world.setDoor('basement', true, 0.55);
  sound.mix('drone', 0.085, 3);
  victim.mesh.visible = true;
  world.vchair.visible = false;
  sound.musicBox(BOX, true);
  await wait(0.9);
  await say('o_coming');
  ui.objective(tr('Спуститься в подвал', 'Go down to the basement'));
  await until(() => player.level === 'basement' && player.pos.z < -15.1);
  sound.mix('wind', 0, 1);
  await wait(0.5);
  await say('v_help', { pos: V(-0.75, BY + 1.1, -19.2), reverb: 0.4 });
  ui.objective(tr('Освободить человека', 'Free the man'));
  await use('untie', { pos: () => V(-0.75, BY + 0.95, -19.15), label: tr('Развязать ленту', 'Untie the ribbon'), radius: 2.6, cone: 0.75 });
  player.frozen = true;
  ui.objective('');
  player.lookAt(V(-0.75, BY + 1.18, -19.2), 4, true);
  sound.burst({ type: 'highpass', freq: 3000, peak: 0.12, attack: 0.05, decay: 0.4 });
  await say('o_stay');
  await wait(0.2);
  await say('v_pudding', { pos: V(-0.75, BY + 1.1, -19.2), reverb: 0.4 });
  await wait(0.3);
  world.flicker = 0.8;
  await say('o_badge');
  sound.musicBox(BOX, false);
  sound.sting(0.4);
  fx.glitch = 0.8;
  world.stairGate.on = true;
  ibuki.show(-0.1, BY, -15.2, 'smile');
  world.flicker = 0.6;
  await wait(0.5);
  await player.lookAt(V(-0.1, BY + 1.05, -15.2), 3.2, true);
  await say('i_tactic_victory_2', { reverb: 0.55 });
  await ibuki.walkTo([[-0.45, -16.45]], 0.5, (p) => sound.step('concrete', 0.6, V(p.x, BY, p.z)));
  player.lookAt(headOf(), 5, true);

  const choice = await g.choose([
    { id: 'stay', label: tr('«Ладно… Ещё одна игра»', '“Okay… one more game.”') },
    { id: 'leave', label: tr('«Мне пора» — и уйти', '“I have to go” — and leave') },
    flags.note ? { id: 'call', label: tr('Позвонить её старшим (414-0722)', 'Call her seniors (414-0722)') } : { id: 'none', label: tr('??? (где-то в доме был номер телефона)', '??? (there was a phone number somewhere in the house)'), disabled: true },
  ]);

  if (choice === 'stay') await endingStay();
  else if (choice === 'leave') await endingLeave();
  else await endingCall();

  // ------------------------------------------------------------ endings
  async function seatedView() {
    fx.sweet = 0;
    player.teleport(-0.75, BY, -19.12, Math.PI, -0.12);
    player.eyeOverride = 1.08;
    player.frozen = true;
    victim.mesh.visible = false;
    world.vchair.visible = false;
    g.setFlashlight(false, true);
    world.stairGate.on = false;
  }

  async function endingStay() {
    await say('o_onemore');
    ibuki.expression = 'happy';
    await say('i_tactic_victory_1');
    await tween(fx, 'fade', 1, 1.6);
    await wait(0.6);
    await seatedView();
    ibuki.show(-0.75, BY, -17.55, 'happy');
    ibuki.pose = 'pudding';
    g.ribbons(true);
    player.lookAt(V(-0.75, BY + 0.98, -17.55), 8, true);
    sound.musicBox(BOX, true);
    await tween(fx, 'fade', 0, 2);
    await say('i_exweapon_get', { reverb: 0.3 });
    ibuki.pose = 'main';
    ibuki.expression = 'creepy';
    glow(1, 1);
    world.flicker = 1;
    await wait(0.8);
    sound.musicBox(BOX, false);
    await say('d_year', { radio: true });
    fx.glitch = 1;
    ui.setClock(2027, 12, 22, 23, 14, 7);
    await wait(2.2);
    await tween(fx, 'fade', 1, 2.5);
    g.finish(1, tr('ПОДАРОК', 'THE PRESENT'), [
      tr('Ты стал лучшим другом Ибуки. Лента красная, бант большой — всё как на рисунке.', 'You became Ibuki’s best friend. Red ribbon, big bow, just like in the drawing.'),
      tr('Через год на Геенна-лейн, 414 снова пришёл вызов. Приехал другой «Седьмой».', 'A year later there was another call to 414 Gehenna Lane. A different Unit 7 responded.'),
    ]);
  }

  async function endingLeave() {
    await say('o_haveto');
    ibuki.expression = 'smile';
    await say('i_cafe_monolog_5', { rate: 0.92 });
    await tween(fx, 'fade', 1, 1.6);
    await wait(0.8);
    await seatedView();
    ibuki.hide();
    ibuki.haloMode = 'off';
    officer.mesh.visible = true;
    officer.mesh.position.set(-0.1, BY, -15.0);
    g.ribbons(true);
    player.lookAt(V(-0.3, BY + 1.0, -14.6), 8, true);
    await tween(fx, 'fade', 0, 1.6);
    // your uniform climbs the stairs without you (stairs rise towards +z)
    for (let i = 1; i <= 14; i++) {
      tween(officer.mesh.position, 'z', -14.75 + i * 0.22, 0.42);
      tween(officer.mesh.position, 'y', BY + i * 0.2, 0.42);
      sound.step('wood', 1.0, V(-0.1, BY + i * 0.2, -14.75 + i * 0.22));
      if (i === 5) player.lookAt(V(-0.2, BY + 2.0, -12.6), 1.2, true);
      await wait(0.45);
    }
    officer.mesh.visible = false;
    world.setDoor('basement', false, 3);
    await wait(0.3);
    sound.slam(basementDoorPos, 1);
    await wait(0.8);
    await say('d_home', { radio: true });
    ibuki.show(-0.75, BY, -17.6, 'creepy');
    ibuki.main.uniforms.uEyeGlow.value = 1;
    world.flicker = 0.8;
    player.lookAt(headOf(), 6, true);
    sound.sting(0.4);
    await wait(1.0);
    ibuki.expression = 'happy';
    ibuki.main.uniforms.uEyeGlow.value = 0;
    await say('i_login_2');
    await tween(fx, 'fade', 1, 2.5);
    g.finish(2, tr('ЗАМЕНА', 'THE REPLACEMENT'), [
      tr('Наверх ушёл кто-то с твоим жетоном. Диспетчер сказал: «седьмой едет домой».', 'Someone wearing your badge walked upstairs. Dispatch said, “Seven is going home.”'),
      tr('А ты остался пить чай. Пудинг свежий. Очень много пудинга.', 'You stayed for tea. The pudding is fresh. There is so much pudding.'),
    ]);
  }

  async function endingCall() {
    await say('o_seniors');
    await wait(0.3);
    await say('d_patch', { radio: true });
    sound.ring();
    await wait(3.4);
    sound.click();
    await g.read(null, tr('Трубку сняли. Сонный голос: «…Адрес я знаю. Пять минут». Гудки.', 'Someone picks up. A sleepy voice: “…I know the address. Five minutes.” Click.'), tr('—  棗イロハ, старшая из «Пандемониума»', '—  棗イロハ, a senior from Pandemonium'), 5);
    ibuki.expression = 'happy';
    await say('i_relationship_up_2');
    ibuki.expression = 'smile';
    sound.mix('drone', 0, 2);
    // a very familiar tank is arriving
    for (let i = 0; i < 10; i++) {
      sound.burst({ type: 'lowpass', freq: 90 + i * 8, peak: 0.25 + i * 0.05, attack: 0.05, decay: 0.3 });
      player.shake = 0.2 + i * 0.08;
      await wait(0.2);
    }
    fx.flash = 0.9;
    await tween(fx, 'fade', 1, 0.8);
    g.morning();
    player.teleport(0.1, 0, 3.4, 0, -0.06);
    player.floor = -0.07;
    player.eyeOverride = null;
    player.frozen = true;
    ibuki.show(0.05, 0, -0.55, 'happy');
    ui.setClock(2026, 12, 23, 7, 2, 40);
    fx.flash = 0;
    await wait(0.8);
    player.lookAt(V(0.05, 1.0, -0.55), 8, true);
    sound.mix('wind', 0.12, 1);
    await tween(fx, 'fade', 0, 2.4);
    await ibuki.walkTo([[0.05, 0.75]], 0.6, (p) => sound.step('wood', 0.7, V(p.x, 0, p.z)));
    await say('i_eventshop_buy_1');
    sound.jingle();
    await wait(0.3);
    ibuki.expression = 'smile';
    await say('i_newyear');
    await wait(1.6);
    await tween(fx, 'fade', 1, 2.5);
    g.finish(3, tr('СТАРШИЕ ПРИШЛИ', 'THE SENIORS ARRIVE'), [
      tr('Ироха приехала на танке, отругала за выбитое окно и осталась на чай.', 'Iroha arrived in a tank, scolded everyone for the broken window and stayed for tea.'),
      tr('Прошлогодний «Седьмой» ушёл домой. Говорит, пудинг он больше не ест. Никогда.', 'Last year’s Unit 7 went home. He says he is never eating pudding again. Ever.'),
      tr('А Ибуки нарисовала новый рисунок: «Мои друзья». На этот раз без лент.', 'And Ibuki made a new drawing: “My friends.” No ribbons this time.'),
    ]);
  }
}
