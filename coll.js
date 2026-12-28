/* ---------- Коллекция, страница предмета, рюкзак ----------
   Коллекция — всё, что есть в игре: полученное и ещё нет. Рюкзак — что надето и что можно применить.
   Данные только из app.js (списки предметов, прогресс, условия): здесь нет своих предметов, цен и шансов. */
import { ico } from './icons.js';
import { pic, img } from './imgs.js';
export function makeColl(A) {
  const { $, esc, LS, cfg, ENV, mv } = A;
  // [раздел, название, значок, «чего» — для «15 из 42 …», название одной штуки]
  const CATS = [['dice', 'Кубики', 'dice', 'Кубики'], ['skin', 'Темы', 'palette', 'Тема'], ['pet', 'Питомцы', 'paw', 'Питомец'], ['ava', 'Живые эмодзи', 'smile', 'Живой эмодзи'],
    ['react', 'Реакции', 'react', 'Анимированная реакция'], ['style', 'Фоны профиля', 'image', 'Фон профиля'], ['frame', 'Обводки', 'ring', 'Обводка аватарки'], ['title', 'Титулы', 'title', 'Титул']];
  const TAB1 = { ava: 'Эмодзи', style: 'Фоны' }; // короткие подписи вкладок: влезают целиком
  const CAT = k => CATS.find(c => c[0] === k), RO = ['l', 'e', 'r', 'c'], RN = { c: 1, r: 2, e: 3, l: 4 };
  // «Легендарные кубики», «Легендарный питомец»: слово согласуется с предметом
  const RW = { c: 'Обычн', r: 'Редк', e: 'Эпическ', l: 'Легендарн' }, RE = { dice: ['ые', 'ие'], skin: ['ая', 'ая'], react: ['ая', 'ая'], frame: ['ая', 'ая'] };
  const rname = (k, r) => RW[r] + (RE[k] || ['ый', 'ий'])[r === 'r' || r === 'e' ? 1 : 0];
  const pct = (a, b) => b ? Math.floor(a / b * 100) : 0, few = (n, a, b, c) => A.plural(n, a, b, c);

  /* ---------- предметы ---------- */
  const SRC = {
    dice: () => A.DICE.map(x => [x[0], x[1], x[2]]), skin: () => A.SKINS.filter(x => x[0] !== 'auto').map(x => [x[0], x[1], x[3]]), pet: () => A.PETS.map(x => [x[0], x[2], null]),
    ava: () => A.AVA.map(x => [x[0], x[2], x[3]]), react: () => A.ANIM.map(x => [x[0], x[1], x[3]]), style: () => A.STYLES.map(x => [x[0], x[1], x[2]]),
    frame: () => A.FRAMES.filter(x => x[0] !== 'none').map(x => [x[0], x[1], x[2]]), title: () => A.TITLES.filter(x => x[0] !== 'none').map(x => [x[0], x[1], x[2]]) };
  const own = (k, id, c, u) => k === 'pet' ? A.petOwn(id, u) : A.condOpen(c, u);
  function items(k, u = A.unl()) {
    const g = LS.get('itm', {});
    return SRC[k]().map(([id, name, c], i) => { const has = own(k, id, c, u), t = !has && (k === 'dice' || k === 'skin') && A.tempOpen(k, id), q = g[k + ':' + id];
      const r = A.rarOf(k, id), chest = !!c && c[0].startsWith('c_'), hid = !has && (k === 'pet' || id.startsWith('m_'));
      return { k, id, i, name, c, r, has, temp: t, open: has || t, fresh: has && !!q && !q[1], at: q ? q[0] : 0, chest, hid, cost: chest ? A.SHARD.cost[r] : 0 }; });
  }
  const item = (k, id, u) => items(k, u).find(x => x.id === id);
  // сколько собрано: по разделам и всего. Билет на день в коллекцию не считается
  function stat(u = A.unl()) {
    const by = {}, rar = { l: [0, 0], e: [0, 0], r: [0, 0], c: [0, 0] }; let a = 0, b = 0, nw = 0;
    CATS.forEach(([k]) => { const L = items(k, u), h = L.filter(x => x.has), f = L.filter(x => x.fresh).length; by[k] = { a: h.length, b: L.length, f, L }; a += h.length; b += L.length; nw += f; L.forEach(x => { rar[x.r][1]++; if (x.has) rar[x.r][0]++; }); });
    return { by, rar, a, b, nw };
  }
  /* новое: запоминаем, когда предмет получен и видел ли его игрок */
  function got(keys) { if (!keys.length) return; const g = LS.get('itm', {}); keys.forEach((k, i) => { if (!g[k]) g[k] = [Date.now() + i, 0]; }); LS.set('itm', g); }
  function seen(f) { const g = LS.get('itm', {}); let ch = 0; for (const k in g) if (!g[k][1] && f(k)) { g[k][1] = 1; ch = 1; } if (ch) { LS.set('itm', g); badge(); } }
  const isOn = (k, id) => k === 'dice' ? (A.DICE.some(d => d[0] === cfg.dice && A.isOpen(d)) ? cfg.dice : 'classic') === id : k === 'skin' ? cfg.skin === id : k === 'pet' ? A.myPet() === id
    : k === 'frame' ? A.myFrame() === id : k === 'style' ? A.myStyle() === id : k === 'title' ? cfg.ttl === id && A.myTitle() !== '' : k === 'ava' ? A.ME().av === A.AAV + id : false;
  const bare = (k, n) => k === 'title' ? n.replace(/^\S+ (?=\S)/, '') : n; // у титула значок показан картинкой
  const nice = it => it.hid ? '???' : bare(it.k, it.name);

  /* ---------- картинка предмета ---------- */
  const has = f => mv(f) !== f, VARS = {};
  // цвета темы берём из её же стилей — чтобы образец не врал
  function vars(id) {
    if (VARS[id]) return VARS[id]; const v = {}, want = id === 'graphite' ? ':root' : `[data-skin=${id}]`;
    for (const s of document.styleSheets) { let R = []; try { R = s.cssRules; } catch (e) { } for (const r of R) if (r.selectorText && r.style && r.style.getPropertyValue('--felt') && (id === 'graphite' ? r.selectorText === want : r.selectorText.includes(want))) ['--bg', '--panel', '--felt', '--felt2', '--acc', '--ink'].forEach(n => { const x = r.style.getPropertyValue(n); if (x) v[n] = x.trim(); }); }
    return VARS[id] = v;
  }
  const letter = () => esc((A.ME().name || '?').charAt(0).toUpperCase());
  function art(k, id, big) {
    if (k === 'dice') { const n = A.DTEX.indexOf(id); return big || n < 0 ? pic('a-d', A.diceUrl(id + '-b')) : A.dicePrev(id).replace('class="d3"', 'class="a-d"').replace('style="', 'style="background-image:var(--dall);background-size:600% auto;'); }
    if (k === 'skin') { const f = `ae/pv/sk-${id}.webp`, v = vars(id); return has(f) ? pic('a-s', mv(f), '50% 0/cover') : `<i class="a-s" style="background:linear-gradient(${v['--felt']},${v['--felt2']})"></i>`; }
    if (k === 'pet') { const p = A.petOf(id), f = `ae/pv/pet-${p[3]}.webp`; return has(f) ? img('a-p', mv(f)) : `<i class="a-e">${p[1]}</i>`; }
    if (k === 'style') return `<i class="a-s phero" data-ps="${id}"${big && has(`ae/bg/st-${id}.webp`) ? ` style="background-image:url('${mv(`ae/bg/st-${id}.webp`)}')"` : ''}></i>`;
    if (k === 'frame') return `<i class="a-f">${A.avFrame(big ? A.avHtml(A.ME().av, A.ME().name || '?', 'av') : `<span class="av noav">${letter()}</span>`, id)}</i>`;
    if (k === 'ava') { const a = A.AVA.find(x => x[0] === id); const f = `ae/e3/a-${id}.webp`; return `<i class="a-e"${big ? ` data-ae="${id}"` : ''}>${has(f) ? `<img class="e3" src="${mv(f)}" alt="" decoding="async">` : a ? a[1] : ''}</i>`; }
    if (k === 'react') { const a = A.ANIM.find(x => x[0] === id); return `<i class="a-e">${a ? a[2] : ''}</i>`; }
    if (k === 'title') { const t = A.TITLES.find(x => x[0] === id), m = /^(\S+) (.+)$/.exec(t ? t[1] : ''); return `<i class="a-t">${m ? m[1] : '🏷'}</i>`; }
    return '';
  }
  // плитка раздела: везде предмет на подставке — тема показана телефоном, фон — карточкой
  const cover = (k, id) => { if (k === 'skin') { const g = `ae/pv/sg-${id}.webp`; return `<span class="cvp">${has(g) ? `<span class="b">${pic('a-s', mv(g), '50% 0/cover')}</span>` : ''}<span>${art('skin', id)}</span></span>`; } if (k === 'style') return `<span class="cvs">${art('style', id)}</span>`;
    if (k === 'react') return '<span class="cvr"><b>😂</b><i>🔥</i><i>👏</i></span>'; // реакция — это ответ за столом: пузырь со смехом
    if (k === 'title') { const t = (A.TITLES.find(x => x[0] === id) || [])[1] || '🏅 Чемпион'; return `<span class="cvt"><b>👑</b><strong>${esc(A.ME().name || 'Игрок')}</strong><em>${esc(bare('title', t))}</em></span>`; } // титул — подпись под именем
    return art(k, id, k === 'dice'); };
  const pips = r => `<i class="rp rp-${r}" aria-label="${A.RAR_N[r][0]}"></i>`;
  // одна карточка на всю игру: картинка, имя и одна строка состояния.
  // o.np — без знака редкости (сетка уже разложена по редкости); o.plain — чужая вещь или витрина: без «надето»; o.cmd: 'it' — страница предмета, 'eq' — сразу надеть
  const ONW = { pet: 'С тобой', dice: 'В игре', skin: 'Включена' };
  function state(it, o) {
    const on = !o.plain && it.open && isOn(it.k, it.id);
    if (on) return [' on', `<em class="cst on">${ico('check')}${ONW[it.k] || 'Надето'}</em>`, 'сейчас используется'];
    if (it.temp) return ['', `<em class="cst tm">${ico('clock')}До полуночи</em>`, 'открыто до полуночи'];
    if (it.open && !o.cat) return ['', '', 'получено'];
    if (o.plain && o.cat) return ['', `<em class="cst">${CAT(it.k)[1]}</em>`, ''];
    if (o.price) return ['', `<em class="cst pr${o.sh >= it.cost ? ' ok' : ''}">${it.cost}<i class="i-sh"></i></em>`, `цена ${it.cost}`];
    const v = !it.chest && !it.hid && it.c && o.u ? Math.min(o.u[it.c[0]] | 0, it.c[1]) : 0;
    if (v) return ['', `<em class="cst pg"><span class="pb" style="--w:${v / it.c[1] * 100}%"></span>${v}/${it.c[1]}</em>`, `прогресс ${v} из ${it.c[1]}`];
    return ['', `<em class="cst">${ico('lock')}${it.k === 'pet' ? it.id === A.NY_PET ? 'В календаре' : 'В яйце' : it.chest ? 'В сундуке' : it.hid ? 'Секрет' : 'Задание'}</em>`, 'не получено'];
  }
  function card(it, o = {}) {
    const [cl, st, say] = state(it, o);
    return `<button type="button" class="ci k-${it.k} r-${it.r}${it.open ? '' : ' lk'}${cl}${it.hid ? ' hid' : ''}" data-c="${o.cmd || 'it'}:${it.k}:${it.id}" aria-label="${esc((it.hid ? 'Не открыто' : it.name) + ', ' + rname(it.k, it.r).toLowerCase() + ', ' + say)}">
      <span class="cia">${it.hid && it.k !== 'pet' ? '<i class="a-e">?</i>' : art(it.k, it.id, (it.r === 'l' || it.r === 'e') && it.k === 'dice')}</span>${it.fresh ? '<em class="ct n">Новое</em>' : ''}
      <span class="cib"><span class="cin">${esc(nice(it))}</span>${o.np ? '' : pips(it.r)}${st}</span></button>`;
  }

  /* ---------- окно «Коллекция» ---------- */
  let cat = '', F = { own: '', rar: '', sort: 'r' }, fOpen = false;
  const bar = (a, b, cls = '') => `<span class="pb ${cls}" style="--w:${b ? a / b * 100 : 0}%"></span>`;
  function badge(S) {
    const s = S || stat(), t = `${s.a} из ${s.b}`; $('#collCnt') && ($('#collCnt').textContent = ''); if ($('#setColl')) $('#setColl').textContent = t; if ($('#profDice')) $('#profDice').textContent = `${s.a}/${s.b}`;
    const b = $('#clB'); if (b) { b.hidden = !s.nw; b.textContent = s.nw; }
  }
  // что ближе всего к открытию — настоящие счётчики игрока
  function near(u) {
    const out = [], was = new Set();
    CATS.forEach(([k]) => k !== 'pet' && items(k, u).forEach(x => { if (x.open || x.chest || !x.c || x.hid || /^(sz_|nyd|lb|flw|m_)/.test(x.c[0])) return; const h = u[x.c[0]] | 0; if (h) out.push([h / x.c[1], x, h]); }));
    return out.sort((a, b) => b[0] - a[0] || RN[b[1].r] - RN[a[1].r]).filter(([, x]) => !was.has(x.c[0]) && was.add(x.c[0])).slice(0, 3);
  }
  function hub(s, u) {
    const fr = CATS.flatMap(([k]) => s.by[k].L.filter(x => x.fresh)).sort((a, b) => b.at - a.at).slice(0, 12), nr = near(u), q = A.questInfo(u), so = A.SECRET.filter(x => u['m_' + x[0]] | 0).length;
    const best = k => { const L = s.by[k].L, on = L.find(x => x.open && isOn(k, x.id)), o = L.filter(x => x.has).sort((a, b) => RN[b.r] - RN[a.r]); return on || o[0] || L[0]; };
    const P = pct(s.a, s.b);
    return `<div class="chub"><div class="cov"><div class="cring" style="--p:${P}"><b>${P}<small>%</small></b></div><div class="cot"><b class="cbig">${s.a}<small> из ${s.b}</small></b><span>${s.a === s.b ? 'Собрано всё!' : `Осталось ${s.b - s.a} ${few(s.b - s.a, 'предмет', 'предмета', 'предметов')}`}</span></div>
        <ul class="crl">${RO.map(r => { const [a, b] = s.rar[r]; return `<li class="r-${r}"><b>${a}<small>/${b}</small></b>${bar(a, b)}<span>${{ l: 'Легенды', e: 'Эпик', r: 'Редкие', c: 'Обычные' }[r]}</span></li>`; }).join('')}</ul></div>
      ${fr.length ? `<div class="chd"><b>Новое</b><button type="button" data-c="seenall">Всё видел</button></div><div class="crow">${fr.map(x => card(x)).join('')}</div>` : ''}
      <div class="ccats">${CATS.map(([k, n]) => { const x = s.by[k], b = best(k), all = x.a === x.b; return `<button type="button" class="cc k-${k}${all ? ' full' : ''}${b.open ? '' : ' hid'}" data-c="cat:${k}"><span class="cca">${cover(k, b.id)}</span><span class="ccn"><b>${n}</b><small>${all ? ico('check') + 'Собрано' : `<i>${x.a}</i>/${x.b}`}</small></span>${bar(x.a, x.b)}${x.f ? `<em class="ct n">+${x.f}</em>` : ''}</button>`; }).join('')}</div>
      ${nr.length ? `<div class="chd"><b>Почти твоё</b></div><div class="cnear">${nr.map(([, x, h]) => `<button type="button" class="cnr r-${x.r}" data-c="it:${x.k}:${x.id}"><span class="cia k-${x.k}">${art(x.k, x.id)}</span><span><b>${esc(bare(x.k, x.name))}</b><small>${esc(A.NEED[x.c[0]])}</small>${bar(h, x.c[1])}</span><em>${h}/${x.c[1]}</em></button>`).join('')}</div>` : ''}
      <button type="button" class="cln" data-c="cat:quest">${ico('trophy')}<span><b>Достижения</b><small>Награды за партии, победы и серии</small></span><em>${q.done + so}/${q.total + A.SECRET.length}</em>${ico('right')}</button>${dev()}</div>`;
  }
  const dev = () => ENV.test ? `<details class="devd" id="collDevW"><summary>🧪 Панель теста</summary><div id="collDev">${A.devPanel()}</div></details>` : '';
  const SORT = { r: 'По редкости', n: 'Сначала новые', a: 'По имени' };
  function list(k, u) {
    let L = items(k, u); if (F.own === '1') L = L.filter(x => x.open); else if (F.own === '0') L = L.filter(x => !x.open); if (F.rar) L = L.filter(x => x.r === F.rar);
    const o = (a, b) => (b.open - a.open) || a.i - b.i;
    return F.sort === 'a' ? L.sort((a, b) => a.hid - b.hid || a.name.replace(/^\S+ (?=\S)/, k === 'title' ? '' : '$&').localeCompare(b.name.replace(/^\S+ (?=\S)/, k === 'title' ? '' : '$&'), 'ru')) : F.sort === 'n' ? L.sort((a, b) => b.at - a.at || o(a, b)) : L.sort((a, b) => RN[b.r] - RN[a.r] || o(a, b));
  }
  // шапка раздела: назад, название, счёт. Вкладки — двумя страницами по целым ячейкам, названия не режутся
  const NAV = [CATS.slice(0, 5), [...CATS.slice(5), ['quest', 'Достижения', 'trophy']]];
  const pageOf = c => NAV[0].some(x => x[0] === c) ? 0 : 1;
  const head = (n, a, b, un = '') => `<div class="chdr" id="cRail"><button type="button" class="cbk" data-c="hub" aria-label="Вся коллекция">${ico('left')}</button><div class="cgt"><h3>${n}</h3><span>${a} из ${b}<b>${pct(a, b)}%</b></span></div></div>${bar(a, b, a === b ? 'full' : '')}`;
  const tabs = s => `<nav class="ctw" aria-label="Разделы коллекции"><div class="cts">${NAV.map(P => `<div class="ctp" style="--n:${P.length}">${P.map(([k, n, ic]) => `<button type="button" class="${cat === k ? 'on' : ''}"${cat === k ? ' aria-current="page"' : ''} data-c="cat:${k}">${ico(ic)}<span>${TAB1[k] || n}</span>${s.by[k] && s.by[k].f ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>`).join('')}</div><button type="button" class="cdt" data-c="page" aria-label="Другие разделы"><i></i><i></i></button></nav>`;
  const RCH = r => A.RAR_PL[r];
  function filters(x, n) {
    const h = x.L.filter(i => i.open).length, act = (F.rar ? 1 : 0) + (F.sort !== 'r' ? 1 : 0);
    return `<div class="cfl"><div class="seg">${[['', 'Все', x.b], ['1', 'Получено', h], ['0', 'Осталось', x.b - h]].map(([v, t, c]) => `<button type="button" class="${F.own === v ? 'on' : ''}" aria-pressed="${F.own === v}" data-c="own:${v}">${t}<small>${c}</small></button>`).join('')}</div><button type="button" class="cfb${fOpen ? ' on' : ''}" data-c="flt" aria-expanded="${fOpen}" aria-label="Фильтр и порядок">${ico('sliders')}${act ? `<b>${act}</b>` : ''}</button></div>
      ${fOpen ? `<div class="cfp"><b>Редкость</b><div class="cch"><button type="button" class="${F.rar ? '' : 'on'}" data-c="rar:">Любая</button>${RO.filter(r => n[r]).map(r => `<button type="button" class="r-${r}${F.rar === r ? ' on' : ''}" data-c="rar:${r}">${pips(r)}${RCH(r)}</button>`).join('')}</div><b>Порядок</b><div class="cch">${Object.entries(SORT).map(([k, t]) => `<button type="button" class="${F.sort === k ? 'on' : ''}" data-c="sort:${k}">${t}</button>`).join('')}</div></div>`
      : act ? `<div class="cch act">${F.rar ? `<button type="button" class="r-${F.rar} on" data-c="rar:" aria-label="Убрать фильтр: ${RCH(F.rar)}">${pips(F.rar)}${RCH(F.rar)}${ico('x')}</button>` : ''}${F.sort !== 'r' ? `<button type="button" class="on" data-c="sort:r" aria-label="Вернуть порядок по редкости">${SORT[F.sort]}${ico('x')}</button>` : ''}</div>` : ''}`;
  }
  function gal(s, u) {
    const x = s.by[cat], c = CAT(cat), L = list(cat, u), n = { l: 0, e: 0, r: 0, c: 0 }; x.L.forEach(i => n[i.r]++);
    const grid = (G, r, np) => `<div class="cg k-${cat} g-${r}">${G.map(i => card(i, { u, np })).join('')}</div>`;
    const body = !L.length ? `<div class="cemp"><p>${F.own === '1' ? 'Здесь пока пусто. Предметы выпадают из сундуков и открываются за достижения.' : F.own === '0' && !F.rar ? 'В этом разделе собрано всё!' : 'Таких предметов нет.'}</p><button type="button" class="btn ghost" data-c="clr">Показать все</button></div>`
      : F.sort === 'r' ? RO.map(r => { const G = L.filter(i => i.r === r); return G.length ? `<h3 class="cgh r-${r}">${pips(r)}${A.RAR_PL[r]}<em>${x.L.filter(i => i.r === r && i.has).length} из ${n[r]}</em></h3>${grid(G, r, 1)}` : ''; }).join('') : grid(L, 'm');
    return head(c[1], x.a, x.b) + tabs(s) + (cat === 'pet' ? pets(u) + '<div class="chd"><b>Все питомцы</b></div>' : '') + filters(x, n) + body;
  }
  // достижения: ступени наград и секретные
  function quest(s, u) {
    const q = A.questInfo(u), so = A.SECRET.filter(x => u['m_' + x[0]] | 0).length;
    return `${head('Достижения', q.done + so, q.total + A.SECRET.length)}${tabs(s)}
      <div class="qlist" id="questList">${q.list.map(x => `<div class="qst${x.done ? ' done' : ''}"><i>${x.ic}</i><span><b>${esc(x.name)}</b><small>${x.done ? 'Все награды получены' : `${A.NEED[x.k]}: ${x.v} из ${x.next}`}</small>${x.done ? '' : `<em style="--w:${Math.min(100, x.v / x.next * 100)}%"></em>`}<span class="qrw">${x.tiers.map(t => `<s class="${t.ok ? 'ok' : ''}" title="${esc(t.label)}">${t.ok ? '✓' : t.n + ' ·'} ${esc(t.name)}</s>`).join('')}</span></span></div>`).join('')}</div>
      <div class="chd"><b>Секретные</b><small>${so} из ${A.SECRET.length}</small></div><div class="secg">${A.SECRET.map(x => (u['m_' + x[0]] | 0) ? `<div class="sec on"><i>${x[1]}</i><b>${esc(x[2])}</b><small>${esc(x[3])}</small></div>` : '<div class="sec"><i>?</i><b>Секрет</b><small>Найди сам</small></div>').join('')}</div>`;
  }
  /* ---------- питомцы: яйцо греется, активный — живая 3D-модель ---------- */
  const eggArt = (k, cls = '') => { const f = `ae/pv/it-egg-${k}.webp`; return has(f) ? img('eg ' + cls, mv(f)) : `<i class="eg ${cls}">🥚</i>`; };
  function eggBox(u) {
    const ne = A.eggs(u); if (!ne) return `<div class="ebx no">${eggArt('w')}<span><b>Яйца пока нет</b><small>${A.eggCan(u) ? 'Яйца лежат в сундуках: чем лучше сундук, тем чаще. За 15 сундуков — точно' : 'Все питомцы из яиц уже с тобой!'}</small></span></div>`;
    const t = A.eggAt(), k = A.eggCur(u), E = A.EGG_T[k], p = Math.min(100, Math.max(0, 100 - (t - Date.now()) / (E[4] * A.EGG_H) * 100)), wm = A.invGet().warm | 0, st = p > 85 ? 3 : p > 50 ? 2 : p > 20 ? 1 : 0;
    const q = ['l', 'r', 'w'].flatMap(x => Array(Math.max(0, A.eggsOf(x, u) - (x === k ? 1 : 0))).fill(x));
    return `<div class="ebx eg-${k}" data-st="${st}"><span class="ebi">${eggArt(k)}<i class="ecr"></i></span><span><b>${E[3]}</b><small>Внутри ${A.RAR_NM[E[2]]} питомец. Партия ускоряет на час</small><span class="pb" id="eggPb" style="--w:${p}%"></span><strong id="eggT">${A.eggLeftTxt()}</strong></span>
      ${wm ? `<button type="button" class="btn go eggw" data-iuse="warm">Погреть: −${A.EGG_WARM_H} ч <b>×${wm}</b></button>` : ''}${q.length ? `<div class="eq"><small>Ждут очереди</small>${q.slice(0, 6).map(x => eggArt(x, 'sm')).join('')}${q.length > 6 ? `<small>+${q.length - 6}</small>` : ''}</div>` : ''}</div>`;
  }
  function petInfo(id, u) {
    const x = A.petOf(id), L = A.petLv(id, u), xp = A.petXp(id, u), T = A.petTricks(x[3]), P = A.PLV, w = L < 5 ? (xp - P[L - 1]) / (P[L] - P[L - 1]) * 100 : 100;
    return `<div class="plx"><b>Уровень ${L}</b><small>${L < 5 ? `ещё ${P[L] - xp} ${few(P[L] - xp, 'партия', 'партии', 'партий')} вместе до ${L + 1}-го` : 'максимум — легенда'}</small>${`<span class="pb" style="--w:${w}%"></span>`}</div>${L < 5 ? `<p class="plt">Дальше: ${A.PLV_PERK[L]}${T[L] ? ' и новый трюк' : ''}</p>` : ''}${T.length ? `<div class="ptrk">${T.map((t, i) => `<button type="button" data-ptrk="${t}" data-l="${i + 1}" class="${i < L ? '' : 'lock'}">${A.trickName(t)}${i < L ? '' : ` <small>ур. ${i + 1}</small>`}</button>`).join('')}</div>` : ''}`;
  }
  function pets(u) {
    const m = A.myPet(), x = m && A.petOf(m), r = m ? A.rarOf('pet', m) : 'c', L = m ? A.petLv(m, u) : 0, xp = m ? A.petXp(m, u) : 0, P = A.PLV, lf = L < 5 ? P[L] - xp : 0;
    return `<div class="pshow r-${r}${m ? '' : ' no'}">${m ? `<span class="pstage" id="plvPet"></span><button type="button" class="psi" data-c="it:pet:${m}"><span class="rl">${pips(r)}${rname('pet', r)}</span><b>${esc(x[2])}</b><span class="psl"><strong>Уровень ${L}</strong><small>${L < 5 ? `ещё ${lf} ${few(lf, 'партия', 'партии', 'партий')}` : 'максимум'}</small><span class="pb" style="--w:${L < 5 ? (xp - P[L - 1]) / (P[L] - P[L - 1]) * 100 : 100}%"></span></span><span class="psg">Рассмотреть${ico('right')}</span></button>` : `<div class="psi one"><b>Питомца с тобой нет</b><small>${A.PETS.some(p => A.petOwn(p[0], u)) ? 'Выбери любого ниже — он поселится на главной и будет болеть за тебя' : 'Он вылупится из яйца. Яйца лежат в сундуках'}</small></div>`}</div>
      <div class="chd"><b>Инкубатор</b>${A.eggs(u) > 1 ? `<small>Яиц: ${A.eggs(u)}</small>` : ''}</div>${eggBox(u)}`;
  }
  let eggTm = 0;
  function tickEgg() { clearInterval(eggTm); if (!$('#eggT')) return; eggTm = setInterval(() => { const e = $('#eggT'); if (!e || !e.offsetParent) { clearInterval(eggTm); return; } const v = A.eggs() ? A.eggLeftTxt() : ''; if (e.textContent !== v) { e.textContent = v; } }, 5000); }
  function render() {
    const S = stat(), ov = $('#collOv'); badge(S); if (!ov.classList.contains('show')) { A.petCard(); return; }
    const u = A.unl(), rl = $('#collBody .cts'), rx = rl ? rl.scrollLeft : 0, box = $('#collBody'), was = box.dataset.cat, live = cat === 'pet' && was === 'pet' && $('#plvPet');
    ov.dataset.cat = cat || 'hub'; box.dataset.cat = cat; if (live) live.remove(); // 3D-сцену переносим, а не создаём заново
    box.innerHTML = cat ? cat === 'quest' ? quest(S, u) : gal(S, u) : hub(S, u);
    const r2 = $('#collBody .cts'); if (r2) { r2.scrollLeft = was === cat ? rx : pageOf(cat) * r2.clientWidth; const f = () => { r2.parentNode.dataset.p = r2.scrollLeft > r2.clientWidth / 2 ? 1 : 0; }; f(); r2.addEventListener('scroll', f, { passive: true }); }
    A.petCard(); tickEgg();
  }
  const top = () => { $('#collOv .sheet').scrollTop = 0; };
  function leave() { if (cat && cat !== 'quest') seen(k => k.startsWith(cat + ':')); }
  function go(c) { leave(); if (c !== cat) { F = { own: '', rar: '', sort: F.sort }; fOpen = false; } cat = c; render(); top(); }
  const TAB = { prof: 'pet', frame: 'frame', chests: '' };
  function open(tab) { if (!A.featGate('coll')) return; const c = tab == null ? '' : TAB[tab] ?? tab; if (c !== cat) F = { own: '', rar: '', sort: F.sort }; cat = c === 'quest' || CAT(c) ? c : ''; $('#collOv').classList.add('show'); render(); top(); }

  /* ---------- страница предмета ---------- */
  let cur = null, around = [], sure = false;
  // образец профиля: твой аватар, фон, обводка и титул, один из них — примеряемый
  const mini = (o = {}) => { const me = A.ME(), st = o.style || A.myStyle(), fr = o.frame || A.myFrame(), tt = o.title ? (A.TITLES.find(x => x[0] === o.title) || [])[1] : A.myTitle(); return `<div class="pmi">${art('style', st, 1)}<span class="pmv">${o.ava ? `<span class="avfr" data-fr="${fr || ''}"><span class="av noav">${art('ava', o.ava)}</span></span>` : A.avFrame(A.avHtml(me.av, me.name || '?', 'av'), fr)}</span><b>${esc(me.name || 'Игрок')}</b>${tt ? `<em>${esc(tt)}</em>` : ''}</div>`; };
  const FACE = n => `${(n - 1) % 3 * 50}% ${n > 3 ? 100 : 0}%`;
  function rollDice() {
    const st = $('#itemBody .ist'); if (!st || !cur || cur.k !== 'dice') return; let d = st.querySelector('.drow'); const nw = !d;
    if (nw) { d = document.createElement('div'); d.className = 'drow'; d.style.setProperty('--dtex', `url("${A.diceUrl(cur.id)}")`); d.innerHTML = Array(5).fill(A.cubeHTML()).join(''); st.querySelector('.isa').append(d); st.classList.add('rl5'); }
    const c = [...d.children]; if (nw) c.forEach((x, i) => A.setCube(x, 1 + i, false)); void d.offsetWidth; c.forEach((x, i) => setTimeout(() => A.setCube(x, 1 + Math.floor(Math.random() * 6), true), nw ? 60 + i * 40 : i * 40)); A.rattle();
  }
  function stage(it) {
    if (it.k === 'pet') return `<span class="pstage" id="itPet" data-id="${it.id}"></span>`; if (it.hid) return '<i class="a-e">?</i>';
    if (it.k === 'skin') { const f = `ae/pv/sg-${it.id}.webp`; return `<span class="iph">${art('skin', it.id, 1)}</span>${has(f) ? `<span class="iph g">${pic('a-s', mv(f), '50% 0/cover')}</span>` : ''}`; }
    if (it.k === 'title') return mini({ title: it.id }); if (it.k === 'style') return art('style', it.id, 1) + mini({ style: it.id }).replace(/<i class="a-s[^>]*><\/i>/, '');
    return art(it.k, it.id, 1);
  }
  // своё для каждого раздела — под названием
  function extra(it, u) {
    if (it.k === 'pet') return it.open ? petInfo(it.id, u) : '';
    if (it.k === 'dice' && A.DTEX.includes(it.id)) return `<div class="ifc" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(n => pic('', A.diceUrl(it.id), `${FACE(n)}/300% 200%`)).join('')}</div>`;
    if (it.k === 'react') return '<p class="ihow">Запускается в партии кнопкой реакций — увидят все за столом.</p>';
    return '';
  }
  const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const since = t => { const d = new Date(t); return `${d.getDate()} ${MON[d.getMonth()]}`; };
  function needHtml(it, u) {
    if (it.open) return it.temp ? '<p class="ihow">Открыто билетом до полуночи. Насовсем — ещё впереди.</p>' : '';
    if (it.k === 'pet') return it.id === A.NY_PET ? '<p class="ihow">Приходит на 7-й день новогоднего календаря.</p>' : `<div class="iget"><span>${A.chestSvg({ c: 'w', r: 's', l: 'g' }[it.r])}${eggArt({ c: 'w', r: 'r', l: 'l' }[it.r])}</span><p>Вылупляется из ${{ c: 'обычного', r: 'редкого', l: 'легендарного' }[it.r]} яйца. Такое лежит в ${{ c: 'деревянном', r: 'серебряном', l: 'золотом' }[it.r]} сундуке.</p></div>`;
    if (it.chest) { const T = ['w', 's', 'g'].filter(t => A.CHEST[t][2][it.r]); return `<div class="iget"><span>${T.map(t => A.chestSvg(t)).join('')}</span><p>Лежит в ${T.map(t => ({ w: 'деревянном', s: 'серебряном', g: 'золотом' })[t]).join(', ').replace(/, (?=[^,]*$)/, ' и ')} сундуке. Или открой сразу за осколки.</p></div>`; }
    const h = Math.min(u[it.c[0]] | 0, it.c[1]); return `<div class="ineed"><span>${esc(it.id.startsWith('m_') ? 'Секретная ачивка — найди сам' : A.NEED[it.c[0]])}</span><b>${h} из ${it.c[1]}</b>${bar(h, it.c[1])}</div>`;
  }
  const NOOFF = ['dice', 'skin', 'react', 'ava'];
  function btns(it, u) {
    const on = it.open && isOn(it.k, it.id), n = A.shards(u);
    if (it.k === 'react') return it.open ? `<button type="button" class="btn" data-c="play">${ico('play')}Посмотреть</button>` : buy(it, n);
    if (!it.open) return buy(it, n);
    return on ? (NOOFF.includes(it.k) || it.id === 'base' ? `<div class="ion">${ico('check')}${it.k === 'ava' ? 'Стоит на аватарке' : 'Используется сейчас'}</div>` : `<div class="ion">${ico('check')}${it.k === 'pet' ? 'Сейчас с тобой' : 'Надето'}</div><button type="button" class="btn ghost" data-c="off">${it.k === 'pet' ? 'Оставить дома' : 'Снять'}</button>`)
      : `<button type="button" class="btn" data-c="use">${it.k === 'pet' ? 'Взять с собой' : it.k === 'ava' ? 'Поставить на аватарку' : it.k === 'dice' || it.k === 'skin' ? 'Использовать' : 'Надеть'}</button>`;
  }
  const buy = (it, n) => !it.chest ? '' : n >= it.cost ? `<button type="button" class="btn ibuy${sure ? ' sure' : ''}" data-shop="${it.k}:${it.id}"${sure ? ' data-sure="1"' : ''}>${sure ? `Точно открыть? Останется ${n - it.cost}` : 'Открыть за ' + it.cost}<i class="i-sh"></i></button>` : `<div class="ilow"><span>Нужно ${it.cost}<i class="i-sh"></i>, у тебя ${n}</span>${bar(n, it.cost)}</div><button type="button" class="btn ghost" data-act="chests">К сундукам</button>`;
  const fav = () => (cfg.fav || []).filter(x => { const [k, id] = x.split(':'), it = CAT(k) && item(k, id); return it && it.has; });
  function drawItem() {
    const u = A.unl(), it = item(cur.k, cur.id, u); if (!it) return; const c = CAT(it.k), all = items(it.k, u), i = around.indexOf(it.k + ':' + it.id), st3 = it.k === 'pet', isF = fav().includes(it.k + ':' + it.id);
    const keep = st3 && $('#itPet') && $('#itPet').dataset.id === it.id && $('#itPet'); if (keep) keep.remove();
    $('#itemOv .sheet').className = `sheet ish r-${it.r}${it.open ? '' : ' lk'}`;
    $('#itemBody').innerHTML = `<div class="ist k-${it.k}"><span class="isb"></span><div class="isa">${stage(it)}</div>
        ${around.length > 1 ? `<button type="button" class="inx l" data-c="nx:-1" aria-label="Предыдущий"${i > 0 ? '' : ' disabled'}>${ico('left')}</button><button type="button" class="inx r" data-c="nx:1" aria-label="Следующий"${i < around.length - 1 ? '' : ' disabled'}>${ico('right')}</button>` : ''}
        ${it.has ? `<button type="button" class="ifv${isF ? ' on' : ''}" data-c="fav" aria-pressed="${isF}" aria-label="${isF ? 'Убрать с витрины профиля' : 'На витрину профиля'}">${ico('star')}</button>` : ''}${it.k === 'dice' && A.DTEX.includes(it.id) ? `<button type="button" class="itry" data-c="roll">${ico('dice')}Бросить</button>` : ''}</div>
      <div class="itx"><span class="rl">${pips(it.r)}${rname(it.k, it.r)}</span><h2>${esc(it.hid ? (st3 ? 'Кто там?' : '???') : bare(it.k, it.name))}</h2>
        <div class="ich"><span class="${it.has ? 'ok' : ''}">${it.has ? ico('check') + (it.at ? 'Твоё с ' + since(it.at) : 'В коллекции') : it.temp ? ico('clock') + 'До полуночи' : ico('lock') + 'Не получено'}</span><button type="button" data-c="tocat:${it.k}">${ico(c[2])}${c[1]}: ${all.filter(x => x.has).length} из ${all.length}</button></div></div>
      ${needHtml(it, u)}${extra(it, u)}<div class="ibt">${btns(it, u)}</div>${ENV.test && !it.has ? '<button type="button" class="lnk idv" data-c="dev">🧪 Открыть для теста</button>' : ''}`;
    if (st3) { if (keep) $('#itPet').replaceWith(keep); A.petStage('item', $('#itPet'), it.id); const s = A.PST.item; if (s) { s.lv = A.petLv(it.id, u); s.turn = s.turn || 0; } } else dropPet();
    A.aeHydrate($('#itemBody'));
  }
  function dropPet() { if (A.PST.item) { A.PST.item.dispose(); delete A.PST.item; } }
  function openItem(k, id, L) {
    cur = { k, id }; sure = false; around = L || [k + ':' + id]; seen(x => x === k + ':' + id);
    if (A.PST.card && k === 'pet') { A.PST.card.dispose(); delete A.PST.card; } // одна 3D-сцена за раз
    $('#itemOv').classList.add('show'); drawItem(); $('#itemOv .sheet').scrollTop = 0;
  }
  function closeItem() { dropPet(); cur = null; if ($('#collOv').classList.contains('show')) render(); if ($('#invOv').classList.contains('show')) renderBag(); }
  function step(d) { const i = around.indexOf(cur.k + ':' + cur.id) + d; if (i < 0 || i >= around.length) return; const [k, id] = around[i].split(':'); if (A.PST.item) A.PST.item.turn = 0; cur = { k, id }; sure = false; seen(x => x === k + ':' + id); drawItem(); const a = $('#itemBody .isa'); if (a && a.animate) a.animate([{ transform: `translateX(${d * 36}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' }); A.ui('tab'); }
  // вертим питомца пальцем, остальное листаем
  { let g = null; const ov = $('#itemOv');
    ov.addEventListener('pointerdown', e => { if (e.target.closest('.ist') && !e.target.closest('button')) g = { x: e.clientX, y: e.clientY, t: A.PST.item ? A.PST.item.turn || 0 : 0 }; });
    ov.addEventListener('pointermove', e => { if (g && cur && cur.k === 'pet' && A.PST.item) { A.PST.item.turn = g.t + (e.clientX - g.x) * .012; A.PST.item.dirty = true; } });
    const up = e => { if (!g || !cur) { g = null; return; } const dx = e.clientX - g.x, dy = e.clientY - g.y, tap = Math.hypot(dx, dy) < 8; g = null; if (cur.k === 'pet') { if (tap && e.type === 'pointerup' && A.PST.item) A.petPat('item', cur.id); return; } if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1); else if (tap && cur.k === 'react' && e.type === 'pointerup') { const it = item('react', cur.id); if (it && it.open) A.playAnim(it.i); } };
    ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up); }

  /* ---------- рюкзак ---------- */
  let slot = '';
  const SLOTS = [['dice', 'Кубики'], ['skin', 'Тема'], ['pet', 'Питомец'], ['style', 'Фон'], ['frame', 'Обводка'], ['title', 'Титул'], ['ava', 'Аватарка'], ['emo', 'Эмодзи']];
  const onOf = (k, u) => items(k, u).find(x => x.open && isOn(k, x.id));
  const itArt = k => { const f = `ae/pv/it-${k}.webp`; return has(f) ? img('', mv(f)) : `<i class="a-e">${(A.INV.find(x => x[0] === k) || [])[1] || ''}</i>`; };
  function bagSlot(u) {
    const [k, n] = SLOTS.find(x => x[0] === slot), hd = `<div class="chd bk"><button type="button" class="cbk" data-c="slot:" aria-label="Назад">${ico('left')}</button><b>${n}</b>${k === 'emo' ? `<small id="emoCnt">${cfg.emo.length} из ${A.EMO_MAX}</small>` : ''}</div>`;
    if (k === 'emo') return hd + `<p class="csn">Выбери до ${A.EMO_MAX} — только они будут под кнопкой реакций в игре.</p><div class="emos" id="emoPick">${A.EMO.map((e, i) => A.STK.includes(i) ? '' : `<button type="button" data-pick="${i}" class="${cfg.emo.includes(i) ? 'on' : ''}" aria-label="${A.emoName(e)}">${A.emoHtml(e)}</button>`).join('')}</div>`;
    const L = items(k, u).filter(x => x.open).sort((a, b) => RN[b.r] - RN[a.r] || a.i - b.i), all = items(k, u).length;
    const off = { skin: ['auto', 'Авто: как в телефоне', cfg.skin === 'auto'], pet: ['', 'Без питомца', !A.myPet()], frame: ['none', 'Без обводки', !A.myFrame()], title: ['none', 'Без титула', !A.myTitle()] }[k];
    return hd + (off ? `<button type="button" class="coff${off[2] ? ' on' : ''}" data-c="eq:${k}:${off[0]}">${off[1]}${off[2] ? ico('check') : ''}</button>` : k === 'ava' ? '<button type="button" class="coff" data-act="avOpen">Фото или обычный эмодзи' + ico('right') + '</button>' : '')
      + (L.length ? `<div class="cg k-${k}">${L.map(x => card(x, { cmd: 'eq' })).join('')}</div>` : '<p class="cemp">Пока ничего нет</p>') + (L.length < all ? `<button type="button" class="cln" data-c="tocat:${k}">${ico('cards')}<span><b>Ещё ${all - L.length} в коллекции</b><small>Посмотри, как их получить</small></span>${ico('right')}</button>` : '');
  }
  const slotBtns = (S, u) => { const av = A.ME().av; return S.map(([k, n], i) => { const x = k === 'emo' ? null : onOf(k, u), a = k === 'emo' ? `<i class="a-m">${cfg.emo.slice(0, 4).map(i => `<b>${A.emoHtml(A.EMO[i])}</b>`).join('')}</i>` : k === 'skin' && cfg.skin === 'auto' ? '<i class="a-au"></i>' : x ? art(k, x.id, k === 'dice') : k === 'ava' ? A.avHtml(av, A.ME().name, 'av') : `<i class="a-0">${ico(CAT(k)[2])}</i>`;
        return `<button type="button" class="bs k-${k}${x ? ' r-' + x.r : ' no'}" data-c="slot:${k}"><span class="cia">${a}</span><span class="bn"><b>${n}</b><small>${k === 'emo' ? `${cfg.emo.length} из ${A.EMO_MAX}` : x ? esc(bare(k, x.name)) : k === 'skin' ? 'Авто' : k === 'ava' ? av ? 'Своя' : 'Буква имени' : 'Не выбрано'}</small></span></button>`; }).join(''); };
  const slots = (ks, u) => `<div class="bsl edsl">${slotBtns(ks.map(k => SLOTS.find(x => x[0] === k)), u)}</div>`;
  function renderBag() {
    const u = A.unl(), box = $('#invList'), pick = A.invPick(); if (!$('#invOv').classList.contains('show')) return; $('#invOv').dataset.v = pick ? 'pick' : slot || 'main';
    if (pick) { const k = pick === 'theme' ? 'skin' : 'dice', L = items(k, u).filter(x => !x.open).sort((a, b) => RN[b.r] - RN[a.r] || a.i - b.i);
      box.innerHTML = `<div class="chd bk"><button type="button" class="cbk" data-iback aria-label="Назад">${ico('left')}</button><b>${pick === 'theme' ? 'Тема на сегодня' : 'Кубики на сегодня'}</b></div><p class="csn">Выбери любые — твои до полуночи. Билет потратится.</p>` + (L.length ? `<div class="cg k-${k} tk">${L.map(x => card(x).replace(/data-c="[^"]*"/, `data-iuse="${pick}:${esc(x.id)}"`)).join('')}</div>` : '<p class="cemp">У тебя уже всё открыто</p>'); return; }
    if (slot) { box.innerHTML = bagSlot(u); return; }
    const v = A.invGet(), ch = A.chestCnt(u), I = A.INV.map(x => [...x, v[x[0]] | 0]), eg = A.eggs(u), k0 = eg ? A.eggCur(u) : '';
    // «применить сейчас» — то, у чего есть действие; «в запасе» — сработает само в нужный момент
    const auto = { freeze: 'Сработает само', reroll: 'Кнопка появится в партии', warm: eg ? '' : 'Пригодится, когда будет яйцо' }, now = I.filter(x => x[4] && !auto[x[0]]), wait = I.filter(x => x[4] && auto[x[0]]), no = I.filter(x => !x[4]);
    const row = ([k, , nm, ds, n]) => `<div class="bi${auto[k] ? ' au' : ''}" data-k="${k}"><span class="bia">${itArt(k)}<em>×${n}</em></span><span><b>${nm}</b><small>${ds}</small>${auto[k] ? `<span class="bau">${ico('clock')}${auto[k]}</span>` : ''}</span>${auto[k] ? '' : `<button type="button" class="btn go" data-iuse="${k}">${k === 'salute' ? 'Запустить' : k === 'warm' ? 'Погреть' : 'Выбрать'}</button>`}</div>`;
    box.innerHTML = `<div class="chd"><b>Надето</b><small>Нажми, чтобы сменить</small></div><div class="bsl big">${slotBtns(SLOTS, u)}</div>
      <div class="chd"><b>Применить сейчас</b></div>${now.length ? `<div class="bit">${now.map(row).join('')}</div>` : '<p class="csn">Сейчас применять нечего. Призы падают с колеса удачи, из сундуков и за серию входов.</p>'}
      ${wait.length ? `<div class="chd"><b>В запасе</b></div><div class="bit">${wait.map(row).join('')}</div>` : ''}${no.length ? `<p class="csn end">Закончились: ${no.map(x => x[2].toLowerCase()).join(', ')}</p>` : ''}
      <div class="chd"><b>Сундуки, осколки и яйца</b></div><div class="bch3">${['w', 's', 'g'].map(t => `<button type="button" class="b3${ch[t] ? ' has' : ''}" data-act="chests" data-cht="${t}">${A.chestSvg(t)}<b>${A.CHEST[t][1]}</b><small>${ch[t] ? `${ch[t]} шт.` : 'нет'}</small></button>`).join('')}</div>
      <button type="button" class="cln sh" data-act="shop"><i class="i-sh"></i><span><b>${A.shN(A.shards(u))}</b><small>Открой любой предмет из сундуков на выбор</small></span>${ico('right')}</button>
      ${eg ? `<button type="button" class="cln egl" data-c="tocat:pet">${eggArt(k0)}<span><b>${A.EGG_T[k0][3]}${eg > 1 ? ` и ещё ${eg - 1}` : ''}</b><small>Вылупится через ${A.eggLeftTxt()}</small></span>${ico('right')}</button>` : ''}`;
  }
  function openBag() { slot = ''; $('#invOv').classList.add('show'); renderBag(); $('#invOv .sheet').scrollTop = 0; }

  /* ---------- витрина и сводка: свой профиль и профиль друга ---------- */
  // любимые предметы; не выбраны — самое ценное из собранного
  function showcase(u) {
    const f = fav().map(x => x.split(':')).map(([k, id]) => item(k, id, u)); if (f.length) return { own: true, L: f.slice(0, 4) };
    const L = CATS.filter(c => !['title', 'react'].includes(c[0])).flatMap(([k]) => { const b = items(k, u).filter(x => x.has).sort((a, b) => RN[b.r] - RN[a.r] || (isOn(b.k, b.id) - isOn(a.k, a.id)) || b.at - a.at)[0]; return b ? [b] : []; }).sort((a, b) => RN[b.r] - RN[a.r]);
    return { own: false, L: L.slice(0, 4) };
  }
  const expo = L => `<div class="expo n${L.length}">${L.map((x, i) => card(x, { plain: 1, cat: !i })).join('')}</div>`;
  const sumBars = (by, cmd) => `<div class="csum">${CATS.filter(([k]) => by[k]).map(([k, n, ic]) => `<${cmd ? `button type="button" data-c="${cmd}:${k}"` : 'div'} class="csr">${ico(ic)}<span>${n}</span>${bar(by[k].a, by[k].b)}<b>${by[k].a}<small>/${by[k].b}</small></b></${cmd ? 'button' : 'div'}>`).join('')}</div>`;
  function toggleFav() {
    const key = cur.k + ':' + cur.id, f = fav(), i = f.indexOf(key); if (i >= 0) f.splice(i, 1); else { if (f.length >= 4) f.shift(); f.push(key); }
    cfg.fav = f; LS.set('cfg', cfg); A.pubSoon(); drawItem(); A.ui('select'); A.toast(i >= 0 ? 'Убрано с витрины профиля' : 'Теперь на витрине твоего профиля'); if ($('#profOv').classList.contains('show')) A.renderProfile();
  }
  function equip(k, id) {
    if (k === 'dice') A.pickDice(id); else if (k === 'skin') { cfg.skin = id; LS.set('cfg', cfg); A.applySkin(); A.renderSettings(); A.ui('select'); }
    else if (k === 'style' || k === 'title') A.pickProf(k, id); else if (k === 'frame') A.setFrame(id); else if (k === 'ava') A.setAva(id); else if (k === 'pet') A.setPet(id);
  }
  const shown = el => { const g = el.closest('.cg,.crow,.chub,.expo'), box = el.closest('#collBody,#shList,.expo') || g; return box ? [...box.querySelectorAll('[data-c^="it:"]')].map(x => x.dataset.c.slice(3)) : null; };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return; const s = b.dataset.c, p = s.indexOf(':'), cmd = p < 0 ? s : s.slice(0, p), a = p < 0 ? '' : s.slice(p + 1);
    if (cmd === 'it') { const [k, id] = a.split(':'); openItem(k, id, shown(b)); }
    else if (cmd === 'cat') { if (!$('#collOv').classList.contains('show')) open(a); else { go(a); A.ui('tab'); } }
    else if (cmd === 'tocat') { $('#invOv').classList.remove('show'); if ($('#itemOv').classList.contains('show')) { $('#itemOv').classList.remove('show'); closeItem(); } A.showTop('collOv'); if (cat !== a || !$('#collBody .cg')) open(a); }
    else if (cmd === 'hub') { go(''); A.ui('tab'); }
    else if (cmd === 'own') { F.own = a; render(); A.ui('tab'); } else if (cmd === 'rar') { F.rar = F.rar === a ? '' : a; render(); A.ui('tab'); }
    else if (cmd === 'flt') { fOpen = !fOpen; render(); A.ui('tab'); } else if (cmd === 'clr') { F = { own: '', rar: '', sort: F.sort }; render(); A.ui('tab'); }
    else if (cmd === 'page') { const r = $('#collBody .cts'); r.scrollTo({ left: r.scrollLeft > r.clientWidth / 2 ? 0 : r.clientWidth, behavior: 'smooth' }); } else if (cmd === 'roll') rollDice();
    else if (cmd === 'sort') { F.sort = a || 'r'; render(); A.ui('tab'); }
    else if (cmd === 'seenall') { seen(() => true); render(); }
    else if (cmd === 'nx') step(+a); else if (cmd === 'fav') toggleFav();
    else if (cmd === 'use') { equip(cur.k, cur.id); drawItem(); } else if (cmd === 'off') { equip(cur.k, { style: 'base', title: 'none', frame: 'none', pet: '' }[cur.k]); drawItem(); }
    else if (cmd === 'play') A.playAnim(item('react', cur.id).i);
    else if (cmd === 'dev') { const it = item(cur.k, cur.id); it.k === 'pet' ? A.gain('pet_' + it.id, { set: 1 }) : A.devOpen(it.c); drawItem(); A.devRefresh(); }
    else if (cmd === 'slot') { slot = a; if (!$('#invOv').classList.contains('show')) A.showTop('invOv'); renderBag(); $('#invOv .sheet').scrollTop = 0; A.ui('tab'); }
    else if (cmd === 'eq') { const q = a.indexOf(':'); equip(a.slice(0, q), a.slice(q + 1)); renderBag(); A.renderEdit(); }
  });
  return { slots, rname, CATS, items, item, stat, badge, card, art, pips, bar, render, open, openItem, closeItem, drawItem, renderBag, openBag, showcase, expo, bare, sumBars, got, seen, leave, equip, eggArt, vars, itArt, setSure: v => { sure = v; if (cur) drawItem(); }, get cat() { return cat; }, get cur() { return cur; }, resetSlot: () => { slot = ''; } };
}
