// Материалы тем: панель, кнопка, поле для кубиков, наросты по краям, шрифт, цвет цифр и искры от касаний.
// Картинки ae/kit/<тема>-{pn,bt,tr,or}.webp режет tools/kit.py, шрифты — tools/kitfont.py. Стили — «материалы тем» в index.html.
import { mv } from './media-ver.js';
// f — шрифт; tx — текст на кнопке; ts — тень текста на кнопке; dg — цифры; gl — свечение цифр; ink/mute — текст на панели (если панель не в тон палитре); o — нарост: g растёт снизу, h свисает; b — искры
export const KITS = {
  volcano: { f: 'dela', tx: '#fff6e0', ts: '0 1px 2px #1a0400,0 0 6px #1a0400,0 0 12px #1a0400', dg: '#ffb545', gl: '#ff5a1f', o: 'h', b: 'ember' },
  ocean: { f: 'balsa', st: '#3d2a08', sts: '0 1px 0 #fff,0 0 6px #fff', lg: 'linear-gradient(180deg,#fff 20%,#a8fff2 48%,#19b9c4 52%,#8df7ea)', ls: '#5b4113', tx: '#fff', ts: '0 1px 2px #003940,0 0 7px #003940', dg: '#7ff5e6', gl: '#12b8c9', o: 'g', b: 'bubble' },
  arctic: { f: 'exo', lg: 'linear-gradient(180deg,#fff 25%,#cdefff 50%,#58b4ee 56%,#dff5ff)', ls: '#0d4a86', tx: '#fff', ts: '0 1px 3px #0b3d6ecc', dg: '#0f6fc4', gl: '#9fe2ff', o: 'h', b: 'ice' },
  sakura: { f: 'kurale', lg: 'linear-gradient(180deg,#fff 30%,#ffe3ee 55%,#ff9cc3)', ls: '#7d1038', tx: '#fff', ts: '0 1px 3px #7a1240cc', dg: '#c4285f', gl: '#ffc2d8', o: 'h', b: 'petal' },
  snow: { f: 'balsa', st: '#17306e', sts: '0 1px 0 #fff,0 0 6px #fff', tp: '9px', tx: '#fff', ts: '0 1px 3px #0a2566cc', dg: '#1f4fd6', gl: '#fff', o: 'g', b: 'snow' },
  xmas: { f: 'lobster', lg: 'linear-gradient(180deg,#fffbe6 20%,#ffe08a 48%,#d9952a 54%,#ffe9a8)', ls: '#7a0d18', tx: '#fff6dc', ts: '0 1px 3px #5a0610cc', dg: '#ffd76e', gl: '#ff7a3c', o: 'g', b: 'gold' },
  forest: { f: 'philo', lg: 'linear-gradient(180deg,#fbffe0 15%,#c8f07a 45%,#6da532 58%,#e2f7a8)', ls: '#2b1a0a', st: '#3a2410', sts: '0 1px 0 #ffe9cf,0 0 6px #ffe9cf', tx: '#f7ffe6', ts: '0 1px 3px #142206', dg: '#c9f27e', gl: '#5fa82c', o: 'h', b: 'leaf' },
  coffee: { f: 'pacif', lg: 'linear-gradient(180deg,#fffaf0 25%,#ffe3b8 50%,#d99a55 62%,#fff0d8)', ls: '#4a2610', tx: '#fff6ea', ts: '0 1px 3px #3b1c08', dg: '#9a4c12', gl: '#ffe2bd', o: 'h', b: 'bean' },
  royal: { f: 'yeseva', tx: '#2a1c04', ts: '0 1px 0 #fff3c099', dg: '#ffdf8a', gl: '#b98416', o: 'h', b: 'gold' },
  lv20: { f: 'yeseva', tx: '#2c0a06', ts: '0 1px 0 #fff3c099', dg: '#ffd27a', gl: '#c2262e', o: 'h', b: 'gold' },
  cyber: { f: 'tektur', lg: 'linear-gradient(180deg,#fff 15%,#7ff6ff 42%,#00c8ff 56%,#ff4fe0)', ls: '#1a0a4a', tx: '#eaffff', ts: '0 0 8px #00e5ff', dg: '#5ff3ff', gl: '#00b8ff', o: 'h', b: 'spark' },
  retro: { f: 'russo', lg: 'linear-gradient(180deg,#fff 15%,#ffd0ec 42%,#ff4fa8 58%,#ffb13d)', ls: '#3a0a4a', tx: '#fff', ts: '0 1px 4px #7a0a4acc', dg: '#ff8fd0', gl: '#ff2e97', o: 'g', b: 'neon' },
  midnight: { f: 'comf', tx: '#141b3c', ts: '0 1px 0 #ffffff88', dg: '#c9d8ff', gl: '#5e8bff', o: 'h', b: 'star' },
  aurora: { f: 'exo', tx: '#fff', ts: '0 1px 3px #02261d,0 0 8px #02261d', dg: '#7dffd8', gl: '#18e0b0', o: 'h', b: 'star' },
  lux: { f: 'play', tx: '#1c1403', ts: '0 1px 0 #fff3c099', dg: '#f6d98a', gl: '#a87a1c', o: 'h', b: 'gold' },
  nebula: { f: 'tektur', lg: 'linear-gradient(180deg,#fff 15%,#ffb8ec 42%,#c05cff 58%,#6fd0ff)', ls: '#2a0a52', tx: '#fff', ts: '0 0 8px #ff4fd0', dg: '#ffa5dc', gl: '#8a4bff', o: 'h', b: 'star' },
  dusk: { f: 'philo', lg: 'linear-gradient(180deg,#fffbe8 20%,#ffd98a 46%,#ff8a5c 60%,#ffe3b0)', ls: '#5a1440', tx: '#3a1408', ts: '0 1px 0 #ffe6b899', dg: '#ffc48a', gl: '#ff6f5c', o: 'h', b: 'ember' },
};
const P = ['pn', 'bt', 'tr', 'or'], u = (id, t) => mv(`ae/kit/${id}-${t}.webp`), abs = s => `url("${new URL(s, document.baseURI)}")`, de = document.documentElement, faces = {};
for (const id in KITS) if (u(id, 'pn').indexOf('?') < 0 || u(id, 'bt').indexOf('?') < 0) delete KITS[id]; // детали ещё не нарисованы — тема остаётся прежней
let want = '';
// цвет середины панели: подложка под стыки кусков рамки (на экранах с дробной плотностью между ними видны волоски)
const mid = i => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(i, i.width * .4, i.height * .4, i.width * .2, i.height * .2, 0, 0, 1, 1); return `rgb(${[...x.getImageData(0, 0, 1, 1).data].slice(0, 3)})`; };
const font = f => faces[f] || (faces[f] = new FontFace('kit-' + f, abs(mv(`ae/kit/f-${f}.woff2`)), { display: 'swap' }).load().then(x => { document.fonts.add(x); }).catch(() => { delete faces[f]; }));
// детали включаются разом, когда все загружены: без мигания и без «дыр», если нет сети
export function setKit(id) {
  if (want === id) return; want = id; const k = KITS[id]; if (!k) { delete de.dataset.kit; return; }
  let under = ''; const im = P.filter(t => u(id, t).indexOf('?') > 0).map(t => { const i = new Image(); i.src = u(id, t); return i.decode().then(() => { if (t === 'pn') under = mid(i); return t; }); });
  Promise.all([Promise.all(im), font(k.f)]).then(([ts]) => {
    if (want !== id) return; const s = de.style; P.forEach(t => ts.includes(t) ? s.setProperty('--k' + t, abs(u(id, t))) : s.removeProperty('--k' + t));
    for (const [a, b] of [['tx', k.tx], ['ts', k.ts], ['dg', k.dg], ['gl', k.gl]]) s.setProperty('--k' + a, b); s.setProperty('--kpc', under); s.setProperty('--ktp', k.tp || '0px'); s.setProperty('--kst', k.st || '#fff'); s.setProperty('--ksts', k.sts || '0 1px 3px #000,0 0 8px #000b'); s.setProperty('--klg', k.lg || 'var(--kbt) 50% 50%/420% 150%'); s.setProperty('--kls', k.ls || '#0009'); s.setProperty('--kf', `"kit-${k.f}",Unbounded,sans-serif`);
    de.dataset.kor = ts.includes('or') ? k.o : ''; de.dataset.kf = k.f; de.dataset.kit = id;
  }).catch(() => { if (want === id) { want = ''; delete de.dataset.kit; } });
}
/* ---------- искры от касаний: кусочки материала темы ---------- */
// [цвета, форма, куда летят: вверх −, вниз +, размер]
const B = { ember: [['#ffd36b', '#ff8a2a', '#ff4d12'], 'o', -90, 7, 1], bubble: [['#d9fffa', '#8ff3ea'], 'ring', -120, 12], ice: [['#fff', '#bfeaff', '#7cc9f5'], 'shard', 110, 10], petal: [['#ffc4db', '#ff9ec4', '#fff0f6'], 'petal', 80, 13], snow: [['#fff', '#eaf4ff'], 'o', 90, 9], gold: [['#fff3c0', '#ffd45a', '#d99a22'], 'star', 70, 10, 1], leaf: [['#a6d85a', '#6fae35', '#d9b23c'], 'petal', 90, 12], bean: [['#5a3218', '#7a4a26', '#c98a4c'], 'bean', 110, 10], spark: [['#5ff3ff', '#ff4fe0', '#fff'], 'bar', 30, 11, 1], neon: [['#ff4fa8', '#ffb13d', '#fff0fb'], 'bar', 30, 11, 1], star: [['#fff', '#c9d8ff', '#ffc2f0'], 'star', 20, 11, 1] };
const calm = matchMedia('(prefers-reduced-motion:reduce)');
export function burst(x, y, n = 9, pow = 1) {
  const k = KITS[de.dataset.kit]; if (!k || calm.matches || document.hidden) return; const [cs, sh, fall, sz] = B[k.b]; let h = document.getElementById('kfx'); if (!h) { h = document.createElement('div'); h.id = 'kfx'; document.body.append(h); } if (h.childElementCount > 36) return;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'), a = Math.random() * 6.28, r = (26 + Math.random() * 46) * pow, s = sz * (.55 + Math.random() * .7), dx = Math.cos(a) * r, dy = Math.sin(a) * r * .7, c = cs[Math.random() * cs.length | 0]; e.className = 'k' + sh; e.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;--c:${c}`; h.append(e);
    e.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(${dx * .8}px,${dy}px) rotate(${Math.random() * 200 - 100}deg) scale(1)`, opacity: 1, offset: .35, easing: 'ease-in' }, { transform: `translate(${dx * 1.15}px,${dy + fall * pow}px) rotate(${Math.random() * 500 - 250}deg) scale(.6)`, opacity: 0 }], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => e.remove();
  }
}
// любая «материальная» кнопка отзывается на касание
addEventListener('pointerdown', e => { if (!de.dataset.kit || !e.target.closest) return; const b = e.target.closest('.btn:not(.ghost):not(:disabled),.seg button,.bnav button,td.pot'); if (b) { const x = e.clientX, y = e.clientY, g = b.classList.contains('btn'); setTimeout(() => burst(x, y, g ? 7 : 4, g ? 1.1 : .75), 60); } // сначала отклик самой кнопки, потом искры
  }, { passive: true });
