// Тема как часть интерфейса, а не картинка за ним: украшения растут из самих элементов — логотипа, кнопок, стола, меню, окон.
import { sky, table } from './live.js';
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
const has = n => cur && (DECOR[cur].sp || []).includes(n);
let air = null, desk = null;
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
  const d = DECOR[cur]; if (d.fx === 'petal') { const r = T.getBoundingClientRect(); shed(r.left + r.width / 2, r.top + 10, 6, r.width * .9); } else if (d.fx) burst(T, d.fx, d.col);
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
export function decor(id, mv) {
  if (cur === id) return; nodes.forEach(n => n.remove()); off.forEach(f => f()); nodes = []; off = []; if (air) air.end(); if (desk) desk.end(); air = desk = null; for (const k of [...de.style].filter(k => k.startsWith('--dc-'))) de.style.removeProperty(k); cur = null; delete de.dataset.dc; delete de.dataset.dcnav; const d = DECOR[id]; if (!d) return;
  cur = id; url = mv; de.dataset.dc = id; (d.sp || []).forEach(n => de.style.setProperty('--dc-' + n, abs(`ae/dc/dc-${id}-${n}.webp`))); (d.mats || []).forEach(n => de.style.setProperty('--dc-m-' + n, abs(`ae/dc/m-${id}-${n}.webp`)));
  if (d.nav) de.dataset.dcnav = '', NAV.forEach(n => de.style.setProperty('--dc-i-' + n, abs(`ae/dc/ic-${id}-${n}.webp`)));
  const H = $('#setup'), T = $('#game .tray'), inGame = () => $('#game').style.display === 'block', open = () => !!document.querySelector('.ov.show'); let tap = 0; on(document, 'pointerdown', () => { tap = Date.now(); }, { passive: true });
  if (d.home) { const b = el('dcb', H, true); d.home.forEach(n => { const w = document.createElement('i'); w.className = 'dch dch-' + n; w.append(document.createElement('i')); b.append(w); }); }
  if (d.sky) { let h = $('#scnBg'); if (!h) { h = document.createElement('div'); h.id = 'scnBg'; document.body.prepend(h); } air = sky(h, ...[d.sky[0], d.sky.slice(1)], () => inGame() || open() || Date.now() - tap < 260);
    // касание пустого места на главной: по фону расходится мягкая волна света
    if (air) on(document, 'click', e => { if (inGame() || open() || !(H.contains(e.target) || e.target === document.body) || e.target.closest('button,input,a,label,.bob')) return; air.hit(e.clientX, e.clientY); }, { passive: true }); }
  if (T && d.tab) { desk = table(T, mv(`ae/dc/m-${id}-tray.webp`), ...d.tab, () => !inGame() || open()); }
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
