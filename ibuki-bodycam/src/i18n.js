// Interface language: ?lang=en|ru wins, then the saved choice, then the browser.
const KEY = 'ibuki-lang';

function detect() {
  const asked = new URLSearchParams(location.search).get('lang');
  if (asked === 'ru' || asked === 'en') return asked;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'ru' || saved === 'en') return saved;
  } catch {}
  return /^(ru|uk|be|kk)\b/i.test(navigator.language || '') ? 'ru' : 'en';
}

export let lang = detect();

export const tr = (ru, en) => (lang === 'en' ? en : ru);

// Static markup keeps Russian in the element and English in data-en.
export function applyLang() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-en]')) {
    el.dataset.ru ??= el.innerHTML;
    el.innerHTML = el.dataset[lang];
  }
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
}

// Text set from code that must still follow a later language switch.
export function setText(el, ru, en) {
  el.dataset.ru = ru;
  el.dataset.en = en;
  el.textContent = tr(ru, en);
}

export function setLang(next) {
  lang = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {}
  applyLang();
}
