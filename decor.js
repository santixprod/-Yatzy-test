// Тема как часть интерфейса, а не картинка за ним: украшения растут из самих элементов — логотипа, кнопок, стола, меню, окон.
import { sky, sea, table } from './live.js';
import { Scene } from './scene.js';
// Описание темы: sp — вырезанные предметы (ae/dc/dc-<тема>-*.webp), mats — материалы стола и кнопок, nav — свои значки меню, wire — дорожки со светом.
const $ = s => document.querySelector(s), de = document.documentElement, calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// sky: [рисунок света, верх, середина, свет, низ, второй свет]; tab: [материал, [что светится, пульс, рябь, блик], цвет волны, [затемнение, сияние, —]]; fx — что взлетает со стола на броске
export const DECOR = {
  sakura: { mats: ['tray', 'btn', 'panel'], nav: 1, sp: ['shade', 'bit'], home: ['shade'], sky: [6, '#ffc3d8', '#ffdbe7', '#ffffff', '#fff0f5'], tab: [[0, .5, 0, 1.1], '#ffc9dc', [.06, 0, 0]], fx: 'petal' },
  cyber: { wire: 1, fx: 'spark', col: '#5ff4ff' },
  ocean: { sky: [3, '#0c7f95', '#07465a', '#4fe3da', '#062b3a'], tab: [[2, .5, .05, .2], '#8ffcf0', [.56, 0, 0]], fx: 'bubble', col: '#bff' },
  royal: { sky: [5, '#22338a', '#141d50', '#6f86e8', '#0e1430'], tab: [[0, .25, 0, 1.6], '#ffdf8a', [.1, 0, 0]], fx: 'spark', col: '#ffdf8a' },
  midnight: { sky: [4, '#14163e', '#0c0e2a', '#5a66d8', '#080a1a'], tab: [[0, .8, 0, .9], '#ffe9a8', [.05, 0, 0]], fx: 'spark', col: '#ffe9a8' },
  aurora: { sky: [1, '#0b2436', '#101a3c', '#1fe3a8', '#070d1c'], tab: [[1, .7, 0, .5], '#8affe0', [.25, .34, 0]], fx: 'spark', col: '#b8fff0' },
  volcano: { sky: [2, '#2a0d08', '#1c0807', '#ff5a1c', '#140706'], tab: [[0, 1.1, .004, .2], '#ff7a2a', [.05, 0, 0]], fx: 'ember', col: '#ffa04a' },
  magic: { sky: [0, '#123a48', '#141c3e', '#2fbfae', '#0a1420', '#7a4fe0'], tab: [[1, 1, 0, .4], '#7dffe6', [.1, 0, 0]], fx: 'spark', col: '#a8fff0' },
  castle: { mats: ['tray', 'btn'], nav: 1, sky: [4, '#2c3a8e', '#171d50', '#8a96f0', '#0f1330'], tab: [[0, .4, 0, 1.6], '#ffd98a', [.05, 0, 0]], fx: 'spark', col: '#ffd98a' },
  nebula: { mats: ['tray', 'btn'], nav: 1, sky: [0, '#3a146e', '#1e0d3e', '#d83fae', '#120824', '#6a5cff'], tab: [[2, .9, .008, .5], '#ff8ae0', [.05, 0, 0]], fx: 'spark', col: '#ffb0ec' },
  lv20: { mats: ['tray', 'btn', 'panel'], nav: 1, sp: ['gear'], home: ['gear', 'gear g2'], tray: ['gear', 'gear g3'], sky: [0, '#5a3820', '#32200f', '#c07a30', '#1c120a', '#f0b060'], tab: [[0, .15, 0, 1.3], '#ffc873', [.08, 0, 0]], fx: 'spark', col: '#ffcf7a' },
  lux: { mats: ['tray', 'btn', 'panel'], nav: 1, sky: [2, '#3a0a0c', '#1c080a', '#e02a1c', '#120506'], tab: [[0, .9, .003, .8], '#ff4a30', [.05, 0, 0]], fx: 'ember', col: '#ff7a4a' },
};
// варианты трёх тем на выбор (переключаются в «Косметике»): 1 — живой декор, 2 — резной рельеф, 3 — погружение
const V = {
  ocean: [
    { sp: ['corner', 'btn'], home: ['corner'], trayTop: ['corner', 'btn'] },
    { bg: 1, frame: 1 },
    { sp: ['reef', 'turtle', 'fish', 'btn'], hero: ['reef', 'turtle', 'fish f1', 'fish f2', 'fish f3'], trayTop: ['reef', 'reef r2'], room: 1 },
    { sp: ['kraken', 'arm', 'fish'], bg: 1, fav: 1, mats: ['tray', 'btn'], nav: 1, hero: ['arm t', 'kraken h'], eye: [57, 23], nose: [38, 60], puff: 'bubble', sea: 1, shade: 'fish', tab: [[2, .35, .045, .15], '#8ffcf0', [.12, 0, 0]] },
  ],
  lux: [
    { sp: ['corner', 'btn'], home: ['corner'], trayTop: ['corner', 'btn'] },
    { bg: 1, frame: 1 },
    { sp: ['head', 'claw', 'corner', 'btn'], hero: ['head', 'tail'], trayTop: ['claw', 'claw c2'], room: 1 },
    { sp: ['head', 'corner'], bg: 1, fav: 1, hero: ['corner t', 'head h'], eye: [25, 40], nose: [5, 52], puff: 'smoke' },
  ],
  sakura: [
    { sp: ['corner', 'left', 'btn', 'bit'], home: ['corner', 'left'], trayTop: ['left', 'btn'] },
    { sp: ['bit'], bg: 1, frame: 1 },
    { sp: ['top', 'pile', 'left', 'bit', 'btn'], hero: ['pile', 'top'], trayTop: ['left', 'pile', 'pile r2'], room: 1 },
    { sp: ['fox', 'tail2', 'bit', 'left'], bg: 1, tab: [[0, .1, 0, .2], '#ffd9e6', [.02, 0, 0]], shade: 'left', fav: 1, hero: ['tail2 t', 'fox h'], eye: [26, 37], nose: [4, 47], puff: 'petal' },
  ],
};
export const VAR_N = ['Живой декор', 'Резной рельеф', 'Погружение', 'Итог'];
export const variants = id => V[id] ? V[id].length : 0;
let vn = {}; try { vn = JSON.parse(localStorage.eccyDcv2 || '{}'); } catch (e) { }
export const variant = id => V[id] ? Math.min(V[id].length - 1, vn[id] ?? 3) : -1;
export function setVariant(id, n, mv) { vn[id] = n; try { localStorage.eccyDcv2 = JSON.stringify(vn); } catch (e) { } if (cur === id) { cur = null; decor(id, mv || url); } }
const get = id => { const d = DECOR[id], v = variant(id); if (v < 0 || !d) return d; return { ...d, sky: null, sp: null, home: null, tray: null, ...V[id][v] }; };
let D = null;
const has = n => cur && D && (D.sp || []).includes(n);
let air = null, desk = null, front = null;
const NAV = ['profile', 'tasks', 'chests', 'collection', 'friends'];
let cur = null, nodes = [], off = [], url = u => u;
const abs = u => `url("${new URL(url(u), document.baseURI)}")`;
const el = (cls, host, first) => { const e = document.createElement('i'); e.className = cls; e.setAttribute('aria-hidden', 'true'); if (first) host.prepend(e); else host.append(e); nodes.push(e); return e; };
const on = (t, ev, f, o) => { t.addEventListener(ev, f, o); off.push(() => t.removeEventListener(ev, f, o)); };
// с ветки слетают лепестки: несколько картинок, только по касанию ветки и на броске
function shed(x, y, n, spread) {
  if (calm()) return; const old = document.querySelectorAll('.dcp').length; for (let i = 0; i < Math.min(n, 14 - old); i++) { const p = document.createElement('i'); p.className = 'dcp'; const s = 11 + Math.random() * 9, X = x + (Math.random() - .5) * spread, dx = (Math.random() - .6) * 130, h = 170 + Math.random() * 190; p.style.cssText = `left:${X}px;top:${y + (Math.random() - .5) * 26}px;width:${s}px;height:${s}px`; document.body.append(p);
    const K = []; for (let k = 0; k <= 8; k++) { const u = k / 8; K.push({ transform: `translate(${(dx * u + Math.sin(u * 9 + i) * 15).toFixed(1)}px,${(h * u).toFixed(1)}px) rotate(${(u * 420 * (i % 2 ? 1 : -1)).toFixed(0)}deg) rotateX(${(u * 500).toFixed(0)}deg)`, opacity: u < .75 ? 1 : (1 - u) * 4 }); }
    p.animate(K, { duration: 2300 + Math.random() * 1500, delay: Math.random() * 260, easing: 'linear', fill: 'backwards' }).onfinish = () => p.remove(); }
}
// предмет качнулся от касания или броска: затухающие колебания
function swing(e, a, ms = 2600) { if (calm() || !e) return; const K = []; for (let i = 0; i <= 26; i++) { const u = i / 26; K.push({ transform: `rotate(${(a * Math.sin(u * 19) * Math.pow(1 - u, 2)).toFixed(2)}deg)` }); } e.animate(K, { duration: ms, easing: 'linear' }); }
// бросок: по материалу стола идёт волна света, со стола взлетают искры, пузыри или угольки темы
function burst(T, kind, col) {
  if (calm()) return; const r = T.getBoundingClientRect(), b = document.createElement('i'); b.className = 'dcf'; T.append(b);
  for (let i = 0; i < 16; i++) { const p = document.createElement('i'), s = kind === 'bubble' ? 5 + Math.random() * 10 : 5 + Math.random() * 7, x = r.width * (.1 + Math.random() * .8), y = r.height * (.35 + Math.random() * .5), up = 50 + Math.random() * r.height * .7, dx = (Math.random() - .5) * 70; p.className = kind; p.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;--c:${col}`; b.append(p);
    p.animate([{ transform: 'translate(0,0) scale(.2)', opacity: 0 }, { transform: `translate(${dx * .4}px,${-up * .45}px) scale(1)`, opacity: 1, offset: .25 }, { transform: `translate(${dx}px,${-up}px) scale(.3)`, opacity: 0 }], { duration: 900 + Math.random() * 1100, delay: Math.random() * 220, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }); }
  setTimeout(() => b.remove(), 2400);
}
export function rolled() {
  if (!cur) return; const T = $('#game .tray'); if (!T || !T.clientWidth) return; if (desk && desk.hit) desk.hit(T.clientWidth / 2, T.clientHeight * .42);
  T.querySelectorAll('.dct-gear').forEach((e, i) => e.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${i ? -360 : 360}deg)` }], { duration: 1500, easing: 'cubic-bezier(.15,.7,.2,1)' }));
  const d = D; T.querySelectorAll('.dcv').forEach((e, i) => swing(e, i % 2 ? -5 : 5, 1600)); if (d.fx === 'petal') { const r = T.getBoundingClientRect(); shed(r.left + r.width / 2, r.top + 10, 6, r.width * .9); } else if (d.fx) burst(T, d.fx, d.col);
}
/* дорожки: идут по полям экрана от логотипа к кнопкам и заходят в каждую панель; по ним бежит свет */
function wires() {
  const S = $('#setup'), box = el('dcw', S, true); let key = '';
  const draw = () => {
    const R = S.getBoundingClientRect(); if (!R.width) return; const q = [...S.querySelectorAll('.pzgo,#lbChip,#quickBtn,#modeSeg,input:not([type=checkbox]),#addP,.tsw,form .btn')].filter(e => e.offsetParent && getComputedStyle(e).position !== 'sticky' && getComputedStyle(e).position !== 'fixed').map(e => { const r = e.getBoundingClientRect(); return [r.left - R.left, r.right - R.left, r.top - R.top + r.height / 2]; }), L = S.querySelector('.logo').getBoundingClientRect(), st = $('#stage').getBoundingClientRect(), k2 = [R.width | 0, ...q.map(a => a[2] | 0)].join(); if (k2 === key || !q.length) return; key = k2;
    const W = R.width, H = S.scrollHeight, ly = L.top - R.top + L.height * .55, l0 = L.left - R.left, r0 = L.right - R.left, sy = st.top - R.top, sb = st.bottom - R.top, end = q[q.length - 1][2], lx = q[0][0], rx = q[0][1], g = Math.min(9, lx / 2), a = lx - g, b = rx + g; let base = '', run = '', dots = ''; const P = (d, c, t) => { base += `<path d="${d}"/>`; if (t) run += `<b class="${c}" style="offset-path:path('${d}');animation-duration:${t}s;animation-delay:${-(t * Math.random()).toFixed(1)}s"></b>`; }, D = (x, y, c) => { dots += `<circle class="${c || ''}" cx="${x}" cy="${y}" r="2.6"/>`; };
    // от логотипа вниз по левому и правому полю
    P(`M${l0 + 6} ${ly}H${a + 26}L${a} ${ly + 26}V${end - 10}L${a + g} ${end}`, 'a', 5.5); P(`M${r0 - 6} ${ly + 8}H${b - 26}L${b} ${ly + 34}V${end - 10}L${b - g} ${end}`, 'b', 6.5);
    // второй контур огибает кубики
    const m = W / 2, dw = Math.min(W * .43, 210); P(`M${a} ${sy + 30}h10l12 12V${sb - 26}l14 14H${m - 34}l10 10h48l10 -10H${b - 36}l14 -14V${sy + 42}l12 -12h10`, 'c', 8);
    P(`M${l0 + 20} ${ly + 34}l-16 16h-22l-12 12`, '', 0); P(`M${r0 - 20} ${ly + 40}l16 16h20l12 12`, '', 0); D(l0 - 30, ly + 62); D(r0 + 28, ly + 68);
    for (const [x0, x1, y] of q) { base += `<path d="M${a} ${y - 8}l${g} 8M${b} ${y - 8}l${-g} 8"/>`; D(x0, y, 'p'); D(x1, y, 'p'); }
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="height:${H}px"><g class="w0">${base}</g><g>${dots}</g></svg>${run}`;
  };
  const later = () => { clearTimeout(draw.t); draw.t = setTimeout(draw, 60); }, ro = new ResizeObserver(later); ro.observe(S); S.querySelectorAll('.panel,form,#pzBox,#modeSeg').forEach(e => ro.observe(e)); off.push(() => { ro.disconnect(); clearTimeout(draw.t); }); draw(); if (document.fonts) document.fonts.ready.then(later);
}
// герой и его хвост встают в свободное место: ниже логотипа и плашки, рядом с шестернёй, над кубиками. TOP — верхний край рисунка по столбцам слева направо, доли высоты
const TOP = {
  kraken: { a: 1.363, t: [.33, .3, .3, .3, .31, .34, .34, .29, .22, .08, .06, .03, .01, .01, 0, 0, 0, 0, 0, 0] },
  arm: { a: 4.430, t: [0.14, 0.12, 0.43, 0.47, 0.48, 0.47, 0.45, 0.43, 0.4, 0.35, 0.3, 0.23, 0.17, 0.12, 0.08, 0.06, 0.04, 0.02, 0.01, 0.0] },
  head: { a: 1.036, t: [.49, .45, .36, .31, .21, .17, .17, .12, .07, .06, .05, .01, 0, .14, .17, .17, .17, .22, .23, .29] },
  corner: { a: 1.895, t: [.75, .72, .69, .66, .63, .61, .59, .55, .5, .41, .29, .1, .11, 0, .06, .07, .06, .17, .22, .24] },
  fox: { a: .95, t: [.41, .39, .37, .29, .05, .08, .12, 0, .01, .07, .14, .26, .32, .42, .48, .6, .64, .74, .79, .83] },
  tail2: { a: 1.908, t: [.24, .07, .07, .29, .37, .42, .44, .42, .41, .37, .31, .24, .18, .12, .08, .04, .03, .01, 0, 0] },
};
function fitHero(hb, he) {
  if (!hb || !he) return; const box = e => { const a = e && e.offsetParent !== null ? e.getBoundingClientRect() : null; return a && a.width ? a : null; };
  const run = () => {
    const R = he.getBoundingClientRect(), st = $('#stage').getBoundingClientRect(); if (!R.width || !st.width) return; const phone = innerWidth < 700, base = hb.getBoundingClientRect(), ob = ['.title .logo', '.title .by', '.hbar .icon:last-child', '.hbar .mew', '#lvBdg'].map(q => box(he.querySelector(q))).filter(Boolean);
    for (const w of hb.children) { const n = w.className.match(/dcx-(\w+)/)[1], P = TOP[n], tail = w.classList.contains('t'); if (!P) continue; if (!phone) { w.style.cssText = ''; continue; }
      const low = st.top + (tail ? 12 : 34), out = tail ? 10 : 12; let W = tail ? 150 : Math.min(330, innerWidth * .8);
      for (; W > 90; W -= 5) { const h = W / P.a, x0 = tail ? -out : innerWidth + out - W, y0 = low - h; if (P.t.every((t, i) => { const u = (i + .5) / P.t.length, x = x0 + (tail ? 1 - u : u) * W, y = y0 + t * h; return ob.every(o => x < o.left - 9 || x > o.right + 9 || y > o.bottom + 9); })) break; }
      const h = W / P.a; w.style.cssText = `width:${W}px;height:${h}px;aspect-ratio:auto;margin:0;${tail ? 'left' : 'right'}:${-out}px;top:${low - h - base.top}px`; }
  };
  const ro = new ResizeObserver(() => requestAnimationFrame(run)); ro.observe(he); ro.observe($('#stage')); off.push(() => ro.disconnect()); run(); if (document.fonts) document.fonts.ready.then(run);
}
export function decor(id, mv) {
  if (cur === id) return; nodes.forEach(n => n.remove()); off.forEach(f => f()); nodes = []; off = []; if (air) air.end(); if (desk) desk.end(); if (front) front.dispose(); air = desk = front = null; for (const k of [...de.style].filter(k => k.startsWith('--dc-'))) de.style.removeProperty(k); cur = null; D = null; delete de.dataset.dc; delete de.dataset.dcnav; delete de.dataset.dv; const d = D = get(id); if (!d) return; if (variant(id) >= 0) de.dataset.dv = variant(id) + 1; if (d.bg) de.style.setProperty('--dc-bg', abs(d.sea ? `ae/dc/sc-${id}.webp` : `ae/dc/m-${id}-${d.fav && id !== 'lux' ? 'fv' : 'bg'}.webp`));
  cur = id; url = mv; de.dataset.dc = id; (d.sp || []).forEach(n => de.style.setProperty('--dc-' + n, abs(`ae/dc/dc-${id}-${n}.webp`))); (d.mats || []).forEach(n => de.style.setProperty('--dc-m-' + n, abs(`ae/dc/m-${id}-${d.fav && id !== 'lux' && n === 'tray' ? 'ftray' : n}.webp`)));
  if (d.nav) de.dataset.dcnav = '', NAV.forEach(n => de.style.setProperty('--dc-i-' + n, abs(`ae/dc/ic-${id}-${n}.webp`)));
  const H = $('#setup'), T = $('#game .tray'), inGame = () => $('#game').style.display === 'block', open = () => !!document.querySelector('.ov.show'); let tap = 0; on(document, 'pointerdown', () => { tap = Date.now(); }, { passive: true });
  if (d.home) { const b = el('dcb', H, true); d.home.forEach(n => { const w = document.createElement('i'); w.className = 'dch dch-' + n; w.append(document.createElement('i')); b.append(w); }); }
  const put = (host, cls, L) => { if (!L) return null; const b = el(cls, host, true); L.forEach(n => { const w = document.createElement('i'); w.className = 'dcx dcx-' + n; w.append(document.createElement('i')); b.append(w); }); return b; };
  const he = $('#setup .hero'), hb = he && put(he, 'dcb dcbh', d.hero); if (T) (d.trayTop || []).forEach(n => el('dcv dcv-' + n, T, false));
  if (d.fav) { // герой темы живой: глаз светится, из пасти идёт дым, пузыри или лепестки; перед экраном — крупные частицы
    const h = hb && hb.querySelector('.h>i'); if (h) { const e = document.createElement('b'); e.className = 'eye'; e.style.cssText = `left:${d.eye[0]}%;top:${d.eye[1]}%`; h.append(e); for (let i = 0; i < 6; i++) { const q = document.createElement('b'); q.className = 'puff ' + d.puff; q.style.cssText = `left:${d.nose[0]}%;top:${d.nose[1]}%;animation-delay:${(i * .34 - 6).toFixed(2)}s;--x:${-14 - i * 7}px;--y:${(d.puff === 'petal' ? 34 : -34) - (i % 3) * 13 * (d.puff === 'petal' ? -1 : 1)}px`; h.append(q); } }
    if (d.shade && T) { const w = el('dctw', T, true), s = document.createElement('i'); s.className = 'dcsh dcsh-' + d.shade; w.append(s); } // по столу скользит тень: рыбы над дном, ветка над лаком
    fitHero(hb, he);
    const f = el('dcfr', document.body, false); front = new Scene(f, 'fr-' + id, () => 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', { busy: () => inGame() || open() || Date.now() - tap < 260 });
  }
  if (d.home || d.hero) { const P = [...H.querySelectorAll('.dch,.dcx')], b = hb || H.querySelector('.dcb');
    on(document, 'pointerdown', e => { if (inGame() || open() || !H.contains(e.target) || e.target.closest('button,input,a,label,.bob')) return; for (const w of P) { const q = w.getBoundingClientRect(); if (e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) continue; swing(w.firstChild, 4.5, 2200); if (d.fav) { const y = w.querySelector('.eye'); if (y && !calm()) y.animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(2.6)', filter: 'brightness(1.8)', offset: .2 }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 1300, easing: 'ease-out' }); } if (has('bit')) shed(e.clientX, e.clientY, 7, 90); break; } }, { passive: true });
    let q = 0; on(window, 'scroll', () => { if (q || !b) return; q = requestAnimationFrame(() => { q = 0; b.style.setProperty('--sy', Math.min(500, scrollY)); }); }, { passive: true }); }
  if (d.sea) { let h = $('#scnBg'); if (!h) { h = document.createElement('div'); h.id = 'scnBg'; document.body.prepend(h); } air = sea(h, mv(`ae/dc/sc-${id}.webp`), () => open() || Date.now() - tap < 260 || inGame()); if (air) on(document, 'click', e => { if (inGame() || open() || !(H.contains(e.target) || e.target === document.body) || e.target.closest('button,input,a,label,.bob')) return; air.hit(e.clientX, e.clientY); }, { passive: true }); }
  if (d.sky) { let h = $('#scnBg'); if (!h) { h = document.createElement('div'); h.id = 'scnBg'; document.body.prepend(h); } air = sky(h, ...[d.sky[0], d.sky.slice(1)], () => inGame() || open() || Date.now() - tap < 260);
    // касание пустого места на главной: по фону расходится мягкая волна света
    if (air) on(document, 'click', e => { if (inGame() || open() || !(H.contains(e.target) || e.target === document.body) || e.target.closest('button,input,a,label,.bob')) return; air.hit(e.clientX, e.clientY); }, { passive: true }); }
  if (T && d.tab) { desk = table(T, mv(`ae/dc/m-${id}-${d.fav && id !== 'lux' ? 'ftray' : 'tray'}.webp`), ...d.tab, () => !inGame() || open()); }
  if (T && d.tray) { const b = el('dctw', T, false); T.prepend(b); if (desk) T.prepend(desk.gl.cv); d.tray.forEach(n => { const g = document.createElement('i'); g.className = 'dct dct-' + n; b.append(g); }); }
  if (d.wire) wires();
}
document.head.append(Object.assign(document.createElement('style'), { textContent: `
.dcb,.dcb i,.dct,.dcp{position:absolute;display:block;pointer-events:none;font-style:normal}
:root[data-dc] #setup{position:relative;z-index:0}
.dcb{left:0;right:0;top:env(safe-area-inset-top);height:0;z-index:-1}.dcb i i{inset:0;background:var(--im) center/contain no-repeat}
.dcp{position:fixed;z-index:4;background:var(--dc-bit) center/contain no-repeat}
@keyframes dcsway{from{rotate:-1.3deg}to{rotate:1.5deg}}@keyframes dcspin{to{rotate:360deg}}
/* предметы на главной: угол, слева, подвес, шестерни */
.dch-shade{right:-90px;top:-40px;width:min(620px,150vw);aspect-ratio:560/300;translate:0 calc(var(--sy,0)*-.1px)}.dch-shade i{--im:var(--dc-shade);background-position:100% 0!important;transform-origin:100% 0;animation:dcsway 9s ease-in-out infinite alternate}
.sfS{position:absolute;left:0;top:0;width:100%;height:100%;display:block}body:has(#game[style*="block"]) .sfS{visibility:hidden}
.sfT{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;opacity:0;transition:opacity .5s;pointer-events:none;z-index:-1}.sfT.on{opacity:1}
#game .tray.tray{z-index:0}
.dctw,.dcf{position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1}.dctw{overflow:hidden}.dcf{z-index:2}
.dcf i{position:absolute;border-radius:50%;background:radial-gradient(closest-side,#fff,var(--c) 40%,transparent)}.dcf .ember{background:radial-gradient(closest-side,#fff3c0,var(--c) 45%,transparent)}.dcf .bubble{background:radial-gradient(circle at 34% 30%,#fff 0 12%,transparent 20%),radial-gradient(closest-side,rgba(180,255,250,.08) 60%,rgba(210,255,255,.75) 88%,transparent)}
.dch-gear{left:-46px;top:128px;width:118px;height:118px;translate:0 calc(var(--sy,0)*-.24px)}.dch-gear i{--im:var(--dc-gear);animation:dcspin 26s linear infinite}.dch-gear.g2{left:46px;top:96px;width:66px;height:66px}.dch-gear.g2 i{animation-duration:14.5s;animation-direction:reverse}
:root[data-dv]{--sky:linear-gradient(var(--g1),var(--g2) 340px,var(--bg) 680px)}
/* ===== варианты: крупный чёткий декор ===== */
:root[data-dv][data-dc] .hero.hero::before{content:none!important}
.dch-corner{right:-22px;top:var(--cy,34px);width:min(var(--cw,320px),80vw);aspect-ratio:var(--ca,560/300);translate:0 calc(var(--sy,0)*-.16px)}.dch-corner i{--im:var(--dc-corner);background-position:100% 0!important;transform-origin:100% 0;animation:dcsway 7s ease-in-out infinite alternate}
.dch-left{left:-22px;top:150px;width:min(210px,52vw);aspect-ratio:560/184;translate:0 calc(var(--sy,0)*-.3px)}.dch-left i{--im:var(--dc-left);transform-origin:0 0;animation:dcsway 5.6s ease-in-out infinite alternate-reverse}
:root[data-dc=ocean]{--ca:560/330}:root[data-dc=sakura]{--ca:560/235;--cw:330px}
.dcv{position:absolute;display:block;pointer-events:none;z-index:1;background:var(--im) center/contain no-repeat}
.dcv-corner{--im:var(--dc-corner);right:-14px;top:-18px;width:132px;height:64px;background-position:100% 0;transform-origin:100% 0}.dcv-left{--im:var(--dc-left);left:-20px;top:-20px;width:116px;aspect-ratio:560/184;transform-origin:0 0}
.dcv-btn{--im:var(--dc-btn);left:-9px;bottom:-9px;width:52px;height:52px;rotate:-10deg}:root[data-dc=sakura] .dcv-btn{left:auto;right:-8px;width:64px;height:60px}
:root:is([data-dv="1"],[data-dv="3"]) :is(#localGo,#botForm>button[type=submit],#hostBtn,#rollBtn).btn.btn:not(:disabled){overflow:visible}:root:is([data-dv="1"],[data-dv="3"]) #rollBtn.btn.btn{position:relative}
:root:is([data-dv="1"],[data-dv="3"]) :is(#localGo,#botForm>button[type=submit],#hostBtn,#rollBtn).btn:not(:disabled)::before{content:"";position:absolute;right:12px;top:-17px;width:56px;height:56px;background:var(--dc-btn) center/contain no-repeat;rotate:8deg;pointer-events:none}
/* 2: экран вырезан из одного материала, панели — накладки с кромкой */
:root[data-dv="2"]{--rb:var(--dc-bg) 50% 0/max(100vw,60lvh) auto no-repeat var(--bg)}:root[data-dv="2"] #scnBg::before{content:"";position:absolute;inset:0;background:linear-gradient(rgba(var(--dk),0),rgba(var(--dk),.4) 70%),var(--rb)}
:root[data-dv="2"] body:has(#game[style*="block"]) #scnBg::before{background:linear-gradient(rgba(var(--dk),.45) 0 0),var(--rb)}:root[data-dv="2"][data-scn] #game .gtop.gtop.gtop.gtop{background:linear-gradient(rgba(var(--dk),.45) 0 0),var(--rb)}
:root[data-dv="2"]{--dk:0,0,0;--ed:#7fe6dc;--ed2:#0c5a63}:root[data-dv="2"][data-dc=lux]{--ed:#f0a05a;--ed2:#6a1410}:root[data-dv="2"][data-dc=sakura]{--dk:255,244,248;--ed:#e9c27a;--ed2:#b8863e}
:root[data-dv="2"][data-dc][data-scn] #setup :is(.pzgo,.pzx,#modeSeg,.tsw,#addP,#lbChip,.again,input:not([type=checkbox]):not([type=range])),:root[data-dv="2"] #game .card{box-shadow:0 0 0 1.5px var(--ed),0 0 0 3.5px var(--ed2),0 9px 18px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.25)!important}
:root[data-dv="2"] #game .card{background:var(--sf)!important;border:0!important}:root[data-dv="2"] #setup :is(label,.lbl,.pzh){text-shadow:0 1px 4px var(--bg),0 0 8px var(--bg),0 0 14px var(--bg)!important}
:root[data-dv="2"] #game .tray.tray::after{content:"";position:absolute;inset:0;border-radius:inherit;border:2px solid transparent;background:linear-gradient(160deg,var(--ed),var(--ed2) 45%,var(--ed)) border-box;-webkit-mask:linear-gradient(#000 0 0) padding-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) padding-box exclude,linear-gradient(#000 0 0);pointer-events:none}
/* 3: крупные герои темы за интерфейсом */
:root[data-dv="3"] #setup .hero{position:relative}:root[data-dv="3"] #stage{margin-top:var(--room,96px)}
.dcx,.dcx i{position:absolute;display:block;pointer-events:none}.dcx i{inset:0;background:var(--im) center/contain no-repeat}
.dcx-reef{left:50%;margin-left:max(-50vw,-320px);width:min(100vw,640px);aspect-ratio:var(--ra,1024/400);top:auto;bottom:-6px}.dcx-reef i{--im:var(--dc-reef);background-position:50% 100%!important}
.dcx-pile{left:50%;margin-left:max(-54vw,-340px);width:min(108vw,680px);aspect-ratio:1024/300;bottom:-4px}.dcx-pile i{--im:var(--dc-pile);background-position:50% 100%!important}
.dcx-turtle{left:50%;top:140px;margin-left:-20px;width:190px;height:140px}.dcx-turtle i{--im:var(--dc-turtle);animation:dcswim 11s ease-in-out infinite}@keyframes dcswim{0%,100%{translate:18px 8px;rotate:-4deg}50%{translate:-74px -10px;rotate:5deg}}
.dcx-fish{width:46px;height:36px;left:24px;top:168px}.dcx-fish i{--im:var(--dc-fish);animation:dcfish 7s ease-in-out infinite}.dcx-fish.f2{left:66px;top:200px;width:34px;height:27px}.dcx-fish.f2 i{animation-delay:-2s}.dcx-fish.f3{left:20px;top:214px;width:27px;height:21px}.dcx-fish.f3 i{animation-delay:-4s}@keyframes dcfish{0%,100%{translate:16px 0}50%{translate:-8px -9px}}
.dcb.dcbh{left:50%;right:auto;width:100vw;margin-left:-50vw;top:0;height:100%}.dcbh .dcx:not(.dcx-reef):not(.dcx-pile){margin-top:env(safe-area-inset-top)}
.dcx-head{right:-14px;top:100px;width:300px;height:210px}.dcx-head i{--im:var(--dc-head);background-position:100% 50%!important;transform-origin:100% 60%;animation:dcbreath 5.5s ease-in-out infinite alternate}@keyframes dcbreath{from{rotate:-1.6deg;translate:4px 2px}to{rotate:1.6deg;translate:-7px -4px}}
.dcx-tail{left:-12px;top:196px;width:170px;height:80px;scale:-1 1}.dcx-tail i{--im:var(--dc-corner);transform-origin:100% 0;animation:dcsway 6s ease-in-out infinite alternate}
.dcx-top{left:50%;top:-14px;margin-left:max(-56vw,-360px);width:min(112vw,720px);aspect-ratio:1024/512}.dcx-top i{--im:var(--dc-top);background-position:50% 0!important;transform-origin:50% 0;animation:dcsway 9s ease-in-out infinite alternate}
:root[data-dc=lux][data-dv="3"] #status{position:relative;z-index:4;font-size:14px}
.dcv-claw{--im:var(--dc-claw);left:-9px;top:-15px;width:50px;height:69px;background-position:50% 0;transform-origin:50% 0}.dcv-claw.c2{left:auto;right:-9px;scale:-1 1}
.dcv-reef{--im:var(--dc-reef);left:-8px;bottom:-6px;width:86px;height:62px;background-size:auto 100%;background-position:0 100%}.dcv-reef.r2{left:auto;right:-8px;background-position:100% 100%}.dcv-pile{--im:var(--dc-pile);left:-10px;bottom:-7px;width:104px;height:46px;background-size:auto 46px;background-position:0 100%;-webkit-mask:linear-gradient(90deg,#000 45%,transparent);mask:linear-gradient(90deg,#000 45%,transparent)}.dcv-pile.r2{left:auto;right:-10px;background-position:100% 100%;-webkit-mask:linear-gradient(270deg,#000 45%,transparent);mask:linear-gradient(270deg,#000 45%,transparent)}
:root[data-dc=sakura][data-dv="3"]{--room:52px}
@media (min-width:700px){.dcx-head{width:min(34vw,470px)!important;height:min(33vw,454px)!important;top:60px!important}.dcx-tail{width:min(24vw,330px)!important;height:min(20vw,270px)!important}.dcx-top{left:0!important;right:0!important;width:100%!important;margin-left:0!important;translate:none!important}.dcx-top i{background-image:var(--im),var(--im)!important;background-repeat:repeat-x!important;background-size:560px auto!important;background-position:50% 0,calc(50% + 280px) -30px!important}.dcx-fish{margin-left:calc(50vw - 380px)}.dcx-turtle{margin-right:calc(50vw - 420px)}}
/* ===== итог: главная — герой темы из-за края, экран вырезан из рельефа, панели и кнопки — накладки из того же материала ===== */
:root[data-dv="4"]{--dk:0,0,0;--ed:#d98a4e;--ed2:#4a0e0c;--gl:255,90,50;--lt:255,190,150;--rb:var(--dc-bg) 50% 0/max(100vw,58lvh) auto repeat-y var(--bg);--veil:linear-gradient(color-mix(in srgb,var(--g1) 78%,transparent),color-mix(in srgb,var(--g2) 58%,transparent) 320px,rgba(var(--dk),.3) 640px)}
:root[data-dv="4"]{--e1:color-mix(in srgb,var(--ed) 72%,#fff);--e3:color-mix(in srgb,var(--ed) 48%,var(--ed2));--bv:0 0 0 1px var(--ed2),0 -.8px 0 2.2px var(--e1),0 .8px 0 2.2px var(--e3),0 0 0 4px var(--ed2)}
:root[data-dv="4"][data-dc=ocean]{--ed:#5fd6cc;--ed2:#06343f;--gl:60,235,220;--lt:170,255,245;--bt:#0fa7a2;--veil:linear-gradient(color-mix(in srgb,var(--g1) 66%,transparent),color-mix(in srgb,var(--g2) 34%,transparent) 330px,rgba(0,12,20,.12) 640px)}
:root[data-dv="4"][data-dc=sakura]{--dk:255,240,246;--ed:#dcae62;--ed2:#9c6a2c;--gl:255,120,170;--lt:255,255,255}
:root[data-dv="4"][data-dc=sakura] #game .card{background:linear-gradient(rgba(255,251,253,.84) 0 0),var(--dc-m-panel) 50% 0/920px #fff!important}
:root[data-dv="4"]:not([data-dc=ocean]) #scnBg::before{content:"";position:absolute;inset:0;background:radial-gradient(74% 250px at 82% calc(env(safe-area-inset-top) + 200px),rgba(var(--gl),.34),transparent),var(--veil),var(--rb)}
:root[data-dv="4"]:not([data-dc=ocean]) body:has(#game[style*="block"]) #scnBg::before{background:linear-gradient(rgba(var(--dk),.36) 0 0),var(--rb)}
:root[data-dv="4"][data-dc=ocean]{--rb:var(--dc-bg) 50% 0/auto max(100lvh,175vw) no-repeat var(--bg)}:root[data-dv="4"][data-dc=ocean] #scnBg{background:var(--rb)!important}:root[data-dv="4"][data-dc=ocean] #game .gtop::after{content:none!important}:root[data-dv="4"][data-dc=ocean][data-scn] #game .gtop.gtop.gtop.gtop.gtop{background:var(--rb)}:root[data-dv="4"][data-dc=ocean] body:has(#game[style*="block"]) #scnBg::after{content:none!important}:root[data-dv="4"][data-dc=ocean] #scnBg::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(transparent 300px,rgba(0,14,22,.42) 70%)}:root[data-dv="4"][data-scn] #game .gtop.gtop.gtop.gtop{background:linear-gradient(rgba(var(--dk),.36) 0 0),var(--rb)}
.dcfr{position:fixed;inset:0 0 calc(74px + env(safe-area-inset-bottom));z-index:3;pointer-events:none;overflow:hidden}.dcfr .scn>img{display:none}body:has(#game[style*="block"]) .dcfr,body:has(.ov.show) .dcfr{visibility:hidden}
/* герой */
:root[data-dv="4"] #setup .hero{position:relative}:root[data-dv="4"] #stage{margin-top:var(--room,96px)}
.dcx.h{right:-14px;top:var(--ht,96px);width:min(var(--hw,226px),84vw);aspect-ratio:var(--ha,582/562)}.dcx-fox{--hw:236px;--ha:594/625;--ht:88px}.dcx-fox i{-webkit-mask:linear-gradient(#000 66%,transparent 95%);mask:linear-gradient(#000 66%,transparent 95%)}.dcx-kraken{--hw:322px;--ha:730/532;--ht:104px}.dcx.h i{background-position:100% 50%;transform-origin:100% 60%;animation:dcbreath 5.5s ease-in-out infinite alternate}
.dcx.t{left:-12px;top:196px;width:170px;height:92px;scale:-1 1}.dcx-arm.t{top:128px;left:-16px;width:128px;height:70px}.dcx.t i{background-position:100% 50%;transform-origin:100% 30%;animation:dcsway 6s ease-in-out infinite alternate}
.dcx-corner.t i{--im:var(--dc-corner)}.dcx-kraken i{--im:var(--dc-kraken)}.dcx-arm i{--im:var(--dc-arm)}.dcx-fox i{--im:var(--dc-fox)}.dcx-tail2.t{top:176px;height:104px}.dcx-tail2 i{--im:var(--dc-tail2)}
.dcx .eye{position:absolute;width:54px;height:54px;margin:-27px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.9),rgba(var(--gl),.75) 14%,rgba(var(--gl),.28) 42%,transparent);mix-blend-mode:screen;animation:dceye 3.4s ease-in-out infinite}@keyframes dceye{0%,100%{opacity:.5;scale:.8}50%{opacity:1;scale:1.12}}
.dcx .puff{position:absolute;width:26px;height:26px;margin:-13px;opacity:0;animation:dcpuff 5.5s ease-out infinite}.puff.smoke{border-radius:50%;background:radial-gradient(closest-side,rgba(255,170,110,.55),rgba(150,70,50,.22) 50%,transparent)}.puff.bubble{width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff 0 12%,transparent 20%),radial-gradient(closest-side,rgba(180,255,250,.1) 60%,rgba(210,255,255,.8) 88%,transparent)}.puff.petal{width:14px;height:14px;background:var(--dc-bit) center/contain no-repeat}
@keyframes dcpuff{0%{opacity:0;transform:translate(0,0) scale(.3)}8%{opacity:.95}45%{opacity:0;transform:translate(var(--x),var(--y)) scale(1.7) rotate(160deg)}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1.7)}}
:root[data-dv="4"][data-dc][data-scn] #setup :is(#localGo,#botForm>button[type=submit],#hostBtn,#inviteBtn).btn.btn:not(:disabled){box-shadow:var(--bv),0 7px 0 1px var(--ed2),0 2px 20px 14px var(--bg),inset 0 2px 0 rgba(255,255,255,.4),inset 0 -3px 5px rgba(0,0,0,.3)!important}
/* накладки: металлическая кромка, свет сверху, толщина снизу */
:root[data-dv="4"][data-dc][data-scn] :is(#setup :is(.pzgo,.pzx,#modeSeg,.tsw,#addP,#lbChip,.again,input:not([type=checkbox]):not([type=range])),#game .card,#game .pl){--rm:0 0 0 1px var(--ed2),0 -.8px 0 1.6px var(--e1),0 .8px 0 1.6px var(--e3),0 0 0 3.4px var(--ed2);box-shadow:var(--rm),0 7px 14px rgba(0,0,0,.32),inset 0 1px 0 var(--hi,rgba(255,255,255,.3)),inset 0 -2px 3px var(--lo,rgba(0,0,0,.4))!important}
:root[data-dv="4"][data-dc][data-scn] #setup input:not([type=checkbox]):not([type=range]){box-shadow:0 0 0 1px var(--ed2),0 -.8px 0 1.6px var(--e1),0 .8px 0 1.6px var(--e3),0 0 0 3.4px var(--ed2),inset 0 3px 7px var(--lo,rgba(0,0,0,.55)),inset 0 -1px 0 var(--hi,rgba(255,255,255,.14))!important}
:root[data-dv="4"]:not([data-dc=sakura]) #game .card{background:var(--sf)!important}:root[data-dv="4"] #game .card{border:0!important}:root[data-dv="4"] #setup :is(label,.lbl,.pzh){text-shadow:0 1px 4px var(--bg),0 0 8px var(--bg),0 0 14px var(--bg)!important}
:root[data-dv="4"] #game .tray.tray::after{content:"";position:absolute;inset:-3px;border-radius:inherit;border:4px solid transparent;background:linear-gradient(165deg,color-mix(in srgb,var(--ed) 60%,#fff),var(--ed) 18%,var(--ed2) 46%,var(--ed) 74%,color-mix(in srgb,var(--ed) 70%,#fff)) border-box;-webkit-mask:linear-gradient(#000 0 0) padding-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) padding-box exclude,linear-gradient(#000 0 0);pointer-events:none}
:root[data-dv="4"][data-dc] .btn.btn.btn:not(.ghost):not(.gbtn):not(.start):not(:disabled){color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.65);box-shadow:var(--bv),0 7px 0 -1px var(--ed2),0 13px 20px rgba(0,0,0,.36),inset 0 2px 0 rgba(255,255,255,.4),inset 0 -3px 5px rgba(0,0,0,.3)!important}
:root[data-dv="4"][data-dc] .btn.btn.btn:not(.ghost):not(.gbtn):not(.start):not(:disabled):active{translate:0 4px;box-shadow:var(--bv),0 5px 10px rgba(0,0,0,.36),inset 0 2px 5px rgba(0,0,0,.4)}
:root[data-dv="4"][data-dc] #modeSeg button.on{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6);background:linear-gradient(180deg,rgba(255,255,255,.28),transparent 45%,rgba(0,0,0,.22)),linear-gradient(color-mix(in srgb,var(--bt,var(--acc)) 55%,transparent) 0 0),var(--dc-m-btn) 30% 42%/300px var(--acc);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 2px 5px rgba(0,0,0,.35)}
:root[data-dv="4"][data-dc] .bnav.bnav{box-shadow:inset 0 1px 0 var(--ed),inset 0 2px 0 var(--ed2),0 -8px 20px rgba(0,0,0,.25)}
.dcsh{position:absolute;background:var(--im) center/contain no-repeat;filter:brightness(0) blur(2.5px);opacity:.3;pointer-events:none}.dcsh-fish{--im:var(--dc-fish);left:0;top:22%;width:74px;height:58px;animation:dcshf 17s linear infinite}@keyframes dcshf{0%{transform:translate(110vw,0) rotate(-6deg)}38%{transform:translate(38vw,34px) rotate(5deg)}70%,100%{transform:translate(-100px,8px) rotate(-4deg)}}
.dcsh-left{--im:var(--dc-left);left:-6%;top:-4%;width:86%;aspect-ratio:560/184;opacity:.22;filter:brightness(0) blur(3px);transform-origin:0 0;animation:dcsway 7s ease-in-out infinite alternate}
/* Океан: панели — стекло, сквозь них видна вода */
:root[data-dv="4"][data-dc=ocean]{--sf:linear-gradient(180deg,rgba(190,255,250,.16),rgba(190,255,250,.03) 34%,rgba(0,10,18,.22)),linear-gradient(rgba(3,38,52,.74) 0 0)!important}:root[data-dv="4"][data-dc=ocean] .ov .sheet:not([data-pt=r]):not([data-pt=e]):not([data-pt=l]){background:linear-gradient(rgba(3,34,47,.86) 0 0),var(--dc-bg) 50% 0/cover var(--bg)}
/* логотип, плашки и круглые кнопки — из того же материала, без грязных теней */
:root[data-dv="4"] .title .logo.logo.logo span[data-t]::before{text-shadow:0 .05em 0 var(--lgs),0 .08em 0 var(--lgs)}
:root[data-dv="4"] #setup .hero :is(.by,.hbar .icon:not(.me)){background:color-mix(in srgb,var(--g2) 72%,transparent)!important;box-shadow:0 0 0 1px var(--ed2),0 0 0 2px color-mix(in srgb,var(--ed) 75%,transparent),0 3px 8px rgba(0,0,0,.22)!important}
:root[data-dv="4"][data-dc=sakura] #setup .hero :is(.by,.hbar .icon:not(.me)){background:rgba(255,247,250,.9)!important;color:#7a1f42!important;text-shadow:none!important}:root[data-dv="4"][data-dc=sakura] #setup .hero .by>b{color:#7a1f42!important;text-shadow:none!important}
@media (min-width:700px){:root[data-dv="4"]:is([data-dc=ocean],[data-dc=sakura]){--rb:var(--dc-bg) 50% -24vw/max(100vw,58lvh) auto repeat-y var(--bg)}.dcx.h{width:min(34vw,470px);top:60px}.dcx-fox.h{width:min(26vw,330px);top:70px}.dcx.t{width:min(24vw,330px);height:min(20vw,270px)}}
@media (prefers-reduced-motion:reduce){.dcx .eye,.dcsh{animation:none}.dcx .puff{display:none}}
/* шестерни стола: механизм под кромкой, обрезан краем и приглушён */
.dct{background:var(--im) center/contain no-repeat}.dct-gear{--im:var(--dc-gear);right:-52px;bottom:-58px;width:156px;height:156px;opacity:.62;animation:dcspin 24s linear infinite}.dct-gear.g3{right:auto;bottom:auto;left:-40px;top:-44px;width:112px;height:112px;animation-duration:17s;animation-direction:reverse}
:root[data-dc] .nypill.off{background:rgba(20,8,20,.5);opacity:1}
/* поверхности: стол, кнопка, панели — предметы из материала темы со светом сверху */
:root[data-dc]:not([data-dc=cyber]):not([data-dc=sakura]){--mp:var(--dc-m-panel,var(--mt));--ms:420px;--sf:linear-gradient(180deg,rgba(255,255,255,.09),transparent 40%,rgba(0,0,0,.2)),linear-gradient(color-mix(in srgb,var(--panel) var(--tn,56%),transparent) 0 0),var(--mp) 50% 0/var(--ms) var(--panel)}
:root[data-dc]:not([data-dc=cyber]) #setup :is(.pzgo,.pzx,#modeSeg,.tsw,#addP,#lbChip,.again){background:var(--sf)!important;box-shadow:inset 0 1px 0 var(--hi,rgba(255,255,255,.24)),inset 0 -2px 2px var(--lo,rgba(0,0,0,.35)),0 6px 16px var(--dr,rgba(0,0,0,.32))!important}
:root[data-dc]:not([data-dc=cyber]) #setup input:not([type=checkbox]):not([type=range]){background:var(--sf);box-shadow:inset 0 2px 5px var(--lo,rgba(0,0,0,.45)),inset 0 -1px 0 var(--hi,rgba(255,255,255,.16))}
:root[data-dc] #game .tray.tray{background:linear-gradient(rgba(0,0,0,var(--td,.12)) 0 0),linear-gradient(rgba(0,0,0,.42),transparent 42%),radial-gradient(110% 120% at 50% 34%,rgba(255,255,255,.06),transparent 46%,rgba(0,0,0,.5)),var(--dc-m-tray,var(--mt)) 50% 50%/cover var(--felt2);box-shadow:inset 0 3px 12px rgba(0,0,0,.55),inset 0 0 0 1.5px var(--rim,rgba(255,255,255,.2)),0 8px 18px rgba(0,0,0,.25)}
:root[data-dc]:not([data-dc=cyber]) .ov .sheet:not([data-pt=r]):not([data-pt=e]):not([data-pt=l]){background:linear-gradient(color-mix(in srgb,var(--bg) var(--ts,80%),transparent) 0 0),var(--dc-m-panel,var(--mt)) 50% 0/var(--ms) var(--bg)}
:root[data-dc]:not([data-dc=cyber]) .bnav.bnav{background:linear-gradient(color-mix(in srgb,var(--bg) 62%,transparent) 0 0),var(--dc-m-panel,var(--mt)) 50% 100%/var(--ms) var(--bg);box-shadow:inset 0 1px 0 var(--hi,rgba(255,255,255,.14))}
/* резные кнопки легендарных */
:root[data-dcnav] .btn.btn.btn:not(.ghost):not(.gbtn):not(.start):not(:disabled){background:linear-gradient(180deg,rgba(255,255,255,.3),transparent 38%,rgba(0,0,0,.26)),linear-gradient(color-mix(in srgb,var(--bt,var(--acc)) 55%,transparent) 0 0),var(--dc-m-btn) 50% 42%/400px var(--acc)}
/* подложка: свет и цвет, без предметов — рисунок держит сам интерфейс */
:root[data-dc]{--sky:linear-gradient(var(--g1),var(--g2) 340px,var(--bg) 680px)}
:root[data-dc] #scnBg .scn>img{display:none}:root[data-dc] #scnBg::after{background:none!important}
:root[data-dc=ocean]{--td:.24;--tn:74%;--ts:86%;--l1:#35c9cf;--g1:#0f7f95;--g2:#07465a;--rim:rgba(120,240,240,.4)}
:root[data-dc=royal]{--td:.3;--l1:#4a63c8;--g1:#26388a;--g2:#141d50;--rim:rgba(224,184,76,.6)}
:root[data-dc=midnight]{--l1:#3a3f8c;--g1:#1b1d4a;--g2:#0a0b20;--rim:rgba(150,170,255,.35)}
:root[data-dc=aurora]{--l1:#23b79c;--g1:#125062;--g2:#141a48;--rim:rgba(90,240,210,.35)}
:root[data-dc=volcano]{--l1:#b03a12;--g1:#5e1a0c;--g2:#260a07;--rim:rgba(255,130,50,.4)}
:root[data-dc=magic]{--td:.42;--l1:#3a8f8f;--g1:#1f4a5c;--g2:#1a1f44;--rim:rgba(120,230,215,.35)}
:root[data-dc=castle]{--l1:#5a6ad0;--g1:#2c3a8e;--g2:#171d50;--rim:rgba(240,197,100,.6);--bt:#e0aa3e}
:root[data-dc=nebula]{--l1:#b03a9c;--g1:#4a1c86;--g2:#1e0d3e;--rim:rgba(255,140,220,.4);--bt:#ff4fa3}
:root[data-dc=lv20]{--l1:#b9793a;--g1:#6e4626;--g2:#32200f;--rim:rgba(238,176,82,.65);--bt:#e5a243;--tn:46%}
:root[data-dc=lux]{--l1:#8e1c18;--g1:#450d10;--g2:#1c080a;--rim:rgba(255,85,70,.45);--bt:#c9261c;--tn:70%}
/* ===== Сакура ===== */
:root:is([data-dc=lv20],[data-dc=lux]):not(#_){--ms:900px}
:root[data-dc=sakura]{--td:0;--ms:920px;--felt:#f7a8c4;--felt2:#8e1f45;--hi:#fff;--lo:rgba(190,70,115,.22);--dr:rgba(170,50,100,.2);--rim:rgba(238,196,120,.55);--ts:50%;--bt:#cf1f60;--l1:#fff6ec;--g1:#ffc3d8;--g2:#ffdbe7;--sf:linear-gradient(rgba(255,236,244,.55) 0 0),var(--dc-m-panel) 50% 0/920px #fff3f7}
:root:is([data-dc=sakura],[data-dc=lux]) .btn.btn.btn:not(.ghost):not(.gbtn):not(.start):not(:disabled){color:#fff;text-shadow:0 1px 3px rgba(70,0,20,.75)}
:root[data-dc=sakura] #game .card{background:linear-gradient(rgba(255,252,253,.72) 0 0),var(--dc-m-panel) 50% 0/920px #fff!important}
:root[data-dc=cyber]{--g1:#120b34;--g2:#10123a}
/* ===== Кибер: интерфейс — включённая плата ===== */
.dcw{position:absolute;left:0;top:0;width:100%;height:0;z-index:-1;pointer-events:none;font-style:normal}
.dcw svg{position:absolute;left:0;top:0;width:100%;overflow:visible;fill:none}.dcw .w0{stroke:rgba(0,226,255,.3);stroke-width:1.4}
/* бегущий свет — маленький отдельный слой, рисунок платы не перерисовывается */
.dcw b{position:absolute;left:0;top:0;width:46px;height:12px;background:linear-gradient(90deg,transparent,#5ff4ff 80%,#fff) 50% 50%/100% 2.4px no-repeat,radial-gradient(closest-side,rgba(0,229,255,.55),transparent);border-radius:6px;offset-distance:0%;animation:dcrun 6s linear infinite;will-change:transform}.dcw .b,.dcw .c{background:linear-gradient(90deg,transparent,#ff6bea 80%,#fff) 50% 50%/100% 2.4px no-repeat,radial-gradient(closest-side,rgba(255,79,224,.5),transparent)}
.dcw circle{fill:#0a0d1f;stroke:#19d8f0;stroke-width:1.4}.dcw circle.p{fill:#5ff4ff;stroke:none}
@keyframes dcrun{0%{offset-distance:0%;opacity:0}4%,94%{opacity:1}100%{offset-distance:100%;opacity:0}}
:root[data-dc=cyber]{--cut:14px;--cc:polygon(var(--cut) 0,100% 0,100% calc(100% - var(--cut)),calc(100% - var(--cut)) 100%,0 100%,0 var(--cut));--edge:linear-gradient(135deg,#19e3ff calc(var(--cut)*.707 + 1.4px),transparent 0),linear-gradient(-45deg,#ff4fe0 calc(var(--cut)*.707 + 1.4px),transparent 0),linear-gradient(90deg,#19e3ff,rgba(25,227,255,.14) 40%,rgba(255,79,224,.14) 60%,#ff4fe0) 0 0/100% 1.4px no-repeat,linear-gradient(90deg,#19e3ff,rgba(25,227,255,.14) 40%,rgba(255,79,224,.14) 60%,#ff4fe0) 0 100%/100% 1.4px no-repeat,linear-gradient(#19e3ff,rgba(25,227,255,.3)) 0 0/1.4px 100% no-repeat,linear-gradient(rgba(255,79,224,.3),#ff4fe0) 100% 0/1.4px 100% no-repeat;--sf:var(--edge),repeating-linear-gradient(0deg,rgba(120,220,255,.035) 0 1px,transparent 1px 4px),linear-gradient(#11152f,#0b0e22)}
:root[data-dc=cyber] #setup :is(.pzgo,.pzx,#modeSeg,.tsw,#addP,#lbChip,.again,input:not([type=checkbox]):not([type=range])){background:var(--sf)!important;border-radius:0!important;clip-path:var(--cc);box-shadow:none!important}
:root[data-dc=cyber] .seg.seg button.on{border-radius:0;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);background:linear-gradient(180deg,#8ff8ff,#12d9f5)}
:root[data-dc=cyber] .btn.btn.btn:not(.ghost):not(.gbtn):not(.start):not(:disabled){background:none;isolation:isolate;border-radius:0;position:relative}
:root[data-dc=cyber] .btn.btn.btn:not(.ghost):not(.gbtn):not(.start):not(:disabled)::before{content:"";position:absolute;inset:0;z-index:-1;clip-path:polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px);background:linear-gradient(105deg,transparent 42%,rgba(255,255,255,.55) 50%,transparent 58%) 130% 0/260% 100% no-repeat,repeating-linear-gradient(0deg,rgba(0,40,70,.10) 0 1px,transparent 1px 4px),linear-gradient(90deg,#1fe6ff,#38c6ff 55%,#b48bff);animation:lgsheen 4.6s ease-in-out infinite}
:root[data-dc=cyber] #setup .title .logo{animation:dcglit 7s steps(1) infinite}
@keyframes dcglit{0%,91%,94%,97%,100%{transform:none;filter:none}92%{transform:translate(-3px,1px) skewX(-7deg);filter:drop-shadow(4px 0 0 rgba(255,60,220,.85)) drop-shadow(-4px 0 0 rgba(0,230,255,.85))}95.5%{transform:translate(3px,0) skewX(4deg);filter:drop-shadow(-3px 0 0 rgba(255,60,220,.8))}}
/* стол — голограмма: сетка уходит вглубь, по ней идёт свет */
:root[data-dc=cyber] #game .tray.tray{border-radius:0;clip-path:var(--cc);--cut:18px;overflow:hidden;background:var(--edge),radial-gradient(90% 90% at 50% 46%,rgba(0,220,255,.2),transparent 70%),linear-gradient(#0c1030,#070918);box-shadow:none}
:root[data-dc=cyber] #game .tray.tray::before{content:"";position:absolute;left:-60%;right:-60%;top:34%;bottom:-30%;background:linear-gradient(rgba(0,226,255,.5) 1.5px,transparent 1.5px) 0 0/100% 26px,linear-gradient(90deg,rgba(255,79,224,.38) 1.5px,transparent 1.5px) 50% 0/34px 100%;transform:perspective(190px) rotateX(58deg);transform-origin:50% 0;-webkit-mask:linear-gradient(transparent,#000 55%);mask:linear-gradient(transparent,#000 55%);animation:dcgrid 2.6s linear infinite;pointer-events:none}
@keyframes dcgrid{to{background-position:0 26px,50% 0}}
:root[data-dc=cyber] #game .card{border-radius:0;clip-path:var(--cc);background:var(--edge),rgba(11,14,34,.88)!important}
:root[data-dc=cyber] #game .pl{border-radius:0;clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}
:root[data-dc=cyber] .ov .sheet:not([data-pt=r]):not([data-pt=e]):not([data-pt=l]){border-radius:0;clip-path:polygon(26px 0,calc(100% - 26px) 0,100% 26px,100% 100%,0 100%,0 26px);background:linear-gradient(135deg,#19e3ff 20px,transparent 0),linear-gradient(-135deg,#ff4fe0 20px,transparent 0),linear-gradient(90deg,#19e3ff,#ff4fe0) 0 0/100% 2px no-repeat,linear-gradient(rgba(25,227,255,.05) 1px,transparent 1px) 0 0/100% 28px,linear-gradient(90deg,rgba(25,227,255,.05) 1px,transparent 1px) 0 0/28px 100%,#0a0d1f}
:root[data-dc=cyber] .ov{--sf:linear-gradient(#151a3c,#0d1129)}
:root[data-dc=cyber] .bnav.bnav{background:linear-gradient(90deg,#19e3ff,transparent 45%,transparent 55%,#ff4fe0) 0 0/100% 1.4px no-repeat,#080a1a}
@media (prefers-reduced-motion:reduce){.dcw b{display:none}:root[data-dc=cyber] :is(.logo,.tray::before,.btn::before){animation:none!important}}
/* свои значки меню */
.bnav>button>i{position:relative}
:root[data-dcnav] .bnav>button[data-act=profile]>i{font-size:0;background:var(--dc-i-profile) center/contain no-repeat;width:34px;height:30px;margin:0 auto;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}:root[data-dcnav] .bnav>button[data-act=daily]>i{font-size:0;background:var(--dc-i-tasks) center/contain no-repeat;width:34px;height:30px;margin:0 auto;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}:root[data-dcnav] .bnav>button[data-act=chests]>i{font-size:0;background:var(--dc-i-chests) center/contain no-repeat;width:34px;height:30px;margin:0 auto;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}:root[data-dcnav] .bnav>button[data-act=coll]>i{font-size:0;background:var(--dc-i-collection) center/contain no-repeat;width:34px;height:30px;margin:0 auto;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}:root[data-dcnav] .bnav>button[data-act=friends]>i{font-size:0;background:var(--dc-i-friends) center/contain no-repeat;width:34px;height:30px;margin:0 auto;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}:root[data-dcnav] .bnav .bchi>*{display:none!important}
@media (prefers-reduced-motion:reduce){.dcb i i{animation:none!important}}
` }));
