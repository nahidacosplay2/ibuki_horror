import { whoName } from './lines.js';
import { tr } from './i18n.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor() {
    this.hud = $('hud');
    this.dateEl = $('date');
    this.battEl = $('batt');
    this.objEl = $('objective');
    this.promptEl = $('prompt');
    this.crossEl = $('cross');
    this.subEl = $('sub');
    this.countEl = $('count');
    this.breathEl = $('breath');
    this.noteEl = $('note');
    this.choicesEl = $('choices');
    this.titleEl = $('title');
    this.pauseEl = $('pause');
    this.endEl = $('end');
    this.lastPrompt = null;
    this.clock = Date.UTC(2026, 11, 22, 23, 14, 7); // wall clock shown on the bodycam
    this.battery = 87;
  }

  tickClock(dt) {
    this.clock += dt * 1000;
    this.battery = Math.max(3, this.battery - dt * 0.012);
    this.stampAcc = (this.stampAcc || 0) + dt;
    if (this.stampAcc < 0.2) return;
    this.stampAcc = 0;
    this.drawClock();
  }

  stampText() {
    const d = new Date(this.clock);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} -0500`;
  }

  drawClock() {
    this.dateEl.textContent = this.stampText();
    this.battEl.textContent = `BATT ${Math.round(this.battery)}%`;
  }

  setClock(y, mo, d, h, mi, s) {
    this.clock = Date.UTC(y, mo - 1, d, h, mi, s);
    this.drawClock();
  }

  objective(text) {
    this.objEl.textContent = text ? `▸ ${text}` : '';
  }

  prompt(label) {
    if (label === this.lastPrompt) return;
    this.lastPrompt = label;
    this.crossEl.classList.toggle('hot', !!label);
    this.promptEl.innerHTML = label ? `<b>E</b>${label}` : '';
  }

  subtitle(who, text, jp) {
    const row = document.createElement('div');
    const line = document.createElement('span');
    line.className = 'line';
    const name = document.createElement('span');
    name.className = `who ${who}`;
    name.textContent = `${whoName(who)}:`;
    const body = document.createElement('span');
    body.textContent = text;
    line.append(name, body);
    if (jp) {
      const j = document.createElement('span');
      j.className = 'jp';
      j.lang = 'ja';
      j.textContent = jp;
      line.append(j);
    }
    row.append(line);
    this.subEl.append(row);
    while (this.subEl.children.length > 3) this.subEl.firstChild.remove();
    return {
      update: (t) => (body.textContent = t),
      remove: () => row.remove(),
    };
  }

  clearSubs() {
    this.subEl.innerHTML = '';
  }

  count(text) {
    this.countEl.textContent = text || '';
  }

  breath(text, k = 1) {
    this.breathEl.classList.toggle('hidden', !text);
    if (!text) return;
    this.breathEl.querySelector('span').textContent = text;
    this.breathEl.querySelector('.bar div').style.width = `${Math.max(0, Math.min(1, k)) * 100}%`;
  }

  showNote(src, text, small = '') {
    const img = this.noteEl.querySelector('img');
    img.style.display = src ? '' : 'none';
    if (src) img.src = src;
    const p = this.noteEl.querySelector('p');
    p.textContent = text;
    if (small) {
      const s = document.createElement('small');
      s.textContent = small;
      p.append(document.createElement('br'), s);
    }
    this.noteEl.classList.remove('hidden');
  }

  hideNote() {
    this.noteEl.classList.add('hidden');
  }

  // options: [{id, label, disabled}] → resolves with the chosen id
  choose(options) {
    this.choicesEl.innerHTML = '';
    this.choicesEl.classList.remove('hidden');
    return new Promise((resolve) => {
      const done = (id) => {
        window.removeEventListener('keydown', onKey, true);
        this.choicesEl.classList.add('hidden');
        this.choicesEl.innerHTML = '';
        this.choosing = false;
        resolve(id);
      };
      const onKey = (e) => {
        if (this.paused) return;
        const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
        const o = m && options[+m[1] - 1];
        if (o && !o.disabled) {
          e.preventDefault();
          done(o.id);
        }
      };
      options.forEach((o, i) => {
        const b = document.createElement('button');
        const k = document.createElement('b');
        k.textContent = i + 1;
        b.append(k, document.createTextNode(o.label));
        b.disabled = !!o.disabled;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          done(o.id);
        });
        this.choicesEl.append(b);
      });
      this.choosing = true;
      window.addEventListener('keydown', onKey, true);
    });
  }

  end({ num, title, text, stats }, onRestart) {
    this.endEl.innerHTML = '';
    const add = (tag, cls, content) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      el.textContent = content;
      this.endEl.append(el);
      return el;
    };
    add('div', 'num', num);
    add('h3', '', title);
    for (const t of text) add('p', '', t);
    const s = add('div', 'stats', '');
    s.innerHTML = stats.join('<br>');
    const b = add('button', 'btn', tr('НОВАЯ СМЕНА', 'NEW SHIFT'));
    b.addEventListener('click', onRestart);
    this.endEl.classList.remove('hidden');
    this.endEl.style.opacity = 0;
    this.endEl.style.transition = 'opacity 2s';
    requestAnimationFrame(() => requestAnimationFrame(() => (this.endEl.style.opacity = 1)));
  }
}
