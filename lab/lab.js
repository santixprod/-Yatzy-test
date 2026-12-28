// Тестер косметики: панель поверх настоящей игры (index.html?lab=1). Предметы, превью и сцены — те же функции, что в игре (их передаёт app.js).
const CSS = `
#lab{position:fixed;left:0;right:0;bottom:0;z-index:900;max-width:640px;margin:0 auto;background:#14171d;color:#eef1f6;border-radius:22px 22px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.45);padding-bottom:var(--lsb,0px);font:600 14px/1.3 Manrope,system-ui,sans-serif;transition:transform .3s cubic-bezier(.3,.8,.3,1);color-scheme:dark}
#lab.off{transform:translateY(105%)}#lab button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;border:0;background:none;padding:0;margin:0}#lab button:focus-visible,#lab textarea:focus-visible{outline:2px solid #ffd36b;outline-offset:-2px}
#lab .h{display:flex;align-items:center;gap:4px;padding:8px 8px 2px}#lab .h>button{flex:none;width:46px;height:46px;border-radius:14px;background:#242a35;font-size:23px;line-height:1}#lab .h>div{flex:1;min-width:0;padding:0 8px}
#lab .h b{display:block;font-size:17px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#lab .h small{display:block;color:#a2abba;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#lab .h small i{font-style:normal;color:var(--rc)}
#lab .s{display:flex;gap:7px;overflow-x:auto;padding:8px 10px;scrollbar-width:none;overscroll-behavior:contain}#lab .s::-webkit-scrollbar,#lab .a::-webkit-scrollbar,#lab .t::-webkit-scrollbar{display:none}
#lab .s button{position:relative;flex:0 0 74px;height:82px;border-radius:15px;background:#20252f;border:2px solid transparent;box-shadow:inset 0 -3px 0 var(--rc);display:grid;grid-template-rows:1fr auto;place-items:center;padding:5px 3px 8px;overflow:hidden}#lab .s button.on{border-color:#fff;background:#303846}
#lab .s span.n{font-size:11px;line-height:1.1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#lab .s em{position:absolute;right:3px;top:3px;font-size:13px;font-style:normal;line-height:1}
#lab .s s{position:absolute;left:3px;top:3px;padding:1px 4px;border-radius:6px;background:#ff6b4a;color:#1d0b06;font-size:10px;font-weight:800;line-height:1.2;text-decoration:none;z-index:2}#lab .s .ipv{width:46px;height:46px;font-size:31px;font-style:normal;display:grid;place-items:center;border-radius:12px;margin:0;padding:0}#lab .s .ipv *,#lab .s .ipv,#lab .s .ipv::before,#lab .s .ipv::after{animation-play-state:paused!important}#lab .s .ipv.dpick i.d3{width:54px;height:54px;margin:-4px}#lab .s .ipv.phero{width:62px;min-height:0;overflow:hidden}#lab .s .ipv.itl{width:66px;font-size:10px;line-height:1.15;font-weight:800;text-align:center;white-space:normal}#lab .s .ipv .av{width:34px;height:34px;font-size:16px}
#lab .a{display:flex;gap:6px;overflow-x:auto;padding:0 10px 8px;scrollbar-width:none}#lab .a button{flex:none;min-height:40px;padding:0 13px;border-radius:12px;background:#242a35;white-space:nowrap;font-weight:700}#lab .a button.on{background:#eef1f6;color:#12161d}#lab .a button.ok.on{background:#3ddc84}#lab .a button.fix.on{background:#ffd36b}#lab .a u{flex:none;width:1px;background:#343b48;margin:6px 2px}
#lab .p{display:flex;gap:3px;margin:0 10px 8px;padding:3px;border-radius:14px;background:#0f1217}#lab .p[hidden]{display:none}#lab .p button{flex:1;min-width:0;min-height:40px;padding:0 4px;border-radius:11px;font-weight:700;font-size:14px;white-space:nowrap;color:#a2abba}#lab .p .on{background:#eef1f6;color:#12161d}#lab .p i{font-style:normal}@media (max-width:374px){#lab .p i{display:none}}
#lab .w{display:flex;gap:6px;padding:0 10px 8px}#lab .w[hidden]{display:none}#lab textarea{flex:1;min-width:0;height:62px;resize:none;border-radius:13px;border:1px solid #3a4250;background:#0f1217;color:inherit;font:600 16px/1.3 Manrope,sans-serif;padding:9px 12px;margin:0}#lab textarea::placeholder{color:#8f98a8}#lab .w button{width:86px;border-radius:13px;background:#ff6b4a;color:#1d0b06;font-weight:800}
#lab .t{display:flex;overflow-x:auto;border-top:1px solid #2a303b;scrollbar-width:none}#lab .t button{flex:1 0 68px;min-height:54px;display:grid;place-content:center;justify-items:center;gap:1px;font-size:11px;font-weight:700;color:#a2abba}#lab .t i{font-style:normal;font-size:20px;line-height:1.1}#lab .t .on{color:#fff;background:#262c38}
#labUp{position:fixed;right:12px;bottom:calc(14px + var(--lsb,0px));z-index:901;width:54px;height:54px;border-radius:18px;border:0;background:#14171de6;color:#fff;font-size:24px;box-shadow:0 4px 16px rgba(0,0,0,.4)}#labUp[hidden]{display:none}
.labon :is(#bnav,.bnav,#toast,.lvup,#welOv,#updBar,#installBox,.nypill){display:none!important}.labon.labp :is(#profOv,#chestOv){bottom:var(--labh)}.labon.labp :is(#profOv,#chestOv) .sheet{max-height:calc(100dvh - var(--labh) - 12px)}.labon #chestOv .chbtns{display:none}.labon:not(.labp) #profOv .sheet{padding-bottom:90px}
@media (prefers-reduced-motion:reduce){#lab{transition:none}}`;
// новое в этой версии: помечаем и можно отобрать
const NEW = { skin: 'ocean lux sakura' }; // * — вся вкладка
const VER = 34; // подняли — всё, что отправлено раньше, уходит в архив, показываем обновлённое
const RC = { c: '#8b95a5', r: '#3b82f6', e: '#a855f7', l: '#f59e0b' }, R1 = { l: 'Легендарная', e: 'Эпическая', r: 'Редкая', c: 'Обычная' }, ORD = 'lerc';

