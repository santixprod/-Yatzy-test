/* ---------- Коллекция, страница предмета, рюкзак ----------
   Коллекция — всё, что есть в игре: полученное и ещё нет. Рюкзак — что надето и что можно применить.
   Данные только из app.js (списки предметов, прогресс, условия): здесь нет своих предметов, цен и шансов. */
import { ico } from './icons.js';
export function makeColl(A) {
  const { $, esc, LS, cfg, ENV, mv } = A;
  // [раздел, название, значок, «чего» — для «15 из 42 …», название одной штуки]
  const CATS = [['dice', 'Кубики', 'dice', 'Кубики'], ['skin', 'Темы', 'palette', 'Тема'], ['pet', 'Питомцы', 'paw', 'Питомец'], ['ava', 'Живые эмодзи', 'smile', 'Живой эмодзи'],
    ['react', 'Реакции', 'spark', 'Анимированная реакция'], ['style', 'Фоны профиля', 'image', 'Фон профиля'], ['frame', 'Обводки', 'ring', 'Обводка аватарки'], ['title', 'Титулы', 'tag', 'Титул']];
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
  const nice = it => it.hid ? '???' : it.name;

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
    if (k === 'dice') { const n = A.DTEX.indexOf(id); return big || n < 0 ? `<i class="a-d" style="background:url('${A.diceUrl(id + '-b')}') center/contain no-repeat"></i>` : A.dicePrev(id).replace('class="d3"', 'class="a-d"').replace('style="', 'style="background-image:var(--dall);background-size:600% auto;'); }
    if (k === 'skin') { const f = `ae/pv/sk-${id}.webp`, v = vars(id); return `<i class="a-s" style="background:${has(f) ? `url('${mv(f)}') 50% ${big ? '0' : '13%'}/cover` : `linear-gradient(${v['--felt']},${v['--felt2']})`}"></i>`; }
    if (k === 'pet') { const p = A.petOf(id), f = `ae/pv/pet-${p[3]}.webp`; return has(f) ? `<img class="a-p" src="${mv(f)}" alt="" loading="lazy" decoding="async">` : `<i class="a-e">${p[1]}</i>`; }
    if (k === 'style') return `<i class="a-s phero" data-ps="${id}"${big && has(`ae/bg/st-${id}.webp`) ? ` style="background-image:url('${mv(`ae/bg/st-${id}.webp`)}')"` : ''}></i>`;
    if (k === 'frame') return `<i class="a-f">${A.avFrame(big ? A.avHtml(A.ME().av, A.ME().name || '?', 'av') : `<span class="av noav">${letter()}</span>`, id)}</i>`;
    if (k === 'ava') { const a = A.AVA.find(x => x[0] === id); return `<i class="a-e"${big ? ` data-ae="${id}"` : ''}>${a ? a[1] : ''}</i>`; }
    if (k === 'react') { const a = A.ANIM.find(x => x[0] === id); return `<i class="a-e">${a ? a[2] : ''}</i>`; }
    if (k === 'title') { const t = A.TITLES.find(x => x[0] === id), m = /^(\S+) (.+)$/.exec(t ? t[1] : ''); return `<i class="a-t"><b>${m ? m[1] : '🏷'}</b><span>${esc(m ? m[2] : t ? t[1] : '')}</span></i>`; }
    return '';
  }
  const pips = r => `<i class="rp rp-${r}" aria-label="${A.RAR_N[r][0]}"></i>`;
  // одна карточка на всю игру: предмет крупно, под ним имя и редкость. mode: '' — открыть страницу предмета, 'eq' — сразу надеть
  function card(it, o = {}) {
    const on = it.open && isOn(it.k, it.id), can = !it.open && it.chest && o.sh >= it.cost;
    const tag = it.fresh ? '<em class="ct n">новое</em>' : on ? `<em class="ct o">${ico('check')}</em>` : it.temp ? '<em class="ct t">до полуночи</em>' : '';
    const pr = !it.open && !o.price && it.c && !it.chest && !it.hid && o.u ? Math.min(o.u[it.c[0]] | 0, it.c[1]) : 0;
    return `<button type="button" class="ci k-${it.k} r-${it.r}${it.open ? '' : ' lk'}${on ? ' on' : ''}${it.hid ? ' hid' : ''}" data-c="${o.cmd || 'it'}:${it.k}:${it.id}" aria-label="${esc((it.hid ? 'Не открыто' : it.name) + ', ' + rname(it.k, it.r).toLowerCase() + (on ? ', надето' : it.open ? '' : ', не получено'))}">
      <span class="cia">${it.hid && it.k !== 'pet' ? '<i class="a-e">?</i>' : art(it.k, it.id, it.r === 'l' && it.k === 'dice')}</span>${tag}${it.open ? '' : o.price ? `<em class="cpr${can ? ' ok' : ''}">${it.cost}<i class="i-sh"></i></em>` : pr ? `<em class="cpb" style="--w:${pr / it.c[1] * 100}%"></em>` : ico('lock', 'clk')}
      <span class="cin">${it.k === 'title' && !it.hid ? '' : esc(nice(it))}${pips(it.r)}</span></button>`;
  }

  /* ---------- окно «Коллекция» ---------- */
  let cat = '', F = { own: '', rar: '', sort: 'r' };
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
    return `<div class="chub"><div class="cov"><div class="cring" style="--p:${pct(s.a, s.b)}"><b>${pct(s.a, s.b)}<small>%</small></b></div><div><b class="cbig">${s.a}</b><span>из ${s.b} ${few(s.b, 'предмета', 'предметов', 'предметов')}</span></div>
        <ul class="crl">${RO.map(r => `<li class="r-${r}">${pips(r)}<span>${{ l: 'Легенды', e: 'Эпик', r: 'Редкие', c: 'Обычные' }[r]}</span><b>${s.rar[r][0]}<small>/${s.rar[r][1]}</small></b></li>`).join('')}</ul></div>
      ${fr.length ? `<div class="chd"><b>Новое</b><button type="button" data-c="seenall">Всё видел</button></div><div class="crow">${fr.map(x => card(x)).join('')}</div>` : ''}
      <div class="ccats">${CATS.map(([k, n]) => { const x = s.by[k], b = best(k); return `<button type="button" class="cc k-${k} r-${b.r}${x.f ? ' nw' : ''}${b.open ? '' : ' hid'}" data-c="cat:${k}"><span class="cca">${art(k, b.id)}</span><span class="ccn"><b>${n}</b><small>${x.a} из ${x.b}</small></span>${bar(x.a, x.b)}${x.f ? `<em class="ct n">+${x.f}</em>` : ''}</button>`; }).join('')}</div>
      ${nr.length ? `<div class="chd"><b>Почти твоё</b></div><div class="cnear">${nr.map(([, x, h]) => `<button type="button" class="cnr r-${x.r}" data-c="it:${x.k}:${x.id}"><span class="cia k-${x.k}">${art(x.k, x.id)}</span><span><b>${esc(x.name)}</b><small>${esc(A.NEED[x.c[0]])}</small>${bar(h, x.c[1])}</span><em>${h}/${x.c[1]}</em></button>`).join('')}</div>` : ''}
      <button type="button" class="cln" data-c="cat:quest">${ico('trophy')}<span><b>Достижения</b><small>Награды за партии, победы и серии</small></span><em>${q.done + so}/${q.total + A.SECRET.length}</em>${ico('right')}</button>${dev()}</div>`;
  }
  const dev = () => ENV.test ? `<details class="devd" id="collDevW"><summary>🧪 Панель теста</summary><div id="collDev">${A.devPanel()}</div></details>` : '';
  const SORT = { r: 'По редкости', n: 'Сначала новые', a: 'По имени' };
  function list(k, u) {
    let L = items(k, u); if (F.own === '1') L = L.filter(x => x.open); else if (F.own === '0') L = L.filter(x => !x.open); if (F.rar) L = L.filter(x => x.r === F.rar);
    const o = (a, b) => (b.open - a.open) || a.i - b.i;
    return F.sort === 'a' ? L.sort((a, b) => a.hid - b.hid || a.name.replace(/^\S+ (?=\S)/, k === 'title' ? '' : '$&').localeCompare(b.name.replace(/^\S+ (?=\S)/, k === 'title' ? '' : '$&'), 'ru')) : F.sort === 'n' ? L.sort((a, b) => b.at - a.at || o(a, b)) : L.sort((a, b) => RN[b.r] - RN[a.r] || o(a, b));
  }
  const rail = s => `<div class="crail" id="cRail"><button type="button" class="cbk" data-c="hub" aria-label="Все разделы">${ico('left')}</button><div class="crs">${CATS.map(([k, n, ic]) => `<button type="button" class="${cat === k ? 'on' : ''}" data-c="cat:${k}">${ico(ic)}${n}${s.by[k].f ? '<i class="dot"></i>' : ''}</button>`).join('')}<button type="button" class="${cat === 'quest' ? 'on' : ''}" data-c="cat:quest">${ico('trophy')}Достижения</button></div></div>`;
  function gal(s, u) {
    const x = s.by[cat], c = CAT(cat), L = list(cat, u), sh = A.shards(u), n = { l: 0, e: 0, r: 0, c: 0 }; x.L.forEach(i => n[i.r]++);
    const grid = G => `<div class="cg k-${cat}">${G.map(i => card(i, { u, sh })).join('')}</div>`;
    const body = !L.length ? `<p class="cemp">${F.own === '1' ? 'Здесь пока пусто. Предметы выпадают из сундуков и открываются за достижения.' : 'Ничего не нашлось — сбрось фильтры.'}</p>`
      : F.sort === 'r' ? RO.map(r => { const G = L.filter(i => i.r === r); return G.length ? `<h3 class="cgh r-${r}">${pips(r)}${A.RAR_PL[r]}<em>${x.L.filter(i => i.r === r && i.has).length} из ${n[r]}</em></h3>${grid(G)}` : ''; }).join('') : grid(L);
    return `<div class="cgt"><h3>${c[1]}</h3><span>${x.a} из ${x.b}<b>${pct(x.a, x.b)}%</b></span>${bar(x.a, x.b)}</div>${cat === 'pet' ? pets(u) : ''}
      <div class="cfl"><div class="seg">${[['', 'Все'], ['1', 'Есть'], ['0', 'Нет']].map(([v, t]) => `<button type="button" class="${F.own === v ? 'on' : ''}" data-c="own:${v}">${t}</button>`).join('')}</div>
        <div class="crf">${RO.filter(r => n[r]).map(r => `<button type="button" class="r-${r}${F.rar === r ? ' on' : ''}" data-c="rar:${r}" aria-label="${A.RAR_PL[r]}">${pips(r)}</button>`).join('')}</div><button type="button" class="cso" data-c="sort" aria-label="Порядок: ${SORT[F.sort]}">${ico('sort')}</button></div>
      ${F.rar || F.sort !== 'r' ? `<p class="csn">${SORT[F.sort]}${F.rar ? ` · только ${A.RAR_PL[F.rar].toLowerCase()}` : ''}</p>` : ''}${body}`;
  }
  // достижения: ступени наград и секретные
  function quest(u) {
    const q = A.questInfo(u), so = A.SECRET.filter(x => u['m_' + x[0]] | 0).length;
    return `<div class="cgt"><h3>Достижения</h3><span>${q.done + so} из ${q.total + A.SECRET.length}<b>${pct(q.done + so, q.total + A.SECRET.length)}%</b></span>${bar(q.done + so, q.total + A.SECRET.length)}</div>
      <div class="qlist" id="questList">${q.list.map(x => `<div class="qst${x.done ? ' done' : ''}"><i>${x.ic}</i><span><b>${esc(x.name)}</b><small>${x.done ? 'Все награды получены' : `${A.NEED[x.k]}: ${x.v} из ${x.next}`}</small>${x.done ? '' : `<em style="--w:${Math.min(100, x.v / x.next * 100)}%"></em>`}<span class="qrw">${x.tiers.map(t => `<s class="${t.ok ? 'ok' : ''}" title="${esc(t.label)}">${t.ok ? '✓' : t.n + ' ·'} ${esc(t.name)}</s>`).join('')}</span></span></div>`).join('')}</div>
      <div class="chd"><b>Секретные</b><small>${so} из ${A.SECRET.length}</small></div><div class="secg">${A.SECRET.map(x => (u['m_' + x[0]] | 0) ? `<div class="sec on"><i>${x[1]}</i><b>${esc(x[2])}</b><small>${esc(x[3])}</small></div>` : '<div class="sec"><i>?</i><b>Секрет</b><small>Найди сам</small></div>').join('')}</div>`;
  }
  /* ---------- питомцы: яйцо греется, активный — живая 3D-модель ---------- */
  const eggArt = (k, cls = '') => { const f = `ae/pv/it-egg-${k}.webp`; return has(f) ? `<img class="eg ${cls}" src="${mv(f)}" alt="">` : `<i class="eg ${cls}">🥚</i>`; };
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
    const m = A.myPet(), x = m && A.petOf(m), r = m ? A.rarOf('pet', m) : 'c';
    return `<div class="pshow r-${r}">${m ? `<span class="pstage" id="plvPet"></span><div class="psi"><span class="rl">${pips(r)}${rname('pet', r)}</span><b>${esc(x[2])}</b><small>Сейчас с тобой</small><button type="button" class="btn ghost" data-c="it:pet:${m}">Рассмотреть</button></div>` : `<div class="psi one"><b>Питомца с тобой нет</b><small>${A.PETS.some(p => A.petOwn(p[0], u)) ? 'Выбери любого ниже — он поселится на главной и будет болеть за тебя' : 'Он вылупится из яйца. Яйца лежат в сундуках'}</small></div>`}</div>${eggBox(u)}`;
  }
  let eggTm = 0;
  function tickEgg() { clearInterval(eggTm); if (!$('#eggT')) return; eggTm = setInterval(() => { const e = $('#eggT'); if (!e || !e.offsetParent) { clearInterval(eggTm); return; } const v = A.eggs() ? A.eggLeftTxt() : ''; if (e.textContent !== v) { e.textContent = v; } }, 5000); }
  function render() {
    const S = stat(), ov = $('#collOv'); badge(S); if (!ov.classList.contains('show')) { A.petCard(); return; }
    const u = A.unl(), rl = $('#cRail .crs'), rx = rl ? rl.scrollLeft : 0, box = $('#collBody'), was = box.dataset.cat, live = cat === 'pet' && was === 'pet' && $('#plvPet');
    ov.dataset.cat = cat || 'hub'; box.dataset.cat = cat; if (live) live.remove(); // 3D-сцену переносим, а не создаём заново
    box.innerHTML = cat ? rail(S) + (cat === 'quest' ? quest(u) : gal(S, u)) : hub(S, u);
    const r2 = $('#cRail .crs'); if (r2) { r2.scrollLeft = rx; if (was !== cat) { const b = r2.querySelector('.on'); if (b) r2.scrollLeft = b.offsetLeft - r2.offsetLeft - (r2.clientWidth - b.offsetWidth) / 2; } }
    A.petCard(); tickEgg();
  }
  const top = () => { $('#collOv .sheet').scrollTop = 0; };
  function leave() { if (cat && cat !== 'quest') seen(k => k.startsWith(cat + ':')); }
  function go(c) { leave(); if (c !== cat) F = { own: '', rar: '', sort: F.sort }; cat = c; render(); top(); }
  const TAB = { prof: 'pet', frame: 'frame', chests: '' };
  function open(tab) { if (!A.featGate('coll')) return; const c = tab == null ? '' : TAB[tab] ?? tab; if (c !== cat) F = { own: '', rar: '', sort: F.sort }; cat = c === 'quest' || CAT(c) ? c : ''; $('#collOv').classList.add('show'); render(); top(); }

  /* ---------- страница предмета ---------- */
  let cur = null, around = [], sure = false;
  const bg = r => `<span class="isb"></span>`;
  function needHtml(it, u) {
    if (it.open) return it.temp ? '<p class="ihow">Открыто билетом до полуночи. Насовсем — ещё впереди.</p>' : '';
    if (it.k === 'pet') return it.id === A.NY_PET ? '<p class="ihow">Приходит на 7-й день новогоднего календаря.</p>' : `<div class="ipath">${A.chestSvg({ c: 'w', r: 's', l: 'g' }[it.r])}${ico('right')}${eggArt({ c: 'w', r: 'r', l: 'l' }[it.r])}</div><p class="ihow">Вылупляется из ${{ c: 'обычного', r: 'редкого', l: 'легендарного' }[it.r]} яйца. Такое лежит в ${{ c: 'деревянном', r: 'серебряном', l: 'золотом' }[it.r]} сундуке.</p>`;
    if (it.chest) { const T = ['w', 's', 'g'].filter(t => A.CHEST[t][2][it.r]); return `<div class="ipath">${T.map(t => A.chestSvg(t)).join('')}</div><p class="ihow">Лежит в ${T.map(t => ({ w: 'деревянном', s: 'серебряном', g: 'золотом' })[t]).join(', ').replace(/, (?=[^,]*$)/, ' и ')} сундуке. Или открой сразу за осколки.</p>`; }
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
    $('#itemBody').innerHTML = `<div class="ist k-${it.k}">${bg(it.r)}<div class="isa" key="${it.id}">${st3 ? `<span class="pstage" id="itPet" data-id="${it.id}"></span>` : it.hid ? '<i class="a-e">?</i>' : it.k === 'skin' ? `<span class="iph">${art('skin', it.id, 1)}</span>` : art(it.k, it.id, 1)}</div>
        ${around.length > 1 ? `<button type="button" class="inx l" data-c="nx:-1" aria-label="Предыдущий"${i > 0 ? '' : ' disabled'}>${ico('left')}</button><button type="button" class="inx r" data-c="nx:1" aria-label="Следующий"${i < around.length - 1 ? '' : ' disabled'}>${ico('right')}</button>` : ''}
        ${it.has ? `<button type="button" class="ifv${isF ? ' on' : ''}" data-c="fav" aria-pressed="${isF}" aria-label="${isF ? 'Убрать с витрины профиля' : 'На витрину профиля'}">${ico('star')}</button>` : ''}</div>
      <div class="itx"><span class="rl">${pips(it.r)}${rname(it.k, it.r)}</span><h2>${esc(it.hid ? (st3 ? 'Кто там?' : '???') : it.k === 'title' ? it.name.replace(/^\S+ (?=\S)/, '') : it.name)}</h2><p>${c[3]} · в разделе собрано ${all.filter(x => x.has).length} из ${all.length}</p></div>
      ${needHtml(it, u)}${st3 && it.open ? petInfo(it.id, u) : ''}<div class="ibt">${btns(it, u)}</div>${ENV.test && !it.has ? '<button type="button" class="lnk idv" data-c="dev">🧪 Открыть для теста</button>' : ''}`;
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
  const itArt = k => { const f = `ae/pv/it-${k}.webp`; return has(f) ? `<img src="${mv(f)}" alt="" decoding="async">` : `<i class="a-e">${(A.INV.find(x => x[0] === k) || [])[1] || ''}</i>`; };
  function bagSlot(u) {
    const [k, n] = SLOTS.find(x => x[0] === slot), hd = `<div class="chd bk"><button type="button" class="cbk" data-c="slot:" aria-label="Назад">${ico('left')}</button><b>${n}</b>${k === 'emo' ? `<small id="emoCnt">${cfg.emo.length} из ${A.EMO_MAX}</small>` : ''}</div>`;
    if (k === 'emo') return hd + `<p class="csn">Выбери до ${A.EMO_MAX} — только они будут под кнопкой реакций в игре.</p><div class="emos" id="emoPick">${A.EMO.map((e, i) => A.STK.includes(i) ? '' : `<button type="button" data-pick="${i}" class="${cfg.emo.includes(i) ? 'on' : ''}" aria-label="${A.emoName(e)}">${A.emoHtml(e)}</button>`).join('')}</div>`;
    const L = items(k, u).filter(x => x.open).sort((a, b) => RN[b.r] - RN[a.r] || a.i - b.i), all = items(k, u).length;
    const off = { skin: ['auto', 'Авто: как в телефоне', cfg.skin === 'auto'], pet: ['', 'Без питомца', !A.myPet()], frame: ['none', 'Без обводки', !A.myFrame()], title: ['none', 'Без титула', !A.myTitle()] }[k];
    return hd + (off ? `<button type="button" class="coff${off[2] ? ' on' : ''}" data-c="eq:${k}:${off[0]}">${off[1]}${off[2] ? ico('check') : ''}</button>` : k === 'ava' ? '<button type="button" class="coff" data-act="avOpen">Фото или обычный эмодзи' + ico('right') + '</button>' : '')
      + (L.length ? `<div class="cg k-${k}">${L.map(x => card(x, { cmd: 'eq' })).join('')}</div>` : '<p class="cemp">Пока ничего нет</p>') + (L.length < all ? `<button type="button" class="cln" data-c="tocat:${k}">${ico('cards')}<span><b>Ещё ${all - L.length} в коллекции</b><small>Посмотри, как их получить</small></span>${ico('right')}</button>` : '');
  }
  const slotBtns = (S, u) => { const av = A.ME().av; return S.map(([k, n]) => { const x = k === 'emo' ? null : onOf(k, u), a = k === 'emo' ? `<i class="a-m">${cfg.emo.slice(0, 4).map(i => `<b>${A.emoHtml(A.EMO[i])}</b>`).join('')}</i>` : k === 'skin' && cfg.skin === 'auto' ? '<i class="a-au"></i>' : x ? art(k, x.id) : k === 'ava' ? A.avHtml(av, A.ME().name, 'av') : `<i class="a-0">${ico(CAT(k)[2])}</i>`;
        return `<button type="button" class="bs k-${k}${x ? ' r-' + x.r : ' no'}" data-c="slot:${k}"><span class="cia">${a}</span><span class="bn"><b>${n}</b><small>${k === 'emo' ? `${cfg.emo.length} из ${A.EMO_MAX}` : x ? esc(x.name.replace(/^\S+ (?=\S)/, k === 'title' ? '' : '$&')) : k === 'skin' ? 'Авто' : k === 'ava' ? av ? 'Своя' : 'Буква имени' : 'Не выбрано'}</small></span></button>`; }).join(''); };
  const slots = (ks, u) => `<div class="bsl edsl">${slotBtns(ks.map(k => SLOTS.find(x => x[0] === k)), u)}</div>`;
  function renderBag() {
    const u = A.unl(), box = $('#invList'), pick = A.invPick(); if (!$('#invOv').classList.contains('show')) return; $('#invOv').dataset.v = pick ? 'pick' : slot || 'main';
    if (pick) { const k = pick === 'theme' ? 'skin' : 'dice', L = items(k, u).filter(x => !x.open).sort((a, b) => RN[b.r] - RN[a.r] || a.i - b.i);
      box.innerHTML = `<div class="chd bk"><button type="button" class="cbk" data-iback aria-label="Назад">${ico('left')}</button><b>${pick === 'theme' ? 'Тема на сегодня' : 'Кубики на сегодня'}</b></div><p class="csn">Выбери любые — твои до полуночи. Билет потратится.</p>` + (L.length ? `<div class="cg k-${k} tk">${L.map(x => card(x).replace(/data-c="[^"]*"/, `data-iuse="${pick}:${esc(x.id)}"`)).join('')}</div>` : '<p class="cemp">У тебя уже всё открыто</p>'); return; }
    if (slot) { box.innerHTML = bagSlot(u); return; }
    const v = A.invGet(), ch = A.chestCnt(u), I = A.INV.map(x => [...x, v[x[0]] | 0]), yes = I.filter(x => x[4]), no = I.filter(x => !x[4]);
    const eg = A.eggs(u), k0 = eg ? A.eggCur(u) : '';
    box.innerHTML = `<div class="chd"><b>Надето</b></div><div class="bsl">${slotBtns(SLOTS, u)}</div>
      <div class="chd"><b>Можно применить</b></div>${yes.length ? `<div class="bit">${yes.map(([k, , nm, ds, n]) => `<div class="bi" data-k="${k}"><span class="bia">${itArt(k)}<em>×${n}</em></span><span><b>${nm}</b><small>${ds}</small></span>${k === 'freeze' ? '<span class="bau">Сработает само</span>' : k === 'reroll' ? '<span class="bau">Кнопка появится в партии</span>' : k === 'warm' && !eg ? '<span class="bau">Нужно яйцо</span>' : `<button type="button" class="btn go" data-iuse="${k}">${k === 'salute' ? 'Запустить' : k === 'warm' ? 'Погреть яйцо' : 'Выбрать'}</button>`}</div>`).join('')}</div>` : '<p class="cemp">Пусто. Призы падают с колеса удачи, из сундуков и за серию входов.</p>'}
      ${no.length ? `<p class="csn">Закончились: ${no.map(x => x[2].toLowerCase()).join(', ')}</p>` : ''}
      <div class="chd"><b>Открыть и потратить</b></div><div class="bch3">${['w', 's', 'g'].map(t => `<button type="button" class="b3${ch[t] ? ' has' : ''}" data-act="chests" data-cht="${t}">${A.chestSvg(t)}<b>${A.CHEST[t][1]}</b><small>${ch[t] ? `${ch[t]} шт.` : 'нет'}</small></button>`).join('')}</div>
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
  const sumBars = (by, cmd) => `<div class="csum">${CATS.filter(([k]) => by[k]).map(([k, n, ic]) => `<${cmd ? `button type="button" data-c="${cmd}:${k}"` : 'div'} class="csr">${ico(ic)}<span>${n}</span>${bar(by[k].a, by[k].b)}<b>${by[k].a}<small>/${by[k].b}</small></b></${cmd ? 'button' : 'div'}>`).join('')}</div>`;
  function toggleFav() {
    const key = cur.k + ':' + cur.id, f = fav(), i = f.indexOf(key); if (i >= 0) f.splice(i, 1); else { if (f.length >= 4) f.shift(); f.push(key); }
    cfg.fav = f; LS.set('cfg', cfg); A.pubSoon(); drawItem(); A.ui('select'); A.toast(i >= 0 ? 'Убрано с витрины профиля' : 'Теперь на витрине твоего профиля'); if ($('#profOv').classList.contains('show')) A.renderProfile();
  }
  function equip(k, id) {
    if (k === 'dice') A.pickDice(id); else if (k === 'skin') { cfg.skin = id; LS.set('cfg', cfg); A.applySkin(); A.renderSettings(); A.ui('select'); }
    else if (k === 'style' || k === 'title') A.pickProf(k, id); else if (k === 'frame') A.setFrame(id); else if (k === 'ava') A.setAva(id); else if (k === 'pet') A.setPet(id);
  }
  const shown = el => { const g = el.closest('.cg,.crow,.chub'), box = el.closest('#collBody,#shList,.pvit,.fvit') || g; return box ? [...box.querySelectorAll('[data-c^="it:"]')].map(x => x.dataset.c.slice(3)) : null; };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return; const s = b.dataset.c, p = s.indexOf(':'), cmd = p < 0 ? s : s.slice(0, p), a = p < 0 ? '' : s.slice(p + 1);
    if (cmd === 'it') { const [k, id] = a.split(':'); openItem(k, id, shown(b)); }
    else if (cmd === 'cat') { if (!$('#collOv').classList.contains('show')) open(a); else { go(a); A.ui('tab'); } }
    else if (cmd === 'tocat') { $('#invOv').classList.remove('show'); open(a); }
    else if (cmd === 'hub') { go(''); A.ui('tab'); }
    else if (cmd === 'own') { F.own = a; render(); A.ui('tab'); } else if (cmd === 'rar') { F.rar = F.rar === a ? '' : a; render(); A.ui('tab'); }
    else if (cmd === 'sort') { const K = Object.keys(SORT); F.sort = K[(K.indexOf(F.sort) + 1) % K.length]; render(); A.ui('tab'); }
    else if (cmd === 'seenall') { seen(() => true); render(); }
    else if (cmd === 'nx') step(+a); else if (cmd === 'fav') toggleFav();
    else if (cmd === 'use') { equip(cur.k, cur.id); drawItem(); } else if (cmd === 'off') { equip(cur.k, { style: 'base', title: 'none', frame: 'none', pet: '' }[cur.k]); drawItem(); }
    else if (cmd === 'play') A.playAnim(item('react', cur.id).i);
    else if (cmd === 'dev') { const it = item(cur.k, cur.id); it.k === 'pet' ? A.gain('pet_' + it.id, { set: 1 }) : A.devOpen(it.c); drawItem(); A.devRefresh(); }
    else if (cmd === 'slot') { slot = a; if (!$('#invOv').classList.contains('show')) A.showTop('invOv'); renderBag(); $('#invOv .sheet').scrollTop = 0; A.ui('tab'); }
    else if (cmd === 'eq') { const q = a.indexOf(':'); equip(a.slice(0, q), a.slice(q + 1)); renderBag(); A.renderEdit(); }
  });
  return { slots, rname, CATS, items, item, stat, badge, card, art, pips, bar, render, open, openItem, closeItem, drawItem, renderBag, openBag, showcase, sumBars, got, seen, leave, equip, eggArt, vars, itArt, setSure: v => { sure = v; if (cur) drawItem(); }, get cat() { return cat; }, get cur() { return cur; }, resetSlot: () => { slot = ''; } };
}
