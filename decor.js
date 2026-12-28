// Тема как часть интерфейса, а не картинка за ним: украшения растут из самих элементов — логотипа, кнопок, стола, меню, окон.
// Описание темы: sp — вырезанные предметы (ae/dc/dc-<тема>-*.webp), mats — материалы стола и кнопок, nav — свои значки меню, wire — дорожки со светом.
const $ = s => document.querySelector(s), de = document.documentElement, calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const E = (o = {}) => ({ sp: ['corner', 'hang', 'btn'], home: ['corner', 'hang'], tray: ['corner', 'btn'], ...o }), L = (o = {}) => E({ mats: ['tray', 'btn'], nav: 1, ...o });
export const DECOR = {
  sakura: L({ sp: ['corner', 'left', 'hang', 'btn', 'bit'], mats: ['tray', 'btn', 'panel'], home: ['corner', 'left', 'hang'], tray: ['left', 'btn'] }),
  cyber: { wire: 1 },
  ocean: E(), royal: E(), midnight: E(), aurora: E(), volcano: E(), magic: E(),
  castle: L(), nebula: L(), lv20: L({ sp: ['corner', 'gear', 'hang', 'btn'], mats: ['tray', 'btn', 'panel'], home: ['corner', 'gear', 'gear g2', 'hang'], tray: ['gear', 'btn'] }), lux: L({ mats: ['tray', 'btn', 'panel'] }),
};
const has = n => cur && (DECOR[cur].sp || []).includes(n);
const NAV = ['profile', 'tasks', 'chests', 'collection', 'friends'];
let cur = null, nodes = [], off = [], url = u => u;
const abs = u => `url("${new URL(url(u), document.baseURI)}")`;
const el = (cls, host, first) => { const e = document.createElement('i'); e.className = cls; e.setAttribute('aria-hidden', 'true'); if (first) host.prepend(e); else host.append(e); nodes.push(e); return e; };
const on = (t, ev, f, o) => { t.addEventListener(ev, f, o); off.push(() => t.removeEventListener(ev, f, o)); };
// предмет качнулся от касания: затухающие колебания поверх спокойного покачивания
function swing(e, a, ms = 2600) { if (calm()) return; const K = []; for (let i = 0; i <= 26; i++) { const u = i / 26; K.push({ transform: `rotate(${(a * Math.sin(u * 19) * Math.pow(1 - u, 2)).toFixed(2)}deg)` }); } e.animate(K, { duration: ms, easing: 'linear' }); }
// с ветки слетают лепестки: несколько картинок, только по касанию ветки и на броске
function shed(x, y, n, spread) {
  if (calm()) return; const old = document.querySelectorAll('.dcp').length; for (let i = 0; i < Math.min(n, 14 - old); i++) { const p = document.createElement('i'); p.className = 'dcp'; const s = 11 + Math.random() * 9, X = x + (Math.random() - .5) * spread, dx = (Math.random() - .6) * 130, h = 170 + Math.random() * 190; p.style.cssText = `left:${X}px;top:${y + (Math.random() - .5) * 26}px;width:${s}px;height:${s}px`; document.body.append(p);
    const K = []; for (let k = 0; k <= 8; k++) { const u = k / 8; K.push({ transform: `translate(${(dx * u + Math.sin(u * 9 + i) * 15).toFixed(1)}px,${(h * u).toFixed(1)}px) rotate(${(u * 420 * (i % 2 ? 1 : -1)).toFixed(0)}deg) rotateX(${(u * 500).toFixed(0)}deg)`, opacity: u < .75 ? 1 : (1 - u) * 4 }); }
    p.animate(K, { duration: 2300 + Math.random() * 1500, delay: Math.random() * 260, easing: 'linear', fill: 'backwards' }).onfinish = () => p.remove(); }
}
export function rolled() { // бросок кубиков встряхивает украшения на столе
  if (!cur) return; document.querySelectorAll('.tray .dct').forEach((e, i) => { swing(e, i ? 5 : 7, 1700); }); const t = $('#game .tray .dct-left'); if (t && has('bit')) { const r = t.getBoundingClientRect(); if (r.width) shed(r.left + r.width * .5, r.top + r.height * .5, 4, r.width * .7); }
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
  if (cur === id) return; nodes.forEach(n => n.remove()); off.forEach(f => f()); nodes = []; off = []; for (const k of [...de.style].filter(k => k.startsWith('--dc-'))) de.style.removeProperty(k); cur = null; delete de.dataset.dc; delete de.dataset.dcnav; const d = DECOR[id]; if (!d) return;
  cur = id; url = mv; de.dataset.dc = id; (d.sp || []).forEach(n => de.style.setProperty('--dc-' + n, abs(`ae/dc/dc-${id}-${n}.webp`))); (d.mats || []).forEach(n => de.style.setProperty('--dc-m-' + n, abs(`ae/dc/m-${id}-${n}.webp`)));
  if (d.nav) de.dataset.dcnav = '', NAV.forEach(n => de.style.setProperty('--dc-i-' + n, abs(`ae/dc/ic-${id}-${n}.webp`)));
  const H = $('#setup'), T = $('#game .tray'); if (d.home) { const b = el('dcb', H, true); d.home.forEach(n => { const w = document.createElement('i'); w.className = 'dch dch-' + n; w.append(document.createElement('i')); b.append(w); });
    // касание предмета: ветка вздрагивает и роняет лепестки, фонарь качается и вспыхивает
    on(document, 'pointerdown', e => { if (document.querySelector('.ov.show') || !H.contains(e.target) || e.target.closest('button,input,a,label,.bob')) return; for (const w of b.children) { const r = w.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) continue; const i = w.firstChild; if (w.classList.contains('dch-hang')) { swing(i, 17, 3200); i.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.35)', offset: .15 }, { filter: 'brightness(1)' }], { duration: 1500 }); } else if (w.classList.contains('dch-gear')) i.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 1400, easing: 'cubic-bezier(.2,.7,.2,1)' }); else { swing(i, 4.5, 2200); if (has('bit')) shed(e.clientX, e.clientY, 7, 90); } break; } }, { passive: true });
    let q = 0; on(window, 'scroll', () => { if (q) return; q = requestAnimationFrame(() => { q = 0; b.style.setProperty('--sy', Math.min(500, scrollY)); }); }, { passive: true }); }
  if (T) (d.tray || []).forEach(n => el('dct dct-' + n, T, true));
  if (d.wire) wires();
}
document.head.append(Object.assign(document.createElement('style'), { textContent: `
.dcb,.dcb i,.dct,.dcp{position:absolute;display:block;pointer-events:none;font-style:normal}
:root[data-dc] #setup{position:relative;z-index:0}
.dcb{left:0;right:0;top:env(safe-area-inset-top);height:0;z-index:-1}.dcb i i{inset:0;background:var(--im) center/contain no-repeat}
.dcp{position:fixed;z-index:4;background:var(--dc-bit) center/contain no-repeat}
@keyframes dcsway{from{rotate:-1.3deg}to{rotate:1.5deg}}@keyframes dcswing{from{rotate:-3.4deg}to{rotate:3.4deg}}@keyframes dcspin{to{rotate:360deg}}
/* предметы на главной: угол, слева, подвес, шестерни */
:root{--sh:rgba(0,0,0,.45);--gl:transparent}
.dch-corner{right:var(--cx,-22px);top:var(--cy,40px);width:min(var(--cw,320px),80vw);aspect-ratio:var(--ca,560/260);translate:0 calc(var(--sy,0)*-.16px)}
.dch-corner i{--im:var(--dc-corner);background-position:100% 0!important;transform-origin:100% 0;animation:dcsway 7s ease-in-out infinite alternate}
.dch-left{left:-22px;top:150px;width:min(210px,52vw);aspect-ratio:560/184;translate:0 calc(var(--sy,0)*-.3px)}
.dch-left i{--im:var(--dc-left);transform-origin:0 0;animation:dcsway 5.6s ease-in-out infinite alternate-reverse}
.dch-hang{right:var(--hx,4px);top:var(--hy,92px);width:var(--hw,58px);height:var(--hh,130px);translate:0 calc(var(--sy,0)*-.16px)}
.dch-hang::before{content:"";position:absolute;inset:0 -50% 0;background:radial-gradient(closest-side,var(--gl),transparent)}
.dch-hang i{--im:var(--dc-hang);background-position:50% 0!important;transform-origin:50% 0;animation:dcswing 4.4s ease-in-out infinite alternate}
.dch-gear{left:-46px;top:128px;width:118px;height:118px;translate:0 calc(var(--sy,0)*-.24px)}.dch-gear i{--im:var(--dc-gear);animation:dcspin 26s linear infinite}.dch-gear.g2{left:46px;top:96px;width:66px;height:66px}.dch-gear.g2 i{animation-duration:14.5s;animation-direction:reverse}
/* предметы на столе и на главной кнопке */
.dct{z-index:0;background:var(--im) center/contain no-repeat}
.dct-left{--im:var(--dc-left);left:-20px;top:-20px;width:116px;aspect-ratio:560/184;transform-origin:0 0}
.dct-corner{--im:var(--dc-corner);right:-14px;top:-16px;width:132px;height:62px;background-position:100% 0;transform-origin:100% 0}
.dct-gear{--im:var(--dc-gear);right:-24px;top:-24px;width:84px;height:84px;animation:dcspin 24s linear infinite}
.dct-btn{--im:var(--dc-btn);left:-9px;bottom:-9px;width:52px;height:52px;rotate:-10deg}
:root[data-dc=sakura] .dct-btn{left:auto;right:-8px;width:64px;height:60px}
:root[data-dc]:not([data-dc=cyber]) :is(#localGo,#botForm>button[type=submit],#hostBtn,#rollBtn).btn.btn:not(:disabled){overflow:visible}
:root[data-dc]:not([data-dc=cyber]) #rollBtn.btn.btn{position:relative}
:root[data-dc]:not([data-dc=cyber]) :is(#localGo,#botForm>button[type=submit],#hostBtn,#rollBtn).btn:not(:disabled)::before{content:"";position:absolute;right:12px;top:-17px;width:56px;height:56px;background:var(--dc-btn) center/contain no-repeat;rotate:8deg;pointer-events:none}
:root[data-dc] .nypill.off{background:rgba(20,8,20,.5);opacity:1}
/* поверхности: стол, кнопка, панели — предметы из материала темы со светом сверху */
:root[data-dc]:not([data-dc=cyber]):not([data-dc=sakura]){--mp:var(--dc-m-panel,var(--mt));--ms:420px;--sf:linear-gradient(180deg,rgba(255,255,255,.09),transparent 40%,rgba(0,0,0,.2)),linear-gradient(color-mix(in srgb,var(--panel) var(--tn,56%),transparent) 0 0),var(--mp) 50% 0/var(--ms) var(--panel)}
:root[data-dc]:not([data-dc=cyber]) #setup :is(.pzgo,.pzx,#modeSeg,.tsw,#addP,#lbChip,.again){background:var(--sf)!important;box-shadow:inset 0 1px 0 var(--hi,rgba(255,255,255,.24)),inset 0 -2px 2px var(--lo,rgba(0,0,0,.35)),0 6px 16px var(--dr,rgba(0,0,0,.32))!important}
:root[data-dc]:not([data-dc=cyber]) #setup input:not([type=checkbox]):not([type=range]){background:var(--sf);box-shadow:inset 0 2px 5px var(--lo,rgba(0,0,0,.45)),inset 0 -1px 0 var(--hi,rgba(255,255,255,.16))}
:root[data-dc] #game .tray.tray{background:linear-gradient(rgba(0,0,0,var(--td,.12)) 0 0),linear-gradient(rgba(0,0,0,.42),transparent 42%),radial-gradient(110% 120% at 50% 34%,rgba(255,255,255,.06),transparent 46%,rgba(0,0,0,.5)),var(--dc-m-tray,var(--mt)) 50% 50%/cover var(--felt2);box-shadow:inset 0 3px 12px rgba(0,0,0,.55),inset 0 0 0 1.5px var(--rim,rgba(255,255,255,.2)),0 8px 18px rgba(0,0,0,.25)}
:root[data-dc]:not([data-dc=cyber]) .ov .sheet:not([data-pt=r]):not([data-pt=e]):not([data-pt=l]){background:var(--dc-corner) calc(100% + 34px) -12px/auto var(--ch,92px) no-repeat,linear-gradient(color-mix(in srgb,var(--bg) var(--ts,80%),transparent) 0 0),var(--dc-m-panel,var(--mt)) 50% 0/var(--ms) var(--bg)}
:root[data-dc]:not([data-dc=cyber]) .bnav.bnav{background:linear-gradient(color-mix(in srgb,var(--bg) 62%,transparent) 0 0),var(--dc-m-panel,var(--mt)) 50% 100%/var(--ms) var(--bg);box-shadow:inset 0 1px 0 var(--hi,rgba(255,255,255,.14))}
/* резные кнопки легендарных */
:root[data-dcnav] .btn.btn.btn:not(.ghost):not(.gbtn):not(.start):not(:disabled){background:linear-gradient(180deg,rgba(255,255,255,.3),transparent 38%,rgba(0,0,0,.26)),linear-gradient(color-mix(in srgb,var(--bt,var(--acc)) 55%,transparent) 0 0),var(--dc-m-btn) 50% 42%/400px var(--acc)}
/* подложка: свет и цвет, без предметов — рисунок держит сам интерфейс */
:root[data-dc] #scnBg{background:radial-gradient(80% 36% at var(--lx,74%) 10%,var(--l1),transparent),linear-gradient(var(--g1),var(--g2) 40%,var(--bg) 78%)}
:root[data-dc] #scnBg .scn>img{display:none}:root[data-dc] #scnBg::after{background:none!important}
:root[data-dc=ocean]{--td:.24;--tn:74%;--ts:86%;--l1:#35c9cf;--g1:#0f7f95;--g2:#07465a;--gl:rgba(90,255,240,.7);--hw:66px;--hh:140px;--rim:rgba(120,240,240,.4);--ca:560/330}
:root[data-dc=royal]{--td:.3;--ch:104px;--l1:#4a63c8;--g1:#26388a;--g2:#141d50;--rim:rgba(224,184,76,.6);--hx:12px;--ca:560/330;--gl:rgba(255,220,130,.3)}
:root[data-dc=midnight]{--l1:#3a3f8c;--g1:#1b1d4a;--g2:#0a0b20;--gl:rgba(255,225,140,.75);--ca:560/300;--rim:rgba(150,170,255,.35)}
:root[data-dc=aurora]{--l1:#23b79c;--g1:#125062;--g2:#141a48;--gl:rgba(90,255,220,.6);--ca:560/260;--rim:rgba(90,240,210,.35)}
:root[data-dc=volcano]{--l1:#b03a12;--g1:#5e1a0c;--g2:#260a07;--gl:rgba(255,120,30,.85);--ca:560/300;--rim:rgba(255,130,50,.4)}
:root[data-dc=magic]{--td:.42;--l1:#3a8f8f;--g1:#1f4a5c;--g2:#1a1f44;--gl:rgba(100,255,230,.65);--ca:560/300;--rim:rgba(120,230,215,.35)}
:root[data-dc=castle]{--l1:#5a6ad0;--g1:#2c3a8e;--g2:#171d50;--rim:rgba(240,197,100,.6);--ca:560/400;--bt:#e0aa3e}
:root[data-dc=nebula]{--l1:#b03a9c;--g1:#4a1c86;--g2:#1e0d3e;--gl:rgba(255,120,230,.55);--hw:86px;--rim:rgba(255,140,220,.4);--ca:560/300;--bt:#ff4fa3}
:root[data-dc=lv20]{--l1:#b9793a;--g1:#6e4626;--g2:#32200f;--gl:rgba(255,205,110,.8);--rim:rgba(238,176,82,.65);--ca:560/300;--bt:#e5a243;--tn:46%}
:root[data-dc=lux]{--l1:#8e1c18;--g1:#450d10;--g2:#1c080a;--gl:rgba(255,70,50,.6);--rim:rgba(255,85,70,.45);--ca:560/300;--bt:#c9261c;--tn:70%}
:root[data-dc=nebula] .dch-hang i{animation-duration:9s}:root[data-dc=ocean] .dch-hang i{animation:dcjelly 5s ease-in-out infinite alternate}@keyframes dcjelly{from{translate:0 -8px;scale:1.05 .96}to{translate:-10px 16px;scale:.95 1.05}}
/* ===== Сакура ===== */
:root:is([data-dc=lv20],[data-dc=lux]):not(#_){--ms:900px}
:root[data-dc=sakura]{--td:0;--ms:920px;--felt:#f7a8c4;--felt2:#8e1f45;--cy:34px;--cw:330px;--ca:560/235;--sh:rgba(120,20,60,.28);--gl:rgba(255,214,140,.85);--hi:#fff;--lo:rgba(190,70,115,.22);--dr:rgba(170,50,100,.2);--rim:rgba(238,196,120,.55);--ts:50%;--bt:#cf1f60;--l1:#fff6ec;--g1:#ffc3d8;--g2:#ffdbe7;--sf:linear-gradient(rgba(255,236,244,.55) 0 0),var(--dc-m-panel) 50% 0/920px #fff3f7}
:root:is([data-dc=sakura],[data-dc=lux]) .btn.btn.btn:not(.ghost):not(.gbtn):not(.start):not(:disabled){color:#fff;text-shadow:0 1px 3px rgba(70,0,20,.75)}
:root[data-dc=sakura] #game .card{background:linear-gradient(rgba(255,252,253,.72) 0 0),var(--dc-m-panel) 50% 0/920px #fff!important}
:root[data-dc=sakura] #scnBg{background:radial-gradient(70% 34% at 78% 8%,#fff6ec,transparent),linear-gradient(#ffc3d8,#ffdbe7 34%,#fff0f5 62%)}
:root[data-dc=cyber] #scnBg{background:radial-gradient(90% 40% at 50% 20%,#1d2468,transparent),linear-gradient(#120b34,#0a0d22 60%)}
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