export default function lab(A) {
  const { $, esc, cfg, LS } = A, root = document.documentElement, mem = Object.assign({ tab: 'pet', sel: {}, notes: {}, place: {} }, LS.get('labMem', {}));
  const save = () => LS.set('labMem', mem), clean = s => String(s).replace(/^[^\p{L}\d]+/u, '');
  root.classList.add('labon'); root.style.setProperty('--lsb', (parseInt(new URLSearchParams(location.search).get('sb'), 10) || 0) + 'px');
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  A.devUnlockAll(); if (LS.get('labV', 0) !== 1) { Object.assign(cfg, { sound: true, tips: false }); LS.set('cfg', cfg); LS.set('labV', 1); }

  /* ---- что показываем: [ключ, подпись, значок, список, условие, где видно, надеть] ---- */
  const mk = (arr, nm, cond, kind) => arr.map((x, i) => ({ id: x[0], i, name: clean(x[nm]), c: x[cond], r: A.rarOf(kind, x[0]) })).sort((a, b) => ORD.indexOf(a.r) - ORD.indexOf(b.r));
  const put = (k, id) => { cfg[k] = id; LS.set('cfg', cfg); };
  const PL = { home: '🏠 Главная', game: '🎲 Партия', prof: '👤 Профиль', card: '🎁 Приз' };
  const K = {
    pet: { n: 'Животные', ic: '🐾', kind: 'pet', L: A.PETS.map((x, i) => ({ id: x[0], i, name: x[2], r: A.petRar(x[0]), m: x[3], c: null })).sort((a, b) => ORD.indexOf(a.r) - ORD.indexOf(b.r)), at: ['home', 'game', 'prof'], on: x => A.setPet(x.id) },
    dice: { n: 'Кубики', ic: '🎲', kind: 'dice', L: mk(A.DICE, 1, 2, 'dice'), at: ['game', 'home'], on: x => { put('dice', x.id); A.applyDice(); } },
    skin: { n: 'Темы', ic: '🎨', kind: 'skin', L: mk(A.SKINS, 1, 3, 'skin'), at: ['home', 'game', 'prof'], on: x => { put('skin', x.id); A.applySkin(); A.applyNY(); } },
    react: { n: 'Анимации', ic: '✨', kind: 'react', L: mk(A.ANIM, 1, 3, 'react'), at: ['game', 'home'], on: x => fire(x) },
    frame: { n: 'Обводки', ic: '⭕', kind: 'frame', L: mk(A.FRAMES, 1, 2, 'frame'), at: ['prof'], on: x => { A.setFrame(x.id); A.renderProfile(); } },
    style: { n: 'Фоны', ic: '🖼️', kind: 'style', L: mk(A.STYLES, 1, 2, 'style'), at: ['prof'], on: x => { put('pst', x.id); A.renderProfile(); } },
    ava: { n: 'Аватарки', ic: '😎', kind: 'ava', L: mk(A.AVA, 2, 3, 'ava'), at: ['prof'], on: x => { A.setAva(x.id); A.renderProfile(); } },
    title: { n: 'Титулы', ic: '🏷️', kind: 'title', L: mk(A.TITLES, 1, 2, 'title'), at: ['prof'], on: x => { put('ttl', x.id); A.renderProfile(); } },
  };
  for (const k in K) if (k !== 'pet') K[k].at.push('card');
  if (!K[mem.tab]) mem.tab = 'pet'; if (mem.v !== VER) { mem.v = VER; mem.fresh = true; mem.tab = 'skin'; mem.sel = {}; mem.old = Object.assign(mem.old || {}, mem.notes); mem.notes = {}; }
  const isNew = (k, x) => NEW[k] === '*' ? x.r !== 'c' : (NEW[k] || '').split(' ').includes(x.id), T = () => K[mem.tab], LL = () => mem.fresh && NEW[mem.tab] ? T().L.filter(x => isNew(mem.tab, x)) : T().L, idx = () => Math.max(0, LL().findIndex(x => x.id === mem.sel[mem.tab])), cur = () => LL()[idx()], nk = (k, x) => k + ':' + x.id;
  const place = () => { const p = mem.place[mem.tab]; return T().at.includes(p) ? p : T().at[0]; };

  /* ---- сцены ---- */
  let auto = false, autoT = 0, peek = 0, hidden = false;
  // карточка приза — такая же, как при открытии сундука
  function card() { const x = cur(); if (x.id === 'none') return; A.toMenu && A.inGame() && A.toMenu(); $('#chestOv').classList.add('show'); A.chReveal({ kind: T().kind, id: x.id, name: x.name, sh: 3, bonus: '🎨 Билет на тему' }, ''); $('#chestOv .sheet').scrollTop = 0; }
  function go(p) {
    document.querySelectorAll('.ov.show').forEach(e => e.id !== ({ prof: 'profOv', card: 'chestOv' })[p] && e.classList.remove('show'));
    if (p === 'card') return card();
    if (p === 'game') { if (!A.S || !A.inGame()) A.startLocal(['Ты', 'Друг']); if (!A.busy && A.S.rolls === 0) faces([1, 2, 3, 4, 5]); }
    else if (A.inGame()) { A.toMenu(); A.renderPetHome(); }
    if (p === 'prof' && !$('#profOv').classList.contains('show')) { A.renderProfile(); $('#profOv').classList.add('show'); $('#profOv .sheet').scrollTop = 0; }
  }
  function faces(v, spin) { const S = A.S; if (!S) return; S.cur = 0; S.dice = v.slice(); S.held = [0, 0, 0, 0, 0]; S.rolls = 1; A.render(); A.buildDice(); if (spin) A.dcs().forEach((c, i) => A.setCube(c, v[i], true)); A.render(); }
  function fire(x) { if (document.hidden) return; A.playAnim(x.i); }
  const petSt = () => A.PST[place()];
  const petDo = k => { const st = petSt(); if (st && st.pet && st.pet.rig) st.react(k); };

  /* ---- панель ---- */
  const el = document.createElement('section'); el.id = 'lab'; el.setAttribute('aria-label', 'Тестер косметики');
  el.innerHTML = '<div class="h"><button type="button" data-lk="hide" aria-label="Скрыть панель">⌄</button><div aria-live="polite"><b></b><small></small></div><button type="button" data-lk="-1" aria-label="Предыдущий">‹</button><button type="button" data-lk="1" aria-label="Следующий">›</button></div><div class="s"></div><div class="p"></div><div class="a"></div><div class="w" hidden><textarea placeholder="Что поправить?" aria-label="Что поправить"></textarea><button type="button" data-lk="done">Готово</button></div><nav class="t"></nav>';
  const up = Object.assign(document.createElement('button'), { id: 'labUp', type: 'button', hidden: true, textContent: '⌃' }); up.setAttribute('aria-label', 'Показать панель'); document.body.append(el, up);
  const q = s => el.querySelector(s), ta = q('textarea');
  const size = () => { root.style.setProperty('--labh', el.offsetHeight + 'px'); }; new ResizeObserver(size).observe(el);
  function vis() { const off = hidden || peek > 0; el.classList.toggle('off', off); el.inert = off; root.classList.toggle('labp', !off); up.hidden = !hidden || peek > 0; }
  // пока играет реакция, панель уезжает и не закрывает сцену
  // полоса под часами — цвета темы, а не отдельная чёрная
  if (parent !== window) { const f = () => { try { parent.document.documentElement.style.background = parent.document.body.style.background = document.documentElement.classList.contains('labp') ? '#14171d' : getComputedStyle(document.documentElement).getPropertyValue('--bg'); } catch (e) { } }; f(); new MutationObserver(f).observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin', 'class'] }); }
  let hadA = false; new MutationObserver(() => { const on = !!document.querySelector('body>.anim'); if (on === hadA) return; hadA = on; peek = on ? 1 : 0; vis(); if (!on && auto) next(700); }).observe(document.body, { childList: true });
  const btn = (k, t, cls = '') => `<button type="button" data-lk="${k}" class="${cls}">${t}</button>`;
  function acts() {
    const x = cur(), k = mem.tab, n = mem.notes[nk(k, x)] || {}, P = T().at, own = [];
    if (k === 'pet') own.push(btn('p:pat', '🤚 Погладить'), ...A.petTricks(x.m).map((t, i) => btn('p:trick:' + t, `${i + 1}. ${esc(A.trickName(t))}`)), btn('p:joy', 'Радость'), btn('p:eat', 'Ест'), btn('p:sad', 'Грустит'));
    if (k === 'dice' && place() === 'game') own.push(btn('roll', '🎲 Бросить'), btn('f:12345', '1–5'), btn('f:23456', '2–6'), btn('yz', '🎉 ЕЦЦЫ'));
    if (k === 'react') own.push(btn('again', '↻ Ещё раз'), btn('snd', cfg.sound ? '🔊 Звук' : '🔇 Без звука'));
    const vr = k === 'skin' && A.variants(x.id) ? [3, 0, 1, 2].map(i => btn('v:' + i, i === 3 ? '⭐ Итог' : `${i + 1}. ${A.VAR_N[i].split(' ').pop().replace(/^./, c => c.toUpperCase())}`, A.variant(x.id) === i ? 'on' : '')).join('') + '<u></u>' : '';
    if (k === 'skin') own.push(btn('ny', '🎄 Праздник', cfg.ny !== false ? 'on' : ''));
    q('.p').hidden = P.length < 2; q('.p').innerHTML = P.map(p => btn('at:' + p, PL[p].replace(/^(\S+) /, '<i>$1</i> '), p === place() ? 'on' : '')).join('');
    q('.a').innerHTML = vr + btn('m:ok', '👍', 'ok' + (n.m === 'ok' ? ' on' : '')) + btn('m:fix', '✏️ Поправить', 'fix' + (n.m === 'fix' ? ' on' : '')) + '<u></u>' + own.join('') + (own.length ? '<u></u>' : '') + (NEW[mem.tab] ? btn('fresh', '🆕 Только новое', mem.fresh ? 'on' : '') : '') + btn('auto', auto ? '⏹ Стоп' : '▶ Все подряд', auto ? 'on' : '') + btn('copy', '📋 Скопировать заметки');
  }
  const mark = x => { const n = mem.notes[nk(mem.tab, x)] || {}; return n.m ? `<em>${n.sent ? '📨' : n.m === 'ok' ? '👍' : '✏️'}</em>` : ''; };
  function strip() {
    q('.s').innerHTML = LL().map(x => `<button type="button" data-li="${esc(x.id)}" style="--rc:${RC[x.r]}">${x.id === 'none' ? '<i class="ipv">🚫</i>' : A.itemPrev(T().kind, x.id)}<span class="n">${esc(x.name)}</span>${isNew(mem.tab, x) ? '<s>new</s>' : ''}${mark(x)}</button>`).join('');
    if (mem.tab === 'ava') q('.s').querySelectorAll('[data-ae]').forEach(e => e.removeAttribute('data-ae')); // в ленте — обычные эмодзи, живая — в профиле
  }
  function head(jump) {
    const x = cur(), L = LL(); q('.h b').textContent = x.name; q('.h small').innerHTML = `<i style="--rc:${RC[x.r]}">●</i> ${R1[x.r]} · ${idx() + 1} из ${L.length}${x.c ? ' · ' + esc(A.needTxt(x.c)).replace('Выпадает только из сундука', 'из сундука').replace(/: \d+ из (\d+)$/, ' — $1') : ''}`;
    q('.s').querySelectorAll('button').forEach(b => { const on = b.dataset.li === x.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) q('.s').scrollTo({ left: b.offsetLeft - q('.s').offsetLeft - q('.s').clientWidth / 2 + 37, behavior: jump ? 'auto' : 'smooth' }); });
    note(false); acts();
  }
  function tabs() { q('.t').innerHTML = Object.entries(K).map(([k, v]) => `<button type="button" data-lt="${k}" class="${k === mem.tab ? 'on' : ''}" aria-pressed="${k === mem.tab}"><i>${v.ic}</i>${v.n}</button>`).join(''); }
  function wear() { if (place() === 'card') { if (mem.tab !== 'react') T().on(cur()); return card(); } T().on(cur()); }
  function pick(id, keep) { if (!keep) stop(); mem.sel[mem.tab] = id; save(); head(); wear(); if (auto && mem.tab !== 'react') next(2400); }
  function step(d, keep) { const L = LL(); pick(L[(idx() + d + L.length) % L.length].id, keep); }
  function tab(k) { stop(); mem.tab = k; save(); tabs(); strip(); head(true); go(place()); if (k !== 'react') wear(); }
  function next(ms) { clearTimeout(autoT); autoT = setTimeout(() => { if (!auto) return; if (idx() === LL().length - 1) return stop(); step(1, true); }, ms); }
  function stop() { if (!auto) return; auto = false; clearTimeout(autoT); acts(); }
  function note(on) { const n = mem.notes[nk(mem.tab, cur())] || {}; q('.w').hidden = !on; ta.value = n.t || ''; if (on) ta.focus({ preventScroll: true }); }
  function setNote(o) { const k = nk(mem.tab, cur()), n = Object.assign({}, mem.notes[k], o, { sent: 0 }); if (!n.m) delete mem.notes[k]; else mem.notes[k] = n; save(); const b = q('.s .on'); if (b) { const e = b.querySelector('em'); if (e) e.remove(); b.insertAdjacentHTML('beforeend', mark(cur())); } acts(); }
  async function copy(b) {
    const out = Object.entries(K).map(([k, v]) => { const L = v.L.filter(x => (mem.notes[nk(k, x)] || { sent: 1 }).sent !== 1).map(x => { const n = mem.notes[nk(k, x)]; return `— ${x.name}: ${n.m === 'ok' ? 'нравится' : (n.t || '').trim() || 'поправить'}`; }); return L.length ? v.n + ':\n' + L.join('\n') : ''; }).filter(Boolean).join('\n\n'); let ok = false;
    if (out) { try { await navigator.clipboard.writeText(out); ok = true; } catch (e) { const t = document.createElement('textarea'); t.value = out; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (x) { } t.remove(); } }
    if (ok) { for (const k in mem.notes) mem.notes[k].sent = 1; save(); strip(); head(true); b = q('[data-lk=copy]'); } // отправленное второй раз не копируем
    b.textContent = !out ? 'Новых заметок нет' : ok ? '✓ Скопировано' : 'Не удалось скопировать'; setTimeout(acts, 1600);
  }
  ta.addEventListener('input', () => setNote({ m: 'fix', t: ta.value }));
  el.addEventListener('click', e => {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset, k = d.lk || '';
    if (d.li) return pick(d.li); if (d.lt) return tab(d.lt);
    if (k === '1' || k === '-1') step(+k); else if (k === 'hide') { hidden = true; vis(); }
    else if (k === 'done') note(false); else if (k === 'copy') copy(b);
    else if (k === 'm:ok') { const n = mem.notes[nk(mem.tab, cur())] || {}; setNote({ m: n.m === 'ok' ? '' : 'ok', t: '' }); note(false); }
    else if (k === 'm:fix') { const n = mem.notes[nk(mem.tab, cur())] || {}; if (n.m === 'fix' && !(n.t || '').trim() && !q('.w').hidden) { setNote({ m: '' }); note(false); } else { stop(); setNote({ m: 'fix' }); note(q('.w').hidden); } }
    else if (k.startsWith('at:')) { mem.place[mem.tab] = k.slice(3); save(); go(place()); acts(); }
    else if (k.startsWith('v:')) { stop(); A.setVariant(cur().id, +k.slice(2)); acts(); }
    else if (k.startsWith('p:')) { stop(); petDo(k.slice(2)); }
    else if (k === 'roll') { if (A.busy) return; stop(); A.S.cur = 0; A.S.rolls = 0; A.rollNow(); }
    else if (k.startsWith('f:')) { if (!A.busy) faces([...k.slice(2)].map(Number), true); }
    else if (k === 'yz') { if (A.busy) return; stop(); const v = 1 + Math.floor(Math.random() * 6); faces([v, v, v, v, v], true); setTimeout(() => { A.sfx.yatzy(); A.yatzyFx(); }, 950); }
    else if (k === 'fresh') { stop(); mem.fresh = !mem.fresh; save(); strip(); pick(cur().id); head(true); }
    else if (k === 'again') { stop(); fire(cur()); }
    else if (k === 'snd') { put('sound', !cfg.sound); acts(); }
    else if (k === 'ny') { put('ny', cfg.ny === false); A.applyNY(); acts(); }
    else if (k === 'auto') { if (auto) stop(); else { auto = true; acts(); wear(); if (mem.tab !== 'react') next(1600); } }
  });
  up.addEventListener('click', e => { e.stopPropagation(); hidden = false; vis(); });
  document.addEventListener('keydown', e => { if (e.target.matches('textarea,input')) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });

  // надеваем всё, что было выбрано в прошлый раз, и открываем последнюю вкладку
  A.applyDice(); A.applySkin(); A.applyNY(); vis(); tabs(); strip(); head(true); go(place()); if (mem.tab !== 'react') wear(); size();
  if (navigator.webdriver) window.__lab = { K, mem, tab, pick, step, A, go };
}
