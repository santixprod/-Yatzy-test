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
  forest: { f: 'philo', tx: '#f7ffe6', ts: '0 1px 3px #142206', dg: '#c9f27e', gl: '#5fa82c', o: 'h', b: 'leaf' },
  coffee: { f: 'pacif', tx: '#fff6ea', ts: '0 1px 3px #3b1c08', dg: '#9a4c12', gl: '#ffe2bd', o: 'g', b: 'bean' },
  royal: { f: 'yeseva', tx: '#2a1c04', ts: '0 1px 0 #fff3c099', dg: '#ffdf8a', gl: '#b98416', o: 'h', b: 'gold' },
  lv20: { f: 'yeseva', tx: '#2c0a06', ts: '0 1px 0 #fff3c099', dg: '#ffd27a', gl: '#c2262e', o: 'h', b: 'gold' },
  cyber: { f: 'tektur', tx: '#eaffff', ts: '0 0 8px #00e5ff', dg: '#5ff3ff', gl: '#00b8ff', o: 'h', b: 'spark' },
  retro: { f: 'russo', tx: '#fff', ts: '0 1px 4px #7a0a4acc', dg: '#ff8fd0', gl: '#ff2e97', o: 'g', b: 'neon' },
  midnight: { f: 'comf', tx: '#141b3c', ts: '0 1px 0 #ffffff88', dg: '#c9d8ff', gl: '#5e8bff', o: 'h', b: 'star' },
  aurora: { f: 'exo', tx: '#02261d', ts: '0 1px 0 #d6fff199', dg: '#7dffd8', gl: '#18e0b0', o: 'g', b: 'star' },
  lux: { f: 'play', tx: '#1c1403', ts: '0 1px 0 #fff3c099', dg: '#f6d98a', gl: '#a87a1c', o: 'h', b: 'gold' },
  nebula: { f: 'tektur', tx: '#fff', ts: '0 0 8px #ff4fd0', dg: '#ffa5dc', gl: '#8a4bff', o: 'h', b: 'star' },
  dusk: { f: 'philo', tx: '#3a1408', ts: '0 1px 0 #ffe6b899', dg: '#ffc48a', gl: '#ff6f5c', o: 'h', b: 'ember' },
};
const P = ['pn', 'bt', 'tr', 'or'], u = (id, t) => mv(`ae/kit/${id}-${t}.webp`), abs = s => `url("${new URL(s, document.baseURI)}")`, de = document.documentElement, faces = {};
for (const id in KITS) if (u(id, 'pn').indexOf('?') < 0 || u(id, 'bt').indexOf('?') < 0) delete KITS[id]; // детали ещё не нарисованы — тема остаётся прежней
let want = '';
const font = f => faces[f] || (faces[f] = new FontFace('kit-' + f, abs(mv(`ae/kit/f-${f}.woff2`)), { display: 'swap' }).load().then(x => { document.fonts.add(x); }).catch(() => { delete faces[f]; }));
// детали включаются разом, когда все загружены: без мигания и без «дыр», если нет сети
export function setKit(id) {
  if (want === id) return; want = id; const k = KITS[id]; if (!k) { delete de.dataset.kit; return; }
  const im = P.filter(t => u(id, t).indexOf('?') > 0).map(t => { const i = new Image(); i.src = u(id, t); return i.decode().then(() => t); });
  Promise.all([Promise.all(im), font(k.f)]).then(([ts]) => {
    if (want !== id) return; const s = de.style; P.forEach(t => ts.includes(t) ? s.setProperty('--k' + t, abs(u(id, t))) : s.removeProperty('--k' + t));
    for (const [a, b] of [['tx', k.tx], ['ts', k.ts], ['dg', k.dg], ['gl', k.gl]]) s.setProperty('--k' + a, b); s.setProperty('--ktp', k.tp || '0px'); s.setProperty('--kst', k.st || '#fff'); s.setProperty('--ksts', k.sts || '0 1px 3px #000,0 0 8px #000b'); s.setProperty('--klg', k.lg || 'var(--kbt) 50% 50%/420% 150%'); s.setProperty('--kls', k.ls || '#0009'); s.setProperty('--kf', `"kit-${k.f}",Unbounded,sans-serif`);
    de.dataset.kor = ts.includes('or') ? k.o : ''; de.dataset.kf = k.f; de.dataset.kit = id;
  }).catch(() => { if (want === id) { want = ''; delete de.dataset.kit; } });
}
/* ---------- искры от касаний: кусочки материала темы ---------- */
// [цвета, форма, куда летят: вверх −, вниз +, размер]
const B = { ember: [['#ffd36b', '#ff8a2a', '#ff4d12'], 'o', -90, 7, 1], bubble: [['#d9fffa', '#8ff3ea'], 'ring', -120, 12], ice: [['#fff', '#bfeaff', '#7cc9f5'], 'shard', 110, 10], petal: [['#ffc4db', '#ff9ec4', '#fff0f6'], 'petal', 80, 13], snow: [['#fff', '#eaf4ff'], 'o', 90, 9], gold: [['#fff3c0', '#ffd45a', '#d99a22'], 'star', 70, 10, 1], leaf: [['#a6d85a', '#6fae35', '#d9b23c'], 'petal', 90, 12], bean: [['#5a3218', '#7a4a26', '#c98a4c'], 'bean', 110, 10], spark: [['#5ff3ff', '#ff4fe0', '#fff'], 'bar', 30, 11, 1], neon: [['#ff4fa8', '#ffb13d', '#fff0fb'], 'bar', 30, 11, 1], star: [['#fff', '#c9d8ff', '#ffc2f0'], 'star', 20, 11, 1] };
const calm = matchMedia('(prefers-reduced-motion:reduce)');
export function burst(x, y, n = 9, pow = 1) {
  const k = KITS[de.dataset.kit]; if (!k || calm.matches || document.hidden) return; const [cs, sh, fall, sz, add] = B[k.b]; let h = document.getElementById('kfx'); if (!h) { h = document.createElement('div'); h.id = 'kfx'; document.body.append(h); } if (h.childElementCount > 70) return;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'), a = Math.random() * 6.28, r = (26 + Math.random() * 46) * pow, s = sz * (.55 + Math.random() * .7), dx = Math.cos(a) * r, dy = Math.sin(a) * r * .7, c = cs[Math.random() * cs.length | 0]; e.className = 'k' + sh; e.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;--c:${c}${add ? `;filter:drop-shadow(0 0 4px ${c})` : ''}`; h.append(e);
    e.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(${dx * .8}px,${dy}px) rotate(${Math.random() * 200 - 100}deg) scale(1)`, opacity: 1, offset: .35, easing: 'ease-in' }, { transform: `translate(${dx * 1.15}px,${dy + fall * pow}px) rotate(${Math.random() * 500 - 250}deg) scale(.6)`, opacity: 0 }], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => e.remove();
  }
}
// любая «материальная» кнопка отзывается на касание
addEventListener('pointerdown', e => { if (!de.dataset.kit || !e.target.closest) return; const b = e.target.closest('.btn:not(.ghost):not(:disabled),.seg button,.bnav button,td.pot'); if (b) burst(e.clientX, e.clientY, b.classList.contains('btn') ? 10 : 6, b.classList.contains('btn') ? 1.1 : .75); }, { passive: true });
