// Картинки предметов: показываем только целиком. Safari рисует файл по мере скачивания, и на слабой сети видно полкубика или пустую плитку.
// Пока файл едет — мягкая заготовка; не доехал — повторяем сами, и ещё раз, когда вернётся сеть.
const done = new Set(), busy = new Map(); let urgent = 0; // urgent — сколько картинок ждёт сам экран
const NIL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', wait = ms => new Promise(r => setTimeout(r, ms));
export const ready = u => done.has(u);
export function loadImg(u) {
  if (done.has(u)) return Promise.resolve(); if (busy.has(u)) return busy.get(u);
  const one = () => new Promise((ok, no) => { const im = new Image(), t = setTimeout(() => { im.src = ''; no(); }, 25000); im.onload = () => { clearTimeout(t); (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(ok); }; im.onerror = () => { clearTimeout(t); no(); }; im.src = u; });
  const p = (async () => { for (let i = 0; ; i++) { try { await one(); done.add(u); return; } catch (e) { if (i >= 5) throw e; await wait([700, 1500, 3000, 6000, 12000][i]); } } })().finally(() => busy.delete(u));
  busy.set(u, p); return p;
}
// фоном: css — всё, что идёт в background после url()
export const pic = (cls, u, css = 'center/contain no-repeat', at = '') => done.has(u) ? `<i class="${cls}" ${at} style="background:url('${u}') ${css}"></i>` : `<i class="${cls} ld" ${at} data-u="${u}" data-bg="${css}"></i>`;
export const img = (cls, u, at = '') => done.has(u) ? `<img class="${cls}" src="${u}" alt="" ${at}>` : `<img class="${cls} ld" src="${NIL}" data-u="${u}" alt="" ${at}>`;
function put(e) {
  const u = e.dataset.u; if (!u) return; urgent++; loadImg(u).finally(() => { urgent--; }).then(() => {
    if (e.dataset.u !== u) return; delete e.dataset.u; if (e.tagName === 'IMG') e.src = u; else e.style.background = `url('${u}') ${e.dataset.bg}`;
    const show = () => { e.classList.remove('ld'); e.classList.add('ldd'); }; if (e.tagName === 'IMG' && e.decode) e.decode().then(show, show); else show();
  }, () => { e.dataset.er = 1; });
}
const io = 'IntersectionObserver' in window ? new IntersectionObserver(L => { for (const x of L) if (x.isIntersecting) { io.unobserve(x.target); put(x.target); } }, { rootMargin: '500px 200px', scrollMargin: '500px 200px' }) : null;
const see = e => io ? io.observe(e) : put(e);
export const hydrate = (r = document) => { if (r.matches && r.matches('.ld[data-u]')) see(r); const L = [...r.querySelectorAll('.ld[data-u]')]; L.forEach((e, i) => i < 10 ? put(e) : see(e)); }; // первые картинки окна — сразу (запас внутри прокрутки старый Safari не умеет), длинный список — по мере подхода
new MutationObserver(L => { for (const m of L) for (const n of m.addedNodes) if (n.nodeType === 1) hydrate(n); }).observe(document.body, { childList: true, subtree: true });
addEventListener('online', () => document.querySelectorAll('.ld[data-er]').forEach(e => { delete e.dataset.er; put(e); }));
// заранее, когда игра простаивает: по два файла, чтобы не мешать остальному
export function warm(L) {
  const c = navigator.connection; if (c && c.saveData) return; const q = L.filter(u => !done.has(u));
  const step = async () => { while (q.length) { if (document.hidden || urgent > 0) { await wait(document.hidden ? 2000 : 150); continue; } await loadImg(q.shift()).catch(() => {}); } }; step(); step();
}
